#!/bin/bash
# Instalacja TANQ na serwerze (Mikrus, obok MagShift i orbity). Uruchamiać jako root z klonu repozytorium:
#   git clone https://github.com/No4b3rt/Library.git /root/tanq-repo && bash /root/tanq-repo/gym-app/deploy/instaluj.sh
# Można uruchamiać wiele razy (np. po zmianie skryptów w gym-app/deploy): niczego nie nadpisuje w danych ani w
# /etc/tanq/tanq.env, tylko poprawia właścicieli/uprawnienia i podmienia skrypty oraz jednostki systemd.
# Zapora (tanq-zapora) jest restartowana tylko wtedy, gdy zmienił się jej skrypt albo jednostka — a jej restart
# restartuje też TANQ (tanq.service ma Requires=tanq-zapora.service; gdy kontrola zapory nie przejdzie, TANQ stoi).
# Nie dotyka cloudflared (to robi tanq-tunel) ani żadnej usługi MagShift/orbity.
set -Eeuo pipefail
umask 022
KROK='start'
trap 'echo "BŁĄD w kroku: $KROK (linia $LINENO). Nic więcej nie zmieniam." >&2' ERR
krok() { KROK=$1; echo "── $1"; }

[ "$(id -u)" = 0 ] || { echo 'Uruchom jako root.'; exit 1; }
SKAD=$(cd "$(dirname "$0")" && pwd)
SYS=/etc/systemd/system
SBIN=/usr/local/sbin
SKRYPTY=(tanq-zapora tanq-aktualizuj tanq-kopia tanq-przywroc tanq-admin tanq-tunel)
JEDNOSTKI=(tanq.service tanq-brama.service tanq-zapora.service tanq-aktualizuj.service tanq-aktualizuj.timer tanq-kopia.service tanq-kopia.timer)

krok '1/9 wymagane programy i pliki'
for p in /usr/bin/node git age rclone curl iptables ip6tables systemd-run flock runuser openssl ss systemd-analyze logrotate; do
  command -v "$p" >/dev/null || { echo "Brak programu: $p"; exit 1; }
done
for f in "${SKRYPTY[@]}" "${JEDNOSTKI[@]}" tanq-logrotate tanq.env.example wdrozenie.conf.example; do
  [ -f "$SKAD/$f" ] || { echo "Brak pliku $SKAD/$f"; exit 1; }
  if grep -q $'\r' "$SKAD/$f"; then echo "Plik $f ma końce linii CRLF (Windows) — popraw klon (deploy/.gitattributes)."; exit 1; fi
done
for f in "${SKRYPTY[@]}"; do bash -n "$SKAD/$f"; done

krok '2/9 użytkownicy systemowi tanq, tanq-build i tanq-brama (bez powłoki)'
id tanq >/dev/null 2>&1 || useradd --system --user-group --no-create-home --home-dir /nonexistent --shell /usr/sbin/nologin tanq
id tanq-build >/dev/null 2>&1 || useradd --system --user-group --no-create-home --home-dir /var/lib/tanq-build --shell /usr/sbin/nologin tanq-build
# brama do Stravy/WHOOP: osobny użytkownik bez dostępu do danych; TANQ dostaje się do jej gniazda przez grupę tanq-brama
id tanq-brama >/dev/null 2>&1 || useradd --system --user-group --no-create-home --home-dir /nonexistent --shell /usr/sbin/nologin tanq-brama

krok '3/9 katalogi (właściciele i uprawnienia)'
install -d -m 755 -o root -g root /opt/tanq /opt/tanq/releases
install -d -m 700 -o tanq -g tanq /var/lib/tanq
install -d -m 700 -o tanq-build -g tanq-build /var/lib/tanq-build
install -d -m 700 -o root -g root /var/lib/tanq-kopie /var/lib/tanq-kopie/codzienne /var/lib/tanq-kopie/przed-wdrozeniem
install -d -m 750 -o root -g tanq /etc/tanq
# dane: wszystko należy do tanq i nikt inny nie zagląda
chown -R tanq:tanq /var/lib/tanq; chmod 700 /var/lib/tanq
[ ! -d /var/lib/tanq/pglite ] || chmod 700 /var/lib/tanq/pglite

krok '4/9 ustawienia /etc/tanq'
if [ ! -f /etc/tanq/tanq.env ]; then
  PIEPRZ=$(openssl rand -hex 32)
  [[ $PIEPRZ =~ ^[0-9a-f]{64}$ ]] || { echo 'openssl nie wygenerował pieprzu.'; exit 1; }
  # tylko wbudowane polecenia powłoki: pieprz nie pojawia się w liście procesów (ps)
  ( umask 027
    while IFS= read -r w || [ -n "$w" ]; do
      case $w in PASSWORD_PEPPER=*) printf 'PASSWORD_PEPPER=%s\n' "$PIEPRZ" ;; *) printf '%s\n' "$w" ;; esac
    done < "$SKAD/tanq.env.example" > /etc/tanq/tanq.env.nowy )
  unset PIEPRZ
  chown root:tanq /etc/tanq/tanq.env.nowy; chmod 640 /etc/tanq/tanq.env.nowy
  mv /etc/tanq/tanq.env.nowy /etc/tanq/tanq.env
  # znacznik: ostrzeżenie o pieprzu wraca przy każdym uruchomieniu, dopóki właściciel go nie usunie (także gdy
  # ta instalacja przerwie się w dalszym kroku)
  install -m 600 -o root -g root /dev/null /etc/tanq/.pieprz-nieprzepisany
