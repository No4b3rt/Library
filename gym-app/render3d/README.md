# TANQ render3d – animacje ćwiczeń 3D

Skrypty Blendera, które renderują ćwiczenia w stylu Hevy: jasnoszara sylwetka anatomiczna, pracujące
mięśnie podświetlone pomarańczem TANQ, jasne tło albo przezroczyste (do ciemnej aplikacji). Z renderów
powstają zapętlone filmy (MP4/WebM) i miniatury (WebP), które zastąpią obecne figurki SVG w aplikacji.

Ciało to MakeHuman (licencja CC0), mapa mięśni jest nasza. Teraz gotowa jest jedna próbka:
wyciskanie hantli nad głowę siedząc (`shoulder-press-dumbbell`). Przykłady leżą w `samples/v2/`.

## Instalacja (Windows 10/11)

Potrzebujesz Blendera 4.2 lub nowszego (najlepiej 5.x) i (do filmów) ffmpeg. Git jest zalecany
(bez niego dane MakeHuman pobiorą się jako duży plik zip).
Pythona nie trzeba instalować, skrypty używają Pythona wbudowanego w Blendera.

1. Zainstaluj ffmpeg (raz): w PowerShellu `winget install Gyan.FFmpeg`, potem otwórz nowy terminal.
2. Uruchom **`setup.bat`** (dwuklik albo z terminala w folderze `gym-app\render3d`). Skrypt:
   - znajdzie `blender.exe` (jeśli nie znajdzie: `setup.bat -Blender "D:\Blender\blender.exe"`),
   - pobierze dane MakeHuman (~140 MB) do `mh\`,
   - doinstaluje bibliotekę Pillow do Pythona Blendera (do `.pydeps\`, bez uprawnień administratora),
   - sprawdzi ffmpeg i pokaże, czy Blender widzi kartę graficzną (OPTIX/CUDA/HIP/ONEAPI) czy zostaje CPU.

## Renderowanie

- **`render-sample.bat -Quick`** – szybki test (kilka minut, niska jakość).
- **`render-sample.bat`** – pełna próbka v2: 2 zdjęcia (start i góra ruchu) + animacja + pliki dla aplikacji.
- **`render-sample.bat -V3`** – to samo w nowej wersji v3 (w trakcie prac, ma być bliżej Hevy).
- Opcje: `-Device gpu` (wymuś kartę), `-Device cpu`, `-StillsOnly`, `-LoopOnly`.

Wyniki trafiają do `out\sample\v2\` (lub `v3\`):
`stills\` – zdjęcia PNG, `frames\` – klatki animacji, `final\` – `.mp4`, `.webm`, `_alpha.webm`
(przezroczysty, do ciemnego motywu), plakat i miniatury `.webp`.

Linux/macOS: `./setup.sh`, potem `./render-sample.sh --quick` (te same opcje: `--v3`, `--device gpu`).

## Ćwiczenia robione ręcznie w Blenderze (ChatGPT + Blender Bridge)

1. `python render_exercise.py <slug> --bake out/bridge/base` (z `BAKE_NF=2` szybciej) zapisuje samodzielną scenę `.blend`:
   postać, światła, kamera i wygląd TANQ.
2. Ruch i sprzęt powstają w Blenderze; klatki 1–24 to ruch od startu do góry.
3. `tools/render_blend.py` renderuje klatki ze sceny, potem zwykłe kodowanie do `web/public/anim/`.

Spec z `"base_only": true` (np. `incline-bench-press-dumbbell`) to tylko scena startowa, więc `--all` go pomija.

## Sylwetka na grafice treningu

`v3/body_map_hook.py` renderuje stojącą postać (spec `_body-map`) raz na każdą grupę mięśni:

    BODY_MAP_OUT=$PWD/out/bodymap/front python render_exercise.py _body-map --hook body_map_hook.py --yaw 0 --ks 0 --res 560x1000 --spp 32 --out out/bodymap/log_front
    python tools/body_map_layers.py out/bodymap/front ../web/public/share/body-front.webp

Tył tak samo z `--yaw 180` i `back`. Kolejność warstw musi się zgadzać z `WARSTWY` w `web/src/lib/grafikaTreningu.ts`.

## Ważne

- Repozytorium jest publiczne. **Nie dodawaj zrzutów ekranu z Hevy.** Swój zrzut referencyjny połóż w
  `render3d\ref\hevy_crop.png`. Folder `ref\` jest ignorowany przez Gita, służy tylko do porównań.
- Foldery `mh\`, `out\`, `ref\` i `.pydeps\` są lokalne i nie trafiają do repozytorium.
- Szczegóły techniczne i dalszy plan (dla Claude Code) są w `HANDOFF.md`.
