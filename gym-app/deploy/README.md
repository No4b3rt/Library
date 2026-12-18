# TANQ na serwerze (Mikrus) — wdrożenie i utrzymanie

TANQ działa na tym samym serwerze co MagShift i orbita, pod adresem `https://tanq.magshift.men`, z takim samym
poziomem ochrony (szczegóły i kontrakt: [`docs/bezpieczenstwo.md`](../docs/bezpieczenstwo.md), sekcja 5).
Repozytorium jest publiczne: **w tym folderze nie ma sekretów, UUID tunelu, nazw zdalnych rclone ani kluczy** —
prawdziwe wartości są tylko w `/etc/tanq/` na serwerze.

## Jak to jest poukładane

| Co | Gdzie | Właściciel, prawa |
|---|---|---|
| kod (wydania) | `/opt/tanq/releases/<sha7>` | `root:root`, tylko do odczytu |
| bieżące wydanie | `/opt/tanq/app` → dowiązanie do wydania | `root` |
| baza (PGlite) | `/var/lib/tanq/pglite` | `tanq`, `0700` |
| ustawienia | `/etc/tanq/tanq.env` | `root:tanq`, `0640` |
| gałąź wdrożeniowa | `/etc/tanq/wdrozenie.conf` | `root`, `0644` |
| ustawienia kopii | `/etc/tanq/kopie.conf`, `/etc/tanq/kopie-odbiorca.age` | `root`, `0600` / `0644` |
| kopie, stan wdrożeń | `/var/lib/tanq-kopie/{codzienne,przed-wdrozeniem,ostatni,zly-commit}` | `root`, `0700` |
| budowa | `/var/lib/tanq-build/{src,prod,.npm}` | `tanq-build`, `0700` |
| gniazdo admina | `/run/tanq/admin.sock` | `tanq`, `0600` (katalog `0700`) |
| logi | `/var/log/tanq-{wdrozenia,budowa,kopie,przywracanie}.log` | `root:adm`, `0640`, logrotate co miesiąc |

TANQ słucha tylko na `127.0.0.1:8093`; z internetu ruch przychodzi wyłącznie przez tunel Cloudflare. W ufw nic nie
jest otwierane. Użytkownicy systemowi `tanq` (aplikacja) i `tanq-build` (budowa) nie mają powłoki.

## Pliki w tym folderze

| Plik | Na serwerze | Co robi |
|---|---|---|
| `instaluj.sh` | (uruchamiany z klonu) | instalator: użytkownicy, katalogi z prawami, `/etc/tanq/tanq.env` z nowym `PASSWORD_PEPPER`, skrypty, jednostki systemd, logrotate, zapora, pierwsze wdrożenie, timery i kontrole końcowe. Można uruchamiać wielokrotnie. |
| `tanq.service` | `/etc/systemd/system/` | usługa TANQ z pełnym utwardzeniem systemd (jak MagShift + `ProtectProc=invisible`, puste uprawnienia, `UMask=0077`, ruch IP tylko po loopback, brak dostępu do danych MagShift/orbity/cloudflared/kopii), `OOMScoreAdjust=500` (bez limitu pamięci — PGlite przy starcie chwilowo potrzebuje do ~1 GB). Wymaga `tanq-zapora`. |
| `tanq-zapora` + `.service` | `/usr/local/sbin/`, `/etc/systemd/system/` | łańcuch iptables/ip6tables `TANQ`: z portem 8093 łączy się tylko root (cloudflared); `tanq` nie wychodzi poza serwer i nie otwiera nowych połączeń TCP na loopback; `tanq-build` ma internet, ale nie łączy się z portami 80, 8081, 8090–8093. `tanq-brama` wysyła tylko DNS (53) i HTTPS (443). Po założeniu sam się sprawdza; gdy kontrola nie przejdzie — zdejmuje reguły. Nie rusza łańcucha `ORBITA`. |
| `tanq-brama.service` | `/etc/systemd/system/` | brama do Stravy i WHOOP (`server/dist/brama.js`, użytkownik `tanq-brama` bez dostępu do bazy i `/etc/tanq`): TANQ łączy się z nią przez gniazdo `/run/tanq-brama/brama.sock` (grupa `tanq-brama`), brama przepuszcza tylko HTTPS do `www.strava.com`, `api.prod.whoop.com`, `api.dropboxapi.com` i `content.dropboxapi.com`. Restartowana razem z TANQ przy wdrożeniu. |
| `tanq-aktualizuj` + `.service` + `.timer` | j.w. | co 2 min: nowy commit na gałęzi z `wdrozenie.conf` → (jeśli zmienia `gym-app/server`, `gym-app/web` albo `gym-app/package*.json`) budowa i testy w piaskownicy `systemd-run` jako `tanq-build` (CPU 60%, RAM ≤ 900 MB, bez dostępu do danych) → wydanie → zaszyfrowana kopia bazy → przełączenie → restart → kontrola `/api/health` (wersja). Gdy nie wstanie: powrót do poprzedniego wydania (i bazy sprzed wdrożenia, jeśli zmieniły się migracje), zapamiętanie złego commita. |
| `tanq-kopia` + `.service` + `.timer` | j.w. | codziennie 3:35: zrzut przez gniazdo admina → sprawdzenie (`kopia-sprawdz.js`) → szyfrowanie `age` kluczem publicznym właściciela → Dysk Google (rclone, 30 dni) → lokalnie 7 ostatnich. |
| `tanq-przywroc` | `/usr/local/sbin/` | odtworzenie bazy z kopii (zaszyfrowanej lub jawnej), z powrotem do poprzedniej bazy, gdy TANQ nie wstanie. |
| `tanq-admin` | `/usr/local/sbin/` | zaproszenia, reset hasła, wylogowanie, usunięcie konta, stan — przez gniazdo unix. |
| `tanq-tunel` | `/usr/local/sbin/` | dopisuje `tanq.magshift.men → http://127.0.0.1:8093` do tunelu Cloudflare (sprawdza przed i po restarcie, przy błędzie wraca), `--usun` zdejmuje. |
| `tanq-logrotate` | `/etc/logrotate.d/tanq` | rotacja `/var/log/tanq-*.log` (co miesiąc, 6 sztuk). |
| `tanq.env.example`, `kopie.conf.example`, `wdrozenie.conf.example` | wzory plików z `/etc/tanq/` | tylko nazwy kluczy i przykładowe wartości. |

