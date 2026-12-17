# Przesuń pomarańcz TANQ z dala od Stravy

**Rekomendacja w jednym zdaniu: TANQ zostaje przy ciemnym motywie i pomarańczu, ale akcent zmienia się z #e76624 na jaśniejszy, bardziej bursztynowy #f98924 („TANQ Amber”), a wszystkie statusy dostają własne, wyraźnie inne kolory i zawsze ikonę lub literę.** Obecny pomarańcz jest niemal kopią koloru Stravy #FC4C02. Różnica odcienia wynosi zaledwie 6,8° w OKLCH, a dla osoby z deuteranopią oba kolory są praktycznie identyczne (ΔE 0,012). Po zmianie dystans rośnie 2,2 raza (ΔE 0,051 → 0,113), a obok przycisku „Connect with Strava” oba pomarańcze dają się odróżnić także dla daltonistów. Ciemny tekst na przycisku zyskuje kontrast 7,30:1 zamiast 5,35:1. Pomarańcz to dobry wybór dla TANQ z trzech powodów. Wśród aplikacji do logowania siłowni nikt go nie używa: Hevy i JEFIT są niebieskie, Fitbod czerwono-różowy, a Strong ciemnomorski. Pomarańcz kojarzy się z wysiłkiem i ciepłem. Ten sam kolor oznacza też pracujący mięsień w animacjach ćwiczeń Hevy, więc marka i podświetlenie mięśni mogą być jednym kolorem. Badania nie dają podstaw do twierdzenia, że jakikolwiek kolor interfejsu zwiększa siłę, dlatego resztę palety dobrałem pod czytelność między seriami i pod dostępność. Przy okazji trzeba naprawić trzy obecne błędy: tekst wyciszony #6f7378 nie spełnia normy WCAG, czerwień #eb6263 myli się z akcentem, a biały ptaszek na zielonym przycisku ukończonej serii ma tylko 3,0:1. **Druga w kolejności opcja to pozostawienie #e76624 i użycie białej wersji przycisku Stravy.** Nic nie kosztuje, ale nie usuwa problemu u daltonistów ani na ekranie głównym telefonu.

> Wszystkie kontrasty (WCAG 2.x), odległości kolorów ΔE (OKLab) i symulacje daltonizmu (Machado 2009, pełne nasilenie) w tym raporcie to moje obliczenia, wykonane skryptem w Pythonie na podanych wartościach hex. Wartości ΔE ≈ 0,02 to próg ledwo zauważalnej różnicy. Od ≈ 0,10 drobne elementy rozróżnia się wygodnie. Ten próg to robocze założenie, nie norma.

## Rekomendowana paleta w skrócie

| Rola | Kolor | Hex | Najważniejszy kontrast |
|--|--|--|--|
| Tło aplikacji | grafit | `#0f1012` | tekst główny 16,6:1 |
| Karty / powierzchnie 1–3 | chłodne szarości | `#17181b` / `#1f2125` / `#2a2d32` | — |
| Tekst główny | złamana biel | `#efefef` | 15,4:1 na karcie |
| Tekst drugorzędny | jasny łupek | `#b0b4ba` | 8,5:1 na karcie |
| Tekst wyciszony | średni łupek | `#8e9299` | 5,7:1 na karcie (było 3,7) |
| **Akcent główny (przyciski, aktywne)** | TANQ Amber | **`#f98924`** | 7,3:1 na karcie; ciemny napis na nim 7,3:1 |
| Akcent jako mały tekst | jasny bursztyn | `#fba962` | 9,3:1 na karcie |
| Akcent drugi (info, dane ze Stravy, 2. seria) | błękit | `#56b4e9` | 7,7:1 |
| Seria ukończona | zieleń | `#35c177` | 7,7:1; ciemny ptaszek na niej 7,6:1 |
| Rekord (PR) | złoto | `#ffc53d` | 11,3:1 |
| Ostrzeżenie / rozgrzewka „W” | cytryna | `#f7e04f` | 13,3:1 |
| Błąd / do upadku „F” | różowa czerwień | `#f25f76` | 5,6:1 |
| Drop set „D” | lawenda | `#aa9afc` | 7,4:1 |
| Mięsień główny / pomocniczy (render 3D) | pomarańcz / przygaszony karmel | `#f98924` / `#b88661` | różnica jasności 1,6:1 |

Pełna tabela tokenów CSS z kontrastami jest w załączniku na końcu.

## Siłownia jest niebieska i czerwona, a pomarańcz należy do Stravy

Wśród aplikacji do logowania treningów siłowych przeważają dwie rodziny barw. **Hevy, lider kategorii, ma czarno-białe UI z królewskim błękitem #267FE8** ([Brandfetch – Hevy](https://brandfetch.com/hevyapp.com)). Na diagramach w statystykach Hevy podświetla wytrenowane mięśnie na niebiesko, w kolorze marki ([Hevy – muscle group chart](https://www.hevyapp.com/features/muscle-group-workout-chart/)). Zrzut ekranu animacji „How-to” dostarczony przez właściciela TANQ pokazuje jednak co innego: **w animacjach ćwiczeń Hevy pracujące mięśnie świecą na pomarańczowo** (jasne partie ok. #FF894B, cień ok. #C25127) na neutralnie szarym ciele i tle #F1F1F1. Hevy oddziela więc kolor marki (niebieski) od koloru wysiłku (pomarańcz). **JEFIT też jest niebieski (#3179FF)** ([Brandfetch – JEFIT](https://brandfetch.com/jefit.com)). **Fitbod zajmuje czerwono-różowy #F2305A** ([Brandfetch – Fitbod](https://brandfetch.com/fitbod.me)). **Strong to ciemny morski #0A242D** z zielono-niebieskimi akcentami, które recenzenci chwalą za czytelność na siłowni ([Brandfetch – Strong](https://brandfetch.com/strong.app); [DesignRush](https://www.designrush.com/best-designs/apps/trends/fitness-app-design-examples)). Liftosaur, jedyny z otwartym kodem, ma fioletowe przyciski #8356F6 i zielony sukces. Pomarańczem #FB923C oznacza tylko bieżącą serię („tu jesteś”) ([Liftosaur – tailwind.semantic.json](https://github.com/astashov/liftosaur/blob/master/tailwind.semantic.json)).

