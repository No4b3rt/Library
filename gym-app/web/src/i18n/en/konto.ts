/** Słownik PL → EN (klucz: dokładny polski tekst z t('…'); liczba mnoga: 'jedno|kilka|wiele' → 'one|many'). */
export const slownik: Record<string, string> = {
  // lib/api.ts
  'Brak połączenia z serwerem': 'No connection to the server',
  'Błąd {n}': 'Error {n}',
  'Za dużo prób.': 'Too many attempts.',
  'Spróbuj ponownie za {czas}.': 'Try again in {czas}.',
  'Spróbuj ponownie za chwilę.': 'Try again in a moment.',
  'Nie udało się utworzyć klucza urządzenia.': 'Could not create the device key.',

  // lib/urzadzenie.ts (tłumaczy api.ts przez t(e.message))
  'Ta przeglądarka nie obsługuje bezpiecznego logowania (wymagane HTTPS i aktualna przeglądarka).':
    "This browser doesn't support secure sign-in (HTTPS and an up-to-date browser are required).",

  // lib/sesja.ts
  'Hasło musi mieć co najmniej 10 znaków.': 'Password must be at least 10 characters.',
  'Hasło może mieć najwyżej 200 znaków.': 'Password can be at most 200 characters.',
  'Hasło nie może być takie samo jak początek adresu e-mail.': "Password can't be the same as the first part of your e-mail address.",
  'Minimum 10 znaków. Najłatwiej zapamiętać kilka słów, np. „ciężar-ławka-poniedziałek”.':
    'At least 10 characters. A few words are easiest to remember, e.g. “barbell-bench-monday”.',

  // pages/Login.tsx
  'Hasła nie są takie same.': "Passwords don't match.",
  'Zaloguj się': 'Sign in',
  'Załóż konto': 'Create account',
  'Ustaw hasło i zaloguj': 'Set password and sign in',
  'Dziennik treningowy: zapisuj serie, buduj rutyny, bij rekordy.': 'Workout log: track your sets, build routines, beat your records.',
  'Ustaw nowe hasło': 'Set a new password',
  'Link jest jednorazowy i ważny 30 minut. Po zmianie hasła wszystkie inne urządzenia zostaną wylogowane.':
    'This link works once and is valid for 30 minutes. After you change your password, all other devices will be signed out.',
  Logowanie: 'Sign in',
  Rejestracja: 'Sign up',
  'Masz zaproszenie do TANQ — załóż konto, żeby zacząć.': "You've been invited to TANQ — create an account to get started.",
  'Imię lub pseudonim': 'Name or nickname',
  'Login lub e-mail': 'Login or e-mail',
  'E-mail': 'E-mail',
  'Nowe hasło': 'New password',
  Hasło: 'Password',
  'Powtórz nowe hasło': 'Repeat new password',
  'Spróbuj ponownie za {czas}': 'Try again in {czas}',
  'Chwileczkę…': 'One moment…',
  'Anuluj — pamiętam hasło': 'Cancel — I remember my password',
  'Anuluj — mam już konto': 'Cancel — I already have an account',
  'Konta w TANQ zakłada administrator — poproś go o login i hasło.': 'TANQ accounts are created by the administrator — ask them for a login and password.',

  // App.tsx
  Trening: 'Workout',
  Historia: 'History',
  Ćwiczenia: 'Exercises',
  Profil: 'Profile',
  'Edycja: ': 'Editing: ',
  Wróć: 'Back',
  'Ładowanie…': 'Loading…',
  'Spróbuj ponownie': 'Try again',

  // pages/Profile.tsx — statystyki
  Treningi: 'Workouts',
  Czas: 'Duration',
  Objętość: 'Volume',
  Serie: 'Sets',
  'Ładowanie statystyk…': 'Loading stats…',
  'Łączny czas': 'Total time',
  'Seria:': 'Streak:',
  'tydzień|tygodnie|tygodni': 'week|weeks',
  'z rzędu z co najmniej jednym treningiem': 'in a row with at least one workout',
  'Ostatnie 12 tygodni': 'Last 12 weeks',
  'Tydzień od {data}': 'Week of {data}',
  'Partie mięśniowe': 'Muscle groups',
  'Serie robocze w ostatnich 30 dniach (wg głównej partii ćwiczenia)': "Working sets in the last 30 days (by the exercise's primary muscle)",
  'Brak danych': 'No data',
  'Poprzedni miesiąc': 'Previous month',
  'Następny miesiąc': 'Next month',
  'trening|treningi|treningów': 'workout|workouts',
  Pn: 'Mo',
  Wt: 'Tu',
  Śr: 'We',
  Cz: 'Th',
  Pt: 'Fr',
  So: 'Sa',
  Nd: 'Su',
  '{n} – trening': '{n} – workout',

  // pages/Profile.tsx — plan
  Siła: 'Strength',
  'Budowa mięśni': 'Muscle building',
  'Redukcja i kondycja': 'Fat loss & conditioning',
  'Ogólna sprawność': 'General fitness',
  Siłownia: 'Gym',
  'Dom: hantle': 'Home: dumbbells',
  'Dom: bez sprzętu': 'Home: no equipment',
  'Twój plan': 'Your plan',
  'dzień|dni|dni': 'day|days',
  'w tygodniu': 'a week',
  'Odpowiedz na kilka pytań, a ułożę rutyny dopasowane do Twojego celu, czasu i sprzętu.':
    "Answer a few questions and I'll build routines that fit your goal, time and equipment.",
  'Dopasuj plan ponownie': 'Rebuild my plan',
  'Ułóż plan': 'Build my plan',

  // pages/Profile.tsx — ustawienia, język
  'Zapisano ustawienia': 'Settings saved',
  Ustawienia: 'Settings',
  'Nazwa wyświetlana': 'Display name',
  'Domyślny czas przerwy': 'Default rest time',
  Wyłączony: 'Off',
  'Zapisz ustawienia': 'Save settings',
  Język: 'Language',

  // pages/Profile.tsx — bezpieczeństwo
  'Nieznane urządzenie': 'Unknown device',
  '{n} {proby} logowania': '{n} {proby}',
  'nieudana próba|nieudane próby|nieudanych prób': 'failed sign-in attempt|failed sign-in attempts',
  'na Twoje konto od ostatniego razu.': 'on your account since you last checked.',
  'Logowanie z nowego urządzenia:': 'Sign-in from a new device:',
  'Jeśli to nie Ty — zmień hasło i wyloguj inne urządzenia w sekcji Bezpieczeństwo poniżej.':
    "If this wasn't you, change your password and sign out other devices in the Security section below.",
  'Rozumiem — schowaj': 'Got it — hide',
  'Hasło zmienione. Wylogowano inne urządzenia ({n}).': 'Password changed. Other devices signed out ({n}).',
  'Hasło zmienione': 'Password changed',
  'Wylogowano {n} {urzadzenia}': 'Signed out {n} {urzadzenia}',
  'urządzenie|urządzenia|urządzeń': 'device|devices',
  'Nie było innych zalogowanych urządzeń': 'No other devices were signed in',
  'Urządzenie wylogowane': 'Device signed out',
  'Nowe hasło musi być inne niż obecne.': 'New password must be different from the current one.',
  Bezpieczeństwo: 'Security',
  'Zmień hasło': 'Change password',
  'Obecne hasło': 'Current password',
  'Po zmianie inne urządzenia zostaną wylogowane.': 'Other devices will be signed out after the change.',
  'Zmieniam…': 'Changing…',
  'Zalogowane urządzenia': 'Signed-in devices',
  'To urządzenie': 'This device',
  'Ostatnio: {kiedy}': 'Last active: {kiedy}',
  'zalogowano {kiedy}': 'signed in {kiedy}',
  Wyloguj: 'Sign out',
  'Wyloguj inne urządzenia': 'Sign out other devices',
  'Usuń konto': 'Delete account',
  'Wylogować inne urządzenia?': 'Sign out other devices?',
  'Wszystkie inne telefony i komputery zostaną wylogowane z Twojego konta. To urządzenie zostaje zalogowane.':
    'All other phones and computers will be signed out of your account. This device stays signed in.',
  'Wyloguj inne': 'Sign out others',
  'Usunąć konto?': 'Delete account?',
  'Konto i': 'Your account and',
  'wszystkie dane': 'all data',
  '— treningi, rutyny, własne ćwiczenia i rekordy — zostaną usunięte na zawsze. Tej operacji nie można cofnąć.':
    "— workouts, routines, custom exercises and records — will be deleted forever. This can't be undone.",
  'Wpisz hasło, żeby potwierdzić': 'Enter your password to confirm',
  'Usuwanie…': 'Deleting…',
  'Usuń konto na zawsze': 'Delete account forever',
  Anuluj: 'Cancel',
  'Wylogowywanie…': 'Signing out…',
  'Wyloguj się': 'Sign out',
  'TANQ · wersja {v}': 'TANQ · version {v}',
  'Wylogować się?': 'Sign out?',
  'Masz niezakończony trening. Po wylogowaniu zniknie z tego urządzenia — zakończ go najpierw, jeśli chcesz go zapisać.':
    'You have an unfinished workout. Signing out removes it from this device — finish it first if you want to keep it.',
  'Wyloguj i usuń trening': 'Sign out and discard workout',

  // serwer: routes/auth.ts, routes/me.ts
  'Nieprawidłowy login lub hasło': 'Incorrect login or password',
  'Nie można utworzyć konta z tymi danymi': "Can't create an account with these details",
  'Zaproszenie jest nieważne albo wygasło': 'The invitation is invalid or has expired',
  'Link do zmiany hasła jest nieważny albo wygasł': 'The password reset link is invalid or has expired',
  'Nieprawidłowy klucz urządzenia — odśwież stronę i spróbuj ponownie': 'Invalid device key — refresh the page and try again',
  'Konto można założyć tylko z linku z zaproszeniem': 'An account can only be created from an invitation link',
  'Nie zalogowano': 'Not signed in',
  'Obecne hasło jest nieprawidłowe': 'Current password is incorrect',
  'Nie znaleziono sesji': 'Session not found',
  'Nieprawidłowe hasło': 'Incorrect password',

  // serwer: lib/auth.ts
  'Hasło musi mieć co najmniej 10 znaków': 'Password must be at least 10 characters',
  'Hasło może mieć najwyżej 200 znaków': 'Password can be at most 200 characters',
  'To hasło jest zbyt popularne — wybierz inne': 'This password is too common — choose another one',
  'Hasło nie może być takie samo jak początek adresu e-mail': "Password can't be the same as the first part of your e-mail address",
  'Serwer jest chwilowo zajęty — spróbuj za chwilę': 'The server is busy — try again in a moment',
  'Chwilę — poprzednia próba jeszcze trwa': 'Hold on — the previous attempt is still in progress',

  // serwer: app.ts (ogólne)
  'Nieprawidłowe żądanie': 'Invalid request',
  'Brak dostępu': 'Access denied',
  'Nie znaleziono': 'Not found',
  'Niedozwolona metoda': 'Method not allowed',
  'Nieobsługiwany format': 'Unsupported format',
  'Za długo trwało wysyłanie żądania': 'The request took too long to send',
  'Brak długości żądania': 'Missing request length',
  'Za duże żądanie': 'Request too large',
  'Za długi adres': 'Address too long',
  'Nieobsługiwany typ danych': 'Unsupported data type',
  'Za dużo żądań — spróbuj za chwilę': 'Too many requests — try again in a moment',
  'Za duże nagłówki żądania': 'Request headers too large',
  'Żądanie spoza aplikacji TANQ': 'Request from outside the TANQ app',
  'Błąd serwera': 'Server error',
  'Za dużo zapisów w krótkim czasie — spróbuj za jakiś czas': 'Too many saves in a short time — try again later',
};

