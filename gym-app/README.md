# TANQ — dziennik treningowy (PWA)

Aplikacja do zapisywania treningów na siłowni: rutyny, aktywny trening z seriami i timerem przerwy,
baza ćwiczeń, historia, rekordy (PR) i wykresy postępów. Działa w przeglądarce telefonu
i instaluje się jak zwykła apka (PWA). Dane trzymane są na serwerze, więc każdy znajomy może mieć
własne konto na tej samej instancji.

## Funkcje

- **Ankieta przy pierwszym logowaniu i generator planu** — 7 pytań: cel (masa / siła / redukcja / sprawność),
  doświadczenie, dni w tygodniu (2–6), czas na trening (30–90 min), sprzęt (siłownia / hantle w domu / bez sprzętu,
  drążek), dolegliwości (kolana, dolny odcinek pleców, barki) i partie priorytetowe. Na tej podstawie powstaje
  gotowy plan rutyn: układ FBW / góra-dół / push-pull-nogi, liczba ćwiczeń i serii dopasowana do czasu,
  zakresy powtórzeń i przerwy zależne od celu, pominięte ćwiczenia obciążające wskazane stawy.
  Ankietę można pominąć i wrócić do niej z ekranu Trening lub Profilu („Dopasuj plan ponownie”).
- **Podpowiedź progresji** — gdy w poprzednim treningu wszystkie serie robocze doszły do górnej granicy zakresu
  (np. 10 przy 6–10), przy ćwiczeniu pojawia się zielona strzałka i „Czas dołożyć ciężaru”. Jak w Hevy: apka
  wskazuje kierunek, a nowy ciężar wybierasz sam (kolumna „Poprz.” pokazuje ostatni wynik).
- **Opisy i ilustracje ćwiczeń** — każde wbudowane ćwiczenie ma po polsku: kroki wykonania, najczęstsze błędy
  (z konsekwencją) i wskazówki. Miniatura z manekinem przy każdym ćwiczeniu, a w szczegółach animacja ruchu
  i mapa mięśni (przód/tył; główne na pomarańczowo, pomocnicze jaśniej). Podgląd „ⓘ” w wyborze ćwiczeń
  pozwala sprawdzić technikę bez wychodzenia z treningu. Własne ćwiczenia mają pole opisu i partie pomocnicze.
- **Aktywny trening** — serie (kg × powtórzenia, czas, dystans), kolumna „Poprzednio” z ostatniego treningu,
  zaliczanie serii jednym kliknięciem (puste pola uzupełniają się celem z rutyny lub poprzednim wynikiem),
  typy serii (rozgrzewkowa, drop set, do upadku), notatki, zamiana i kolejność ćwiczeń, licznik czasu,
  objętości i serii. Trening zapisuje się na bieżąco w telefonie — przetrwa odświeżenie i brak zasięgu.
- **Timer przerwy** — startuje po zaliczeniu serii, ±15 s, dźwięk + wibracja (+ powiadomienie, gdy apka jest w tle).
- **Rutyny** — plany treningowe z docelowymi ciężarami/powtórzeniami (także zakres, np. `8-12`) i czasem przerwy per ćwiczenie;
  start rutyny jednym kliknięciem, duplikowanie, „Zapisz trening jako rutynę”, „Powtórz trening”.
- **Baza ćwiczeń** — 101 ćwiczeń (w tym domowe bez sprzętu) po polsku (partie, sprzęt), wyszukiwarka bez polskich znaków, filtry, własne ćwiczenia.
- **Historia i postępy** — lista treningów, edycja zapisanych treningów (także z datą wsteczną),
  rekordy (ciężar, szac. 1RM wg Epleya, objętość serii i treningu, powtórzenia, czas, dystans),
  wykresy dla ćwiczenia, tygodniowe statystyki, rozkład partii mięśniowych, kalendarz, seria tygodni.

## Stos technologiczny

| Warstwa | Technologia | Dlaczego |
|---|---|---|
| Frontend | React 19 + Vite + TypeScript, PWA (`vite-plugin-pwa`) | jedna aplikacja na iPhone'a, Androida i komputer, bez sklepów |
| Backend | Node.js + Fastify + Drizzle ORM | lekki, szybki; własny serwer jest potrzebny do OAuth Stravy i Whoop (sekrety nie mogą trafić do przeglądarki) |
| Baza | PostgreSQL (produkcja) / PGlite (lokalnie) | Postgres jest dostępny u każdego hostingu; PGlite to Postgres w procesie Node — lokalnie nic nie trzeba instalować |
| Logowanie | e-mail + hasło (bcrypt), sesja w ciasteczku `httpOnly` | konta dla znajomych, sesje można unieważnić |

