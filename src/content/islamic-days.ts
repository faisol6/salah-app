import { addDays, fromHijri, monthStatus, type HijriDate, type HijriRules } from '../lib/hijri';

export type DayKind = 'eid' | 'fast' | 'month' | 'history' | 'forbidden';

export interface IslamicDay {
  id: string;
  month: number;
  day: number;
  name: string;
  note: string;
  kind: DayKind;
  /** Number of consecutive days the occasion covers (default 1). */
  span?: number;
}

// วันสำคัญตามปฏิทินฮิจเราะฮ์ วันจริงในไทยขึ้นกับประกาศของจุฬาราชมนตรี (ดูดวงจันทร์)
export const ISLAMIC_DAYS: IslamicDay[] = [
  { id: 'new-year', month: 1, day: 1, kind: 'month', name: 'ปีใหม่ฮิจเราะฮ์', note: 'วันแรกของเดือนมุฮัรร็อม เริ่มศักราชใหม่' },
  {
    id: 'ashura',
    month: 1,
    day: 10,
    kind: 'fast',
    name: 'วันอาชูรอ',
    note: 'ส่งเสริมให้ถือศีลอดสุนัต และถือวันที่ 9 ด้วย (ตาซูอา)',
  },
  { id: 'mawlid', month: 3, day: 12, kind: 'history', name: 'เมาลิดนบี', note: 'วันที่หลายชุมชนรำลึกถึงการประสูติของท่านนบีมุหัมมัด ﷺ' },
  { id: 'isra', month: 7, day: 27, kind: 'history', name: 'อิสรออ์ มิอ์รอจ', note: 'รำลึกการเดินทางยามค่ำคืนของท่านนบี และการบัญญัติละหมาด 5 เวลา' },
  { id: 'nisfu', month: 8, day: 15, kind: 'history', name: 'นิศฟูชะอ์บาน', note: 'กลางเดือนชะอ์บาน อีกราวสองสัปดาห์ถึงรอมฎอน' },
  { id: 'ramadan', month: 9, day: 1, kind: 'fast', name: 'เริ่มเดือนรอมฎอน', note: 'เริ่มถือศีลอด (วันจริงตามประกาศดูดวงจันทร์)' },
  {
    id: 'last-ten',
    month: 9,
    day: 21,
    kind: 'fast',
    name: '10 คืนสุดท้ายของรอมฎอน',
    note: 'แสวงหาคืนลัยละตุลก็อดร์ โดยเฉพาะคืนคี่',
  },
  { id: 'fitr', month: 10, day: 1, kind: 'eid', name: 'วันอีดิ้ลฟิฏรี', note: 'วันรายอปอซอ ห้ามถือศีลอด จ่ายซะกาตฟิฏเราะฮ์ก่อนละหมาดอีด' },
  { id: 'arafah', month: 12, day: 9, kind: 'fast', name: 'วันอะเราะฟะฮ์', note: 'ผู้ไม่ได้ไปฮัจญ์ ส่งเสริมให้ถือศีลอดสุนัต' },
  { id: 'adha', month: 12, day: 10, kind: 'eid', name: 'วันอีดิ้ลอัฎฮา', note: 'วันรายอฮัจญี เริ่มเชือดกุรบาน' },
  {
    id: 'tashriq',
    month: 12,
    day: 11,
    span: 3,
    kind: 'forbidden',
    name: 'วันตัชรีก',
    note: '11–13 ซุลฮิจญะฮ์ ห้ามถือศีลอด เชือดกุรบานได้ถึงวันที่ 13',
  },
];

/** Sunnah fasting on the "white days" (13–15) of every month. */
export const WHITE_DAYS = [13, 14, 15];

export interface DatedDay {
  info: IslamicDay;
  hijri: HijriDate;
  date: Date;
  /** Thai mode, month not announced yet: the date may move by a day after the announcement. */
  estimated: boolean;
}

/** All occasions in the given Hijri year, with their Gregorian dates. */
export function occasionsInYear(year: number, rules: HijriRules): DatedDay[] {
  const out: DatedDay[] = [];
  for (const info of ISLAMIC_DAYS) {
    const start = fromHijri({ year, month: info.month, day: info.day }, rules);
    if (!start) continue;
    for (let i = 0; i < (info.span ?? 1); i++) {
      out.push({
        info,
        hijri: { year, month: info.month, day: info.day + i },
        date: addDays(start, i),
        estimated: monthStatus(year, info.month, rules) === 'estimated',
      });
    }
  }
  return out.sort((a, b) => a.date.getTime() - b.date.getTime());
}

/** Next occasions from `today` (inclusive), first day of multi-day ones only. */
export function upcoming(today: Date, hijriYear: number, rules: HijriRules, count: number): DatedDay[] {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  return [...occasionsInYear(hijriYear, rules), ...occasionsInYear(hijriYear + 1, rules)]
    .filter((d) => d.hijri.day === d.info.day && d.date.getTime() >= start)
    .slice(0, count);
}
