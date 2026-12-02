import { describe, expect, it } from 'vitest';
import { SURAHS } from '../lib/quran';
import { DUAS, DUA_SECTIONS, DUA_SECTION_KEYS } from './duas';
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

  it('Quran items point at real ayahs', () => {
    const quran = DUA_SECTIONS.flatMap((s) => s.groups.flatMap((g) => g.items)).filter((i) => i.kind === 'quran');
    expect(quran.length).toBeGreaterThan(5);
    for (const q of quran) {
      if (q.kind !== 'quran') continue;
      expect(q.ayah, `${q.surah}:${q.ayah}`).toBeLessThanOrEqual(SURAHS[q.surah - 1].ayahs);
      expect(q.title, `${q.surah}:${q.ayah} title names the ayah`).toContain(`${q.surah}:${q.ayah}`);
    }
  });

  it('every section key is stored-state safe and every daily category has items', () => {
    expect(DUA_SECTIONS.map((s) => s.key)).toEqual(DUA_SECTION_KEYS);
    const life = DUA_SECTIONS.find((s) => s.key === 'life')!;
    expect(life.groups.length).toBeGreaterThanOrEqual(8);
    for (const g of life.groups) expect(g.items.length, g.title).toBeGreaterThan(0);
  });

  it('no dua is listed twice in the same section', () => {
    for (const s of DUA_SECTIONS) {
      const ids = s.groups.flatMap((g) => g.items).flatMap((i) => (i.kind === 'text' ? [i.id] : []));
      expect(new Set(ids).size, s.key).toBe(ids.length);
    }
  });
});
