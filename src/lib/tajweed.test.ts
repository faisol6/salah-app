import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { maddInAyah, splitWords } from './tajweed';
import type { Ayah } from './quran';

const surah = (n: number) =>
  (JSON.parse(readFileSync(new URL(`../../public/quran/${n}.json`, import.meta.url), 'utf8')) as { ayat: Ayah[] }).ayat;

/** Madd kinds of word number w (0-based) in s:a, reading on into the next ayah. */
function at(s: number, a: number, w: number) {
  const ayat = surah(s);
  const next = ayat[a]?.[1] ?? (s < 114 ? surah(s + 1)[0][1] : undefined);
  return maddInAyah(s, a, ayat[a - 1][1], next)[w];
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

  it('leaves 2-count madd badal alone', () => {
    expect(at(2, 4, 9)).toEqual([]); // وَبِٱلۡأٓخِرَةِ
    expect(at(2, 34, 4)).toEqual([]); // لِأٓدَمَ
  });

  it('every madd sign in the Quran is either classified or a known 2-count badal', () => {
    let classified = 0;
    let badal = 0;
    for (let s = 1; s <= 114; s++) {
      const ayat = surah(s);
      ayat.forEach(([a, text], i) => {
        const next = ayat[i + 1]?.[1] ?? (s < 114 ? surah(s + 1)[0][1] : undefined);
        const kinds = maddInAyah(s, a, text, next);
        splitWords(text).forEach((w, wi) => {
          const signs = [...w].filter((c) => c === 'ٓ').length;
          classified += kinds[wi].length;
          if (kinds[wi].length < signs) {
            expect(w, `${s}:${a} ${w}`).toMatch(/أٓ/);
            badal += signs - kinds[wi].length;
          }
        });
      });
    }
    expect(classified + badal).toBe(5652);
    expect(badal).toBeGreaterThan(0);
  });
});
