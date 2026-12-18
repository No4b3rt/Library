# TANQ — zabezpieczenia i wdrożenie na Mikrusa (specyfikacja)

Cel: TANQ działa na tym samym serwerze Mikrus co MagShift (adres `https://tanq.magshift.men`) z **takim samym
poziomem ochrony jak MagShift** — w kodzie aplikacji i na serwerze. Ten plik jest kontraktem między serwerem (API),
aplikacją webową i skryptami wdrożenia. Repozytorium jest publiczne: **żadnych sekretów, UUID tunelu, nazw zdalnych
rclone ani kluczy w repo**.

## 1. Konfiguracja (zmienne środowiskowe serwera)

| Zmienna | Produkcja (Mikrus) | Dev (domyślnie) | Znaczenie |
|---|---|---|---|
| `NODE_ENV` | `production` | brak | włącza twarde kontrole startu |
| `HOST` | `127.0.0.1` | `127.0.0.1` | adres nasłuchu (domyślnie **tylko lokalnie**) |
| `PORT` | `8093` | `3001` | port |
| `BASE_URL` | `https://tanq.magshift.men` | `http://localhost:5173` | origin aplikacji: CSRF, cookie Secure, HSTS |
| `PGLITE_DIR` | `/var/lib/tanq/pglite` | `./data/pglite` | baza |
| `STATIC_DIR` | `/opt/tanq/app/web/dist` | `../../web/dist` | zbudowana PWA |
| `PASSWORD_PEPPER` | 64 znaki hex | brak (ostrzeżenie w logu) | sekret HMAC do hashy haseł, **nie trafia do kopii** |
| `REJESTRACJA` | `zaproszenia` | `otwarta` | `zaproszenia` = konto tylko z linkiem od admina |
| `ADMIN_SOCKET` | `/run/tanq/admin.sock` | brak (wyłączony) | gniazdo unix dla narzędzia `tanq-admin` |
| `WERSJA_KODU` | 7 znaków SHA (ustawia wdrożenie) | `lokalna` | zwracane przez `/api/health` |
| `DATABASE_URL` | brak | brak | gdy ustawione → zewnętrzny Postgres (wtedy `/kopia` przez socket zwraca 501) |
| `TRUST_PROXY_HOPS` | brak (0) | 0 | tylko hosting za zwykłym proxy (np. Render): ile wpisów `X-Forwarded-For` od prawej jest zaufanych; na Mikrusie IP bierze się z `CF-Connecting-IP` od cloudflared |

Start w `NODE_ENV=production` kończy się błędem (exit 1), jeśli: `BASE_URL` nie zaczyna się od `https://`,
`PASSWORD_PEPPER` nie pasuje do `/^[0-9a-f]{64}$/`, albo `HOST` nie jest `127.0.0.1`/`::1`.
`COOKIE_SECURE` przestaje być używane (Secure wynika z `BASE_URL`).

## 2. Kontrakt API (zmiany w `/api/auth/*` i nowe trasy)

Wszystkie odpowiedzi `/api/*` mają `Cache-Control: no-store` i nagłówek `X-Czas: <Date.now() serwera>`.

### Klucz urządzenia i podpis żądań (jak MagShift)
- Przy **logowaniu / rejestracji / resecie hasła** przeglądarka generuje nowy, **nieeksportowalny** klucz ECDSA P-256
  (WebCrypto, `extractable: false`), zapisuje parę w IndexedDB (`tanq-urzadzenie`, store `klucze`, klucz `aktualny`)
  i wysyła klucz publiczny jako JWK w polu `deviceKey` (`{kty:'EC', crv:'P-256', x, y}`, x/y ≤ 64 znaki).
- Serwer zapisuje JWK w `sessions.device_key`. Każde żądanie `/api/*` z sesją musi mieć nagłówek
  `X-Podpis: <ts>.<podpis base64url>` (≤ 200 znaków), gdzie podpis ECDSA-SHA256 (format IEEE-P1363, 64 bajty)
  jest liczony z napisu `` `${ts}|${METODA}|${ścieżka}` ``; `ścieżka` = dokładnie `req.url` widziane przez serwer,
  czyli pathname + query zaczynające się od `/api/` (klient: `new URL(url, location.origin)` → `pathname + search`).
  `ts` = ms, skorygowany o różnicę z ostatniego `X-Czas`; serwer akceptuje |teraz − ts| ≤ 30 min.