| Aplikacja | Motyw / tło | Akcent marki | Jak używa koloru | Źródło |
|--|--|--|--|--|
| Hevy | czarno-biały, tryb ciemny | błękit #267FE8 | niebieskie mięśnie w statystykach, pomarańczowe w animacjach, niebieskie „D” | [Brandfetch](https://brandfetch.com/hevyapp.com), [Hevy set types](https://www.hevyapp.com/features/workout-set-types/) |
| Strong | ciemny morski #0A242D | zieleń / błękit | gęsty dziennik, ciemny tryb | [Brandfetch](https://brandfetch.com/strong.app) |
| Fitbod | granatowa czerń #191923 | czerwień-róż #F2305A | mapa zmęczenia „świecąca na czerwono” | [Brandfetch](https://brandfetch.com/fitbod.me), [FitnessDrum](https://fitnessdrum.com/fitbod-review/) |
| JEFIT | jasne #F7F9FD / czerń | błękit #3179FF | mapa regeneracji jasnością: ciemne = świeżo trenowane | [JEFIT FAQ](https://www.jefit.com/support/faq) |
| Liftosaur | czysta czerń #000 | fiolet #8356F6 | zielony sukces, pomarańczowa obwódka bieżącej serii, mięśnie turkusowe | [GitHub](https://github.com/astashov/liftosaur/blob/master/tailwind.semantic.json) |
| Strava | jasny i ciemny | pomarańcz #FC4C02 | pomarańcz niesie całą tożsamość | [Simple Icons](https://raw.githubusercontent.com/simple-icons/simple-icons/develop/data/simple-icons.json) |
| WHOOP | czerń | czerń + turkus #00F19F | regeneracja: zieleń #16EC06 / żółć #FFDE00 / czerwień #FF0026 | [WHOOP Brand PDF](https://developer.whoop.com/assets/files/WHOOP%20-%20Brand%20&%20Design%20Guidelines-bdea3554e94b4ea09e68695b1e8dc8e7.pdf) |
| Apple Fitness | obowiązkowo czarne tło pod pierścieniami | — | Move #FA114F, Exercise #A6FF00, Stand #00FFF6 | [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/activity-rings) |
| Ladder | prawie czerń #0E0E0E | neonowa żółć #E5FF00 | jeden krzykliwy akcent | [Mobbin](https://mobbin.com/colors/brand/ladder) |
| Gymshark | czerń #000 | brak | czysta czerń i biel | [shadcn.io](https://www.shadcn.io/design/gymshark) |
| Nike Run Club | ciemny | „Volt” | volt = najwyższy poziom biegacza | [9to5Mac](https://9to5mac.com/2020/03/30/nike-run-club-update/) |
| Garmin Connect | ciemny | błękit #11A9ED | statusy treningu | [Garmin Developers](https://developer.garmin.com/brand-guidelines/connect) |

W tej kategorii działają dwa wzorce. Marki „danych” (WHOOP, Oura, Apple, Garmin) trzymają prawie czarny interfejs, a nasycony kolor rezerwują wyłącznie na stany: regenerację, pierścienie, statusy. Apple wręcz zabrania pokazywania pierścieni na innym tle niż czarne ([Apple HIG](https://developer.apple.com/design/human-interface-guidelines/activity-rings)). Marki „treningowe” (Strava, Ladder, Fitbod, dawny Peloton) łączą czarno-białą bazę z jednym głośnym akcentem. Peloton porzucił swoją „wozowo-strażacką” czerwień dopiero w 2023 roku ([CNBC](https://www.cnbc.com/2023/05/23/peloton-relaunches-brand-subscription-pricing-and-app.html)). **TANQ powinien połączyć oba wzorce: jeden akcent marki do akcji i osobny zestaw kolorów statusów, tak jak robi WHOOP.**

Pomarańcz to wolne pole wśród loggerów siłowych, ale nie w całym fitnessie. **Strava zbudowała całą tożsamość na pomarańczu** ([Strava API Brand Guidelines](https://developers.strava.com/guidelines/)). Gdyby TANQ był niebieski, wyglądałby jak klon Hevy. Neonowa zieleń jest zajęta przez WHOOP, Apple Exercise i Ladder, a fiolet przez Liftosaura. Badanie 500 ikon z App Store pokazuje, że Health & Fitness to najbardziej różnorodna kolorystycznie kategoria: biel 28%, czerwień 14%, czerń 12%, pomarańcz 10% ([AI Icon Creator](https://aiiconcreator.com/blog/app-icon-colors-by-category)). To blog sprzedawcy narzędzia, więc liczby traktuj orientacyjnie. Wynika z nich, że sam odcień nie zapewni wyróżnienia. Liczy się kontrast z konkretnymi sąsiadami na ekranie użytkownika, a dla TANQ najważniejszym sąsiadem będzie Strava.

## Kolor nie podnosi ciężaru, więc wybieramy pod czytelność

Popularne twierdzenia o „kolorach, które dodają siły” nie wytrzymują nowszych danych. **„Przewaga czerwieni” w sportach walki zniknęła:** w analizie 6 589 walk olimpijskich z lat 1996–2020 zawodnicy w czerwieni wygrywali w 50,5% przypadków, czyli bez istotnego efektu ([Northumbria University](https://newsroom.northumbria.ac.uk/pressreleases/the-red-advantage-is-no-longer-true-for-olympic-combat-sports-3362646)). Hipoteza, że czerwień obniża wyniki w testach poznawczych, po korekcie na stronniczość publikacji „nie ma wartości dowodowej” ([Gnambs 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7704521/)). Badanie, w którym widok czerwieni zwiększył siłę chwytu szczypcowego, jest jedno, małe i nigdy nie zostało bezpośrednio powtórzone ([Elliot & Aarts 2011](https://pubmed.ncbi.nlm.nih.gov/21500913/)). Efekt „zieleń obniża odczuwany wysiłek” pochodzi z badania na 14 rowerzystach ([Akers 2012](https://pubmed.ncbi.nlm.nih.gov/22857379/)). W replikacji koncepcyjnej przy biegu kierunek był odwrotny ([Briki & Majed 2019](https://www.frontiersin.org/articles/10.3389/fpsyg.2019.00252/full)). Najmocniejszy dowód „za”, metaanaliza Weiß i wsp. (g = 0,56), ma heterogeniczność ok. 97% i miesza wszystkie kolory oraz sytuacje ([AMiner](https://www.aminer.org/pub/63bfdd8f90e50fcafdc66e53/the-influence-of-colour-in-the-context-of-sport-a-meta-analysis)). Nikt też nie badał koloru małego elementu na ekranie telefonu oglądanego między seriami. **Pomarańcz broni się więc jako sygnał kulturowy (energia, ciepło, wysiłek), a nie jako „wzmacniacz”.** W marketingu TANQ nie powinno być obietnic, że kolory poprawiają wyniki. Czerwień najlepiej zostawić dla błędów i akcji nieodwracalnych, bo silnie pobudza i kojarzy się z ostrzeżeniem.

Ciemny motyw jako domyślny jest uzasadniony, ale z zastrzeżeniami. W kontrolowanych badaniach jasny tekst na ciemnym tle czyta się nieco gorzej. Najgorzej wypada w ciemnym otoczeniu, natomiast **w jasnym świetle różnica w czytelności znika** ([Dobres i wsp. 2017](https://pubmed.ncbi.nlm.nih.gov/28166901/); [NN/g](https://www.nngroup.com/articles/dark-mode/)). Typowa siłownia jest jasno oświetlona. Kłopot pojawi się w piwnicznej siłowni domowej wieczorem. Oszczędność baterii jest drugorzędna: przy jasności ekranu 30–50% ciemny tryb oszczędza tylko 3–9% energii ekranu ([Purdue University](https://www.purdue.edu/newsroom/releases/2021/Q3/dark-mode-may-not-save-your-phones-battery-life-as-much-as-you-think,-but-there-are-a-few-silver-linings.html)). Wniosek dla TANQ: ciemny motyw zostaje domyślny. Kara za ciemne tło rośnie, gdy tekst maleje, więc liczby ciężaru i powtórzeń powinny być duże. Na ekranie treningu celem jest **kontrast 7:1, a nie minimalne 4,5:1**, zgodnie z zaleceniem Apple dla małego tekstu ([Apple HIG Color](https://developer.apple.com/design/human-interface-guidelines/color)). Kiedyś warto dodać jasny motyw sterowany ustawieniem systemu (`prefers-color-scheme`).

Między seriami użytkownik jest zdyszany, ręce mu drżą, palce ma w magnezji lub pocie, a na ekran tylko zerka. Najbliższe dostępne badania dotyczą chodzenia: obniża ono celność dotyku, a **powiększenie przycisków o 40% niemal w pełni to kompensuje** ([Schildbach & Rukzio 2010](https://www.uni-ulm.de/fileadmin/website_uni_ulm/iui.inst.100/institut/Papers/Prof_Rukzio/2010/SchildbachMobileHCI2010.pdf)). WCAG 2.2 wymaga minimum 24×24 px ([W3C 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)). Dla przycisku „seria zrobiona” i pól +/− rozsądny cel to ok. 48 px. Obecne `.set-type` (34 px) i `.check` (36×34 px) są poniżej tego celu. To nie kolor, ale wpływa na to, jak dobrze kolor zadziała.

Tło nie powinno być czystą czernią. Material Design zaleca ciemną szarość zamiast #000, odjaśnianie powierzchni wraz z „wysokością” i mniej nasycone kolory na ciemnym tle, bo nasycone kolory „wibrują” ([Material Design – Dark theme](https://m2.material.io/design/color/dark-theme)). Na ekranach OLED czysta czerń smuży przy przewijaniu ([LookUp design](https://medium.com/lookup-design/designing-a-dark-theme-for-oled-iphones-e13cdfea7ffe)). **Obecne tła TANQ (#0f1012 / #17181b / #1f2125 / #2a2d32) są dobre i zostają.** Pokrywają się niemal 1:1 z chłodną skalą „slate” z Radix Colors ([Radix Colors](https://www.npmjs.com/package/@radix-ui/colors)). Chłodny grafit podbija ciepły pomarańcz, bo te barwy są dopełniające.

## Obecny pomarańcz jest bliźniakiem Stravy, nowy odsuwa się o 12°

Problem widać w liczbach. TANQ #e76624 i Strava #FC4C02 mają prawie identyczną jasność: kontrast na czerni to 6,32 i 6,17 ([notatki z obliczeń; logo Strava wg Simple Icons](https://raw.githubusercontent.com/simple-icons/simple-icons/develop/data/simple-icons.json)). Odcień różni się o 6,8° w OKLCH, a ΔE OKLab wynosi zaledwie 0,051. **Dla deuteranopa, czyli najczęstszego typu daltonizmu, ΔE spada do 0,012, więc oba kolory są nie do odróżnienia.** Daltonizm czerwono-zielony dotyczy ok. 8% mężczyzn pochodzenia europejskiego ([Birch 2012](https://pubmed.ncbi.nlm.nih.gov/22472762/); [MedlinePlus](https://medlineplus.gov/genetics/condition/color-vision-deficiency)), a odbiorcy TANQ to głównie mężczyźni. Strava wymaga oficjalnego przycisku „Connect with Strava” w wersji pomarańczowej lub białej. Zastrzega też, że jej znak ma „pozostać oddzielony” od marki aplikacji i nie może sugerować, że Strava ją sponsoruje ([Strava API Brand Guidelines](https://developers.strava.com/guidelines/)). Przy dwóch prawie identycznych pomarańczach ekran połączeń będzie wyglądał jak jedna marka. Strava potrafi być wyczulona na branding, co pokazał jej publiczny spór z Garminem o atrybucję ([BikeRadar](https://www.bikeradar.com/news/strava-we-dont-agree-with-the-extensive-branding-garmin-is-forcing)). Ryzyko jest raczej wizerunkowe niż prawne, ale realne.

Rozważyłem trzy drogi.

**(1) Przesunąć odcień w stronę czerwieni.** Odpada, bo wpada w obszar czerwieni błędu i w różową czerwień Fitbodu.

**(2) Zmienić kolor marki na niepomarańczowy.** Niebieski oznacza klona Hevy, limonka to WHOOP, Apple i Ladder, a fiolet to Liftosaur. Do tego TANQ straciłby spójność „marka = pracujący mięsień” i obecne logo.

**(3) Przesunąć pomarańcz w stronę bursztynu i rozjaśnić.** To jedyna droga, która zachowuje markę i realnie oddala się od Stravy.

Wybrałem **#f98924 (OKLCH 0,74 / 0,17 / 56°)**:

| Para / miara | Obecnie #e76624 | Rekomendacja #f98924 |
|--|--|--|
| Różnica odcienia od Stravy (OKLCH) | 6,8° | 18,9° |
| ΔE OKLab od Stravy | 0,051 | **0,113** |
| ΔE od Stravy przy deuteranopii / protanopii | 0,012 / 0,030 | **0,071 / 0,123** |
| Różnica jasności od Stravy | ~1,0:1 | 1,40:1 (TANQ wyraźnie jaśniejszy) |
| Ciemny napis #17181b na przycisku | 5,35:1 | **7,30:1** |
| Akcent na najjaśniejszej powierzchni #2a2d32 | 4,16:1 (za mało dla małego tekstu) | **5,68:1** |
| Biały napis na przycisku | 3,32:1 (błąd) | 2,43:1 (nadal zakaz) |

Nowy kolor jest „mandarynkowy”, a nie „ceglasty”. Przy samym przycisku Stravy czyta się jako inny pomarańcz, bo jest jaśniejszy i cieplejszy. Uwaga: **#f98924 jest bardzo blisko pomarańczu, którym Hevy podświetla mięśnie w animacjach** (ΔE 0,030 względem #FF894B). To nie konflikt marki, bo marką Hevy jest błękit. Oznacza to raczej, że rendery TANQ będą wyglądać „po branżowemu” dla osób przechodzących z Hevy. Zasady wdrożenia na ekranie połączeń są takie: oficjalny przycisk Stravy w wersji pomarańczowej, a w tej samej karcie żadnego pomarańczowego przycisku TANQ, tylko neutralne przyciski drugorzędne. Logo WHOOP wolno pokazywać wyłącznie w bieli lub czerni ([WHOOP Brand PDF](https://developer.whoop.com/assets/files/WHOOP%20-%20Brand%20&%20Design%20Guidelines-bdea3554e94b4ea09e68695b1e8dc8e7.pdf)). Zaimportowane aktywności cardio ze Stravy oznaczaj błękitem akcentu drugiego, żeby nie mieszały się z treningiem siłowym TANQ. Wynik regeneracji z WHOOP pokazuj w jego własnych kolorach (#16EC06 / #FFDE00 / #FF0026). Wytyczne WHOOP mówią, że to te trzy kolory „powinny być używane dla Recovery”. Pokazuj je tylko w karcie WHOOP z podpisem „Data by WHOOP”. Własne wskaźniki TANQ nie mogą kopiować tej trójki.

**Ikona i logo:** ciemny kafel #0f1012 lub #17181b ze znakiem w #f98924 (kontrast 7,8:1). Nie używaj kafla w całości pomarańczowego, bo ikona Stravy to pomarańczowy kafel z białym znakiem. Ciemne kafle są w fitnessie częste (Gymshark, WHOOP), więc o wyróżnieniu zdecyduje kształt znaku i jasny pomarańcz na ciemnym tle. W prompcie do ChatGPT podaj wprost: „background #0f1012, single accent colour #f98924, no gradients, no other colours”. Wygenerowany obraz potem skoryguj do dokładnych hexów, bo generatory obrazów przesuwają kolory. W manifeście PWA ustaw `theme_color` i `background_color` na #0f1012.

**Druga opcja (runner-up): zostawić #e76624.** Ekran połączeń ratuje wtedy biały wariant przycisku Stravy, a ikonę ciemny kafel. To zero pracy i zero zmian w gotowych grafikach. Problem u daltonistów (ΔE 0,012) i słabszy kontrast akcentu na #2a2d32 jednak zostają. Ta opcja ma sens tylko wtedy, gdy logo jest już wydrukowane lub zarejestrowane w obecnym kolorze.

## Status niesie ikona, a kolor tylko ją wzmacnia

Żaden producent nie publikuje kolorów ukończonej serii, rozgrzewki czy rekordu. Zestaw „zielony ptaszek, złoty medal, żółte W, czerwone F” to zwyczaj gatunku, a nie standard. Udokumentowane jest tylko „niebieskie D” dla drop setu i medal przy rekordzie w Hevy ([Hevy – set types](https://www.hevyapp.com/features/workout-set-types/); [Hevy Help – PR](https://help.hevyapp.com/hc/en-us/articles/38279531346455-Set-Records-vs-Personal-Records)). Najważniejsza zasada wynika z WCAG 1.4.1: **kolor nie może być jedynym nośnikiem informacji** ([W3C 1.4.11](https://w3.org/WAI/WCAG22/Understanding/non-text-contrast)). W palecie TANQ to nie formalność. Przy deuteranopii zieleń ukończonej serii i czerwień błędu mają ΔE zaledwie 0,029, czyli zlewają się. Dlatego każdy stan ma swój nośnik: ✓ przy serii ukończonej, litery W / D / F przy typach serii, trofeum przy rekordzie i ⚠ przy ostrzeżeniu. Kolor tylko to wzmacnia.

| Stan | Token | Hex | Kształt / nośnik | Kontrast na karcie #17181b | Odległość od akcentu (ΔE; deuteranopia) |
|--|--|--|--|--|--|
| Seria ukończona | `--success` | `#35c177` | ✓ ciemny (#17181b, 7,6:1) na zielonym, wiersz tła `--success-soft` | 7,65 | 0,252; 0,097 |
| Rekord (PR) | `--pr` | `#ffc53d` | wypełniona plakietka z trofeum, ciemny napis 11,3:1 | 11,25 | 0,141; 0,113 |
| Ostrzeżenie | `--warn` | `#f7e04f` | baner z ⚠, nigdy plakietka | 13,30 | 0,204; 0,158 |
| Błąd / usuń | `--danger` | `#f25f76` | ikona lub tekst, przycisk z ciemnym napisem 5,6:1 | 5,64 | 0,139; 0,110 |
| Seria normalna | `--set-normal` | `#b0b4ba` | numer serii | 8,52 | — |
| Rozgrzewka „W” | `--set-warmup` | `#f7e04f` | litera W | 13,30 | — |
| Drop set „D” | `--set-drop` | `#aa9afc` | litera D | 7,39 | 0,276 |
| Do upadku „F” | `--set-failure` | `#f25f76` | litera F | 5,64 | 0,139 |
| Timer przerwy | `--accent` | `#f98924` | pasek / pierścień | 7,30 | — |

Trzy zmiany wymagają uzasadnienia. **Czerwień przesunąłem w stronę różu (#eb6263 → #f25f76).** Obecna czerwień była tylko 0,065 ΔE od starego akcentu, a w tritanopii 0,013, więc „F” i przycisk główny wyglądały jak ten sam kolor. Nowa para ma 0,139. **Złoto rekordu i cytryna ostrzeżenia są do siebie podobne (ΔE 0,064).** To świadomy kompromis: PR to zawsze wypełniona plakietka z trofeum, a ostrzeżenie to zawsze baner z ⚠, więc rozróżnia je forma. Alternatywa, czyli rekord w innym kolorze niż złoty, łamie silny zwyczaj „medal = złoto”. **Zieleń #0aac23 zastępuję mniej krzykliwą #35c177.** Obecny `.check.on` ma biały ptaszek na zieleni z kontrastem 3,03:1, czyli poniżej normy dla małych elementów. Nowa zieleń z ciemnym ptaszkiem daje 7,65:1. Ta zieleń jest daleko od neonowej zieleni WHOOP. Z kolei lawenda drop setu i błękit akcentu drugiego zlewają się przy deuteranopii (ΔE 0,028), ale nigdy nie pełnią tej samej roli na jednym ekranie, a „D” niesie znaczenie literą.

Do naprawy w tekstach: **wyciszony #6f7378 ma 3,72:1 na karcie i 2,89:1 na #2a2d32**, więc nie spełnia normy WCAG 4,5:1 ([W3C 1.4.3](https://w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)). Nowy #8e9299 ma 5,68:1 na karcie i 5,16:1 na polach formularza. Na #2a2d32 osiąga 4,42:1, więc tam stosuj go tylko do dużego tekstu. Tekst drugorzędny #9c9c9c zamieniam na chłodny #b0b4ba (krok 11 skali slate Radix), żeby pasował odcieniem do powierzchni ([Radix – scales](https://radix-ui.com/colors/docs/palette-composition/scales)). Obramowanie #2e3136 (1,36:1) jest dekoracyjne. Dla pól i przycisków, które użytkownik musi zauważyć jako kontrolkę, dodaję `--border-strong #686d74` (3,09:1 na #1f2125), zgodnie z wymogiem 3:1 dla elementów UI ([W3C 1.4.11](https://w3.org/WAI/WCAG22/Understanding/non-text-contrast)).

## Mięśnie świecą kolorem marki, a jasność odróżnia główne od pomocniczych

Narzędzia anatomiczne zwykle malują mięsień docelowy intensywnie (czerwień), a pomocnicze jaśniejszym odcieniem tej samej barwy (róż) ([Muscle & Motion](https://www.muscleandmotion.com/docs/color-coding/)). Hevy pokazuje, że kolor marki może być kolorem mięśni ([Hevy](https://www.hevyapp.com/features/muscle-group-workout-chart/)), a jego animacje dowodzą, że pomarańcz na szarym ciele jest czytelną konwencją. **TANQ maluje więc mięśnie akcentem #f98924, a różnicę między mięśniem głównym, pomocniczym i ciałem buduje jasnością, nie samym odcieniem.** W obecnych materiałach są dwa błędy. W mapie SVG pomocniczy brzoskwiniowy #f0a77c jest jaśniejszy od głównego (6,07:1 wobec 3,65:1 względem nieaktywnego mięśnia #33363c), więc oko widzi go jako ważniejszy. W renderach 3D jasny pomarańcz i brzoskwinia różnią się prawie wyłącznie nasyceniem (stosunek jasności 1,12, ΔE 0,051), a daltonista tę różnicę traci. Reguła brzmi: **im mocniej mięsień pracuje, tym jest jaśniejszy i bardziej nasycony.** Ciało i mięśnie nieaktywne są najciemniejsze, mięśnie pomocnicze są średnie i przygaszone, a główne najjaśniejsze.

| Element | SVG (mapa mięśni) | Render 3D: światło | Render 3D: cień |
|--|--|--|--|
| Ciało (neutralna szarość) | sylwetka `#3b3d41`, mięsień nieaktywny `#55585e` | `#67696c` | `#3b3d40` |
| Mięsień pomocniczy (przygaszony karmel) | `#9a633b` (1,43:1 do mięśnia nieaktywnego, 2,19:1 do sylwetki) | `#b88661` (1,74:1 do ciała) | `#815940` |
| Mięsień główny (TANQ Amber) | `#f98924` (2,93:1 do mięśnia nieaktywnego, 2,04:1 do pomocniczego) | `#ffa64d` (1,63:1 do pomocniczego) | `#c95b0a` |
| Tło | `#1f2125` | przezroczyste lub `#1f2125` | — |

Wartości 3D to **docelowe kolory zmierzone na gotowym obrazie PNG**, a nie wartości „Base Color” w Blenderze, bo oświetlenie i mapowanie tonów zmieniają kolor. Po renderze sprawdź pipetą kilka punktów i koryguj materiał, aż wyniki się zgodzą. Na ciemnym motywie renderuj na przezroczystym tle, a nie na jasnym #F1F1F1 jak Hevy, bo inaczej każda animacja będzie jasnym prostokątem w ciemnej aplikacji. Ciało w świetle ma 2,93:1 na #1f2125 i 3,22:1 na #17181b. Do wyraźnej sylwetki dodaj delikatne światło konturowe (rim light). Obok obrazka zawsze pokazuj listę „Główne / Pomocnicze” tekstem, tak jak Hevy, żeby kolor nie był jedynym nośnikiem informacji.

Ta sama skala obsługuje heat mapy. **Kalendarz treningów i mapa „ile serii na mięsień w tygodniu” używają jednej skali jasności w odcieniu akcentu:** `#1f2125` (brak), `#5b3517`, `#8b4a0f`, `#bd6614`, `#f98924`. Sąsiednie stopnie różnią się o 1,51–1,70:1. Skala opiera się na jasności, więc działa także u daltonistów. Ma też legendę, bo GitHub zbierał skargi na nieczytelną ciemną wersję swojej mapy aktywności ([GitHub Community](https://github.community/t/contribution-chart-is-less-accessible/148250)). Pierwszy stopień celowo odsunąłem od pustego dnia, bo w notatkach #412713 miał dokładnie tę samą jasność co pusta komórka #2a2d32. Jeśli TANQ doda kiedyś mapę regeneracji, pomarańcz oznacza „zmęczony / gorący”, zgodnie ze zwyczajem Fitbodu i Arvo ([Fitbod Help](https://help.fitbod.me/hc/en-us/articles/360006269014-Muscle-Recovery); [Arvo](https://arvo.guru/recovery-map)). Mięsień zregenerowany wraca wtedy do neutralnej szarości, a nie do zieleni, bo zieleń jest zajęta przez „seria ukończona” i przez WHOOP.

Na wykresach sprawdza się mało kolorów. Przewodniki zalecają najwyżej 6–7 kolorów kategorii ([data.europa.eu](https://data.europa.eu/apps/data-visualisation-guide/colour-for-categories); [Adobe Spectrum](https://spectrum.adobe.com/page/color-for-data-visualization)). Rozkład około 10 grup mięśni najlepiej pokazać **jednokolorowym, posortowanym wykresem słupkowym w akcencie**, tak jak dziś robi `.hbar`, a nie tęczowym pączkiem. Wykres progresji ciężaru używa akcentu dla bieżącej serii danych i szarego #6b7078 dla porównania. Rekordy zaznaczaj złotymi kropkami #ffc53d, które odróżniają się od akcentu także przy deuteranopii (ΔE 0,113). Gdy naprawdę potrzebne są kategorie, użyj najwyżej czterech kolorów plus szarego „inne”. Wziąłem je ze sprawdzonej, bezpiecznej dla daltonistów palety Okabe-Ito, a jej pomarańcz podmieniłem na akcent TANQ ([Okabe-Ito, NYU](https://siegal.bio.nyu.edu/color-palette/)): `#f98924`, `#56b4e9`, `#009e73`, `#cc79a7` i `#6b7078`. Wszystkie mają ≥ 3,56:1 na karcie. Najbliższa para przy deuteranopii ma ΔE 0,075, więc etykiety bezpośrednio przy seriach są obowiązkowe. Żółci Okabe-Ito celowo nie ma, bo zlewałaby się ze złotem rekordu.

## Zakończenie

Najważniejszy wniosek tego badania jest taki, że kolor TANQ trzeba dobierać do sąsiedztwa, a nie do konkurencji. W kategorii loggerów siłowych pomarańcz jest wolny. Rzeczywistym sąsiadem TANQ będzie jednak Strava: na ekranie połączeń, na ekranie głównym telefonu i w głowie użytkownika, który biega i dźwiga. Dlatego przesunięcie o 12° odcienia i 0,08 jasności daje więcej niż jakakolwiek zmiana koloru głównego. Drugi wniosek jest mniej oczywisty. Ta sama decyzja porządkuje całą paletę. Akcent jest jaśniejszy, więc ciemny napis na przycisku przekracza 7:1, a akcent na wszystkich powierzchniach przekracza 5,6:1. Czerwień mogła odsunąć się w stronę różu, a skala heat mapy i kolory mięśni wynikają z jednej osi jasności.

Na przyszłość: liczby w tym raporcie są policzone, ale nie przetestowane na ludziach ani na prawdziwym ekranie OLED w hali siłowni. Wartości hex Hevy, Strong i Fitbod pochodzą z agregatorów, a wytyczne Stravy i WHOOP znam z wyciągów wyszukiwarki. Przed finalnym logo i przed publikacją w sklepie warto zrobić trzy rzeczy: zrzut ekranu połączeń obok prawdziwego przycisku Stravy, podgląd w symulatorze daltonizmu (np. w Chrome DevTools → Rendering → Emulate vision deficiencies) i jeden trening z telefonem w ręce. Jeśli kiedyś powstanie jasny motyw, akcent na białym tle musi ściemnieć do ok. `#b45000` (5,14:1 dla tekstu i dla białego napisu na przycisku), bo #f98924 na bieli nie przejdzie normy.

## Załącznik: gotowe tokeny CSS

Kontrasty liczone wzorem WCAG 2.x. „Karta” = `--surface-1 #17181b`, „pole” = `--surface-2 #1f2125`, „S3” = `--surface-3 #2a2d32`. Normy: tekst ≥ 4,5:1, duży tekst i elementy UI ≥ 3:1. Na ekranie treningu celem jest 7:1.

| Token | Hex | Do czego | Kontrast (tło / karta / pole / S3) |
|--|--|--|--|
| `--bg` | `#0f1012` | tło aplikacji, `theme_color` PWA | — |
| `--surface-1` | `#17181b` | karty, dolna nawigacja, arkusze | — |
| `--surface-2` | `#1f2125` | pola formularzy, tło renderów | — |
| `--surface-3` | `#2a2d32` | przyciski neutralne, aktywna zakładka | — |
| `--border` | `#2e3136` | linie dekoracyjne, separatory | 1,46 / 1,36 / 1,24 / 1,06 (dekoracja) |
| `--border-strong` | `#686d74` | obramowania kontrolek, checkboxów | 3,65 / 3,41 / 3,09 / 2,65 |
| `--text-primary` | `#efefef` | tekst główny, liczby serii | 16,56 / 15,44 / 14,02 / 12,02 |
| `--text-secondary` | `#b0b4ba` | etykiety, opisy | 9,14 / 8,52 / 7,74 / 6,63 |
| `--text-muted` | `#8e9299` | podpowiedzi, „poprzednio”, nieaktywna nawigacja | 6,09 / 5,68 / 5,16 / 4,42 (na S3 tylko duży tekst) |
| `--accent` | `#f98924` | przycisk główny, aktywne zakładki, timer, mięsień główny | 7,82 / 7,30 / 6,63 / 5,68 |
| `--accent-pressed` | `#e77412` | stan wciśnięty przycisku głównego | 6,26 / 5,84 / 5,30 / 4,54 |
| `--accent-ink` | `#17181b` | tekst i ikony NA akcencie | 7,30 na `--accent` |
| `--accent-text` | `#fba962` | mały pomarańczowy tekst (nazwa ćwiczenia, link) | 9,93 / 9,26 / 8,41 / 7,21 |
| `--accent-soft` | `rgba(249,137,36,.14)` | tło wybranego wiersza / chipa | tekst główny na nim 12,3; akcent 5,8 |
| `--accent-2` | `#56b4e9` | info, dane ze Stravy, 2. seria wykresu | 8,25 / 7,69 / 6,99 / 5,99 |
| `--success` | `#35c177` | seria ukończona (z ✓ w `--accent-ink`) | 8,20 / 7,65 / 6,94 / 5,95; ✓ na nim 7,65 |
| `--success-soft` | `rgba(53,193,119,.16)` | tło ukończonego wiersza | tekst główny 11,7 |
| `--pr` | `#ffc53d` | rekord: plakietka z trofeum, kropki PR na wykresach | 12,06 / 11,25 / 10,22 / 8,75; ciemny napis 11,25 |
| `--pr-soft` | `rgba(255,197,61,.14)` | tło baneru „Nowy rekord” | tekst główny 11,4 |
| `--warn` | `#f7e04f` | ostrzeżenia (baner z ⚠) | 14,26 / 13,30 / 12,08 / 10,35 |
| `--danger` | `#f25f76` | błąd, usuń, „F” | 6,05 / 5,64 / 5,12 / 4,39 (na S3 tylko duży tekst); ciemny napis 5,64 |
| `--danger-soft` | `rgba(242,95,118,.14)` | tło błędu | `--danger` na nim 4,71 |
| `--set-normal` | `var(--text-secondary)` | numer zwykłej serii | jak wyżej |
| `--set-warmup` | `var(--warn)` | litera „W” | jak wyżej |
| `--set-drop` | `#aa9afc` | litera „D” | 7,92 / 7,39 / 6,71 / 5,75 |
| `--set-failure` | `var(--danger)` | litera „F” | jak wyżej |
| `--series-1` | `var(--accent)` | główna seria wykresu, słupki mięśni | 7,30 na karcie |
| `--series-2` | `#56b4e9` | druga seria | 7,69 na karcie |
| `--series-3` | `#009e73` | trzecia seria | 5,19 na karcie |
| `--series-4` | `#cc79a7` | czwarta seria | 5,80 na karcie |
| `--series-other` | `#6b7078` | „inne”, okres porównawczy | 3,56 na karcie |
| `--heat-0` | `#1f2125` | dzień bez treningu / 0 serii | 1,10 na karcie |
| `--heat-1` … `--heat-4` | `#5b3517` `#8b4a0f` `#bd6614` `#f98924` | intensywność (kalendarz, serie na mięsień) | 1,66 / 2,61 / 4,29 / 7,30 na karcie; krok 1,5–1,7 |
| `--muscle-body` / `--muscle-idle` | `#3b3d41` / `#55585e` | sylwetka i mięśnie nieaktywne w mapie SVG | 1,48 / 2,26 na polu; nieaktywny : sylwetka 1,53 |
| `--muscle-secondary` | `#9a633b` | mięsień pomocniczy (SVG) | 3,24 na polu; 1,43 do nieaktywnego |
| `--muscle-primary` | `#f98924` | mięsień główny (SVG) | 2,93 do nieaktywnego; 2,04 do pomocniczego |
| render 3D (cele na PNG) | ciało `#67696c`/`#3b3d40`, pomocniczy `#b88661`/`#815940`, główny `#ffa64d`/`#f98924`/`#c95b0a` | światło / (środek) / cień | główny : pomocniczy 1,63; pomocniczy : ciało 1,74 |
| `--whoop-recovery-high/medium/low` | `#16ec06` / `#ffde00` / `#ff0026` | wyłącznie wynik WHOOP w karcie WHOOP | 11,02 / 13,27 / 4,46 na karcie |

```css
:root {
  color-scheme: dark;
  /* tła i obramowania */
  --bg: #0f1012;
  --surface-1: #17181b;
  --surface-2: #1f2125;
  --surface-3: #2a2d32;
  --border: #2e3136;
  --border-strong: #686d74;
  /* tekst */
  --text-primary: #efefef;
  --text-secondary: #b0b4ba;
  --text-muted: #8e9299;
  /* marka */
  --accent: #f98924;
  --accent-pressed: #e77412;
  --accent-ink: #17181b;
  --accent-text: #fba962;
  --accent-soft: rgba(249, 137, 36, 0.14);
  --accent-2: #56b4e9;
  --accent-2-soft: rgba(86, 180, 233, 0.14);
  /* statusy (zawsze z ikoną lub literą) */
  --success: #35c177;
  --success-soft: rgba(53, 193, 119, 0.16);
  --pr: #ffc53d;
  --pr-soft: rgba(255, 197, 61, 0.14);
  --warn: #f7e04f;
  --danger: #f25f76;
  --danger-soft: rgba(242, 95, 118, 0.14);
  --good: var(--success);        /* alias dla istniejącego kodu */
  --good-soft: var(--success-soft);
  /* typy serii */
  --set-normal: var(--text-secondary);
  --set-warmup: var(--warn);
  --set-drop: #aa9afc;
  --set-failure: var(--danger);
  /* wykresy i heat mapy */
  --series-1: var(--accent);
  --series-2: #56b4e9;
  --series-3: #009e73;
  --series-4: #cc79a7;
  --series-other: #6b7078;
  --heat-0: #1f2125;
  --heat-1: #5b3517;
  --heat-2: #8b4a0f;
  --heat-3: #bd6614;
  --heat-4: #f98924;
  /* mapa mięśni SVG */
  --muscle-body: #3b3d41;
  --muscle-idle: #55585e;
  --muscle-secondary: #9a633b;
  --muscle-primary: #f98924;
  /* partnerzy – tylko w ich kartach */
  --whoop-recovery-high: #16ec06;
  --whoop-recovery-medium: #ffde00;
  --whoop-recovery-low: #ff0026;
}
```

Zmiany w istniejącym kodzie, które wynikają z tabeli:

| Plik | Co zmienić |
|--|--|
| `web/src/styles.css` | `.check.on` zmienić z `color: #fff` na `color: var(--accent-ink)`. |
| `web/src/styles.css` | `.set-type.drop` zmienić z `#9887ef` na `var(--set-drop)`. |
| `web/src/styles.css` | `.btn.danger-fill` zostawia ciemny napis. |
| `web/src/styles.css` | Wartości `rgba(23,24,27,.94)` i `rgba(15,16,18,.96)` można zostawić. |
| `web/src/lib/figure/MuscleMap.tsx` | `MAP_COLORS` zmienić na `{ base: '#55585e', fill: '#3b3d41', primary: '#f98924', secondary: '#9a633b' }` (`fill` = sylwetka, `base` = mięsień nieaktywny). |
| `manifest` | `theme_color` i `background_color` ustawić na `#0f1012`. |
