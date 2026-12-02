import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SPECIAL_READINGS } from './special-readings';
import { matchesWord, splitWords } from '../lib/tajweed';

const ayah = (s: number, a: number) =>
  (JSON.parse(readFileSync(new URL(`../../public/quran/${s}.json`, import.meta.url), 'utf8')) as { ayat: [number, string][] }).ayat[a - 1][1];

describe('special readings', () => {
  it('every listed word matches exactly one word in its ayah (three for 30:54)', () => {
    for (const r of SPECIAL_READINGS) {
      const hits = splitWords(ayah(r.s, r.a)).filter((w) => matchesWord(w, r.word, r.partial));
      expect(hits.length, `${r.s}:${r.a} ${r.word}`).toBe(r.partial ? 3 : 1);
    }
  });

  it('30:54 highlights all three words for ضعف', () => {
    const r = SPECIAL_READINGS.find((x) => x.s === 30 && x.a === 54)!;
    expect(splitWords(ayah(30, 54)).filter((w) => matchesWord(w, r.word, r.partial))).toHaveLength(3);
  });

  it('is sorted by position', () => {
    const keys = SPECIAL_READINGS.map((r) => r.s * 1000 + r.a);
    expect([...keys].sort((x, y) => x - y)).toEqual(keys);
  });
});
