// Downloads the Tanzil "Simple" (Imla'i spelling) Quran text into public/quran-simple/.
// Run: npm run quran:simple
//
// Tanzil terms (CC BY 3.0): verbatim copies only, CHANGING IT IS NOT ALLOWED; name Tanzil Project and
// link to tanzil.net; keep the copyright notice in every file derived from the text.
// So each surah file stores the ayahs exactly as served, together with Tanzil's copyright block.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const URL_TXT =
  'https://tanzil.net/pub/download/index.php?marks=true&sajdah=true&rub=false&tatweel=true&quranType=simple&outType=txt-2&agree=true';
const OUT = new URL('../public/quran-simple/', import.meta.url);
const meta = JSON.parse(readFileSync(new URL('../src/content/quran-meta.json', import.meta.url), 'utf8'));

const res = await fetch(URL_TXT, { headers: { 'User-Agent': 'salah-app-builder' } });
if (!res.ok) throw new Error(`${res.status} ${URL_TXT}`);
const text = await res.text();

const lines = text.split(/\r?\n/);
const copyright = lines.filter((l) => l.startsWith('#')).join('\n');
const version = /Version ([\d.]+)/.exec(copyright)?.[1];
if (!version || !copyright.includes('CHANGING IT IS NOT ALLOWED')) throw new Error('Tanzil copyright block not found');

const bySurah = new Map();
for (const line of lines) {
  if (!line || line.startsWith('#')) continue;
  const [s, a, ...rest] = line.split('|');
  const n = Number(s);
  if (!bySurah.has(n)) bySurah.set(n, []);
  bySurah.get(n).push([Number(a), rest.join('|')]);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
let total = 0;
for (const s of meta.surahs) {
  const ayat = bySurah.get(s.n) ?? [];
  if (ayat.length !== s.ayahs) throw new Error(`surah ${s.n}: ${ayat.length} ayahs, QuranEnc has ${s.ayahs}`);
  ayat.forEach(([a], i) => {
    if (a !== i + 1) throw new Error(`surah ${s.n}: ayah ${a} out of order`);
  });
  writeFileSync(new URL(`${s.n}.json`, OUT), JSON.stringify({ n: s.n, copyright, ayat }));
  total += ayat.length;
}
if (total !== 6236) throw new Error(`expected 6236 ayahs, got ${total}`);

writeFileSync(
  new URL('../src/content/quran-simple-meta.json', import.meta.url),
  JSON.stringify({ title: 'Tanzil Quran Text (Simple)', version, source: 'https://tanzil.net', license: 'CC BY 3.0' }, null, 1),
);
console.log(`Tanzil Simple v${version}: ${total} ayahs`);
