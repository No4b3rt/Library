// Kontrola tłumaczeń EN: node scripts/i18n-sprawdz.mjs (npm run i18n --workspace web). Node 24 (uruchamia .ts bez kompilacji).
// Błędy (kod 1): klucz t('…') / plural(…) bez wpisu w src/i18n/en/*.ts, ćwiczenie z biblioteki bez angielskiej nazwy
// albo opisu (lub z inną liczbą punktów). Ostrzeżenia: podejrzany nieprzetłumaczony tekst, nieużywane wpisy słownika.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const WEB = path.resolve(import.meta.dirname, '..');
const SRC = path.join(WEB, 'src');
const SERVER_DB = path.resolve(WEB, '../server/src/db');
const imp = (p) => import(pathToFileURL(p).href);

function pliki(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (!['i18n', 'dev'].includes(e.name)) pliki(p, out);
    } else if (/\.(ts|tsx)$/.test(e.name) && !e.name.endsWith('.d.ts')) out.push(p);
  }
  return out;
}

const STR = String.raw`'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"`;
const odkoduj = (m1, m2) => (m1 ?? m2).replace(/\\(['"\\])/g, '$1').replace(/\\n/g, '\n');

const slowniki = await Promise.all(fs.readdirSync(path.join(SRC, 'i18n/en')).filter((f) => f.endsWith('.ts')).map((f) => imp(path.join(SRC, 'i18n/en', f)).then((m) => ({ f, ...m }))));
const EN = new Map();
const WZORY = [];
for (const s of slowniki) {
  for (const [k, v] of Object.entries(s.slownik)) {
    if (EN.has(k) && EN.get(k) !== v) console.warn(`uwaga: klucz w kilku słownikach z różnym tłumaczeniem: ${JSON.stringify(k)}`);
    EN.set(k, v);
  }
  WZORY.push(...s.wzory);
}

const bledy = [];
const ostrz = [];
const uzyte = new Set();
const reT = new RegExp(String.raw`(?<![\w.])t\(\s*(?:${STR})`, 'g');
const rePl = new RegExp(String.raw`(?<![\w.])plural\(\s*[^,]+,\s*(?:${STR})\s*,\s*(?:${STR})\s*,\s*(?:${STR})`, 'g');
const rePolskie = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/;

for (const p of pliki(SRC)) {
  const rel = path.relative(WEB, p).replaceAll('\\', '/');
  // komentarze usunięte (z zachowaniem numerów linii); '//' tylko na początku albo po spacji — nie w adresach URL
  const tekst = fs
    .readFileSync(p, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '))
    .replace(/(^|\s)\/\/.*$/gm, '$1');
  const linia = (i) => tekst.slice(0, i).split('\n').length;
  for (const m of tekst.matchAll(reT)) {
    const k = odkoduj(m[1], m[2]);
    uzyte.add(k);
    if (!EN.has(k) && !WZORY.some(([re]) => re.test(k))) bledy.push(`${rel}:${linia(m.index)} brak EN dla t(${JSON.stringify(k)})`);
  }
  for (const m of tekst.matchAll(rePl)) {
    const k = [odkoduj(m[1], m[2]), odkoduj(m[3], m[4]), odkoduj(m[5], m[6])].join('|');
    uzyte.add(k);
    if (!EN.has(k)) bledy.push(`${rel}:${linia(m.index)} brak EN dla plural ${JSON.stringify(k)}`);
  }
  // podejrzane: tekst JSX między znacznikami i polskie napisy poza t()/plural()
  tekst.split('\n').forEach((l, i) => {
    const kod = l;
    if (/^\s*(import |console\.)/.test(kod) || /aria-label="Język \/ Language"/.test(kod)) return;
    for (const m of p.endsWith('.tsx') ? kod.matchAll(/>([^<>{}]*[A-Za-zÀ-ž]{2,}[^<>{}]*)</g) : []) {
      if (!/=>|&&|\|\|/.test(m[1])) ostrz.push(`${rel}:${i + 1} tekst JSX bez t(): ${m[1].trim()}`);
    }
    for (const m of kod.matchAll(new RegExp(STR, 'g'))) {
      const s = odkoduj(m[1], m[2]);
      if (!rePolskie.test(s)) continue;
      const przed = kod.slice(0, m.index);
      if (/(?<![\w.])(t|plural)\([^()]*$/.test(przed) || /plural\(.*$/.test(przed)) continue;
      ostrz.push(`${rel}:${i + 1} polski napis poza t(): ${s}`);
    }
    for (const m of kod.matchAll(/\b(placeholder|title|aria-label|alt|label)="([^"]*[A-Za-z]{2,}[^"]*)"/g)) {
      ostrz.push(`${rel}:${i + 1} atrybut ${m[1]} bez t(): ${m[2]}`);
    }
  });
}

// ćwiczenia z biblioteki
const biblio = fs.readFileSync(path.join(SERVER_DB, 'exercise-library.ts'), 'utf8');
const slugi = [...biblio.matchAll(/^\s*\['([a-z0-9-]+)',\s*'/gm)].map((m) => m[1]);
const tresc = {};
for (const n of [1, 2, 3]) Object.assign(tresc, (await imp(path.join(SERVER_DB, `content/part${n}.ts`)))[`contentPart${n}`]);
const cwEn = {};
for (const n of [1, 2, 3]) Object.assign(cwEn, (await imp(path.join(SRC, `i18n/cwiczenia/en${n}.ts`))).cwiczenia);
for (const slug of slugi) {
  const e = cwEn[slug];
  if (!e?.name) {
    bledy.push(`ćwiczenie ${slug}: brak angielskiej nazwy`);
    continue;
  }
  const pl = tresc[slug];
  if (!pl) continue;
  if (!e.content) {
    bledy.push(`ćwiczenie ${slug}: brak angielskiego opisu (content)`);
    continue;
  }
  for (const k of ['steps', 'mistakes', 'tips']) {
    if ((pl[k]?.length ?? 0) !== (e.content[k]?.length ?? 0)) bledy.push(`ćwiczenie ${slug}: ${k} ma ${e.content[k]?.length ?? 0} punktów, po polsku ${pl[k]?.length ?? 0}`);
    for (const x of e.content[k] ?? []) if (rePolskie.test(x)) bledy.push(`ćwiczenie ${slug}: ${k} wygląda na nieprzetłumaczone: ${x.slice(0, 60)}`);
  }
  if (rePolskie.test(e.name)) bledy.push(`ćwiczenie ${slug}: nazwa wygląda na polską: ${e.name}`);
}
for (const slug of Object.keys(cwEn)) if (!slugi.includes(slug)) ostrz.push(`ćwiczenie ${slug}: jest w słowniku EN, nie ma w bibliotece`);

const nieuzyte = [...EN.keys()].filter((k) => !uzyte.has(k));
const tylko = process.argv[2]; // np. "src/pages/Profile" — pokazuje tylko wpisy z tej ścieżki
const filtr = (x) => !tylko || x.includes(tylko);
for (const o of ostrz.filter(filtr)) console.log('ostrzeżenie:', o);
if (!tylko && nieuzyte.length) console.log(`info: ${nieuzyte.length} wpisów słownika bez t() w kodzie (np. komunikaty serwera — to w porządku):`, nieuzyte.slice(0, 15).map((k) => JSON.stringify(k)).join(', '));
for (const b of bledy.filter(filtr)) console.log('BŁĄD:', b);
console.log(`\nslownik EN: ${EN.size} wpisów, ${WZORY.length} wzorów; ćwiczenia EN: ${Object.keys(cwEn).length}/${slugi.length}; błędy: ${bledy.length}; ostrzeżenia: ${ostrz.length}`);
process.exit(bledy.length ? 1 : 0);
