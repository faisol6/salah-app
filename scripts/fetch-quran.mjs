// Downloads the Quran (Arabic + Thai translation) from QuranEnc.com into public/quran/.
// Run: npm run quran   — re-run whenever QuranEnc publishes a new version (their terms ask us to stay current).
//
// Terms (quranenc.com › Terms and Policies): no modification/addition/deletion, credit QuranEnc and the
// publisher, show the version number, keep the translation info, update to the latest version, no ads.
// So this script stores the text exactly as served; it only splits it into one file per surah.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const KEY = 'thai_rwwad';
const BASE = 'https://quranenc.com';
const OUT = new URL('../public/quran/', import.meta.url);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': 'salah-app-builder' } });
    if (res.ok) return res.json();
    if (attempt >= 3) throw new Error(`${res.status} ${url}`);
    await sleep(1000 * attempt);
  }
}

const list = await getJson(`${BASE}/api/v1/translations/list/th`);
const info = list.translations.find((t) => t.key === KEY);
if (!info) throw new Error(`${KEY} not found in QuranEnc list`);
console.log(`${info.title} v${info.version}`);

// Surah names (Arabic + Latin) and ayah counts from QuranEnc's own index page.
const html = await (await fetch(`${BASE}/th/browse/${KEY}`)).text();
const lines = html
  .replace(/<script[\s\S]*?<\/script>/g, '')
  .replace(/<[^>]+>/g, '\n')
  .split('\n')
  .map((l) => l.trim())
  .filter(Boolean);
const surahs = [];
for (let i = 0; i < lines.length - 2; i++) {
  const m = /^(\d{1,3}) (\S.*)$/.exec(lines[i]);
  const count = /^(\d+) อายะฮ์$/.exec(lines[i + 1] ?? '');
  if (m && count && Number(m[1]) === surahs.length + 1) {
    surahs.push({ n: Number(m[1]), ar: m[2], latin: lines[i + 2], ayahs: Number(count[1]) });
  }
}
if (surahs.length !== 114) throw new Error(`parsed ${surahs.length} surah names, expected 114`);

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

let total = 0;
for (const s of surahs) {
  const { result } = await getJson(`${BASE}/api/v1/translation/sura/${KEY}/${s.n}`);
  if (result.length !== s.ayahs) throw new Error(`surah ${s.n}: got ${result.length} ayahs, expected ${s.ayahs}`);
  // [ayah number, Arabic text, Thai translation, footnotes] — text kept verbatim.
  const ayat = result.map((r) => [Number(r.aya), r.arabic_text, r.translation, r.footnotes]);
  writeFileSync(new URL(`${s.n}.json`, OUT), JSON.stringify({ n: s.n, ayat }));
  total += ayat.length;
  process.stdout.write(`\r${s.n}/114`);
  await sleep(120);
}
console.log(`\n${total} ayahs`);
if (total !== 6236) throw new Error(`expected 6236 ayahs, got ${total}`);

// The surah index is bundled with the app (small, needed before any surah is opened).
writeFileSync(
  new URL('../src/content/quran-meta.json', import.meta.url),
  JSON.stringify(
    {
      key: info.key,
      title: info.title,
      description: info.description,
      version: info.version,
      lastUpdate: new Date(info.last_update * 1000).toISOString().slice(0, 10),
      source: `${BASE}/th/browse/${KEY}`,
      checkUpdates: `${BASE}/check/${KEY}/v${info.version}`,
      surahs,
    },
    null,
    1,
  ),
);
console.log('done');