Wszystkie operacje na bazie (kopia, wdrożenie, przywracanie) biorą jedną blokadę `/run/tanq-operacje.lock`
(plik `0600`, tylko root).
Skrypty z `/usr/local/sbin` to **kopie** — push na GitHub ich nie zmienia; po zmianie czegoś w `gym-app/deploy/`
trzeba ponownie uruchomić `instaluj.sh` (wdrożenie zapisze o tym uwagę w logu). Ponowne uruchomienie restartuje
TANQ tylko wtedy, gdy zmieniła się zapora (`tanq-zapora` albo `tanq-zapora.service`).

## Instalacja (kolejność)

1. **Instalator** (jako root, z klonu repozytorium):
   ```bash
   git clone https://github.com/No4b3rt/Library.git /root/tanq-repo
   bash /root/tanq-repo/gym-app/deploy/instaluj.sh
   ```
   Pierwsza budowa trwa kilka minut. Na końcu instalator wypisuje kontrole (wszystkie muszą być `ok`) i wynik
   `systemd-analyze security tanq` (≤ 3,5).
   **Od razu skopiuj offline `PASSWORD_PEPPER`** (`sudo grep PASSWORD_PEPPER /etc/tanq/tanq.env`, np. do menedżera
   haseł). Nie ma go w kopiach bazy; bez niego po odtworzeniu na nowym serwerze nikt się nie zaloguje. Instalator
   przypomina o tym przy każdym uruchomieniu, dopóki nie usuniesz `/etc/tanq/.pieprz-nieprzepisany`.
2. **Kopie**: klucz publiczny age właściciela (linia `age1…`) do `/etc/tanq/kopie-odbiorca.age` (`0644`) i
   `/etc/tanq/kopie.conf` (`0600`) według `kopie.conf.example` (`KOPIE_CEL=<zdalny rclone>:TANQ-kopie`).
   Sprawdzenie: `systemctl start tanq-kopia && tail -n 3 /var/log/tanq-kopie.log`.
   Bez tego kolejne wdrożenia czekają (nie wdrażamy bez kopii bazy).
3. **Tunel**: `tanq-tunel`. Jeśli na serwerze nie ma `/root/.cloudflared/cert.pem`, rekord DNS dodaj w panelu
   Cloudflare (CNAME `tanq` → `<id tunelu>.cfargotunnel.com`, proxy włączone).
4. **Pierwsze konto**: `tanq-admin konto jan 'Jan'` → wypisuje login i wygenerowane hasło (pokazywane tylko raz).
   Zamiast tego można dać link: `tanq-admin zaproszenie 'dla mnie'` (konto zakłada się samemu).

## Codzienna obsługa