## Uruchomienie lokalne

Wymagany Node.js 22+.

```bash
cd gym-app
npm install
npm run dev
```

- aplikacja: http://localhost:5173 (API na porcie 3001, Vite przekierowuje `/api`)
- na telefonie w tej samej sieci Wi-Fi: `http://<IP-komputera>:5173`
- dane lokalne lądują w `server/data/pglite` (usuń katalog, żeby zacząć od zera)

Testy i sprawdzanie typów:

```bash
npm test            # testy API (PGlite w pamięci)
TEST_DATABASE_URL=postgres://... npm test   # te same testy na prawdziwym PostgreSQL
npm run typecheck
```

## Wdrożenie na serwer (żeby udostępnić znajomym)

Aplikacja to jeden proces Node, który serwuje API i zbudowany frontend.

```bash
npm install
npm run build
DATABASE_URL=postgres://user:haslo@host:5432/tanq COOKIE_SECURE=true PORT=3001 npm start
```

Migracje bazy i baza ćwiczeń wgrywają się automatycznie przy starcie.

Najprostsza ścieżka: **Render** albo **Railway** (usługa „Web Service” z Node) + baza PostgreSQL
(np. **Neon** lub baza wbudowana w hosting).
- Build command: `npm install && npm run build`
- Start command: `npm start`
- Zmienne: `DATABASE_URL`, `COOKIE_SECURE=true`

Hosting musi dawać **HTTPS** — bez niego telefon nie zainstaluje PWA ani nie uruchomi trybu offline.

### Instalacja na telefonie
- **iPhone (Safari)**: Udostępnij → „Do ekranu początkowego”.
- **Android (Chrome)**: menu ⋮ → „Zainstaluj aplikację”.

## Struktura

```
gym-app/
├── server/                 API (Fastify)
│   ├── src/db/schema.ts    tabele: users, sessions, exercises, routines, routine_exercises,
│   │                       workouts, workout_exercises, workout_sets
│   ├── src/db/exercise-library.ts   wbudowana baza ćwiczeń
│   ├── src/db/content/     opisy ćwiczeń (kroki, błędy, wskazówki)
│   ├── src/lib/records.ts  liczenie rekordów (PR) i 1RM
│   ├── src/lib/program.ts  generator planu z ankiety
│   ├── src/routes/         auth, me, exercises, routines, workouts, stats, onboarding
│   ├── drizzle/            migracje SQL (generowane: npm run db:generate -w server)
│   └── test/               testy API
└── web/                    PWA (React)
    ├── src/lib/activeWorkout.ts   stan aktywnego treningu (localStorage)
    ├── src/lib/figure/     manekin SVG (pozy i animacje ćwiczeń) + mapa mięśni
    ├── src/lib/progression.ts     podpowiedź progresji ciężaru
    ├── src/pages/          ekrany
    └── src/components/     wybór ćwiczeń, timer, wykresy, modale
```

### API (wszystko pod `/api`, poza `auth` wymaga zalogowania)

| Metoda | Ścieżka | Opis |
|---|---|---|
| POST | `/auth/register`, `/auth/login`, `/auth/logout` | konto i sesja |
| GET / PATCH | `/auth/me`, `/me` | profil, domyślny czas przerwy |
| GET / POST / PUT / DELETE | `/exercises`, `/exercises/:id` | baza ćwiczeń; `GET /exercises/:id` = historia, wykresy, rekordy |
| GET | `/exercises/previous?ids=…` | serie z ostatniego treningu (kolumna „Poprzednio”) |
| GET / POST / PUT / DELETE | `/routines`, `/routines/:id` | rutyny |
| GET / POST / PUT / DELETE | `/workouts`, `/workouts/:id` | treningi (stronicowanie `?before=`) |
| GET | `/stats?weeks=12&tzOffset=…` | statystyki tygodniowe, partie, kalendarz |
| POST | `/onboarding/preview`, `/onboarding/apply`, `/onboarding/skip` | podgląd i zapis planu z ankiety |

### Ilustracje i licencje

Ilustracje ćwiczeń są rysowane w kodzie (manekin SVG, `web/src/lib/figure`), więc nie zależą od cudzych zdjęć.
Otwarte bazy ćwiczeń nie nadawały się do skopiowania: zdjęcia z free-exercise-db nie mają jasnej licencji
(autorzy repozytorium sami to zaznaczają), a obrazki z wger są na CC-BY-SA (wymagają przypisania i tej samej licencji).
Duże aplikacje (np. Hevy) kupują licencje na animacje 3D od komercyjnych dostawców — to opcja na później,
podmiana dotyczy tylko komponentu `ExerciseFigure`.

