import meta from '../content/quran-meta.json';
import simpleMeta from '../content/quran-simple-meta.json';
import { SURAH_NAMES_TH } from '../content/surah-names-th';

export interface SurahInfo {
  n: number;
  ar: string;
  latin: string;
  th: string;
  ayahs: number;
}

/** [ayah number, Arabic, Thai translation, footnotes] — verbatim from QuranEnc. */
export type Ayah = [number, string, string, string];

export const QURAN_META = meta;
export const SURAHS: SurahInfo[] = meta.surahs.map((s) => ({ ...s, th: SURAH_NAMES_TH[s.n - 1] }));

/** Must match the runtime cache name in vite.config.ts so the service worker and this code share it. */
export const QURAN_CACHE = `quran-${meta.key}-${meta.version}`;

export const surahUrl = (n: number) => `${import.meta.env.BASE_URL}quran/${n}.json`;

export async function loadSurah(n: number): Promise<Ayah[]> {
  const res = await fetch(surahUrl(n));
  if (!res.ok) throw new Error(`โหลดซูเราะฮ์ ${n} ไม่สำเร็จ (${res.status})`);
  const data = (await res.json()) as { n: number; ayat: Ayah[] };
  return data.ayat;
}

/** Arabic script shown in the reader. The Thai translation always comes from QuranEnc. */
export type QuranScript = 'uthmani' | 'simple';
export const SIMPLE_META = simpleMeta;
/** Must match the runtime cache name for /quran-simple/ in vite.config.ts. */
export const SIMPLE_CACHE = `quran-simple-tanzil-${simpleMeta.version}`;

/** Tanzil Simple (Imla'i) text of a surah, verbatim: ayah number -> text. Ayah 1 starts with the basmalah. */
export async function loadSimpleSurah(n: number): Promise<Map<number, string>> {
  const res = await fetch(`${import.meta.env.BASE_URL}quran-simple/${n}.json`);
  if (!res.ok) throw new Error(`โหลดซูเราะฮ์ ${n} ไม่สำเร็จ (${res.status})`);
  const data = (await res.json()) as { ayat: [number, string][] };
  return new Map(data.ayat);
}

/** Lower-case, strip Latin diacritics and punctuation so "fatiha" finds "Al-Fātihah". */
export function normalizeSearch(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[‘’'`ʿʾ\-\s]/g, '')
    .toLowerCase();
}

export function searchSurahs(query: string): SurahInfo[] {
  const q = query.trim();
  if (!q) return SURAHS;
  if (/^\d+$/.test(q)) return SURAHS.filter((s) => String(s.n).startsWith(q));
  const nq = normalizeSearch(q);
  return SURAHS.filter(
    (s) =>
      s.th.includes(q) ||
      normalizeSearch(s.th).includes(nq) ||
      normalizeSearch(s.latin).includes(nq) ||
      s.ar.includes(q),
  );
}

export const arabicNumber = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

/** How many surahs are saved for offline reading. */
export async function countCachedSurahs(): Promise<number> {
  if (!('caches' in window)) return 0;
  const cache = await caches.open(QURAN_CACHE);
  const keys = await cache.keys();
  return keys.filter((r) => /\/quran\/\d+\.json$/.test(new URL(r.url).pathname)).length;
}

/** Save every surah into the shared cache, reporting progress. */
export async function downloadAllSurahs(onProgress: (done: number) => void, signal?: AbortSignal): Promise<void> {
  const cache = await caches.open(QURAN_CACHE);
  let done = 0;
  const queue = SURAHS.map((s) => s.n);
  const worker = async () => {
    while (queue.length) {
      if (signal?.aborted) throw new DOMException('aborted', 'AbortError');
      const n = queue.shift()!;
      const url = new URL(surahUrl(n), location.href).href;
      if (!(await cache.match(url))) {
        const res = await fetch(url, { cache: 'no-cache', signal });
        if (!res.ok) throw new Error(`ซูเราะฮ์ ${n}: ${res.status}`);
        await cache.put(url, res);
      }
      onProgress(++done);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
}
