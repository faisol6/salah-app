import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { OTHER_TEXTS, TOPICS } from './others';
import { RECITATIONS } from './recitations';
import { DUAS } from './duas';

describe('other prayers', () => {
  it('has the five topics', () => {
    expect(TOPICS.map((t) => t.id)).toEqual(['qasr', 'jamak', 'vehicle', 'jamaah', 'imam']);
  });

  it('every text and picture a topic refers to exists', () => {
    const texts = { ...RECITATIONS, ...DUAS, ...OTHER_TEXTS };
    for (const t of TOPICS)
      for (const b of t.blocks) {
        if (b.kind === 'texts') for (const id of b.ids) expect(texts[id], `${t.id}: ${id}`).toBeTruthy();
        if (b.kind === 'poses')
          for (const p of b.items)
            expect(existsSync(new URL(`../../public/poses/${p.file}.webp`, import.meta.url)), `${t.id}: ${p.file}`).toBe(true);
      }
  });

  it('every niyyah has Arabic, transliteration and meaning', () => {
    for (const rec of Object.values(OTHER_TEXTS))
      for (const l of rec.lines) expect(l.ar && l.th && l.mean, rec.id).toBeTruthy();
  });
});
