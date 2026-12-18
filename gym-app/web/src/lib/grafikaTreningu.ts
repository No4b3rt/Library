/**
 * Grafika podsumowująca trening (1500 × 1000 px, PNG) do udostępnienia, np. jako zdjęcie aktywności w Stravie:
 * logo TANQ, liczby i sylwetka 3D z pracującymi mięśniami. Rysowana na telefonie — nic nie trafia na serwer.
 *
 * Sylwetka: public/share/body-{front,back}.webp — pasek 17 pól (render3d/tools/body_map_layers.py): 0 = ciało bez
 * podświetlenia, dalej po jednej przezroczystej warstwie na grupę mięśni w kolejności WARSTWY.
 */
import type { Workout } from './api';
import { muscleLevels } from './figure/MuscleMap';
import { fmtDate, fmtDuration, fmtVolume } from './format';
import { t } from './i18n';

const W = 1500;
const H = 1000;
const WARSTWY = ['chest', 'shoulders', 'triceps', 'biceps', 'forearms', 'abs', 'back', 'lats', 'traps', 'lower_back', 'glutes', 'quads', 'hamstrings', 'adductors', 'abductors', 'calves'];
const KOL = { tlo: '#1f2125', pasek: '#17181b', tekst: '#efefef', szary: '#b0b4ba', akcent: '#f98924', rekord: '#ffc53d' };

/** litery z public/tanq-wordmark.svg (viewBox 1439 × 372) */
const LOGO = [
  'M0 0 342 0 342 90 224 90 224 320 118 320 118 90 0 90Z',
  'M265 320 403 0 527 0 665 320 553 320 533 270 397 270 377 320ZM465 100 428.2 192 501.8 192Z',
  'M677 0 783 0 887 146 887 0 993 0 993 320 887 320 783 174 783 320 677 320Z',
  'M1293.8 295.8A174 174 0 1 1 1345.5 227.1L1264.8 166.3A80 80 0 1 0 1213 234.9Z',
  'M1216 142.1 1357.4 248.6 1317.7 301.3 1176.3 194.8ZM1365.3 223.2 1379.6 234 1309.8 326.7 1295.4 315.9ZM1387.6 240.1 1402 250.9 1332.2 343.5 1317.8 332.7ZM1406.4 261.7 1438.3 285.8 1375.7 368.8 1343.8 344.8Z',
];
const PUCHAR = 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4';

/** Mięśnie z ćwiczeń, które mają choć jedną wykonaną serię. */
export function miesnieTreningu(w: Workout) {
  const cw = w.exercises.filter((e) => e.sets.some((s) => s.completed));
  return muscleLevels([...new Set(cw.map((e) => e.muscleGroup))], [...new Set(cw.flatMap((e) => e.secondaryMuscles))]);
}

function obraz(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, blad) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => blad(new Error(t('Nie udało się przygotować grafiki')));
    i.src = src;
  });
}

/** Ustawia największy krój (od `max` px w dół), w którym tekst mieści się w `szer`; w ostateczności skraca tekst. */
function dopasuj(c: CanvasRenderingContext2D, tekst: string, szer: number, max: number, min: number, waga: number): string {
  for (let px = max; ; px -= 2) {
    c.font = `${waga} ${px}px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`;
    if (c.measureText(tekst).width <= szer) return tekst;
    if (px <= min) break;
  }
  let s = tekst;
  while (s.length > 1 && c.measureText(`${s}…`).width > szer) s = s.slice(0, -1).trimEnd();
  return `${s}…`;
}

export async function grafikaTreningu(w: Workout): Promise<Blob> {
  const [przod, tyl] = await Promise.all([obraz('/share/body-front.webp'), obraz('/share/body-back.webp')]);
  const plotno = document.createElement('canvas');
  plotno.width = W;
  plotno.height = H;
  const c = plotno.getContext('2d');
  if (!c) throw new Error(t('Nie udało się przygotować grafiki'));
  c.fillStyle = KOL.tlo;
  c.fillRect(0, 0, W, H);

  // sylwetki: ciało, potem warstwy — najpierw pomocnicze (słabiej), na wierzchu główne
  const poziomy = miesnieTreningu(w);
  const wys = 720;
  [przod, tyl].forEach((img, i) => {
    const pole = img.naturalWidth / (WARSTWY.length + 1);
    const szer = (pole / img.naturalHeight) * wys;
    const x = 700 + i * 385;
    const rysuj = (n: number) => c.drawImage(img, n * pole, 0, pole, img.naturalHeight, x, 80, szer, wys);
    rysuj(0);
    for (const p of ['secondary', 'primary'] as const) {
      c.globalAlpha = p === 'primary' ? 1 : 0.5;
      WARSTWY.forEach((m, n) => poziomy.get(m) === p && rysuj(n + 1));
    }
    c.globalAlpha = 1;
  });

  const L = 80;
  const szerTekstu = 620;
  c.textBaseline = 'alphabetic';
  c.fillStyle = KOL.tekst;
  c.fillText(dopasuj(c, w.name, szerTekstu, 64, 40, 700), L, 130);
  c.fillStyle = KOL.szary;
  c.fillText(dopasuj(c, fmtDate(w.startedAt), szerTekstu, 32, 24, 400), L, 182);

  const etykieta = (tekst: string, x: number, y: number) => {
    c.fillStyle = KOL.szary;
    c.fillText(dopasuj(c, tekst, 280, 32, 22, 400), x, y);
  };
  const wartosc = (tekst: string, x: number, y: number, max: number, kolor = KOL.tekst, szer = 280) => {
    c.fillStyle = kolor;
    c.fillText(dopasuj(c, tekst, szer, max, 30, 750), x, y);
  };
  if (w.volumeKg > 0) {
    wartosc(fmtVolume(w.volumeKg), L, 390, 130, KOL.akcent, szerTekstu);
    etykieta(t('Podniesiony ciężar'), L, 444);
  }
  wartosc(fmtDuration(w.durationS), L, 600, 68);
  etykieta(t('Czas'), L, 646);
  wartosc(String(w.setCount), L + 330, 600, 68);
  etykieta(t('Serie'), L + 330, 646);
  wartosc(String(w.exercises.length), L, 766, 68);
  etykieta(t('Ćwiczenia'), L, 812);
  if (w.prCount > 0) {
    wartosc(String(w.prCount), L + 330, 766, 68);
    const x = L + 330 + c.measureText(String(w.prCount)).width + 18;
    c.save();
    c.translate(x, 712);
    c.scale(2.5, 2.5);
    c.strokeStyle = KOL.rekord;
    c.lineWidth = 2;
    c.lineCap = c.lineJoin = 'round';
    c.stroke(new Path2D(PUCHAR));
    c.restore();
    etykieta(t('Rekordy'), L + 330, 812);
  }

  // pasek z marką
  c.fillStyle = KOL.pasek;
  c.fillRect(0, 870, W, H - 870);
  c.save();
  c.translate(L, 908);
  c.scale(0.16, 0.16);
  c.fillStyle = KOL.akcent;
  for (const d of LOGO) c.fill(new Path2D(d), 'evenodd');
  c.restore();
  c.fillStyle = KOL.szary;
  c.textAlign = 'right';
  c.fillText(dopasuj(c, t('Zapisane w TANQ'), 600, 34, 24, 500), W - L, 946);

  return new Promise((ok, blad) => plotno.toBlob((b) => (b ? ok(b) : blad(new Error(t('Nie udało się przygotować grafiki')))), 'image/png'));
}

export function nazwaPliku(w: Workout): string {
  return `TANQ-${w.startedAt.slice(0, 10)}.png`;
}
