// Hijri dates in two modes:
//  • Saudi  – the Umm al-Qura calendar from the browser's Intl (what the Haramain and Saudi Arabia follow; use it on Umrah).
//  • Thai   – Umm al-Qura as the starting point, but a month starts on the day announced by the
//             Chularatchamontri after moon sighting (usually the same day or one day later).
// Announced months are stored below. Months that are not announced yet are estimates, marked as such in the app.

export interface HijriDate {
  year: number;
  month: number; // 1–12
  day: number;
}

export const HIJRI_MONTHS: { th: string; ar: string }[] = [
  { th: 'มุฮัรร็อม', ar: 'مُحَرَّم' },
  { th: 'ศอฟัร', ar: 'صَفَر' },
  { th: 'รอบีอุลเอาวัล', ar: 'رَبِيع الأَوَّل' },
  { th: 'รอบีอุลอาคิร', ar: 'رَبِيع الآخِر' },
  { th: 'ญุมาดัลอูลา', ar: 'جُمَادَى الأُولَى' },
  { th: 'ญุมาดัลอาคิเราะฮ์', ar: 'جُمَادَى الآخِرَة' },
  { th: 'ร็อญับ', ar: 'رَجَب' },
  { th: 'ชะอ์บาน', ar: 'شَعْبَان' },
  { th: 'รอมฎอน', ar: 'رَمَضَان' },
  { th: 'เชาวาล', ar: 'شَوَّال' },
  { th: 'ซุลกิอ์ดะฮ์', ar: 'ذُو القَعْدَة' },
  { th: 'ซุลฮิจญะฮ์', ar: 'ذُو الحِجَّة' },
];

/** How the Thai calendar differs from Umm al-Qura for one month's first day: 0 = same day, 1 = a day later. */
export type Shift = 0 | 1;

export interface HijriRules {
  /** true = follow Thai announcements (default); false = Saudi Umm al-Qura (for Umrah). */
  thai: boolean;
  /** Months the user recorded themselves, key "year-month". Wins over the built-in announcements. */
  shifts: Record<string, Shift>;
  /** For months not announced yet: same day as Umm al-Qura (0) or a day later (1). */
  fallback: Shift;
}

export const DEFAULT_RULES: HijriRules = { thai: true, shifts: {}, fallback: 0 };

export const monthKey = (year: number, month: number) => `${year}-${month}`;

/**
 * First days announced by สำนักจุฬาราชมนตรี, as the difference from Umm al-Qura.
 * 1447: 1 Ramadan = Thu 19 Feb 2026, 1 Shawwal = Sat 21 Mar 2026, 1 Dhul-Hijjah = Tue 19 May 2026
 * (Umm al-Qura had 18 Feb, 20 Mar and 18 May). To add a month, append a line when the announcement comes out.
 */
export const THAI_ANNOUNCED: Record<string, Shift> = {
  '1447-9': 1,
  '1447-10': 1,
  '1447-12': 1,
};

export type MonthStatus = 'saudi' | 'announced' | 'recorded' | 'estimated';

/** Local calendar day at noon, so DST or odd offsets never push it onto a neighbouring day. */
export function dayOf(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
}

