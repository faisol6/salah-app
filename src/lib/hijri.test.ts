import { describe, expect, it } from 'vitest';
import { fromHijri, monthLength, shiftMonth, toHijri } from './hijri';
import { occasionsInYear, upcoming } from '../content/islamic-days';

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day, 12);
const ymd = (x: Date | null) => x && `${x.getFullYear()}-${x.getMonth() + 1}-${x.getDate()}`;

describe('hijri', () => {
  it('matches published Umm al-Qura dates', () => {
    expect(toHijri(d(2026, 2, 18))).toEqual({ year: 1447, month: 9, day: 1 }); // 1 Ramadan 1447
    expect(toHijri(d(2026, 3, 20))).toEqual({ year: 1447, month: 10, day: 1 }); // Eid al-Fitr
    expect(toHijri(d(2026, 5, 27))).toEqual({ year: 1447, month: 12, day: 10 }); // Eid al-Adha
    expect(toHijri(d(2026, 6, 16))).toEqual({ year: 1448, month: 1, day: 1 }); // New year 1448
  });

  it('round-trips Hijri → Gregorian → Hijri, far from today too', () => {
    expect(ymd(fromHijri({ year: 1448, month: 9, day: 1 }, 0, d(2026, 12, 2)))).toBe('2027-2-8');
    for (const near of [d(2026, 12, 2), d(2020, 1, 1)]) {
      for (let m = 1; m <= 12; m++) {
        const g = fromHijri({ year: 1449, month: m, day: 1 }, 0, near);
        expect(g && toHijri(g)).toEqual({ year: 1449, month: m, day: 1 });
      }
    }
  });

  it('applies the moon-sighting offset', () => {
    expect(toHijri(d(2026, 2, 18), -1)).toEqual({ year: 1447, month: 8, day: 29 });
    expect(ymd(fromHijri({ year: 1447, month: 9, day: 1 }, -1, d(2026, 1, 1)))).toBe('2026-2-19');
  });

  it('knows month lengths and wraps months', () => {
    for (let m = 1; m <= 12; m++) expect([29, 30]).toContain(monthLength(1448, m));
    expect(shiftMonth(1448, 12, 1)).toEqual({ year: 1449, month: 1 });
    expect(shiftMonth(1448, 1, -1)).toEqual({ year: 1447, month: 12 });
  });

  it('lists occasions in order and finds the next ones', () => {
    const days = occasionsInYear(1448, 0);
    expect(days.filter((x) => x.info.id === 'tashriq')).toHaveLength(3);
    const next = upcoming(d(2026, 12, 2), 1448, 0, 3);
    expect(next.map((x) => x.info.id)).toEqual(['isra', 'nisfu', 'ramadan']);
    expect(ymd(next[2].date)).toBe('2027-2-8');
  });
});
