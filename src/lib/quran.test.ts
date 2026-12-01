import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { QURAN_META, SURAHS, arabicNumber, searchSurahs, type Ayah } from './quran';

const read = (n: number) =>
  JSON.parse(readFileSync(new URL(`../../public/quran/${n}.json`, import.meta.url), 'utf8')) as { n: number; ayat: Ayah[] };

describe('quran data', () => {
  it('has 114 surahs with Thai names and 6236 ayahs', () => {
    expect(SURAHS).toHaveLength(114);
    expect(SURAHS.every((s) => s.th && s.ar && s.latin)).toBe(true);
    expect(SURAHS.reduce((t, s) => t + s.ayahs, 0)).toBe(6236);
    expect(QURAN_META.version).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('every surah file matches the index and is complete', () => {
    for (const s of SURAHS) {
      const data = read(s.n);
      expect(data.n).toBe(s.n);
      expect(data.ayat).toHaveLength(s.ayahs);
      data.ayat.forEach(([n, ar, th], i) => {
        expect(n).toBe(i + 1);
        expect(ar.length).toBeGreaterThan(0);
        expect(th.length).toBeGreaterThan(0);
      });
    }
  });

  it('spot-checks known ayahs', () => {
    expect(read(112).ayat[0][2]).toContain('ผู้ทรงเอกะ');
    expect(read(1).ayat[0][1]).toContain('بِسۡمِ');
  });
});

describe('surah search', () => {
  it('finds by number, Thai, Latin without diacritics, and Arabic', () => {
    expect(searchSurahs('36')[0].latin).toBe('Yā-Sīn');
    expect(searchSurahs('ยาสีน')[0].n).toBe(36);
    expect(searchSurahs('fatiha')[0].n).toBe(1);
    expect(searchSurahs('kahf')[0].n).toBe(18);
    expect(searchSurahs('الملك')[0].n).toBe(67);
    expect(searchSurahs('')).toHaveLength(114);
  });

  it('formats Arabic-Indic numbers', () => {
    expect(arabicNumber(286)).toBe('٢٨٦');
  });
});
