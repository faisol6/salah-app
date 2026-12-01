import { CalculationMethod, Coordinates, Madhab, PrayerTimes, type CalculationParameters } from 'adhan';

export const PRAYER_KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export type PrayerKey = (typeof PRAYER_KEYS)[number];

export const SALAH_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export type SalahKey = (typeof SALAH_KEYS)[number];

export const PRAYER_NAMES: Record<PrayerKey, string> = {
  fajr: 'ซุบฮิ',
  sunrise: 'ตะวันขึ้น',
  dhuhr: 'ซุฮ์ริ',
  asr: 'อัศริ',
  maghrib: 'มัฆริบ',
  isha: 'อิชาอ์',
};

export const PRAYER_AR: Record<PrayerKey, string> = {
  fajr: 'الصُّبْح',
  sunrise: 'الشُّرُوق',
  dhuhr: 'الظُّهْر',
  asr: 'الْعَصْر',
  maghrib: 'الْمَغْرِب',
  isha: 'الْعِشَاء',
};

export const METHODS = [
  { key: 'Singapore', label: 'สิงคโปร์/มาเลเซีย (ซุบฮิ 20°, อิชาอ์ 18°)' },
  { key: 'MuslimWorldLeague', label: 'สันนิบาตมุสลิมโลก (18°, 17°)' },
  { key: 'Egyptian', label: 'อียิปต์ (19.5°, 17.5°)' },
  { key: 'Karachi', label: 'การาจี (18°, 18°)' },
  { key: 'UmmAlQura', label: 'อุมมุลกุรอ มักกะฮ์' },
  { key: 'Dubai', label: 'ดูไบ' },
  { key: 'Kuwait', label: 'คูเวต' },
  { key: 'Qatar', label: 'กาตาร์' },
  { key: 'Turkey', label: 'ตุรกี' },
  { key: 'NorthAmerica', label: 'อเมริกาเหนือ (ISNA)' },
  { key: 'MoonsightingCommittee', label: 'Moonsighting Committee' },
] as const;
export type MethodKey = (typeof METHODS)[number]['key'];

export interface PrayerSettings {
  method: MethodKey;
  madhab: 'shafi' | 'hanafi';
  /** Minutes added to each calculated time, to match a local mosque's timetable. */
  adjustments: Record<PrayerKey, number>;
}

export const DEFAULT_SETTINGS: PrayerSettings = {
  method: 'Singapore',
  madhab: 'shafi',
  adjustments: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
};

/** Merge whatever was stored with the defaults so older or broken data never crashes the app. */
export function normalizeSettings(raw: unknown): PrayerSettings {
  const s = (raw && typeof raw === 'object' ? raw : {}) as Partial<PrayerSettings>;
  const method = METHODS.some((m) => m.key === s.method) ? (s.method as MethodKey) : DEFAULT_SETTINGS.method;
  const madhab = s.madhab === 'hanafi' ? 'hanafi' : 'shafi';
  const adjustments = { ...DEFAULT_SETTINGS.adjustments };
  for (const k of PRAYER_KEYS) {
    const v = s.adjustments?.[k];
    if (typeof v === 'number' && Number.isFinite(v)) adjustments[k] = Math.max(-30, Math.min(30, Math.round(v)));
  }
  return { method, madhab, adjustments };
}

function buildParams(s: PrayerSettings): CalculationParameters {
  const params = CalculationMethod[s.method]();
  params.madhab = s.madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  params.adjustments = { ...s.adjustments };
  return params;
}

export type DayTimes = Record<PrayerKey, Date>;

/** Prayer times for the calendar day of `date` (in the device's time zone). */
export function dayTimes(lat: number, lng: number, date: Date, s: PrayerSettings): DayTimes {
  const pt = new PrayerTimes(new Coordinates(lat, lng), date, buildParams(s));
  return {
    fajr: pt.fajr,
    sunrise: pt.sunrise,
    dhuhr: pt.dhuhr,
    asr: pt.asr,
    maghrib: pt.maghrib,
    isha: pt.isha,
  };
}

/** The next obligatory prayer after `now`; rolls over to tomorrow's Subh after Isha. */
export function nextSalah(lat: number, lng: number, now: Date, s: PrayerSettings): { key: SalahKey; time: Date } {
  // Look ahead day by day: when the device's time zone differs from the location's,
  // "tomorrow's" Subh can still be in the past.
  for (let offset = 0; offset < 3; offset++) {
    const day = new Date(now);
    day.setDate(day.getDate() + offset);
    const times = dayTimes(lat, lng, day, s);
    for (const k of SALAH_KEYS) {
      if (times[k].getTime() > now.getTime()) return { key: k, time: times[k] };
    }
  }
  throw new Error('no upcoming prayer found');
}

/** Which prayer's time we are currently in, or null between sunrise and Dhuhr. */
export function currentSalah(today: DayTimes, now: Date): SalahKey | null {
  const t = now.getTime();
  if (t < today.fajr.getTime()) return 'isha'; // still last night's Isha
  if (t < today.sunrise.getTime()) return 'fajr';
  if (t < today.dhuhr.getTime()) return null;
  if (t < today.asr.getTime()) return 'dhuhr';
  if (t < today.maghrib.getTime()) return 'asr';
  if (t < today.isha.getTime()) return 'maghrib';
  return 'isha';
}

export function formatTime(d: Date): string {
  return d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  const parts = [];
  if (h > 0) parts.push(`${h} ชม.`);
  parts.push(`${m} นาที`);
  parts.push(`${sec} วินาที`);
  return parts.join(' ');
}

export function formatThaiDate(d: Date): string {
  return d.toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export function formatHijri(d: Date): string {
  try {
    return new Intl.DateTimeFormat('th-TH-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(d);
  } catch {
    return '';
  }
}
