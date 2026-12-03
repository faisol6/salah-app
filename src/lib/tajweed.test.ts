import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { maddAtStop, maddInAyah, skeleton, splitWords } from './tajweed';
import type { Ayah } from './quran';

const surah = (n: number) =>
  (JSON.parse(readFileSync(new URL(`../../public/quran/${n}.json`, import.meta.url), 'utf8')) as { ayat: Ayah[] }).ayat;

/** Madd kinds of word number w (0-based) in s:a, reading on into the next ayah. */
function at(s: number, a: number, w: number) {
  const ayat = surah(s);
  const next = ayat[a]?.[1] ?? (s < 114 ? surah(s + 1)[0][1] : undefined);
  return maddInAyah(s, a, ayat[a - 1][1], next)[w];
}

/** Index of the word whose letters (ignoring marks) equal `letters`. */
function wordIndex(s: number, a: number, letters: string) {
  const i = splitWords(surah(s)[a - 1][1]).findIndex((w) => skeleton(w) === letters);
  expect(i, letters).toBeGreaterThanOrEqual(0);
  return i;
}

describe('madd highlighting', () => {
  it('finds 6-count madd lazim', () => {
    expect(at(1, 7, 8)).toEqual(['lazim']); // ٱلضَّآلِّينَ
    expect(at(27, 59, 8)).toEqual(['lazim']); // ءَآللَّهُ
    expect(at(10, 51, 6)).toEqual(['lazim']); // ءَآلۡـَٰٔنَ
    expect(at(2, 1, 0)).toEqual(['harfi', 'harfi']); // الٓمٓ
  });

  it('finds 4–5 count muttasil and munfasil', () => {
    expect(at(2, 13, 15)).toEqual(['muttasil']); // ٱلسُّفَهَآءُ
    expect(at(2, 81, splitWords(surah(2)[80][1]).findIndex((w) => w.startsWith('خَطِي')))).toEqual(['muttasil']);
    expect(at(2, 4, 2)).toEqual(['munfasil']); // بِمَآ أُنزِلَ
    expect(at(19, 2, splitWords(surah(19)[1][1]).length - 1)).toEqual(['munfasil']); // زَكَرِيَّآ → 19:3 إِذۡ
    expect(at(70, 18, 1)).toEqual(['munfasil']); // فَأَوۡعَىٰٓ → 70:19 ۞ إِنَّ
  });

  it('looks past letters that are written but not pronounced (bug: قَالُوٓاْ showed 6 counts)', () => {
    expect(at(2, 11, wordIndex(2, 11, 'قالوا'))).toEqual(['munfasil']); // قَالُوٓاْ إِنَّمَا
    expect(at(2, 5, 0)).toEqual(['muttasil']); // أُوْلَٰٓئِكَ: silent waw, then hamzah
    expect(at(2, 278, wordIndex(2, 278, 'ٱلربوا'))).toEqual(['munfasil']); // ٱلرِّبَوٰٓاْ إِن
  });

  it('reads the staggered tanween of this mushaf as a vowel', () => {
    expect(at(6, 134, wordIndex(6, 134, 'لات'))).toEqual([]); // لَأٓتٖ: 2-count badal
  });

  it('leaves 2-count madd badal alone', () => {
    expect(at(2, 4, 9)).toEqual([]); // وَبِٱلۡأٓخِرَةِ
    expect(at(2, 34, 4)).toEqual([]); // لِأٓدَمَ
  });

  it('every madd sign in the Quran is either classified or a known 2-count badal', () => {
    let classified = 0;
    let badal = 0;
    let lazim = 0;
    let harfi = 0;
    for (let s = 1; s <= 114; s++) {
      const ayat = surah(s);
      ayat.forEach(([a, text], i) => {
        const next = ayat[i + 1]?.[1] ?? (s < 114 ? surah(s + 1)[0][1] : undefined);
        const kinds = maddInAyah(s, a, text, next);
        splitWords(text).forEach((w, wi) => {
          const signs = [...w].filter((c) => c === 'ٓ').length;
          classified += kinds[wi].length;
          lazim += kinds[wi].filter((k) => k === 'lazim').length;
          harfi += kinds[wi].filter((k) => k === 'harfi').length;
          if (kinds[wi].length < signs) {
            expect(w, `${s}:${a} ${w}`).toMatch(/أٓ/);
            badal += signs - kinds[wi].length;
          }
        });
      });
    }
    expect(classified + badal).toBe(5652);
    expect(lazim).toBe(104); // 61 distinct words such as ٱلضَّآلِّينَ, دَآبَّةٖ, ٱلۡحَآقَّةُ (audited by hand)
    expect(harfi).toBe(44);
    expect(badal).toBeGreaterThan(0);
  });
});

describe('madd when stopping at the end of an ayah', () => {
  const stop = (s: number, a: number) => maddAtStop(surah(s)[a - 1][1])?.kind ?? null;
  /** First ayah whose last word has these letters. */
  const ending = (letters: string) => {
    for (let s = 1; s <= 114; s++)
      for (const [a, text] of surah(s)) {
        const words = splitWords(text).filter(Boolean);
        if (skeleton(words[words.length - 1]) === letters) return { s, a, text, w: words.length - 1 };
      }
    throw new Error(letters);
  };

  it("madd 'arid: a madd letter before the stopped last letter", () => {
    expect(stop(1, 1)).toBe('arid'); // ٱلرَّحِيمِ
    expect(stop(1, 2)).toBe('arid'); // ٱلۡعَٰلَمِينَ
    expect(stop(1, 5)).toBe('arid'); // نَسۡتَعِينُ
    expect(stop(2, 3)).toBe('arid'); // يُنفِقُونَ
  });

  it('madd lin: waw or ya with sukun after fathah', () => {
    expect(stop(106, 1)).toBe('lin'); // قُرَيۡشٍ
    expect(stop(106, 3)).toBe('lin'); // ٱلۡبَيۡتِ
  });

  it('nothing extra when the stop keeps a 2-count ending or the word is already madd lazim', () => {
    const tanween = ending('عظيما'); // read عَظِيمَا on stopping
    expect(maddAtStop(tanween.text)).toBeNull();
    expect(stop(69, 1)).toBeNull(); // ٱلۡحَآقَّةُ: already 6 counts
    expect(stop(112, 2)).toBeNull(); // ٱلصَّمَدُ: no madd letter
    expect(stop(20, 9)).toBeNull(); // مُوسَىٰٓ ends in a madd letter
  });

  it('a muttasil stopped on its final hamzah may reach 6 counts', () => {
    const e = ending('ٱلسماء');
    expect(maddInAyah(e.s, e.a, e.text)[e.w]).toContain('muttasil-stop');
    expect(at(2, 13, 15)).toEqual(['muttasil']); // ٱلسُّفَهَآءُ mid-ayah stays 4–5
  });

  it('whole-Quran totals (audited by listing every ending)', () => {
    const totals: Record<string, number> = {};
    for (let s = 1; s <= 114; s++)
      for (const [a, text] of surah(s)) {
        const k = maddAtStop(text)?.kind;
        if (k) totals[k] = (totals[k] ?? 0) + 1;
        if (maddInAyah(s, a, text).flat().includes('muttasil-stop')) totals.hamzah = (totals.hamzah ?? 0) + 1;
      }
    expect(totals).toEqual({ arid: 4532, lin: 8, hamzah: 10 });
  });
});