/** komunikat walidacji z serwera (lib/http.ts parse()): "<pole>: <komunikat>" */
const pole = (pl: string, en: string): [RegExp, string] => [new RegExp(`^([\\w.]+): ${pl}$`), `$1: ${en}`];

/** Wzory dla tekstów ze zmienną częścią (np. komunikaty serwera): [wyrażenie, zamiana z $1…]. */
export const wzory: [RegExp, string][] = [
  // serwer: blokady (routes/auth.ts, routes/me.ts)
  [/^Za dużo nieudanych prób\. Spróbuj za (\d+) min\.$/, 'Too many failed attempts. Try again in $1 min.'],
  [/^Logowanie chwilowo wstrzymane\. Spróbuj za (\d+) min\.$/, 'Sign-in is temporarily paused. Try again in $1 min.'],

  // serwer: walidacja zod (routes/auth.ts, routes/me.ts)
  pole('podaj login lub e-mail', 'enter your login or e-mail'),
  pole('podaj hasło', 'enter your password'),
  pole('podaj obecne hasło', 'enter your current password'),
  pole('podaj imię', 'enter your name'),
  pole('hasło może mieć najwyżej 200 znaków', 'password can be at most 200 characters'),
  pole('nieprawidłowy adres e-mail', 'invalid e-mail address'),
  pole('zły identyfikator', 'invalid identifier'),

  // serwer: opis urządzenia "<system>, <przeglądarka>" (lib/auth.ts opisUrzadzenia) — lista sesji i powiadomienia w profilu
  [/^nieznany system, przeglądarka$/, 'unknown system, browser'],
  [/^nieznany system, (.+)$/, 'unknown system, $1'],
  [/^(iPhone\/iPad|Android|Windows|Mac|Linux), przeglądarka$/, '$1, browser'],
  [/^(iPhone\/iPad|Android|Windows|Mac|Linux), (Samsung Internet|Edge|Firefox|Opera|Chrome|Safari)$/, '$1, $2'],
];