else
  grep -Eq '^PASSWORD_PEPPER=[0-9a-f]{64}$' /etc/tanq/tanq.env \
    || { echo 'W /etc/tanq/tanq.env brak poprawnego PASSWORD_PEPPER (64 znaki hex). Nie generuję nowego (unieważniłby hasła) — popraw ręcznie.'; exit 1; }
fi
chown root:tanq /etc/tanq/tanq.env; chmod 640 /etc/tanq/tanq.env
# brama (Strava/WHOOP): dopisuje adres gniazda do istniejących ustawień, nic innego nie zmienia
grep -q '^BRAMA_SOCKET=' /etc/tanq/tanq.env || printf '\n# gniazdo tanq-brama (Strava, WHOOP)\nBRAMA_SOCKET=/run/tanq-brama/brama.sock\n' >> /etc/tanq/tanq.env
[ -f /etc/tanq/wdrozenie.conf ] || install -m 644 -o root -g root "$SKAD/wdrozenie.conf.example" /etc/tanq/wdrozenie.conf
[ ! -f /etc/tanq/kopie.conf ] || { chown root:root /etc/tanq/kopie.conf; chmod 600 /etc/tanq/kopie.conf; }
[ ! -f /etc/tanq/kopie-odbiorca.age ] || { chown root:root /etc/tanq/kopie-odbiorca.age; chmod 644 /etc/tanq/kopie-odbiorca.age; }
ostrzez_pieprz() {
  [ -f /etc/tanq/.pieprz-nieprzepisany ] || return 0
  echo 'WAŻNE: wygenerowano nowy PASSWORD_PEPPER w /etc/tanq/tanq.env (wartości nie wypisuję).'
  echo '       Skopiuj go OFFLINE (np. do menedżera haseł): sudo grep PASSWORD_PEPPER /etc/tanq/tanq.env'
  echo '       Tego sekretu NIE ma w kopiach bazy — bez niego po odtworzeniu nikt się nie zaloguje.'
  echo '       Gdy już go przepiszesz: sudo rm /etc/tanq/.pieprz-nieprzepisany (wtedy to ostrzeżenie zniknie).'
}
ostrzez_pieprz

krok '5/9 skrypty, jednostki systemd, logrotate, logi'
# czy zmienia się zapora (przed podmianą plików): tylko wtedy restart w kroku 6, bo restartuje on też TANQ
ZAPORA_ZMIENIONA=0
cmp -s "$SKAD/tanq-zapora" "$SBIN/tanq-zapora" && cmp -s "$SKAD/tanq-zapora.service" "$SYS/tanq-zapora.service" || ZAPORA_ZMIENIONA=1
for f in "${SKRYPTY[@]}"; do install -m 755 -o root -g root "$SKAD/$f" "$SBIN/$f"; done
for f in "${JEDNOSTKI[@]}"; do install -m 644 -o root -g root "$SKAD/$f" "$SYS/$f"; done
install -m 644 -o root -g root "$SKAD/tanq-logrotate" /etc/logrotate.d/tanq
for l in tanq-wdrozenia tanq-budowa tanq-kopie tanq-przywracanie; do
  [ -f "/var/log/$l.log" ] || install -m 640 -o root -g adm /dev/null "/var/log/$l.log"
  chown root:adm "/var/log/$l.log"; chmod 640 "/var/log/$l.log"
done
systemctl daemon-reload

krok '6/9 zapora (tanq-zapora)'
systemctl enable -q tanq-zapora.service
if ! systemctl is-active -q tanq-zapora.service; then
  systemctl start tanq-zapora.service
elif [ $ZAPORA_ZMIENIONA = 1 ]; then
  echo 'Zapora się zmieniła — restart zapory (restartuje też TANQ).'
  systemctl restart tanq-zapora.service
  # restart zapory zatrzymał TANQ na czas kontroli — wraca, jeśli było już wdrożone
  [ ! -L /opt/tanq/app ] || systemctl start tanq.service
else
  echo 'Zapora bez zmian i działa — bez restartu (TANQ działa dalej).'
fi

krok '7/9 pierwsze wdrożenie (tanq-aktualizuj; budowa może potrwać kilka minut)'
"$SBIN/tanq-aktualizuj"
[ -L /opt/tanq/app ] && [ -f /opt/tanq/app/server/dist/index.js ] \
  || { echo 'Nie ma wdrożonej wersji — zobacz /var/log/tanq-wdrozenia.log i /var/log/tanq-budowa.log (np. za mało pamięci: spróbuj ponownie).'; exit 1; }

