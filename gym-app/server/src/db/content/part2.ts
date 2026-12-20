import type { ExerciseContent } from './types.js';

export const contentPart2: Record<string, ExerciseContent> = {
  'shoulder-press-machine': {
    steps: [
      'Ustaw wysokość siedziska tak, aby uchwyty znalazły się między wysokością barków a uszu.',
      'Usiądź, oprzyj plecy i głowę o oparcie, a stopy postaw płasko na podłodze.',
      'Chwyć uchwyty, łokcie trzymaj lekko z przodu tułowia, nie w jednej linii z barkami.',
      'Z wydechem wypchnij uchwyty w górę, aż ramiona prawie się wyprostują.',
      'Z wdechem powoli opuść uchwyty do pozycji wyjściowej, zachowując napięcie mięśni.',
    ],
    mistakes: [
      'Odrywanie pleców od oparcia — zamienia ruch w wyciskanie skośne i obciąża odcinek lędźwiowy.',
      'Pełne blokowanie łokci w górze — zdejmuje napięcie z barków i obciąża stawy łokciowe.',
      'Zbyt wysoko ustawione siedzisko — uchwyty startują za nisko, co wymusza nadmierny zakres i niepotrzebnie obciąża stawy barkowe.',
      'Gwałtowne opuszczanie ciężaru — uderzanie płytami traci kontrolę i zwiększa ryzyko urazu.',
    ],
    tips: [
      'Maszyna prowadzi tor ruchu, więc to dobry wybór do bezpiecznego dojścia do upadku mięśniowego.',
      'Opuszczaj ciężar przez 2–3 sekundy, by lepiej poczuć pracę przedniego i bocznego aktonu naramiennego.',
    ],
  },
  'upright-row': {
    steps: [
      'Stań prosto, stopy na szerokość bioder, chwyć sztangę nachwytem nieco szerzej niż barki.',
      'Trzymaj sztangę przed udami, napnij brzuch i ściągnij łopatki w dół.',
      'Z wydechem prowadź sztangę blisko ciała w górę, unosząc łokcie wyżej niż nadgarstki.',
      'Zatrzymaj ruch, gdy łokcie znajdą się mniej więcej na wysokości barków.',
      'Z wdechem powoli opuść sztangę do pozycji wyjściowej.',
    ],
    mistakes: [
      'Zbyt wąski chwyt — zwiększa rotację wewnętrzną barków i ryzyko ich przeciążenia.',
      'Unoszenie sztangi wyżej niż barki — może powodować konflikt podbarkowy i ból stawu.',
      'Bujanie tułowiem — przenosi pracę na plecy i nogi zamiast na barki.',
      'Prowadzenie sztangi daleko od ciała — obciąża odcinek lędźwiowy i zmniejsza kontrolę.',
    ],
    tips: [
      'Myśl o prowadzeniu ruchu łokciami, a nie dłońmi — lepiej poczujesz boczny akton barków.',
      'Przy dyskomforcie w barkach skróć zakres lub wybierz unoszenie hantli bokiem.',
    ],
  },
  'bicep-curl-barbell': {
    steps: [
      'Stań prosto, stopy na szerokość bioder, chwyć sztangę podchwytem na szerokość barków.',
      'Ramiona trzymaj przy tułowiu, łokcie lekko z przodu bioder, łopatki ściągnięte.',
      'Z wydechem ugnij ramiona, unosząc sztangę łukiem w kierunku klatki piersiowej.',
      'Na górze napnij mocno bicepsy, nie wysuwając łokci do przodu.',
      'Z wdechem powoli opuść sztangę do niemal pełnego wyprostu ramion.',
    ],
    mistakes: [
      'Bujanie tułowiem — przenosi pracę z bicepsa na plecy i zwiększa ryzyko kontuzji.',
      'Wysuwanie łokci do przodu — angażuje przedni akton barków i skraca pracę bicepsa.',
      'Opuszczanie sztangi bez kontroli — traci się fazę ekscentryczną i obciąża ścięgna.',
      'Niepełny zakres ruchu — ogranicza bodziec dla mięśnia.',
    ],
    tips: [
      'Jeśli prosta sztanga obciąża nadgarstki, użyj gryfu łamanego.',
      'Dobierz ciężar, który pozwala wykonać wszystkie powtórzenia bez odchylania tułowia.',
    ],
  },
  'bicep-curl-dumbbell': {
    steps: [
      'Stań prosto z hantlami w dłoniach, ramiona wzdłuż tułowia, dłonie zwrócone do przodu.',
      'Napnij brzuch i trzymaj łokcie blisko boków.',
      'Z wydechem ugnij ramiona, unosząc hantle w stronę barków.',
      'Na górze zatrzymaj ruch na chwilę i napnij bicepsy.',
      'Z wdechem powoli opuść hantle do niemal pełnego wyprostu.',
    ],
    mistakes: [
      'Bujanie tułowiem — przenosi pracę z bicepsa na plecy i zwiększa ryzyko kontuzji.',
      'Odsuwanie łokci od tułowia — zmniejsza zaangażowanie bicepsa na rzecz barków.',
      'Zbyt szybkie opuszczanie — tracisz najbardziej wartościową fazę ruchu.',
    ],
    tips: [
      'Możesz zaczynać z dłońmi skierowanymi do ud i obracać je na zewnątrz w trakcie uginania (supinacja).',
      'Wykonuj ruch naprzemiennie, aby lepiej skupić się na każdej ręce.',
    ],
  },
  'hammer-curl': {
    steps: [
      'Stań prosto z hantlami w dłoniach, kciuki skierowane do przodu, dłonie zwrócone do siebie.',
      'Łokcie trzymaj przy tułowiu, a barki ściągnięte w dół.',
      'Z wydechem ugnij ramiona, utrzymując chwyt neutralny przez cały ruch.',
      'Unieś hantle do wysokości barków i krótko zatrzymaj ruch.',
      'Z wdechem powoli opuść hantle do pozycji wyjściowej.',
    ],
    mistakes: [
      'Bujanie tułowiem — przenosi pracę na plecy i odciąża ramiona.',
      'Obracanie nadgarstków w trakcie ruchu — zmienia ćwiczenie w zwykłe uginanie i zmniejsza pracę mięśnia ramienno-promieniowego.',
      'Wysuwanie łokci do przodu — skraca zakres i angażuje barki.',
    ],
    tips: [
      'Ćwiczenie mocno angażuje mięsień ramienny i przedramiona, dlatego dobrze uzupełnia klasyczne uginanie.',
      'Możesz prowadzić hantle skośnie przez tułów w stronę przeciwnego barku dla odmiany bodźca.',
    ],
  },
  'preacher-curl': {
    steps: [
      'Ustaw siedzisko modlitewnika tak, aby pachy opierały się o górną krawędź podpórki.',
      'Chwyć sztangę podchwytem na szerokość barków, tylną część ramion połóż płasko na podpórce.',
      'Z wydechem ugnij ramiona, unosząc sztangę w stronę barków.',
      'Zatrzymaj ruch tuż przed pionem przedramion, by nie stracić napięcia.',
      'Z wdechem powoli opuść sztangę, prawie prostując ramiona.',
    ],
    mistakes: [
      'Gwałtowne opuszczanie do pełnego wyprostu — mocno obciąża ścięgno bicepsa i staw łokciowy.',
      'Odrywanie ramion od podpórki — pozwala oszukiwać ruch barkami.',
      'Zbyt duży ciężar — wymusza bujanie i skraca zakres ruchu.',
    ],
    tips: [
      'Kontroluj dolną fazę ruchu — tam biceps jest najbardziej rozciągnięty i najbardziej narażony na przeciążenie.',
      'Gryf łamany zmniejsza nacisk na nadgarstki.',
    ],
  },
  'incline-curl-dumbbell': {
    steps: [
      'Ustaw ławkę pod kątem ok. 45–60 stopni i usiądź, opierając plecy i głowę.',
      'Opuść ramiona swobodnie w dół z hantlami, dłonie skierowane do przodu.',
      'Z wydechem ugnij ramiona, trzymając łokcie skierowane w dół i nieruchome.',
      'Na górze napnij bicepsy bez wysuwania łokci do przodu.',
      'Z wdechem powoli opuść hantle do pełnego rozciągnięcia bicepsa.',
    ],
    mistakes: [
      'Wysuwanie łokci do przodu — skraca rozciągnięcie bicepsa, które jest główną zaletą tego wariantu.',
      'Odrywanie pleców od ławki — zamienia ruch w bujanie tułowiem.',
      'Zbyt duży ciężar — w pozycji rozciągnięcia grozi przeciążeniem przedniej części barku.',
    ],
    tips: [
      'Użyj lżejszych hantli niż przy uginaniu stojąc — pozycja na skosie jest wyraźnie trudniejsza.',
      'Zatrzymaj się na sekundę w dolnej pozycji, by poczuć rozciągnięcie mięśnia.',
    ],
  },
  'cable-curl': {
    steps: [
      'Ustaw wyciąg w najniższej pozycji i załóż prosty lub łamany drążek.',
      'Chwyć drążek podchwytem na szerokość barków, stań blisko wyciągu i napnij brzuch.',
      'Z wydechem ugnij ramiona, trzymając łokcie przy tułowiu.',
      'Na górze zatrzymaj ruch i mocno napnij bicepsy.',
      'Z wdechem powoli opuść drążek, nie pozwalając, by ciężar opadł na stos.',
    ],
    mistakes: [
      'Odchylanie tułowia do tyłu — przenosi pracę na plecy i odcinek lędźwiowy.',
      'Stanie zbyt daleko od wyciągu — zmienia kąt linki i ciągnie ramiona do przodu.',
      'Odsuwanie łokci od tułowia — zmniejsza pracę bicepsa.',
    ],
    tips: [
      'Wyciąg utrzymuje stałe napięcie w całym zakresie, więc dobrze sprawdza się na końcu treningu ramion.',
      'Możesz użyć liny, aby wykonać wariant młotkowy.',
    ],
  },
  'concentration-curl': {
    steps: [
      'Usiądź na ławce, rozstaw szeroko nogi i chwyć hantel jedną ręką.',
      'Oprzyj tylną część ramienia o wewnętrzną stronę uda, ramię opuszczone w dół.',
      'Z wydechem ugnij ramię, unosząc hantel w stronę barku.',
      'Na górze zatrzymaj ruch i mocno napnij biceps.',
      'Z wdechem powoli opuść hantel do niemal pełnego wyprostu.',
    ],
    mistakes: [
      'Pomaganie sobie tułowiem — prostowanie pleców podczas uniesienia odciąża biceps.',
      'Odrywanie ramienia od uda — traci się stabilizację, która jest celem tego ćwiczenia.',
      'Zbyt szybkie tempo — ogranicza czucie mięśnia.',
    ],
    tips: [
      'Wolne tempo i pauza na górze pomagają skupić się na pracy jednego bicepsa.',
      'Zacznij serię słabszą ręką, a drugą wykonaj tyle samo powtórzeń.',
    ],
  },
  'triceps-pushdown': {
    steps: [
      'Załóż prosty lub łamany drążek na górny wyciąg i chwyć go nachwytem na szerokość barków.',
      'Stań blisko wyciągu, lekko pochyl tułów, łokcie przyciśnij do boków.',
      'Z wydechem wyprostuj ramiona, pchając drążek w dół do ud.',
      'Na dole mocno napnij triceps, nie ruszając łokciami.',
      'Z wdechem powoli pozwól przedramionom wrócić w górę do kąta ok. 90 stopni lub nieco wyżej.',
    ],
    mistakes: [
      'Odrywanie łokci od tułowia — angażuje barki i klatkę zamiast tricepsa.',
      'Pochylanie się nad drążkiem i dociskanie ciężarem ciała — skraca pracę tricepsa.',
      'Pozwalanie, by drążek wracał zbyt wysoko — łokcie unoszą się i traci się napięcie.',
    ],
    tips: [
      'Wyobraź sobie, że łokcie są przypięte do boków — rusza się tylko przedramię.',
      'Dobierz ciężar, przy którym utrzymasz nieruchomy tułów do ostatniego powtórzenia.',
    ],
  },
  'triceps-pushdown-rope': {
    steps: [
      'Załóż linę na górny wyciąg i chwyć jej końce chwytem neutralnym.',
      'Stań blisko wyciągu, lekko pochyl tułów i przyciśnij łokcie do boków.',
      'Z wydechem wyprostuj ramiona, pchając linę w dół.',
      'Na dole rozsuń końce liny na boki i mocno napnij triceps.',
      'Z wdechem powoli wróć do pozycji wyjściowej, trzymając łokcie w miejscu.',
    ],
    mistakes: [
      'Ruch łokciami do przodu i do tyłu — angażuje barki i zmniejsza pracę tricepsa.',
      'Brak rozsunięcia liny na dole — tracisz najmocniejszy skurcz mięśnia.',
      'Zbyt duży ciężar — wymusza pochylanie tułowia i dociskanie liny masą ciała.',
    ],
    tips: [
      'Lina pozwala na naturalną pracę nadgarstków, więc jest wygodniejsza przy dyskomforcie w łokciach.',
      'Zrób krótką pauzę na dole, aby lepiej poczuć boczną głowę tricepsa.',
    ],
  },
  'skullcrusher': {
    steps: [
      'Połóż się na ławce płaskiej i chwyć sztangę (najlepiej łamaną) nachwytem na szerokość barków.',
      'Wyprostuj ramiona i odchyl je lekko w stronę głowy, tak by sztanga była nad oczami, nie nad klatką.',
      'Z wdechem uginaj łokcie, opuszczając sztangę tuż za głowę, a nie na czoło.',
      'Utrzymuj łokcie skierowane do sufitu i nie rozchylaj ich na boki.',
      'Z wydechem wyprostuj ramiona, wracając do pozycji wyjściowej.',
    ],
    mistakes: [
      'Rozchylanie łokci na boki — zmniejsza pracę tricepsa i obciąża stawy łokciowe.',
      'Ruch w stawie barkowym — zamienia ćwiczenie w wyciskanie i odciąża triceps.',
      'Zbyt szybkie opuszczanie — grozi uderzeniem sztangą i przeciążeniem łokci.',
    ],
    tips: [
      'Zacznij od lekkiego ciężaru i kontroluj zakres — przy bólu łokci skróć ruch.',
      'Opuszczanie sztangi za głowę mocniej rozciąga długą głowę tricepsa.',
    ],
  },
  'overhead-triceps-extension': {
    steps: [
      'Usiądź na ławce z oparciem lub stań stabilnie, chwyć jeden hantel oburącz pod talerzem.',
      'Unieś hantel nad głowę na wyprostowanych ramionach, łokcie skierowane do przodu.',
      'Z wdechem uginaj łokcie, opuszczając hantel za głowę.',
      'Zejdź do wyraźnego rozciągnięcia tricepsa, nie rozchylając łokci.',
      'Z wydechem wyprostuj ramiona, wracając nad głowę.',
    ],
    mistakes: [
      'Rozchylanie łokci na boki — zmniejsza pracę tricepsa i obciąża barki.',
      'Wyginanie odcinka lędźwiowego — zwiększa nacisk na kręgosłup.',
      'Zbyt mały zakres ruchu — traci się rozciągnięcie długiej głowy tricepsa.',
    ],
    tips: [
      'Napnij brzuch i pośladki, aby utrzymać neutralne plecy.',
      'Możesz wykonywać ćwiczenie jednorącz z lżejszym hantlem, by poprawić kontrolę.',
    ],
  },
  'overhead-triceps-cable': {
    steps: [
      'Załóż linę na wyciąg ustawiony nisko lub średnio i chwyć jej końce oburącz.',
      'Odwróć się tyłem do wyciągu, zrób krok w przód i pochyl lekko tułów, ramiona nad głową.',
      'Z wdechem pozwól łokciom się ugiąć, aż poczujesz rozciągnięcie tricepsa.',
      'Z wydechem wyprostuj ramiona do przodu i w górę, utrzymując łokcie w miejscu.',
      'Powoli wróć do pozycji rozciągnięcia, kontrolując ciężar.',
    ],
    mistakes: [
      'Opuszczanie łokci w trakcie prostowania — zamienia ruch w pracę barków.',
      'Wyginanie pleców w łuk — przeciąża odcinek lędźwiowy.',
      'Zbyt duży ciężar — wyciąg ciągnie ramiona do tyłu i obciąża barki.',
    ],
    tips: [
      'Ustawienie w wykroku daje stabilniejszą pozycję niż równe ustawienie stóp.',
      'Wyciąg zapewnia stałe napięcie, dlatego wolne tempo daje tu dobry efekt czucia mięśnia.',
    ],
  },
  'close-grip-bench-press': {
    steps: [
      'Połóż się na ławce płaskiej, ściągnij łopatki i postaw stopy stabilnie na podłodze.',
      'Chwyć sztangę nachwytem na szerokość barków lub nieco węziej.',
      'Zdejmij sztangę i z wdechem opuść ją na dolną część klatki, łokcie blisko tułowia.',
      'Dotknij lekko klatki, nie odbijając sztangi.',
      'Z wydechem wypchnij sztangę w górę do wyprostu ramion.',
    ],
    mistakes: [
      'Zbyt wąski chwyt — przeciąża nadgarstki i łokcie bez dodatkowej korzyści.',
      'Rozchylanie łokci na boki — przenosi pracę na klatkę i obciąża barki.',
      'Odbijanie sztangi od klatki — zmniejsza kontrolę i zwiększa ryzyko urazu.',
    ],
    tips: [
      'Przy cięższych seriach korzystaj z asekuracji lub ustaw zabezpieczenia stojaka.',
      'Myśl o dociskaniu łokci do boków — to zwiększa udział tricepsa.',
    ],
  },
  'dips-triceps': {
    steps: [
      'Chwyć poręcze, wyprostuj ramiona i unieś ciało, trzymając tułów możliwie pionowo.',
      'Ściągnij łopatki w dół, a łokcie skieruj do tyłu.',
      'Z wdechem uginaj łokcie, opuszczając ciało, aż barki znajdą się na wysokości łokci lub tuż poniżej.',
      'Z wydechem wypchnij się w górę do wyprostu ramion.',
      'Przy wersji z obciążeniem zawieś ciężar na pasie i utrzymuj go stabilnie.',
    ],
    mistakes: [
      'Zbyt głębokie opuszczanie — mocno obciąża przednią część barków.',
      'Silne pochylenie tułowia — przenosi pracę na klatkę piersiową.',
      'Unoszenie barków do uszu — zmniejsza stabilność i obciąża stawy barkowe.',
      'Bujanie nogami — utrudnia kontrolę ruchu.',
    ],
    tips: [
      'Kontroluj zakres ruchu — schodź tylko tak nisko, jak pozwalają barki bez dyskomfortu.',
      'Jeśli to za trudne, użyj maszyny z odciążeniem lub gumy oporowej.',
    ],
  },
  'bench-dips': {
    steps: [
      'Usiądź na krawędzi ławki, oprzyj dłonie obok bioder, palcami do przodu.',
      'Przesuń biodra przed ławkę, nogi wyprostuj lub ugnij w kolanach.',
      'Z wdechem uginaj łokcie, opuszczając biodra blisko ławki.',
      'Zejdź do kąta ok. 90 stopni w łokciach, łokcie kieruj do tyłu.',
      'Z wydechem wypchnij się w górę do wyprostu ramion.',
    ],
    mistakes: [
      'Zbyt głębokie opuszczanie — silnie obciąża przednią część barków.',
      'Odsuwanie bioder daleko od ławki — zwiększa nacisk na stawy barkowe.',
      'Rozchylanie łokci na boki — zmniejsza pracę tricepsa.',
    ],
    tips: [
      'Ugięte nogi to łatwiejsza wersja, nogi oparte na drugiej ławce — trudniejsza.',
      'Trzymaj plecy blisko ławki przez cały ruch.',
    ],
  },
  'wrist-curl': {
    steps: [
      'Usiądź na ławce i oprzyj przedramiona na udach lub ławce, nadgarstki poza krawędzią.',
      'Chwyć sztangę podchwytem na szerokość barków.',
      'Opuść nadgarstki w dół, pozwalając sztandze lekko zsunąć się na palce.',
      'Zwiń palce i ugnij nadgarstki, unosząc sztangę jak najwyżej.',
      'Powoli wróć do pozycji wyjściowej, kontrolując ciężar.',
    ],
    mistakes: [
      'Odrywanie przedramion od podparcia — w ruch włącza się biceps i barki.',
      'Zbyt duży ciężar — skraca zakres i obciąża nadgarstki.',
      'Szarpane tempo — zwiększa ryzyko przeciążenia ścięgien.',
    ],
    tips: [
      'Wykonuj więcej powtórzeń (12–20) w spokojnym tempie.',
      'Wersja nachwytem wzmacnia prostowniki nadgarstka i dobrze uzupełnia ten wariant.',
    ],
  },
  'farmers-walk': {
    steps: [
      'Postaw ciężkie hantle po bokach stóp, zrób przysiad z prostymi plecami i chwyć je mocno.',
      'Wstań, prostując biodra i kolana, ramiona trzymaj wyprostowane wzdłuż tułowia.',
      'Ściągnij łopatki, napnij brzuch i patrz przed siebie.',
      'Idź krótkimi, kontrolowanymi krokami, oddychając spokojnie i równo.',
      'Po upływie zaplanowanego czasu zatrzymaj się i odłóż hantle, uginając nogi.',
    ],
    mistakes: [
      'Garbienie się lub pochylanie na boki — przeciąża kręgosłup.',
      'Zbyt długie kroki — powodują kołysanie hantli i utratę równowagi.',
      'Podnoszenie hantli z okrągłymi plecami — zwiększa ryzyko urazu odcinka lędźwiowego.',
    ],
    tips: [
      'Dobierz ciężar, który utrzymasz przez cały czas bez rozluźnienia chwytu.',
      'Zapisuj czas przejścia i stopniowo go wydłużaj lub zwiększaj ciężar.',
    ],
  },
  'squat-barbell': {
    steps: [
      'Ustaw sztangę w stojaku na wysokości barków, wejdź pod nią i oprzyj ją na górnej części mięśni czworobocznych.',
      'Zdejmij sztangę, cofnij się o dwa kroki i ustaw stopy nieco szerzej niż biodra, palce lekko na zewnątrz.',
      'Weź głęboki wdech, napnij brzuch i zacznij ruch, cofając biodra i uginając kolana.',
      'Zejdź co najmniej do równoległości ud z podłożem, kolana prowadź w linii palców stóp.',
      'Z wydechem wypchnij się w górę, napierając całymi stopami na podłoże.',
    ],
    mistakes: [
      'Schodzenie się kolan do środka — przeciąża stawy kolanowe.',
      'Zaokrąglanie pleców w dolnej fazie — zwiększa ryzyko urazu kręgosłupa.',
      'Odrywanie pięt od podłoża — przenosi ciężar na palce i zaburza równowagę.',
      'Brak napięcia brzucha — tułów pochyla się nadmiernie i traci stabilność.',
    ],
    tips: [
      'Schodź tylko tak głęboko, jak pozwala ci neutralna pozycja pleców.',
      'Przy ciężkich seriach ustaw zabezpieczenia stojaka na odpowiedniej wysokości.',
      'Uczucie rozkładania podłogi stopami pomaga utrzymać kolana na zewnątrz.',
    ],
  },
  'front-squat': {
    steps: [
      'Oprzyj sztangę na przednich aktonach barków, blisko szyi, i chwyć ją palcami lub skrzyżowanymi ramionami.',
      'Unieś łokcie wysoko do przodu, aby sztanga leżała stabilnie.',
      'Weź głęboki wdech, napnij brzuch i zejdź w przysiad, trzymając tułów możliwie pionowo.',
      'Zejdź poniżej równoległości ud, jeśli pozwala na to mobilność.',
      'Z wydechem wypchnij się w górę, prowadząc łokcie wysoko.',
    ],
    mistakes: [
      'Opadanie łokci — sztanga zsuwa się do przodu, a plecy się zaokrąglają.',
      'Odrywanie pięt — zaburza równowagę i obciąża kolana.',
      'Schodzenie się kolan do środka — przeciąża stawy kolanowe.',
    ],
    tips: [
      'Jeśli brakuje mobilności nadgarstków, użyj chwytu skrzyżowanego lub pasków.',
      'Buty z podwyższoną piętą ułatwiają utrzymanie pionowego tułowia.',
    ],
  },
  'goblet-squat': {
    steps: [
      'Chwyć hantel pionowo oburącz pod górnym talerzem i trzymaj go przy klatce.',
      'Ustaw stopy nieco szerzej niż biodra, palce lekko na zewnątrz.',
      'Z wdechem zejdź w przysiad, prowadząc łokcie między kolanami.',
      'Utrzymuj tułów wyprostowany i pięty na podłodze.',
      'Z wydechem wypchnij się w górę do pełnego wyprostu.',
    ],
    mistakes: [
      'Odsuwanie hantla od klatki — ciągnie tułów do przodu i obciąża plecy.',
      'Schodzenie się kolan do środka — przeciąża stawy kolanowe.',
      'Zaokrąglanie pleców w dolnej fazie — zmniejsza stabilność.',
    ],
    tips: [
      'To dobre ćwiczenie do nauki wzorca przysiadu przed przejściem na sztangę.',
      'Krótka pauza w dolnej pozycji poprawia kontrolę i mobilność.',
    ],
  },
  'leg-press': {
    steps: [
      'Usiądź na suwnicy, oprzyj plecy i pośladki o oparcie.',
      'Postaw stopy na platformie na szerokość barków, mniej więcej na jej środku.',
      'Odblokuj zabezpieczenia i z wdechem opuszczaj platformę, uginając kolana.',
      'Zejdź do kąta ok. 90 stopni w kolanach lub tak nisko, jak pozwala to na trzymanie bioder na oparciu.',
      'Z wydechem wypchnij platformę, nie blokując kolan w pełnym wyproście.',
    ],
    mistakes: [
      'Odrywanie bioder od oparcia na dole — zaokrągla odcinek lędźwiowy i przeciąża kręgosłup.',
      'Blokowanie kolan w wyproście — przenosi obciążenie na stawy.',
      'Schodzenie się kolan do środka — przeciąża stawy kolanowe.',
      'Odrywanie pięt od platformy — przenosi ciężar na palce i kolana.',
    ],
    tips: [
      'Stopy wyżej na platformie mocniej angażują pośladki i dwugłowe, niżej — czworogłowe.',
      'Po serii zawsze zablokuj zabezpieczenia przed zejściem z maszyny.',
    ],
  },
  'hack-squat': {
    steps: [
      'Oprzyj plecy o oparcie maszyny, a barki pod poduszkami.',
      'Ustaw stopy na środku platformy na szerokość barków, palce lekko na zewnątrz.',
      'Odblokuj zabezpieczenia i z wdechem zejdź w przysiad, kontrolując ruch.',
      'Zejdź co najmniej do równoległości ud z platformą, kolana prowadź w linii palców.',
      'Z wydechem wypchnij się w górę, napierając całą stopą.',
    ],
    mistakes: [
      'Odrywanie pleców od oparcia — zwiększa obciążenie odcinka lędźwiowego.',
      'Schodzenie się kolan do środka — przeciąża stawy kolanowe.',
      'Blokowanie kolan na górze — zdejmuje napięcie z mięśni i obciąża stawy.',
    ],
    tips: [
      'Niższe ustawienie stóp na platformie mocniej angażuje mięśnie czworogłowe, ale pilnuj, by pięty nie odrywały się od platformy.',
      'Kontroluj zakres — schodź tylko tak nisko, jak pozwalają ci kolana bez dyskomfortu.',
    ],
  },
  'leg-extension': {
    steps: [
      'Ustaw oparcie tak, aby oś obrotu maszyny była na wysokości kolan.',
      'Oprzyj wałek tuż nad kostkami i chwyć uchwyty przy siedzisku.',
      'Z wydechem wyprostuj nogi, unosząc wałek do pełnego wyprostu.',
      'Na górze zatrzymaj się na chwilę i mocno napnij mięśnie czworogłowe.',
      'Z wdechem powoli opuść ciężar, nie pozwalając płytom uderzyć o stos.',
    ],
    mistakes: [
      'Szarpanie i wyrzucanie nóg — obciąża stawy kolanowe zamiast mięśni.',
      'Odrywanie pośladków od siedziska — skraca pracę mięśni czworogłowych.',
      'Źle ustawiona oś maszyny — powoduje niewygodny tor ruchu i nacisk na kolana.',
    ],
    tips: [
      'Wolne opuszczanie przez 2–3 sekundy zwiększa czucie mięśnia.',
      'Dobierz ciężar, który pozwala na pauzę w górnej pozycji w każdym powtórzeniu.',
    ],
  },
  'bulgarian-split-squat': {
    steps: [
      'Stań tyłem do ławki, ok. jednego dużego kroku przed nią, i połóż na niej grzbiet stopy tylnej nogi.',
      'Chwyć hantle w opuszczone ramiona, napnij brzuch i wyprostuj tułów.',
      'Z wdechem opuść biodra w dół, uginając przednie kolano.',
      'Zejdź, aż tylne kolano znajdzie się tuż nad podłogą, a udo przedniej nogi mniej więcej równolegle do podłoża.',
      'Z wydechem wypchnij się w górę, napierając na piętę przedniej stopy.',
    ],
    mistakes: [
      'Zbyt krótki krok — kolano mocno wychodzi przed palce i obciąża staw.',
      'Schodzenie się przedniego kolana do środka — przeciąża staw kolanowy.',
      'Odpychanie się tylną nogą — zmniejsza pracę nogi przedniej.',
    ],
    tips: [
      'Lekkie pochylenie tułowia do przodu mocniej angażuje pośladek, pionowy tułów — mięsień czworogłowy.',
      'Zacznij bez obciążenia, aby opanować równowagę.',
    ],
  },
  'lunge-dumbbell': {
    steps: [
      'Stań prosto z hantlami w opuszczonych ramionach, stopy na szerokość bioder.',
      'Zrób duży krok w przód jedną nogą, utrzymując tułów wyprostowany.',
      'Z wdechem opuść biodra, aż oba kolana ugną się do ok. 90 stopni.',
      'Tylne kolano zatrzymaj tuż nad podłogą, przednie prowadź w linii palców.',
      'Z wydechem odepchnij się przednią nogą i wróć do pozycji wyjściowej.',
    ],
    mistakes: [
      'Zbyt krótki krok — kolano wychodzi daleko przed palce i obciąża staw.',
      'Uderzanie tylnym kolanem o podłogę — grozi urazem kolana.',
      'Pochylanie tułowia do przodu — zmniejsza stabilność i przeciąża plecy.',
    ],
    tips: [
      'Możesz wykonywać ćwiczenie naprzemiennie lub wszystkie powtórzenia na jedną nogę.',
      'Wykroki w tył są łatwiejsze dla kolan niż wykroki w przód.',
    ],
  },
  'walking-lunge': {
    steps: [
      'Stań prosto z hantlami w opuszczonych ramionach, napnij brzuch.',
      'Zrób duży krok w przód i z wdechem opuść biodra, aż tylne kolano znajdzie się tuż nad podłogą.',
      'Z wydechem odepchnij się przednią nogą i przenieś tylną nogę do przodu.',
      'Od razu wykonaj kolejny krok drugą nogą, kontynuując marsz.',
      'Utrzymuj stały rytm i wyprostowany tułów przez całą serię.',
    ],
    mistakes: [
      'Zbyt krótkie kroki — kolana wychodzą przed palce i obciążają stawy.',
      'Kołysanie tułowiem na boki — zmniejsza stabilność i kontrolę ruchu.',
      'Opadanie tylnego kolana na podłogę — grozi urazem.',
    ],
    tips: [
      'Licz powtórzenia na każdą nogę osobno.',
      'Na początek możesz ćwiczyć bez hantli, aby opanować równowagę.',
    ],
  },
  'romanian-deadlift': {
    steps: [
      'Stań prosto ze sztangą trzymaną nachwytem na szerokość barków, stopy na szerokość bioder.',
      'Lekko ugnij kolana i ściągnij łopatki, utrzymując neutralne plecy.',
      'Z wdechem cofaj biodra, prowadząc sztangę blisko ud i goleni.',
      'Zatrzymaj ruch, gdy poczujesz mocne rozciągnięcie tylnej części ud, zwykle w okolicy połowy goleni.',
      'Z wydechem wypchnij biodra do przodu i wróć do wyprostu.',
    ],
    mistakes: [
      'Zaokrąglanie pleców — przenosi obciążenie na kręgosłup i grozi urazem.',
      'Zbyt mocne uginanie kolan — zamienia ćwiczenie w klasyczny martwy ciąg.',
      'Odsuwanie sztangi od nóg — zwiększa dźwignię i obciążenie odcinka lędźwiowego.',
    ],
    tips: [
      'Myśl o odsuwaniu bioder do tyłu, a nie o opuszczaniu sztangi w dół.',
      'Zakres zależy od elastyczności — schodź tylko tak nisko, jak pozwala ci neutralny kręgosłup.',
    ],
  },
  'romanian-deadlift-dumbbell': {
    steps: [
      'Stań prosto z hantlami trzymanymi przed udami, stopy na szerokość bioder.',
      'Lekko ugnij kolana i ściągnij łopatki.',
      'Z wdechem cofaj biodra, prowadząc hantle blisko nóg.',
      'Zejdź, aż poczujesz mocne rozciągnięcie mięśni dwugłowych ud, z neutralnymi plecami.',
      'Z wydechem wypchnij biodra do przodu i wróć do wyprostu.',
    ],
    mistakes: [
      'Zaokrąglanie pleców — przenosi obciążenie na kręgosłup i grozi urazem.',
      'Odsuwanie hantli od nóg — zwiększa obciążenie odcinka lędźwiowego.',
      'Zbyt mocne uginanie kolan — zmniejsza pracę tylnej części ud.',
    ],
    tips: [
      'Hantle dają swobodę ustawienia dłoni, co bywa wygodniejsze niż sztanga.',
      'Wariant jednonóż mocniej angażuje stabilizację i pośladki.',
    ],
  },
  'lying-leg-curl': {
    steps: [
      'Ustaw maszynę tak, aby wałek opierał się tuż nad piętami, a kolana były przy osi obrotu.',
      'Połóż się na brzuchu, chwyć uchwyty i dociśnij biodra do ławki.',
      'Z wydechem ugnij nogi, przyciągając wałek w stronę pośladków.',
      'Na górze zatrzymaj ruch i napnij mięśnie dwugłowe ud.',
      'Z wdechem powoli opuść ciężar do niemal pełnego wyprostu.',
    ],
    mistakes: [
      'Unoszenie bioder z ławki — przenosi pracę na odcinek lędźwiowy.',
      'Szarpanie ciężarem — zmniejsza pracę mięśni i obciąża kolana.',
      'Niepełny zakres ruchu — ogranicza bodziec dla tylnej części ud.',
    ],
    tips: [
      'Opuszczaj ciężar wolniej niż go podnosisz, np. przez 3 sekundy.',
      'Trzymaj stopy w jednej, wygodnej pozycji przez całą serię — zginanie ich w stronę goleni nie daje większych przyrostów.',
    ],
  },
  'seated-leg-curl': {
    steps: [
      'Ustaw oparcie tak, aby kolana były na wysokości osi obrotu maszyny.',
      'Oprzyj dół łydek, tuż nad piętami, na dolnym wałku, a górny wałek dociśnij do ud tuż nad kolanami.',
      'Chwyć uchwyty i z wydechem ugnij nogi, przyciągając wałek pod siedzisko.',
      'W końcowej pozycji zatrzymaj się na chwilę i napnij mięśnie dwugłowe.',
      'Z wdechem powoli wróć do wyprostu, kontrolując ciężar.',
    ],
    mistakes: [
      'Źle dociśnięty wałek udowy — uda unoszą się i ruch traci stabilność.',
      'Szarpanie ciężarem — przenosi obciążenie na stawy kolanowe.',
      'Zbyt szybki powrót — tracisz fazę ekscentryczną.',
    ],
    tips: [
      'Lekkie pochylenie tułowia do przodu zwiększa rozciągnięcie mięśni dwugłowych.',
      'To dobry wariant przy dyskomforcie w odcinku lędźwiowym podczas uginania leżąc.',
    ],
  },
  'hip-thrust': {
    steps: [
      'Usiądź na podłodze plecami do ławki, oprzyj o nią dolne krawędzie łopatek.',
      'Przetocz sztangę (z podkładką) na zgięcie bioder i chwyć ją oburącz.',
      'Postaw stopy na szerokość bioder tak, aby w górnej pozycji piszczele były pionowe.',
      'Z wydechem wypchnij biodra w górę do linii prostej od barków do kolan i mocno napnij pośladki.',
      'Z wdechem powoli opuść biodra, nie kładąc sztangi na podłodze.',
    ],
    mistakes: [
      'Przeprost w odcinku lędźwiowym na górze — obciąża kręgosłup zamiast pośladków.',
      'Stopy zbyt daleko lub zbyt blisko — praca przechodzi na dwugłowe ud lub mięśnie czworogłowe.',
      'Odchylanie głowy do tyłu — sprzyja wyginaniu pleców.',
    ],
    tips: [
      'Patrz przed siebie i lekko przyciągnij brodę, aby utrzymać neutralny kręgosłup.',
      'Zatrzymaj się na 1–2 sekundy w górnej pozycji, aby wzmocnić skurcz pośladków.',
    ],
  },
  'glute-bridge': {
    steps: [
      'Połóż się na plecach, ugnij kolana i postaw stopy płasko na szerokość bioder.',
      'Ułóż ramiona wzdłuż tułowia, dłonie na podłodze.',
      'Z wydechem wypchnij biodra w górę, napinając pośladki.',
      'Na górze utwórz linię prostą od barków do kolan i zatrzymaj się na chwilę.',
      'Z wdechem powoli opuść biodra do podłogi.',
    ],
    mistakes: [
      'Wyginanie pleców w łuk na górze — obciąża odcinek lędźwiowy zamiast pośladków.',
      'Odpychanie się palcami stóp — przenosi pracę na mięśnie czworogłowe.',
      'Rozchodzenie się lub schodzenie kolan — zmniejsza stabilność ruchu.',
    ],
    tips: [
      'Aby utrudnić ćwiczenie, wykonuj je na jednej nodze lub z obciążeniem na biodrach.',
      'Napieraj na pięty i myśl o zaciskaniu pośladków, a nie o wysokości uniesienia.',
    ],
  },
};