export function addDays(d: Date, n: number): Date {
  const x = dayOf(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function daysBetween(from: Date, to: Date): number {
  return Math.round((dayOf(to).getTime() - dayOf(from).getTime()) / 86400_000);
}

export function shiftMonth(year: number, month: number, by: number): { year: number; month: number } {
  const idx = year * 12 + (month - 1) + by;
  return { year: Math.floor(idx / 12), month: (idx % 12) + 1 };
}

export function formatHijriThai(h: HijriDate): string {
  return `${h.day} ${HIJRI_MONTHS[h.month - 1].th} ${h.year}`;
}

// ---------- Umm al-Qura (from Intl) ----------

const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' });

function umalquraDate(date: Date): HijriDate {
  const parts = fmt.formatToParts(dayOf(date));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { year: get('year'), month: get('month'), day: get('day') };
}

const ordinal = (h: HijriDate) => (h.year * 12 + (h.month - 1)) * 31 + h.day;
const startCache = new Map<string, Date>();

/** Gregorian day on which Umm al-Qura starts this Hijri month. */
function umalquraStart(year: number, month: number): Date {
  const key = monthKey(year, month);
  const hit = startCache.get(key);
  if (hit) return hit;
  const here = umalquraDate(new Date());
  const months = (year - here.year) * 12 + (month - here.month);
  let guess = addDays(new Date(), Math.round(months * 29.530588) - (here.day - 1));
  for (let i = 0; i < 8; i++) {
    const diff = ordinal({ year, month, day: 1 }) - ordinal(umalquraDate(guess));
    if (diff === 0) break;
    guess = addDays(guess, Math.sign(diff));
  }
  startCache.set(key, guess);
  return guess;
}

// ---------- Thai / Saudi month starts ----------

function explicitShift(year: number, month: number, rules: HijriRules): Shift | undefined {
  const key = monthKey(year, month);
  return rules.shifts[key] ?? THAI_ANNOUNCED[key];
}

const clampDate = (d: Date, lo: Date, hi: Date) => (d < lo ? lo : d > hi ? hi : d);

/**
 * First Gregorian day of a Hijri month. For months the Thai side has not announced, the estimate
 * is kept consistent with its neighbours so no month ends up shorter than 29 or longer than 30 days.
 */
export function monthStart(year: number, month: number, rules: HijriRules, depth = 0): Date {
  const base = umalquraStart(year, month);
  if (!rules.thai) return base;
  const ex = explicitShift(year, month, rules);
  if (ex !== undefined) return addDays(base, ex);

  let start = addDays(base, rules.fallback);
  if (depth < 3) {
    const p = shiftMonth(year, month, -1);
    const prev = monthStart(p.year, p.month, rules, depth + 1);
    let lo = addDays(prev, 29);
    let hi = addDays(prev, 30);
    const n = shiftMonth(year, month, 1);
    const nx = explicitShift(n.year, n.month, rules);
    if (nx !== undefined) {
      const next = addDays(umalquraStart(n.year, n.month), nx);
      if (addDays(next, -30) > lo) lo = addDays(next, -30);
      if (addDays(next, -29) < hi) hi = addDays(next, -29);
    }
    if (lo <= hi) start = clampDate(start, lo, hi);
  }
  return start;
}

export function monthStatus(year: number, month: number, rules: HijriRules): MonthStatus {
  if (!rules.thai) return 'saudi';
  const key = monthKey(year, month);
  if (rules.shifts[key] !== undefined) return 'recorded';
  return THAI_ANNOUNCED[key] !== undefined ? 'announced' : 'estimated';
}

export function monthLength(year: number, month: number, rules: HijriRules): number {
  const n = shiftMonth(year, month, 1);
  return daysBetween(monthStart(year, month, rules), monthStart(n.year, n.month, rules));
}

export function toHijri(date: Date, rules: HijriRules = DEFAULT_RULES): HijriDate {
  const d = dayOf(date);
  const uq = umalquraDate(d);
  for (const by of [0, -1, 1]) {
    const c = shiftMonth(uq.year, uq.month, by);
    const n = shiftMonth(c.year, c.month, 1);
    const start = monthStart(c.year, c.month, rules);
    if (d >= start && d < monthStart(n.year, n.month, rules)) {
      return { year: c.year, month: c.month, day: daysBetween(start, d) + 1 };
    }
  }
  return uq;
}

/** Gregorian (local) day for a Hijri date; null if it doesn't exist (e.g. day 30 of a 29-day month). */
export function fromHijri(target: HijriDate, rules: HijriRules = DEFAULT_RULES): Date | null {
  const date = addDays(monthStart(target.year, target.month, rules), target.day - 1);
  const n = shiftMonth(target.year, target.month, 1);
  return date < monthStart(n.year, n.month, rules) ? date : null;
}
