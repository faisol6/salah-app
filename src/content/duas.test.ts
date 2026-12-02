import { describe, expect, it } from 'vitest';
import { DUAS, DUA_SECTIONS } from './duas';
import { RECITATIONS } from './recitations';

describe('dua sections', () => {
  const texts = { ...RECITATIONS, ...DUAS };

  it('every listed text exists and has Arabic, transliteration and meaning', () => {
    for (const section of DUA_SECTIONS) {
      for (const group of section.groups) {
        for (const item of group.items) {
          if (item.kind !== 'text') continue;
          const rec = texts[item.id];
          expect(rec, item.id).toBeTruthy();
          for (const line of rec.lines) {
            expect(line.ar.length).toBeGreaterThan(0);
            expect(line.th.length).toBeGreaterThan(0);
            expect(line.mean, `${item.id}: meaning`).toBeTruthy();
          }
        }
      }
    }
  });

  it('every new dua names its hadith source, except the general salawat', () => {
    for (const rec of Object.values(DUAS)) {
      if (rec.id === 'salawat-short-general') continue;
      expect(rec.source, rec.id).toBeTruthy();
    }
  });

  it('Quran items point at real ayahs (Ayat al-Kursi and 33:56)', () => {
    const quran = DUA_SECTIONS.flatMap((s) => s.groups.flatMap((g) => g.items)).filter((i) => i.kind === 'quran');
    expect(quran.map((q) => (q.kind === 'quran' ? `${q.surah}:${q.ayah}` : ''))).toEqual(['2:255', '33:56']);
  });
});