- Brak/zły podpis albo sesja bez klucza ⇒ traktowane jak brak sesji (401 `Nie zalogowano`).
- Bez podpisu działają tylko: `GET /api/health`, `GET /api/auth/rejestracja`, `POST /api/auth/login`,
  `POST /api/auth/register`, `POST /api/auth/reset`, `POST /api/auth/logout`.

### Trasy
| Metoda i ścieżka | Ciało | Wynik |
|---|---|---|
| `GET /api/health` | – | `{ ok: true, wersja }` (503, gdy baza nie odpowiada) |
| `GET /api/auth/rejestracja` | – | `{ tryb: 'zaproszenia' \| 'otwarta' }` |
| `POST /api/auth/register` | `{ email, password, displayName, deviceKey, invite? }` | ustawia cookie, zwraca usera; w trybie `zaproszenia` wymaga `invite` |
| `POST /api/auth/login` | `{ email, password, deviceKey }` | ustawia cookie, zwraca usera |
| `POST /api/auth/logout` | – | `{ ok: true }`, usuwa sesję i cookie |
| `GET /api/auth/me` | – | user + `bezpieczenstwo: { nieudaneProby: number, noweUrzadzenia: {kiedy, urzadzenie}[] }` |
| `POST /api/auth/haslo` | `{ current, new }` | zmienia hasło, **wylogowuje inne urządzenia** |
| `POST /api/auth/wyloguj-inne` | – | `{ usuniete: number }` |
| `GET /api/auth/sesje` | – | `[{ id (skrót), urzadzenie, utworzona, ostatnio, biezaca }]` |
| `DELETE /api/auth/sesje/:id` | – | wylogowuje wskazane urządzenie |
| `POST /api/auth/reset` | `{ token, password, deviceKey }` | jednorazowy link od admina (30 min); po resecie wszystkie sesje usunięte, loguje |
| `POST /api/auth/bezpieczenstwo/przeczytane` | – | chowa powiadomienie o nieudanych próbach / nowych urządzeniach |
| `DELETE /api/me` | `{ password }` | usuwa konto i wszystkie dane |

Komunikaty błędów są ogólne: logowanie zawsze `401 Nieprawidłowy e-mail lub hasło` (nieznany e-mail, zła hasło,
zablokowane konto — te same treść i czas), rejestracja z zajętym e-mailem `400 Nie można utworzyć konta z tymi danymi`.
Za dużo prób: `429` z nagłówkiem `Retry-After`.

Polityka haseł (rejestracja, zmiana, reset): 10–200 znaków, nie z listy najpopularniejszych haseł, nie równe części
e-maila przed `@`. Logowanie przyjmuje każde hasło 1–200 znaków (stare konta).

Linki od admina: `https://tanq.magshift.men/#zaproszenie=<token>` i `#reset=<token>` — aplikacja czyta `location.hash`,
od razu czyści go `history.replaceState` i pokazuje formularz rejestracji / nowego hasła.

## 3. Ochrona w kodzie serwera (odpowiedniki MagShift)

- **Hasła:** scrypt (N=32768, r=8, p=1, 32 B, sól 16 B, `normalize('NFKC')`) + HMAC-SHA256 z `PASSWORD_PEPPER`;
  format `p1$<sól b64url>$<hash b64url>`; porównanie `timingSafeEqual`. Stare hashe bcrypt (`$2…`) są akceptowane
  i po udanym logowaniu przepisywane na `p1$`. Hash `p1$` bez pieprzu ⇒ logowanie odmówione (fail-closed).
- **Ochrona przed zalewem:** maks. 4 równoległe obliczenia scrypt (5. ⇒ 429 `Serwer jest chwilowo zajęty`);
  jedno sprawdzenie na raz na e-mail (także nieistniejący).
