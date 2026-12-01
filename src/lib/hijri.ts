// Hijri (Umm al-Qura) dates via the browser's Intl calendar, with a ±day offset so users can
// match the moon-sighting announcement of the Chularatchamontri (Sheikhul Islam of Thailand).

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

const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' });

/** Local calendar day at noon, so DST or odd offsets never push it onto a neighbouring day. */
export function dayOf(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
}

export function addDays(d: Date, n: number): Date {
  const x = dayOf(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function toHijri(date: Date, offset = 0): HijriDate {
  const parts = fmt.formatToParts(addDays(date, offset));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { year: get('year'), month: get('month'), day: get('day') };
}

const ordinal = (h: HijriDate) => (h.year * 12 + (h.month - 1)) * 31 + h.day;

/** Gregorian (local) day for a Hijri date; null if that date doesn't exist (e.g. day 30 of a 29-day month). */
export function fromHijri(target: HijriDate, offset = 0, near: Date = new Date()): Date | null {
  const here = toHijri(near, offset);
  const months = (target.year - here.year) * 12 + (target.month - here.month);
  let guess = addDays(near, Math.round(months * 29.530588) + (target.day - here.day));
  for (let i = 0; i < 6; i++) {
    const diff = ordinal(target) - ordinal(toHijri(guess, offset));
    if (diff === 0) return guess;
    guess = addDays(guess, Math.sign(diff));
  }
  return null;
}

export function monthLength(year: number, month: number, offset = 0): number {
  const day30 = fromHijri({ year, month, day: 30 }, offset);
  return day30 ? 30 : 29;
}

export function shiftMonth(year: number, month: number, by: number): { year: number; month: number } {
  const idx = year * 12 + (month - 1) + by;
  return { year: Math.floor(idx / 12), month: (idx % 12) + 1 };
}

export function formatHijriThai(h: HijriDate): string {
  return `${h.day} ${HIJRI_MONTHS[h.month - 1].th} ${h.year}`;
}

export function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function daysBetween(from: Date, to: Date): number {
  return Math.round((dayOf(to).getTime() - dayOf(from).getTime()) / 86400_000);
}
