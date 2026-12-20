import type { ExerciseContent } from './types.js';

export const contentPart1: Record<string, ExerciseContent> = {
  'bench-press-barbell': {
    steps: [
      'Połóż się na ławce tak, aby oczy znalazły się pod sztangą, a stopy stabilnie na podłodze.',
      'Chwyć sztangę nachwytem nieco szerzej niż barki, ściągnij łopatki i lekko wygnij plecy w łuk.',
      'Zdejmij sztangę ze stojaków i ustaw ją nad barkami na wyprostowanych rękach.',
      'Weź wdech i powoli opuść sztangę do dolnej części klatki, łokcie prowadź pod kątem ok. 45–70° do tułowia.',
      'Wypchnij sztangę dynamicznie w górę i lekko w stronę głowy, wydychając powietrze w końcowej fazie.',
    ],
    mistakes: [
      'Odbijanie sztangi od klatki — odbiera pracę mięśniom i obciąża mostek.',
      'Łokcie rozstawione pod kątem 90° do tułowia — przeciąża stawy barkowe.',
      'Odrywanie pośladków od ławki — skraca zakres i nadmiernie obciąża odcinek lędźwiowy.',
      'Rozluźnione łopatki — barki wysuwają się do przodu, a klatka traci stabilne podparcie.',
    ],
    tips: [
      'Przy ciężkich seriach korzystaj z asekuracji lub ustaw zabezpieczenia na wysokości klatki.',
      'Wyobraź sobie, że rozrywasz sztangę na boki — to pomaga utrzymać spięte łopatki i łokcie we właściwej pozycji.',
      'Dobierz ciężar, który pozwala zatrzymać sztangę na klatce na ułamek sekundy bez utraty napięcia.',
    ],
  },
  'incline-bench-press-barbell': {
    steps: [
      'Ustaw oparcie ławki pod kątem 30–45° i połóż się tak, aby sztanga była nad oczami.',
      'Chwyć sztangę nachwytem nieco szerzej niż barki, ściągnij łopatki i oprzyj stopy pewnie o podłogę.',
      'Zdejmij sztangę i ustaw ją nad górną częścią klatki na wyprostowanych rękach.',
      'Z wdechem opuść sztangę kontrolowanie do górnej części klatki, tuż pod obojczyki.',
      'Wypchnij sztangę w górę, aż znajdzie się nad barkami, wydychając powietrze w końcowej fazie ruchu.',
    ],
    mistakes: [
      'Zbyt stromy kąt oparcia — ćwiczenie zamienia się w wyciskanie na barki.',
      'Opuszczanie sztangi na środek klatki — tor ruchu staje się nienaturalny i obciąża barki.',
      'Odrywanie pośladków od siedziska — zmienia kąt i odciąga pracę od górnej części klatki.',
    ],
    tips: [
      'Kąt 30° zwykle najlepiej angażuje górną część klatki przy mniejszym udziale barków.',
      'Zacznij od ciężaru o 10–20% niższego niż na płaskiej ławce.',
    ],
  },
  'decline-bench-press-barbell': {
    steps: [
      'Ustaw ławkę ze skosem ujemnym, zablokuj nogi pod wałkami i połóż się z oczami pod sztangą.',
      'Chwyć sztangę nachwytem nieco szerzej niż barki i ściągnij łopatki.',
      'Zdejmij sztangę, najlepiej z pomocą asekuranta, i ustaw ją nad dolną częścią klatki.',
      'Z wdechem opuść sztangę powoli do dolnej części klatki, kontrolując łokcie.',
      'Wypchnij sztangę w górę do wyprostu rąk, wydychając powietrze.',
    ],
    mistakes: [
      'Opuszczanie sztangi w stronę szyi — niebezpieczny tor ruchu i duże obciążenie barków.',
      'Zbyt szybkie opuszczanie — trudno opanować ciężar w pozycji głową w dół.',
      'Niepewne zablokowanie nóg — ciało zsuwa się z ławki w trakcie serii.',
    ],
    tips: [
      'Nie przesadzaj z kątem nachylenia — wystarczy 15–30°.',
      'Przy cięższych seriach poproś o asekurację przy zdejmowaniu i odkładaniu sztangi.',
    ],
  },
  'bench-press-dumbbell': {
    steps: [
      'Usiądź na ławce z hantlami opartymi na udach, a następnie połóż się, wprowadzając je nad klatkę.',
      'Ustaw hantle nad barkami na wyprostowanych rękach, ściągnij łopatki i oprzyj stopy o podłogę.',
      'Z wdechem opuść hantle po łuku na boki klatki, aż poczujesz rozciągnięcie mięśni piersiowych.',
      'Wypchnij hantle w górę, lekko je do siebie zbliżając, i wydychaj powietrze.',
      'Na końcu serii opuść hantle na uda i usiądź, zamiast upuszczać je na boki.',
    ],
    mistakes: [
      'Zbyt głębokie opuszczanie hantli — nadmiernie rozciąga przednią część barków.',
      'Uderzanie hantlami o siebie w górze — traci się napięcie mięśni i kontrolę ciężaru.',
      'Łokcie ustawione na wysokości barków — przeciąża stawy barkowe.',
    ],
    tips: [
      'Hantle pozwalają na większy zakres niż sztanga, ale schodź tylko do granicy komfortu w barkach.',
      'Lekko obrócone hantle (wnętrza dłoni częściowo zwrócone do siebie) często są wygodniejsze dla barków.',
    ],
  },
  'incline-bench-press-dumbbell': {
    steps: [
      'Ustaw oparcie ławki pod kątem 30–45° i usiądź z hantlami opartymi na udach.',
      'Połóż się i wprowadź hantle nad górną część klatki, ściągając łopatki.',
      'Z wdechem opuść hantle po łuku na boki górnej części klatki.',
      'Wypchnij hantle w górę, lekko je zbliżając, i wydychaj powietrze.',
      'Po serii opuść hantle na uda i dopiero wtedy usiądź.',
    ],
    mistakes: [
      'Zbyt stromy kąt oparcia — pracę przejmują przednie części barków.',
      'Wyginanie się w mocny łuk — zamienia skos dodatni w wyciskanie płaskie.',
      'Brak kontroli w dolnej fazie — hantle uciekają na boki i przeciążają barki.',
    ],
    tips: [
      'Utrzymuj przedramiona pionowo przez cały ruch — łatwiej wtedy przenieść siłę na hantle.',
      'Pauza na dole przez sekundę mocniej angażuje górną część klatki.',
    ],
  },
  'chest-fly-dumbbell': {
    steps: [
      'Połóż się na płaskiej ławce z hantlami nad klatką, dłonie zwrócone do siebie.',
      'Lekko ugnij łokcie i utrzymuj ten kąt przez cały ruch.',
      'Z wdechem rozłóż ręce szerokim łukiem na boki, aż poczujesz rozciągnięcie klatki.',
      'Z wydechem zbliż hantle po tym samym łuku, jakby obejmując beczkę.',
      'Zatrzymaj ruch tuż przed zetknięciem hantli, utrzymując napięcie klatki.',
    ],
    mistakes: [
      'Prostowanie i zginanie łokci w trakcie ruchu — ćwiczenie zamienia się w wyciskanie.',
      'Opuszczanie hantli poniżej linii barków — nadmierne obciążenie stawów barkowych.',
      'Zbyt duży ciężar — utrudnia utrzymanie stałego kąta w łokciach i kontrolę.',
    ],
    tips: [
      'Wybierz lżejsze hantle niż do wyciskania — tu liczy się rozciągnięcie i czucie mięśnia.',
      'Prowadź ruch powoli, ok. 2–3 sekundy w fazie opuszczania.',
    ],
  },
  'cable-crossover': {
    steps: [
      'Ustaw wyciągi w górnej pozycji, chwyć uchwyty i stań pośrodku z jedną nogą lekko wysuniętą.',
      'Pochyl tułów lekko do przodu, ugnij łokcie i rozłóż ręce na boki.',
      'Z wydechem zbliż dłonie łukiem w dół i przed siebie, na wysokość pępka lub bioder.',
      'Zatrzymaj ruch na sekundę i mocno napnij mięśnie piersiowe.',
      'Z wdechem powoli rozłóż ręce do pozycji wyjściowej, kontrolując opór linek.',
    ],
    mistakes: [
      'Ciągnięcie ciężaru siłą ramion i zginanie łokci — praca przechodzi na triceps i barki.',
      'Kołysanie tułowiem — pęd zastępuje pracę mięśni klatki.',
      'Zbyt szerokie cofanie rąk — nadmiernie rozciąga przednią część barków.',
    ],
    tips: [
      'Zmieniając wysokość wyciągów, akcentujesz różne części klatki: z góry dolną, z dołu górną.',
      'Możesz skrzyżować dłonie w końcowej fazie, aby wydłużyć skurcz mięśnia.',
    ],
  },
  'chest-press-machine': {
    steps: [
      'Ustaw siedzisko tak, aby uchwyty znalazły się na wysokości środka klatki.',
      'Usiądź, oprzyj plecy o oparcie, ściągnij łopatki i chwyć uchwyty.',
      'Z wydechem wypchnij uchwyty do przodu, nie blokując całkowicie łokci.',
      'Z wdechem powoli wróć, aż poczujesz rozciągnięcie klatki, bez odkładania ciężaru na stos.',
    ],
    mistakes: [
      'Zbyt nisko lub wysoko ustawione siedzisko — praca przechodzi na barki lub triceps.',
      'Odrywanie pleców od oparcia — zmniejsza stabilność i angażowanie klatki.',
      'Gwałtowne prostowanie łokci do blokady — przeciąża stawy łokciowe.',
    ],
    tips: [
      'Maszyna to dobry wybór dla początkujących i do bezpiecznego dobijania serii do upadku.',
      'Kontroluj fazę powrotu przez 2–3 sekundy.',
    ],
  },
  'pec-deck': {
    steps: [
      'Ustaw siedzisko tak, aby uchwyty lub poduszki były na wysokości klatki.',
      'Usiądź z plecami przy oparciu, chwyć uchwyty z lekko ugiętymi łokciami.',
      'Z wydechem zbliż ramiona przed sobą szerokim łukiem.',
      'Zatrzymaj ruch na sekundę i napnij mięśnie piersiowe.',
      'Z wdechem powoli wróć do pozycji, w której czujesz rozciągnięcie klatki.',
    ],
    mistakes: [
      'Zbyt daleki ruch do tyłu — przeciąża przednią część stawów barkowych.',
      'Wysuwanie barków do przodu — praca przechodzi z klatki na barki.',
      'Szarpanie ciężarem — traci się kontrolę i czucie mięśnia.',
    ],
    tips: [
      'Trzymaj klatkę wypchniętą, a łopatki ściągnięte przez całą serię.',
      'Dobierz ciężar, przy którym zatrzymasz ruch w pełnym skurczu bez odbicia.',
    ],
  },
  'push-up': {
    steps: [
      'Oprzyj dłonie o podłogę nieco szerzej niż barki, a nogi wyprostuj w linii z tułowiem.',
      'Napnij brzuch i pośladki, aby ciało tworzyło prostą linię od głowy do pięt.',
      'Z wdechem opuść klatkę w stronę podłogi, prowadząc łokcie ok. 45° od tułowia.',
      'Zatrzymaj się tuż nad podłogą, nie tracąc napięcia.',
      'Z wydechem wypchnij się do wyprostu rąk, zachowując prostą linię ciała.',
    ],
    mistakes: [
      'Opadające biodra — przeciąża odcinek lędźwiowy kręgosłupa.',
      'Uniesione pośladki — skraca zakres ruchu i odciąża klatkę.',
      'Łokcie szeroko na boki — nadmiernie obciąża stawy barkowe.',
      'Niepełny zakres ruchu — zmniejsza skuteczność ćwiczenia.',
    ],
    tips: [
      'Wersja łatwiejsza: pompki z dłońmi na ławce albo w podporze na kolanach.',
      'Wersja trudniejsza: stopy na podwyższeniu albo wolne opuszczanie przez 3 sekundy.',
    ],
  },
  'dips-chest': {
    steps: [
      'Chwyć poręcze, wybij się do wyprostu rąk i ustabilizuj ciało.',
      'Pochyl tułów lekko do przodu, a nogi ugnij i skrzyżuj za sobą.',
      'Z wdechem opuść się powoli, aż ramiona znajdą się mniej więcej równolegle do podłogi.',
      'Z wydechem wypchnij się do góry, utrzymując pochylenie tułowia.',
    ],
    mistakes: [
      'Zbyt głębokie opuszczanie — nadmiernie obciąża przednią część barków.',
      'Wyprostowany, pionowy tułów — praca przechodzi głównie na triceps.',
      'Bujanie się i odbijanie w dolnej fazie — traci się kontrolę nad ruchem.',
    ],
    tips: [
      'Schodź tylko do zakresu, w którym barki czują się komfortowo.',
      'Wersja łatwiejsza: dipy z gumą lub na maszynie ze wspomaganiem; trudniejsza: z obciążeniem na pasie.',
    ],
  },
  'bench-press-smith': {
    steps: [
      'Ustaw ławkę pod suwnicą tak, aby sztanga opadała na dolną część klatki.',
      'Połóż się, chwyć sztangę nieco szerzej niż barki i ściągnij łopatki.',
      'Odblokuj sztangę, obracając nadgarstki, i ustaw ją nad klatką.',
      'Z wdechem opuść sztangę kontrolowanie do klatki.',
      'Z wydechem wypchnij sztangę w górę, a po serii zablokuj ją na hakach.',
    ],
    mistakes: [
      'Złe ustawienie ławki — tor suwnicy wymusza nienaturalną pozycję barków.',
      'Odbijanie sztangi od klatki — odbiera pracę mięśniom i obciąża mostek.',
      'Zapominanie o ustawieniu ograniczników — brak zabezpieczenia przy upadku mięśniowym.',
    ],
    tips: [
      'Ustaw ograniczniki tuż poniżej najniższej pozycji sztangi, aby bezpiecznie trenować do upadku.',
      'Suwnica stabilizuje ruch, więc możesz skupić się na czuciu klatki.',
    ],
  },
  'deadlift-barbell': {
    steps: [
      'Stań ze stopami na szerokość bioder, a sztangę ustaw nad środkiem stóp.',
      'Zegnij biodra i kolana, chwyć sztangę tuż na zewnątrz nóg, mniej więcej na szerokość barków, i ustaw proste plecy.',
      'Weź głęboki wdech w brzuch, napnij tułów i przyciągnij sztangę do nóg.',
      'Wstań, prowadząc sztangę blisko nóg i prostując jednocześnie biodra oraz kolana.',
      'Na górze wyprostuj biodra bez odchylania się do tyłu.',
      'Opuść sztangę tym samym torem, najpierw cofając biodra, a potem zginając kolana.',
    ],
    mistakes: [
      'Zaokrąglanie pleców — znacznie zwiększa obciążenie kręgosłupa.',
      'Sztanga oddalona od nóg — wydłuża dźwignię i przeciąża dolny odcinek pleców.',
      'Zbyt wczesne prostowanie kolan — ruch zamienia się w skłon i obciąża lędźwie.',
      'Przeprost w odcinku lędźwiowym na górze — niepotrzebnie obciąża kręgosłup.',
    ],
    tips: [
      'Kontroluj zakres i neutralną pozycję kręgosłupa w każdym powtórzeniu, a ciężar zwiększaj stopniowo.',
      'Myśl o odpychaniu podłogi nogami zamiast o ciągnięciu sztangi rękami.',
      'Przy cięższych seriach możesz użyć chwytu mieszanego lub pasków.',
    ],
  },
  'pull-up': {
    steps: [
      'Chwyć drążek nachwytem nieco szerzej niż barki i zawiśnij na prostych rękach.',
      'Napnij brzuch i ściągnij łopatki w dół, zanim zaczniesz ruch.',
      'Z wydechem podciągnij się, prowadząc łokcie w dół, aż broda znajdzie się nad drążkiem.',
      'Z wdechem opuść się powoli do pełnego wyprostu rąk.',
    ],
    mistakes: [
      'Bujanie się i wymachy nogami — pęd zastępuje pracę mięśni pleców.',
      'Niepełny zakres ruchu — ograniczasz pracę najszerszych grzbietu.',
      'Wysuwanie brody do przodu i unoszenie barków do uszu — obciąża kark.',
    ],
    tips: [
      'Wersja łatwiejsza: podciąganie z gumą, na maszynie ze wspomaganiem lub same negatywy.',
      'Wersja trudniejsza: podciąganie z obciążeniem na pasie.',
      'Myśl o przyciąganiu łokci do kieszeni, a nie o ciągnięciu rękami.',
    ],
  },
  'chin-up': {
    steps: [
      'Chwyć drążek podchwytem na szerokość barków i zawiśnij na prostych rękach.',
      'Napnij brzuch i ściągnij łopatki w dół.',
      'Z wydechem podciągnij się, aż broda znajdzie się nad drążkiem.',
      'Z wdechem opuść się powoli do pełnego wyprostu rąk.',
    ],
    mistakes: [
      'Bujanie się i podrzucanie bioder — pęd zastępuje pracę mięśni.',
      'Brak pełnego wyprostu na dole — skraca zakres ruchu.',
      'Zbyt wąski chwyt — może przeciążać nadgarstki i łokcie.',
    ],
    tips: [
      'Podchwyt mocniej angażuje bicepsy, więc często jest łatwiejszy niż nachwyt.',
      'Wersja łatwiejsza: z gumą lub same negatywy; trudniejsza: z obciążeniem na pasie.',
    ],
  },
  'lat-pulldown': {
    steps: [
      'Ustaw wałki tak, aby blokowały uda, i usiądź pod wyciągiem.',
      'Chwyć drążek nachwytem szerzej niż barki i lekko odchyl tułów do tyłu.',
      'Ściągnij łopatki w dół, a następnie z wydechem przyciągnij drążek do górnej części klatki.',
      'Zatrzymaj ruch na chwilę i napnij mięśnie najszerszego grzbietu.',
      'Z wdechem powoli prowadź drążek w górę do pełnego wyprostu rąk.',
    ],
    mistakes: [
      'Ściąganie drążka za głowę — wymusza niekorzystną pozycję barków i karku.',
      'Mocne odchylanie się do tyłu — ruch zamienia się w wiosłowanie siłą bezwładności.',
      'Ciągnięcie samymi rękami — praca przechodzi na bicepsy zamiast na plecy.',
    ],
    tips: [
      'Wyobraź sobie, że dłonie to haki, a ciągniesz łokciami w dół.',
      'Kontroluj powrót drążka przez 2–3 sekundy.',
    ],
  },
  'lat-pulldown-close': {
    steps: [
      'Zamocuj wąski uchwyt (trójkąt lub V) i usiądź z udami pod wałkami.',
      'Chwyć uchwyt chwytem neutralnym i lekko odchyl tułów do tyłu.',
      'Z wydechem przyciągnij uchwyt do górnej części klatki, prowadząc łokcie blisko tułowia.',
      'Zatrzymaj ruch na chwilę, ściągając łopatki w dół i do tyłu.',
      'Z wdechem powoli wróć do pełnego wyprostu rąk.',
    ],
    mistakes: [
      'Zbyt mocne odchylenie tułowia — praca przechodzi na dolną część pleców.',
      'Unoszenie barków w dolnej fazie — angażuje kaptury zamiast najszerszych grzbietu.',
      'Skracanie zakresu w górze — tracisz rozciągnięcie mięśni pleców.',
    ],
    tips: [
      'Wąski uchwyt pozwala na większy zakres ruchu i mocne rozciągnięcie w górze.',
      'Prowadź łokcie w stronę bioder, a nie do tyłu.',
    ],
  },
  'bent-over-row-barbell': {
    steps: [
      'Stań ze stopami na szerokość bioder i chwyć sztangę nachwytem nieco szerzej niż barki.',
      'Pochyl tułów do ok. 45°, cofając biodra i lekko uginając kolana, przy prostych plecach.',
      'Weź wdech, napnij brzuch i przyciągnij sztangę do dolnej części brzucha.',
      'Ściągnij łopatki na górze ruchu, a następnie wydychaj powietrze.',
      'Opuść sztangę kontrolowanie do pełnego wyprostu rąk, utrzymując pochylenie tułowia.',
    ],
    mistakes: [
      'Zaokrąglanie pleców — zwiększa obciążenie kręgosłupa.',
      'Prostowanie tułowia przy każdym powtórzeniu — pęd zastępuje pracę mięśni pleców.',
      'Szarpanie sztangą — traci się kontrolę i napięcie mięśni.',
    ],
    tips: [
      'Kontroluj zakres i neutralną pozycję kręgosłupa, a ciężar dobierz tak, by tułów pozostał nieruchomy.',
      'Podchwyt mocniej angażuje bicepsy i dolną część najszerszych grzbietu.',
    ],
  },
  'row-dumbbell': {
    steps: [
      'Oprzyj kolano i dłoń jednej strony o ławkę, druga noga stoi na podłodze.',
      'Chwyć hantel wolną ręką i ustaw plecy prosto, równolegle do podłogi.',
      'Z wydechem przyciągnij hantel w stronę biodra, prowadząc łokieć blisko tułowia.',
      'Zatrzymaj ruch na górze i ściągnij łopatkę.',
      'Z wdechem opuść hantel powoli do pełnego wyprostu ręki.',
    ],
    mistakes: [
      'Skręcanie tułowia przy podnoszeniu — pęd zastępuje pracę pleców.',
      'Ciągnięcie hantla do barku zamiast do biodra — więcej pracy przejmuje biceps, a mniej plecy.',
      'Zaokrąglanie pleców — obciąża kręgosłup.',
    ],
    tips: [
      'Wyobraź sobie, że ciągniesz łokciem, a dłoń tylko trzyma hantel.',
      'Pozwól łopatce wysunąć się na dole, aby mocniej rozciągnąć mięsień.',
    ],
  },
  'seated-cable-row': {
    steps: [
      'Usiądź przy wyciągu dolnym, oprzyj stopy o platformę i lekko ugnij kolana.',
      'Chwyć uchwyt, wyprostuj plecy i ustaw tułów pionowo.',
      'Z wydechem przyciągnij uchwyt do brzucha, prowadząc łokcie blisko tułowia.',
      'Ściągnij łopatki i zatrzymaj ruch na sekundę.',
      'Z wdechem wyprostuj ręce, pozwalając łopatkom lekko się wysunąć, bez zaokrąglania pleców.',
    ],
    mistakes: [
      'Bujanie tułowiem w przód i w tył — pęd zastępuje pracę mięśni pleców.',
      'Zaokrąglanie dolnego odcinka pleców — przeciąża kręgosłup.',
      'Unoszenie barków do uszu — angażuje kaptury zamiast mięśni grzbietu.',
    ],
    tips: [
      'Tułów może się lekko pochylić na końcu ruchu, ale nie wykorzystuj go do szarpania.',
      'Różne uchwyty (wąski, szeroki) akcentują różne części pleców.',
    ],
  },
  't-bar-row': {
    steps: [
      'Stań okrakiem nad sztangą T-bar i chwyć uchwyt obiema rękami.',
      'Pochyl tułów do ok. 45°, cofnij biodra i lekko ugnij kolana.',
      'Weź wdech, napnij brzuch i przyciągnij ciężar w stronę klatki lub brzucha.',
      'Ściągnij łopatki na górze ruchu i wydychaj powietrze.',
      'Opuść ciężar kontrolowanie, utrzymując proste plecy.',
    ],
    mistakes: [
      'Zaokrąglanie pleców — zwiększa obciążenie kręgosłupa.',
      'Prostowanie tułowia przy każdym powtórzeniu — ruch zamienia się w szarpanie.',
      'Zbyt duży ciężar — skraca zakres i odbiera pracę mięśniom pleców.',
    ],
    tips: [
      'Kontroluj zakres i neutralną pozycję kręgosłupa przez całą serię.',
      'Użyj mniejszych talerzy, aby zwiększyć zakres ruchu.',
    ],
  },
  'machine-row': {
    steps: [
      'Ustaw siedzisko tak, aby uchwyty były na wysokości dolnej części klatki.',
      'Usiądź, oprzyj klatkę o poduszkę i chwyć uchwyty.',
      'Z wydechem przyciągnij uchwyty, prowadząc łokcie do tyłu i ściągając łopatki.',
      'Zatrzymaj ruch na sekundę w pełnym skurczu.',
      'Z wdechem powoli wyprostuj ręce, bez odkładania ciężaru na stos.',
    ],
    mistakes: [
      'Odrywanie klatki od poduszki — ruch zamienia się w bujanie tułowiem.',
      'Unoszenie barków do uszu — angażuje kaptury zamiast mięśni grzbietu.',
      'Skracanie zakresu ruchu — ogranicza pracę mięśni pleców.',
    ],
    tips: [
      'Maszyna dobrze sprawdza się do dobijania serii, bo stabilizuje tułów.',
      'Skup się na ruchu łopatek, a nie samych rąk.',
    ],
  },
  'straight-arm-pulldown': {
    steps: [
      'Zamocuj drążek lub linę na wyciągu górnym i stań przodem do maszyny.',
      'Chwyć uchwyt, cofnij się o krok i pochyl tułów lekko do przodu z prostymi plecami.',
      'Z lekko ugiętymi łokciami z wydechem ściągnij uchwyt łukiem do ud.',
      'Zatrzymaj ruch i napnij mięśnie najszerszego grzbietu.',
      'Z wdechem powoli prowadź uchwyt w górę do wysokości głowy.',
    ],
    mistakes: [
      'Zginanie i prostowanie łokci — ruch zamienia się w prostowanie ramion na triceps.',
      'Bujanie tułowiem — pęd zastępuje pracę pleców.',
      'Zbyt duży ciężar — uniemożliwia utrzymanie prostych rąk i kontrolę.',
    ],
    tips: [
      'Dobre ćwiczenie na wyczucie pracy najszerszego grzbietu przed podciąganiem.',
      'Myśl o dociskaniu drążka do ud łokciami, a nie dłońmi.',
    ],
  },
  'back-extension': {
    steps: [
      'Ustaw ławkę tak, aby górna krawędź poduszek była tuż pod biodrami, a stopy zablokuj pod wałkami.',
      'Skrzyżuj ręce na klatce lub trzymaj obciążenie przy klatce.',
      'Z wdechem opuść tułów powoli w dół, zachowując proste plecy.',
      'Z wydechem unieś tułów do linii prostej z nogami, napinając pośladki.',
    ],
    mistakes: [
      'Przeprost w górnej fazie — nadmiernie obciąża odcinek lędźwiowy.',
      'Gwałtowne wymachy tułowiem — pęd zastępuje pracę mięśni i obciąża kręgosłup.',
      'Poduszki ustawione za wysoko — ogranicza zakres i pracę bioder.',
    ],
    tips: [
      'Kończ ruch w linii prostej z nogami i kontroluj zakres w każdym powtórzeniu.',
      'Wersja trudniejsza: trzymaj talerz przy klatce.',
    ],
  },
  'shrug-barbell': {
    steps: [
      'Stań prosto, trzymając sztangę nachwytem na szerokość barków na wyprostowanych rękach.',
      'Napnij brzuch i utrzymuj neutralną pozycję głowy.',
      'Z wydechem unieś barki pionowo w stronę uszu.',
      'Zatrzymaj ruch na sekundę w górnej pozycji.',
      'Z wdechem powoli opuść barki do pełnego rozciągnięcia.',
    ],
    mistakes: [
      'Krążenie barkami — nie zwiększa pracy mięśni, a obciąża stawy.',
      'Zginanie łokci — angażuje bicepsy zamiast kapturów.',
      'Wysuwanie głowy do przodu — przeciąża kark.',
    ],
    tips: [
      'Przy dużych ciężarach używaj pasków, aby chwyt nie ograniczał serii.',
      'Pauza w górnej pozycji daje lepsze czucie mięśnia niż szybkie powtórzenia.',
    ],
  },
  'shrug-dumbbell': {
    steps: [
      'Stań prosto z hantlami w dłoniach po bokach ciała, dłonie zwrócone do ud.',
      'Napnij brzuch i utrzymuj neutralną pozycję głowy.',
      'Z wydechem unieś barki pionowo w stronę uszu.',
      'Zatrzymaj ruch na sekundę w górnej pozycji.',
      'Z wdechem powoli opuść barki do pełnego rozciągnięcia.',
    ],
    mistakes: [
      'Krążenie barkami — nie zwiększa pracy mięśni, a obciąża stawy.',
      'Zginanie łokci — angażuje bicepsy zamiast kapturów.',
      'Zbyt szybkie powtórzenia — tracisz napięcie w górnej fazie.',
    ],
    tips: [
      'Hantle pozwalają na bardziej naturalny tor ruchu niż sztanga.',
      'Przy dużych ciężarach używaj pasków.',
    ],
  },
  'overhead-press-barbell': {
    steps: [
      'Stań ze stopami na szerokość bioder, a sztangę oprzyj na przedniej części barków.',
      'Chwyć sztangę nieco szerzej niż barki, łokcie lekko przed sztangą.',
      'Weź wdech, napnij brzuch i pośladki, aby ustabilizować tułów.',
      'Wypchnij sztangę pionowo nad głowę, cofając lekko głowę, by ją przepuścić.',
      'Na górze wsuń głowę pod sztangę i wydychaj powietrze.',
      'Opuść sztangę kontrolowanie na przednią część barków.',
    ],
    mistakes: [
      'Nadmierne odchylanie tułowia do tyłu — przeciąża odcinek lędźwiowy.',
      'Wyciskanie sztangi przed głową zamiast nad nią — wydłuża dźwignię i obciąża barki.',
      'Pomaganie sobie nogami — ćwiczenie zamienia się w push press (wyciskanie z pomocą nóg).',
    ],
    tips: [
      'Kontroluj zakres ruchu i nie forsuj pozycji nad głową, jeśli barki tracą komfort.',
      'Ściskaj pośladki przez całą serię, aby nie wyginać się w łuk.',
    ],
  },
  'shoulder-press-dumbbell': {
    steps: [
      'Usiądź na ławce z oparciem ustawionym pionowo i unieś hantle na wysokość barków.',
      'Ustaw dłonie wnętrzem do przodu lub lekko do środka, łokcie nieco przed tułowiem.',
      'Z wydechem wypchnij hantle nad głowę, zbliżając je do siebie.',
      'Z wdechem opuść hantle powoli do wysokości barków.',
    ],
    mistakes: [
      'Odrywanie pleców od oparcia — przeciąża odcinek lędźwiowy.',
      'Zbyt głębokie opuszczanie hantli — nadmiernie obciąża stawy barkowe.',
      'Uderzanie hantlami o siebie w górze — traci się napięcie mięśni.',
    ],
    tips: [
      'Kontroluj zakres i schodź tylko tak nisko, jak pozwalają barki.',
      'Ustawienie łokci lekko do przodu jest zwykle wygodniejsze dla stawów.',
    ],
  },
  'arnold-press': {
    steps: [
      'Usiądź na ławce z oparciem i trzymaj hantle przed sobą na wysokości barków, dłonie zwrócone do twarzy, łokcie przed tułowiem.',
      'Z wydechem wyciskaj hantle w górę, jednocześnie obracając dłonie na zewnątrz.',
      'Na górze dłonie powinny być zwrócone do przodu, a ręce prawie wyprostowane.',
      'Z wdechem opuść hantle, wykonując obrót w przeciwną stronę do pozycji wyjściowej.',
    ],
    mistakes: [
      'Zbyt szybkie wykonanie obrotu — tracisz kontrolę i napięcie barków.',
      'Odchylanie tułowia — przeciąża odcinek lędźwiowy.',
      'Zbyt duży ciężar — uniemożliwia płynny obrót i pełny zakres.',
    ],
    tips: [
      'Użyj lżejszych hantli niż do zwykłego wyciskania.',
      'Prowadź ruch płynnie i spokojnie, bez przerw między fazami obrotu.',
    ],
  },
  'lateral-raise-dumbbell': {
    steps: [
      'Stań prosto z hantlami po bokach ciała, lekko ugnij łokcie.',
      'Stój prosto z uniesioną klatką i napnij brzuch.',
      'Z wydechem unieś hantle bokiem do wysokości barków, prowadząc ruch łokciami.',
      'Zatrzymaj ruch na chwilę w górnej pozycji.',
      'Z wdechem powoli opuść hantle do pozycji wyjściowej.',
    ],
    mistakes: [
      'Bujanie tułowiem — pęd zastępuje pracę środkowej części barków.',
      'Unoszenie hantli powyżej barków — angażuje kaptury zamiast barków.',
      'Zbyt duży ciężar — skraca zakres i odbiera kontrolę nad ruchem.',
    ],
    tips: [
      'Wybierz lekkie hantle i skup się na kontrolowanym tempie.',
      'Wyobraź sobie, że odpychasz hantle na boki, a nie w górę.',
    ],
  },
  'lateral-raise-cable': {
    steps: [
      'Ustaw wyciąg w najniższej pozycji i stań bokiem do maszyny.',
      'Chwyć uchwyt ręką dalszą od wyciągu, drugą ręką przytrzymaj się maszyny.',
      'Z wydechem unieś rękę bokiem do wysokości barku, z lekko ugiętym łokciem.',
      'Zatrzymaj ruch na chwilę w górnej pozycji.',
      'Z wdechem powoli opuść rękę, nie pozwalając, by ciężar opadł na stos.',
    ],
    mistakes: [
      'Przechylanie tułowia — pęd zastępuje pracę barku.',
      'Unoszenie barku do ucha — angażuje kaptur zamiast barku.',
      'Szarpanie na początku ruchu — traci się stałe napięcie, które daje wyciąg.',
    ],
    tips: [
      'Wyciąg zapewnia napięcie w całym zakresie ruchu, także na dole.',
      'Prowadź linkę za plecami lub przed sobą, aby zmienić kąt pracy.',
    ],
  },
  'front-raise-dumbbell': {
    steps: [
      'Stań prosto z hantlami przed udami, dłonie zwrócone do ciała.',
      'Napnij brzuch i lekko ugnij łokcie.',
      'Z wydechem unieś hantle przed sobą do wysokości barków.',
      'Zatrzymaj ruch na chwilę w górnej pozycji.',
      'Z wdechem powoli opuść hantle do pozycji wyjściowej.',
    ],
    mistakes: [
      'Bujanie tułowiem — pęd zastępuje pracę przedniej części barków.',
      'Unoszenie hantli wyraźnie ponad barki — angażuje kaptury i obciąża stawy.',
      'Zbyt duży ciężar — wymusza odchylanie się do tyłu.',
    ],
    tips: [
      'Możesz wykonywać ruch naprzemiennie, aby łatwiej kontrolować tułów.',
      'Przednia część barków pracuje mocno przy wyciskaniach, więc zwykle wystarczą małe ciężary.',
    ],
  },
  'reverse-fly-dumbbell': {
    steps: [
      'Stań ze stopami na szerokość bioder i pochyl tułów prawie równolegle do podłogi z prostymi plecami.',
      'Trzymaj hantle pod klatką, dłonie zwrócone do siebie, łokcie lekko ugięte.',
      'Z wydechem unieś hantle bokiem do wysokości barków.',
      'Zatrzymaj ruch na chwilę, czując pracę tylnej części barków.',
      'Z wdechem powoli opuść hantle do pozycji wyjściowej.',
    ],
    mistakes: [
      'Unoszenie barków w stronę uszu — pracę przejmują kaptury, a szyja niepotrzebnie się napina.',
      'Unoszenie tułowia w trakcie serii — pęd zastępuje pracę barków.',
      'Zaokrąglanie pleców — zwiększa obciążenie kręgosłupa.',
    ],
    tips: [
      'Wersja łatwiejsza: wykonuj ćwiczenie z klatką opartą o ławkę skośną.',
      'Wybierz lekkie hantle — tylna część barków to mały mięsień.',
    ],
  },
  'face-pull': {
    steps: [
      'Zamocuj linę na wyciągu na wysokości twarzy i chwyć jej końce tak, aby dłonie były zwrócone do siebie, a kciuki w twoją stronę.',
      'Cofnij się o krok, aby ręce były wyprostowane, a lina napięta.',
      'Z wydechem przyciągnij linę w stronę twarzy, rozciągając jej końce na boki.',
      'Na końcu ruchu obróć ręce na zewnątrz tak, aby dłonie znalazły się obok uszu.',
      'Z wdechem powoli wyprostuj ręce do pozycji wyjściowej.',
    ],
    mistakes: [
      'Odchylanie się do tyłu — pęd zastępuje pracę barków.',
      'Opuszczanie łokci poniżej barków — praca przechodzi na mięśnie pleców.',
      'Zbyt duży ciężar — uniemożliwia pełną rotację na zewnątrz.',
    ],
    tips: [
      'Utrzymuj łokcie wysoko, na wysokości barków lub wyżej.',
      'Dobre ćwiczenie na postawę i zdrowie barków — używaj umiarkowanego ciężaru.',
    ],
  },
};