- **Limity logowania:** na IP 5 błędów / 15 min (IPv6 po /64) ⇒ 429; na konto 5 błędów z rzędu ⇒ blokada
  15 min × 2^n (maks. 16 h), licznik zerowany po udanym logowaniu; globalnie >100 błędów / h ⇒ pauza nowych logowań
  15 min + `ALARM` w logu. Ten sam licznik IP liczy złe zaproszenia, złe tokeny resetu i złe hasło przy zmianie.
- **Brak wyliczania kont:** dla nieznanego e-maila liczony jest hash atrapy, odpowiedź identyczna.
- **Sesje:** token 256 bit, w bazie tylko SHA-256; 30 dni, przedłużane najwyżej raz na dobę; token >100 znaków
  odrzucany; co godzinę sprzątanie wygasłych; maks. 20 sesji na konto (najstarsze usuwane); zapis urządzenia
  (User-Agent ≤ 120 znaków) i ostatniej aktywności.
- **Cookie:** `__Host-tanq` (gdy https; w dev `tanq_session`), `Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=2592000`.
- **CSRF:** dla `/api/*`: GET/HEAD z `Sec-Fetch-Site` innym niż `same-origin`/`none` ⇒ 403; pozostałe metody:
  `Origin` różny od originu `BASE_URL` albo zły `Sec-Fetch-Site` ⇒ 403; w produkcji brak `Origin` przy POST/PUT/
  PATCH/DELETE ⇒ 403. Localhost dozwolony tylko gdy `BASE_URL` nie jest https.