krok '8/9 usługa i timery'
systemctl enable -q tanq-brama.service
systemctl restart tanq-brama.service
systemctl enable -q tanq.service
# tanq dostaje grupę tanq-brama (SupplementaryGroups) dopiero po restarcie
systemctl restart tanq
systemctl enable -q --now tanq-aktualizuj.timer tanq-kopia.timer

krok '9/9 kontrola'
ZLE=0
musi_odmowic() { # opis użytkownik polecenie…
  local opis=$1 u=$2; shift 2
  if ! id "$u" >/dev/null 2>&1; then echo "  (pomijam: brak użytkownika $u) $opis"; return 0; fi
  if runuser -u "$u" -- "$@" 2>/dev/null; then echo "  BŁĄD: $opis"; ZLE=1; else echo "  ok: $opis"; fi
}
musi_odmowic 'tanq nie czyta bazy MagShift' tanq test -r /var/lib/magshift/zamiany.db
musi_odmowic 'tanq nie czyta ustawień MagShift' tanq test -r /etc/magshift/magshift.env
musi_odmowic 'tanq nie czyta danych orbity' tanq test -r /var/lib/orbita
musi_odmowic 'MagShift nie czyta ustawień TANQ' magshift test -r /etc/tanq/tanq.env
musi_odmowic 'MagShift nie czyta bazy TANQ' magshift test -r /var/lib/tanq/pglite
musi_odmowic 'tanq-build nie czyta ustawień TANQ' tanq-build test -r /etc/tanq/tanq.env
musi_odmowic 'tanq-build nie czyta bazy TANQ' tanq-build test -r /var/lib/tanq/pglite
musi_odmowic 'tanq nie czyta kopii' tanq test -r /var/lib/tanq-kopie
musi_odmowic 'tanq nie zmienia swojego kodu' tanq test -w /opt/tanq/app/server/dist/index.js
musi_odmowic 'tanq-brama nie czyta ustawień TANQ' tanq-brama test -r /etc/tanq/tanq.env
musi_odmowic 'tanq-brama nie czyta bazy TANQ' tanq-brama test -r /var/lib/tanq/pglite
musi_odmowic 'MagShift nie łączy się z bramą TANQ' magshift test -w /run/tanq-brama/brama.sock
if systemctl is-active -q tanq-brama && [ -S /run/tanq-brama/brama.sock ]; then echo '  ok: tanq-brama działa (gniazdo /run/tanq-brama/brama.sock)'
else echo '  BŁĄD: tanq-brama nie działa (journalctl -u tanq-brama)'; ZLE=1; fi

# po restarcie w kroku 8 TANQ (PGlite) wstaje kilka sekund — czekamy do minuty
for _ in $(seq 1 60); do curl -fsS -m 2 -o /dev/null http://127.0.0.1:8093/api/health 2>/dev/null && break; sleep 1; done
NASLUCH=$(ss -Hltn 'sport = :8093' | awk '{print $4}' | sort -u || true)
if [ "$NASLUCH" = '127.0.0.1:8093' ]; then echo '  ok: port 8093 tylko na 127.0.0.1'; else echo "  BŁĄD: port 8093 nasłuchuje na: ${NASLUCH:-nic}"; ZLE=1; fi
ZDR=$(curl -fsS -m 5 http://127.0.0.1:8093/api/health 2>/dev/null) || ZDR=''
if [[ $ZDR == *'"ok":true'* ]]; then echo "  ok: /api/health → $ZDR"; else echo '  BŁĄD: /api/health nie odpowiada'; ZLE=1; fi
WYN=$(systemd-analyze security tanq.service --no-pager 2>/dev/null | sed -n 's/.*Overall exposure level for [^:]*: *\([0-9.]*\).*/\1/p' | tail -n1 || true)
if [ -n "$WYN" ] && awk -v w="$WYN" 'BEGIN { exit !(w <= 3.5) }'; then echo "  ok: systemd-analyze security tanq: $WYN (≤ 3,5)"
else echo "  BŁĄD: systemd-analyze security tanq: ${WYN:-?} (powinno być ≤ 3,5)"; ZLE=1; fi

echo
ostrzez_pieprz
[ -f /etc/tanq/kopie.conf ] || echo 'Dalej: /etc/tanq/kopie.conf (wzór: deploy/kopie.conf.example) i klucz publiczny age w /etc/tanq/kopie-odbiorca.age — bez nich nie ma kopii ani kolejnych wdrożeń.'
echo 'Potem: tanq-tunel (adres https://tanq.magshift.men), a na koniec: tanq-admin zaproszenie'
if [ $ZLE = 0 ]; then echo 'Instalacja TANQ zakończona, kontrole przeszły.'; else echo 'Instalacja zakończona, ale NIE wszystkie kontrole przeszły (wyżej BŁĄD).'; exit 1; fi