Podgląd wszystkich animacji w trybie deweloperskim: http://localhost:5173/dev/figures (mapa mięśni: `?map`).

## Strava i WHOOP

Zrobione (grudzień 2026). Kod: `server/src/lib/integracje/`, trasy `server/src/routes/integrations.ts`, ekran:
`web/src/components/Integracje.tsx` (karta „Połączenia” w profilu, karta przy treningu).

* **Strava** — po zapisaniu treningu serwer tworzy aktywność `WeightTraining` (nazwa, lokalna godzina startu,
  czas, opis z ćwiczeniami i seriami); można to wyłączyć i wysyłać ręcznie z ekranu treningu. Zakres `activity:write`.
* **Strava bez API (Dropbox + tapiriik)** — API Stravy od czerwca 2026 jest tylko dla subskrybentów. Bez subskrypcji:
  po zapisaniu treningu serwer wrzuca plik TCX do folderu aplikacji w Dropboxie (`/Apps/TANQ/strength/TANQ-<data>_<godz>-<id>.tcx`,
  zakres `files.content.write`), a [tapiriik](https://tapiriik.com) (Dropbox z pełnym dostępem i folderem `/Apps/TANQ`
  + Strava) przenosi go do Stravy jako Weight Training — typ z folderu `strength`, nazwa z pierwszej linii `Notes`.
  Strava przekazuje go dalej do WHOOP. Do tego przy każdym treningu „Pobierz plik” do ręcznego wgrania.
* **WHOOP** — regeneracja, HRV, tętno spoczynkowe, sen i obciążenie dnia w profilu, a przy treningu strain i tętno
  z aktywności WHOOP z tego czasu (API v2, zakresy `offline read:recovery read:cycles read:sleep read:workout read:profile`).
  Okienko „WHOOP a trening” w profilu (tylko po połączeniu; `server/src/lib/integracje/analiza.ts`): siła a regeneracja i sen,
  ranek po każdym rodzaju treningu i po ciężkim dniu, sugestia lżejszego tygodnia. Historia WHOOP (120 dni) jest pobierana
  na żądanie i trzymana 5 min w pamięci — nigdy w bazie (regulamin API WHOOP).
  Biegi i inne aktywności z WHOOP są w historii i kalendarzu (`lib/integracje/aktywnosci.ts`); trening TANQ, który wrócił
  przez Stravę do WHOOP, jest rozpoznawany po czasie i nie pokazuje się drugi raz.
  Dochodzą też do liczby treningów i czasu na wykresie tygodniowym w profilu (objętość i serie są tylko z TANQ).
* OAuth: `POST /api/integrations/:provider/start` → ekran zgody → `GET /oauth/:provider/callback` (poza `/api`,
  użytkownika wskazuje jednorazowy `state`, 10 min). Tokeny w bazie zaszyfrowane AES-256-GCM kluczem z `PASSWORD_PEPPER`.
* Sieć: usługa TANQ nie ma dostępu do internetu (zapora + `IPAddressDeny`), więc zapytania idą przez osobną usługę
  **tanq-brama** (`server/src/brama.ts`, gniazdo `/run/tanq-brama/brama.sock`), która przepuszcza tylko HTTPS do
  `www.strava.com`, `api.prod.whoop.com`, `api.dropboxapi.com` i `content.dropboxapi.com`.
* Klucze aplikacji w `/etc/tanq/tanq.env`: `STRAVA_CLIENT_ID/SECRET` (https://www.strava.com/settings/api,
  „Authorization Callback Domain”: domena TANQ) i `WHOOP_CLIENT_ID/SECRET` (https://developer.whoop.com, Redirect URL
  `https://<domena>/oauth/whoop/callback`), `DROPBOX_CLIENT_ID/SECRET` (https://www.dropbox.com/developers/apps, App folder,
  Redirect URI `https://<domena>/oauth/dropbox/callback`), potem `systemctl restart tanq`. Bez kluczy usługa pokazuje się jako niedostępna.

## Plan: znajomi

1. **Znajomi** — obserwowanie, feed treningów znajomych, polubienia/komentarze, publiczny link do treningu.

Inne pomysły: superserie w interfejsie, kg/lbs, import CSV, limit prób logowania (rate limiting), reset hasła e-mailem.