- **Nagłówki** (wszystkie odpowiedzi): `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
  `Referrer-Policy: same-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`,
  `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self';
  img-src 'self' data: blob:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none';
  frame-ancestors 'none'; base-uri 'none'; form-action 'self'`, `Cross-Origin-Resource-Policy: same-origin`,
  `Cross-Origin-Opener-Policy: same-origin`, `X-Robots-Tag: noindex, nofollow, noarchive`,
  `Strict-Transport-Security: max-age=31536000` (tylko https).
- **Cache:** `/api/*` `no-store`; pliki z `/assets/` `public, max-age=31536000, immutable`; reszta statyki `no-store`.
- **Rozmiar żądań:** globalnie 64 KB; zapis treningu/rutyny 1 MB; `/api/auth/*` 4 KB.
- **IP klienta:** `CF-Connecting-IP` tylko gdy połączenie przyszło z loopback (cloudflared); bez `trustProxy`.
- **Inne limity:** 300 zapisów / h na użytkownika; 60 żądań / min na IP do `/api/auth/*`.
- **Błędy:** 5xx ⇒ `Błąd serwera`, 4xx tylko komunikaty `HttpError`/walidacji, bez stosów.
- **Logi:** bez logowania każdego żądania, redakcja `cookie`, `x-podpis`, `cf-connecting-ip`; tabela `dziennik`
  (zdarzenia bezpieczeństwa: logowanie na nowym urządzeniu, blokada, pauza globalna, zmiana hasła, wylogowanie innych,
  zaproszenie wydane/użyte, reset, usunięcie konta, nieudane logowanie na istniejące konto) — bez haseł, tokenów i IP; czyszczona po 365 dniach.
- **Baza:** blokada pojedynczego zapisu PGlite (`<dir>.lock` z PID), zamknięcie bazy na SIGTERM także w trakcie startu,
  `@electric-sql/pglite` przypięty do dokładnej wersji.

## 4. Kanał administracyjny (gniazdo unix, tylko root/tanq)

`ADMIN_SOCKET` (np. `/run/tanq/admin.sock`, chmod 0600), osobny serwer HTTP **nigdy na TCP**. Trasy (JSON):
`POST /konto {login, imie?}` → `{ login, haslo }` (hasło generowane: 4×4 znaki bez mylących liter, ok. 93 bity; login
`[a-z0-9][a-z0-9._-]{2,31}` albo e-mail; 409 gdy zajęty) · `POST /nowe-haslo {email}` → `{ login, haslo }` (zdejmuje blokadę,
usuwa wszystkie sesje) · `POST /imie {email, imie}` · `POST /rutyna {email, rutyna: {name, notes?, exercises: [{slug, restSeconds?,
notes?, supersetGroup?, sets: [{type?, weightKg?, reps?, repsMax?, durationS?, distanceM?}]}]}}` (ćwiczenia z biblioteki po slugu) · `POST /trening {email, trening: {name, notes?, startedAt, endedAt, exercises: [{slug, notes?,
supersetGroup?, sets: [{type?, weightKg?, reps?, durationS?, distanceM?, rpe?, completed?}]}]}}` (zakończony trening z przeszłości) ·
`POST /zaproszenie {notatka?}` → `{ link }` (ważny 72 h) · `POST /reset-hasla {email}` → `{ link }` (30 min) ·
`POST /wyloguj {email}` · `POST /usun-konto {email}` · `GET /stan` → liczba kont i sesji, rozmiar bazy, wersja ·
`POST /kopia` → strumień `application/gzip` z `dumpDataDir('gzip')` (501 przy `DATABASE_URL`).
Narzędzie `server/dist/kopia-sprawdz.js` czyta zrzut ze stdin, ładuje do PGlite w pamięci, wypisuje liczby wierszy
(`users`, `workouts`, `routines`) i kończy kodem 1 przy błędzie. Na serwerze opakowanie: `tanq-admin <trasa> [json]`.

## 5. Serwer (pliki w `gym-app/deploy/`, instalowane ręcznie jako root)

Takie same zasady jak MagShift/Orbita: osobny użytkownik systemowy `tanq` (bez powłoki), kod `root:root` tylko do
odczytu (`/opt/tanq/releases/<sha7>`, `/opt/tanq/app` → dowiązanie), dane `/var/lib/tanq` (`tanq`, 0700),
ustawienia `/etc/tanq/tanq.env` (`root:tanq` 0640), nasłuch tylko `127.0.0.1:8093`, ruch z internetu wyłącznie przez
tunel Cloudflare (`tanq.magshift.men`), bez otwierania portów w ufw.

- `tanq.service`: pełne utwardzenie systemd jak MagShift (+ `ProtectProc=invisible`, puste `CapabilityBoundingSet`,
  `UMask=0077`, `InaccessiblePaths` na dane MagShift/Orbity/cloudflared/kopie), `OOMScoreAdjust=500` (TANQ ginie pierwszy przy braku pamięci),
  `RuntimeDirectory=tanq` (gniazdo admina), limity restartów i logów.
- `tanq-zapora`: łańcuch iptables `TANQ` — do portu 8093 może łączyć się tylko root (cloudflared), użytkownik `tanq`
  nie ma żadnego ruchu wychodzącego (ani do internetu, ani nowych połączeń TCP na loopback, IPv4 i IPv6),
  `tanq-build` nie może łączyć się z lokalnymi portami aplikacji. Idempotentny, z `--usun`.
- `tanq-aktualizuj` (+ timer co 2 min): jak `magshift-aktualizuj` — nowy commit na gałęzi wdrożeniowej
  (`/etc/tanq/wdrozenie.conf`) ⇒ budowa w piaskownicy `systemd-run` jako `tanq-build` z limitami CPU/RAM ⇒ testy ⇒
  zaszyfrowana kopia bazy przed wdrożeniem ⇒ nowe wydanie ⇒ restart ⇒ kontrola `/api/health` (wersja) ⇒ przy błędzie
  powrót do poprzedniego wydania i zapamiętanie złego commita. Zmiany poza `gym-app/` nie wdrażają niczego.
- `tanq-kopia` (+ timer 03:35): zrzut przez gniazdo admina ⇒ sprawdzenie (`kopia-sprawdz`) ⇒ szyfrowanie `age`
  kluczem publicznym właściciela ⇒ Dysk Google (rclone, folder `TANQ-kopie`, 30 dni) ⇒ lokalnie 7 dni.
  Pieprz haseł **nie** jest w kopii (właściciel trzyma go osobno). `tanq-przywroc` odtwarza kopię.
- Jedna blokada `/run/tanq-operacje.lock` dla kopii, wdrożeń i przywracania. Logi `/var/log/tanq-*.log` z logrotate.
