import { describe, expect, it } from 'vitest';
import { DEFAULT_RULES, fromHijri, monthLength, monthStatus, shiftMonth, toHijri, type HijriRules } from './hijri';
import { occasionsInYear, upcoming } from '../content/islamic-days';

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day, 12);
const ymd = (x: Date | null) => x && `${x.getFullYear()}-${x.getMonth() + 1}-${x.getDate()}`;

const SAUDI: HijriRules = { ...DEFAULT_RULES, thai: false };

describe('Saudi (Umm al-Qura)', () => {
  it('matches published Umm al-Qura dates', () => {
    expect(toHijri(d(2026, 2, 18), SAUDI)).toEqual({ year: 1447, month: 9, day: 1 });
    expect(toHijri(d(2026, 3, 20), SAUDI)).toEqual({ year: 1447, month: 10, day: 1 });
    expect(toHijri(d(2026, 5, 27), SAUDI)).toEqual({ year: 1447, month: 12, day: 10 });
    expect(toHijri(d(2026, 6, 16), SAUDI)).toEqual({ year: 1448, month: 1, day: 1 });
  });

  it('round-trips and knows month lengths', () => {
    for (let m = 1; m <= 12; m++) {
      const g = fromHijri({ year: 1449, month: m, day: 1 }, SAUDI);
      expect(g && toHijri(g, SAUDI)).toEqual({ year: 1449, month: m, day: 1 });
      expect([29, 30]).toContain(monthLength(1449, m, SAUDI));
    }
  });
});

describe('Thai (Chularatchamontri announcements)', () => {
  it('matches the announced 1447 dates', () => {
    expect(toHijri(d(2026, 2, 19))).toEqual({ year: 1447, month: 9, day: 1 }); // 1 Ramadan
    expect(toHijri(d(2026, 2, 18))).toEqual({ year: 1447, month: 8, day: 30 }); // last day of Shaban
    expect(ymd(fromHijri({ year: 1447, month: 10, day: 1 }))).toBe('2026-3-21'); // Eid al-Fitr
    expect(ymd(fromHijri({ year: 1447, month: 12, day: 1 }))).toBe('2026-5-19');
    expect(ymd(fromHijri({ year: 1447, month: 12, day: 10 }))).toBe('2026-5-28'); // Eid al-Adha
  });

  it('is one day later than Saudi on those days', () => {
    expect(ymd(fromHijri({ year: 1447, month: 12, day: 10 }, SAUDI))).toBe('2026-5-27');
  });

  it('keeps every month 29 or 30 days, including months between announcements', () => {
    for (let y = 1446; y <= 1450; y++) for (let m = 1; m <= 12; m++) expect([29, 30], `${y}-${m}`).toContain(monthLength(y, m, DEFAULT_RULES));
    for (let y = 1446; y <= 1450; y++) for (let m = 1; m <= 12; m++) expect([29, 30], `${y}-${m} +1`).toContain(monthLength(y, m, { ...DEFAULT_RULES, fallback: 1 }));
  });

  it('every day converts to Hijri and back unchanged across two years', () => {
    for (let i = 0; i < 730; i++) {
      const g = d(2026, 1, 1 + i);
      const h = toHijri(g);
      expect(ymd(fromHijri(h)), ymd(g) ?? '').toBe(ymd(g));
    }
  });

  it('a month recorded by the user wins and marks the status', () => {
    const rules: HijriRules = { ...DEFAULT_RULES, shifts: { '1448-9': 1 } };
    expect(ymd(fromHijri({ year: 1448, month: 9, day: 1 }, rules))).toBe('2027-2-9');
    expect(monthStatus(1448, 9, rules)).toBe('recorded');
    expect(monthStatus(1447, 9, rules)).toBe('announced');
    expect(monthStatus(1448, 10, rules)).toBe('estimated');
    expect(monthStatus(1448, 9, SAUDI)).toBe('saudi');
  });

  it('the fallback applies only to months nobody announced', () => {
    const later: HijriRules = { ...DEFAULT_RULES, fallback: 1 };
    expect(ymd(fromHijri({ year: 1447, month: 9, day: 1 }, later))).toBe('2026-2-19'); // announced, unchanged
    expect(ymd(fromHijri({ year: 1448, month: 9, day: 1 }, later))).toBe('2027-2-9'); // estimate moved a day
  });
});

describe('months and occasions', () => {
  it('wraps months', () => {
    expect(shiftMonth(1448, 12, 1)).toEqual({ year: 1449, month: 1 });
    expect(shiftMonth(1448, 1, -1)).toEqual({ year: 1447, month: 12 });
  });

  it('lists occasions with Thai dates and flags unannounced ones as estimates', () => {
    const days = occasionsInYear(1447, DEFAULT_RULES);
    expect(days.filter((x) => x.info.id === 'tashriq')).toHaveLength(3);
    expect(ymd(days.find((x) => x.info.id === 'adha')!.date)).toBe('2026-5-28');
    expect(days.find((x) => x.info.id === 'adha')!.estimated).toBe(false);
    const next = upcoming(d(2026, 12, 2), 1448, DEFAULT_RULES, 3);
    expect(next.map((x) => x.info.id)).toEqual(['isra', 'nisfu', 'ramadan']);
    expect(next.every((x) => x.estimated)).toBe(true);
  });
});