```bash
systemctl status tanq                     # czy działa
journalctl -u tanq -n 100 --no-pager      # logi aplikacji
tail -n 30 /var/log/tanq-wdrozenia.log    # wdrożenia (OK / BŁĄD / pomijam …)
tail -n 80 /var/log/tanq-budowa.log       # wyjście npm/vite/testów z ostatniej budowy
tail -n 10 /var/log/tanq-kopie.log        # kopie
tanq-admin stan                           # konta, sesje, rozmiar bazy, wersja
tanq-admin konto kasia 'Kasia'           # nowe konto: login + wygenerowane hasło (login: a–z 0–9 . _ - albo e-mail)
tanq-admin nowe-haslo kasia              # nowe wygenerowane hasło, zdjęcie blokady, wylogowanie wszędzie
tanq-admin imie kasia 'Kasia'            # zmiana wyświetlanego imienia
tanq-admin rutyna kasia /root/r.json     # nowa rutyna z pliku JSON (ćwiczenia z biblioteki po slugu)
tanq-admin trening kasia /root/t.json    # zakończony trening z przeszłości (np. przeniesiony z Hevy)
tanq-admin zaproszenie 'dla Kasi'         # link z zaproszeniem (72 h)
tanq-admin reset-hasla kasia             # link do ustawienia nowego hasła (30 min)
tanq-admin wyloguj kasia                 # wylogowanie ze wszystkich urządzeń
tanq-admin usun-konto kasia              # usunięcie konta (trzeba przepisać login)
tanq-aktualizuj --sprawdz                 # co by zostało wdrożone (nic nie zmienia)
tanq-aktualizuj --ponow                   # ponów commit oznaczony jako zły
systemctl list-timers 'tanq-*'            # kiedy następne sprawdzenie / kopia
```

Zły commit (nie zbudował się, testy nie przeszły albo aplikacja nie wstała) jest zapisany w
`/var/lib/tanq-kopie/zly-commit` i pomijany, aż pojawi się nowszy commit albo `tanq-aktualizuj --ponow`.
Gdy brakuje pamięci (< 900 MB wolne) lub miejsca (< 1,5 GB), budowa czeka na kolejną próbę (bez oznaczania).

## Odtwarzanie bazy z kopii

1. Pobierz kopię (z `/var/lib/tanq-kopie/codzienne/`, `/var/lib/tanq-kopie/przed-wdrozeniem/` albo z Dysku:
   `rclone copy <zdalny>:TANQ-kopie/tanq-RRRR-MM-DD.tar.gz.age /root/`).
2. Wgraj na chwilę klucz prywatny age (np. `/root/klucz-age.txt`, `chmod 600`) i uruchom:
   ```bash
   tanq-przywroc /root/tanq-RRRR-MM-DD.tar.gz.age --klucz /root/klucz-age.txt
   shred -u /root/klucz-age.txt
   ```
   (Można też odszyfrować kopię u siebie — `age -d -i klucz.txt plik.tar.gz.age > tanq.tgz` — wgrać `tanq.tgz`
   i uruchomić `tanq-przywroc /root/tanq.tgz`.)
3. Skrypt zatrzymuje TANQ, odsuwa obecną bazę do `/var/lib/tanq/pglite.przed-przywroceniem-<czas>`, rozpakowuje
   kopię, uruchamia TANQ i sprawdza `/api/health`; gdy się nie uda — wraca do odsuniętej bazy. Odsunięty katalog
   usuń ręcznie, gdy wszystko działa.
4. Na nowym serwerze w `/etc/tanq/tanq.env` musi być **ten sam `PASSWORD_PEPPER`** co przy robieniu kopii
   (wpisz go z kopii offline przed `tanq-przywroc`).

## Zmiana wersji PGlite

Gdy commit zmienia wersję `@electric-sql/pglite`, automat go nie wdraża (log: „wymaga ręcznego zrzutu i odtworzenia
bazy”), bo nowa wersja może nie odczytać starych danych. Wtedy ręcznie: `systemctl start tanq-kopia` (świeża kopia),
sprawdź w notatkach wydania PGlite, czy format danych się zmienił, i jeśli tak — przenieś dane zgodnie z nimi.
Następnie `tanq-aktualizuj --zmiana-pglite` (zrobi też zaszyfrowaną kopię przed wdrożeniem i w razie błędu wróci).

## Odinstalowanie tunelu / zapory

```bash
tanq-tunel --usun                          # zdejmuje regułę z tunelu (rekord DNS usuń w panelu Cloudflare)
systemctl disable --now tanq-aktualizuj.timer tanq-kopia.timer tanq.service
systemctl disable --now tanq-zapora        # zdejmuje też reguły iptables
```
