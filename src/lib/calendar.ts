import { METHODS, PRAYER_NAMES, SALAH_KEYS, dayTimes, formatTime, type PrayerSettings } from './prayer';

export interface CalendarOptions {
  lat: number;
  lng: number;
  label: string;
  settings: PrayerSettings;
  /** First day to include (events earlier than `from` on that day are skipped). */
  from: Date;
  days: number;
  /** Extra reminder this many minutes before each prayer (0 = only at the prayer time). */
  remindBefore: number;
}

/** What the app remembers about the last calendar file it made. */
export interface CalendarMeta {
  lat: number;
  lng: number;
  label: string;
  createdAt: number;
  /** Time of the last prayer in the file. */
  until: number;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** iCalendar UTC timestamp, e.g. 20261203T220300Z. */
export function icsDate(d: Date): string {
  return (
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}` +
    `T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
  );
}

export function escapeText(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Fold a content line to at most 75 octets per physical line (RFC 5545 §3.1), never splitting a UTF-8 character. */
export function foldLine(line: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let current = '';
  let bytes = 0;
  for (const ch of line) {
    const size = enc.encode(ch).length;
    const limit = out.length === 0 ? 75 : 74; // continuation lines start with a space
    if (bytes + size > limit) {
      out.push(current);
      current = '';
      bytes = 0;
    }
    current += ch;
    bytes += size;
  }
  out.push(current);
  return out.join('\r\n ');
}

const icsLocalDate = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;

export interface AllDayEvent {
  uid: string;
  date: Date;
  days: number;
  title: string;
  description: string;
}

/** All-day events (Islamic occasions) with a reminder at 08:00 the day before. */
export function buildAllDayCalendar(events: AllDayEvent[]): string {
  const stamp = icsDate(new Date());
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//salah-app//islamic days//TH', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const e of events) {
    const end = new Date(e.date);
    end.setDate(end.getDate() + e.days);
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.uid}@salah-app`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${icsLocalDate(e.date)}`,
      `DTEND;VALUE=DATE:${icsLocalDate(end)}`,
      `SUMMARY:${escapeText(e.title)}`,
      `DESCRIPTION:${escapeText(e.description)}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(`พรุ่งนี้: ${e.title}`)}`,
      'TRIGGER:-PT16H',
      'END:VALARM',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
}

export function buildPrayerCalendar(o: CalendarOptions): { ics: string; count: number; until: Date | null } {
  const method = METHODS.find((m) => m.key === o.settings.method)?.label ?? o.settings.method;
  const stamp = icsDate(new Date());
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//salah-app//prayer times//TH',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:ละหมาด',
  ];
  let count = 0;
  let until: Date | null = null;

  // Every prayer in (from, from + days × 24h]. Scanning a day either side keeps this right
  // even when the phone's time zone differs from the location's.
  const start = o.from.getTime();
  const end = start + o.days * 24 * 3600_000;
  const events: { k: (typeof SALAH_KEYS)[number]; t: Date }[] = [];
  const seen = new Set<number>();
  for (let i = -1; i <= o.days + 1; i++) {
    const day = new Date(o.from);
    day.setDate(day.getDate() + i);
    const times = dayTimes(o.lat, o.lng, day, o.settings);
    for (const k of SALAH_KEYS) {
      const ms = times[k].getTime();
      if (ms > start && ms <= end && !seen.has(ms)) {
        seen.add(ms);
        events.push({ k, t: times[k] });
      }
    }
  }
  events.sort((a, b) => a.t.getTime() - b.t.getTime());

  for (const { k, t } of events) {
    const name = PRAYER_NAMES[k];
    const finish = new Date(t.getTime() + 10 * 60_000);
    const uid = `${icsDate(t)}-${k}-${o.lat.toFixed(2)}-${o.lng.toFixed(2)}@salah-app`;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${icsDate(t)}`,
      `DTEND:${icsDate(finish)}`,
      `SUMMARY:${escapeText(`🕌 ละหมาด${name} ${formatTime(t)}`)}`,
      `LOCATION:${escapeText(o.label)}`,
      `DESCRIPTION:${escapeText(`เวลาละหมาด${name} ที่${o.label}\nคำนวณด้วยวิธี ${method}`)}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(`ถึงเวลาละหมาด${name}`)}`,
      'TRIGGER:PT0M',
      'END:VALARM',
    );
    if (o.remindBefore > 0) {
      lines.push(
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `DESCRIPTION:${escapeText(`อีก ${o.remindBefore} นาทีถึงเวลาละหมาด${name}`)}`,
        `TRIGGER:-PT${o.remindBefore}M`,
        'END:VALARM',
      );
    }
    lines.push('END:VEVENT');
    count++;
    until = t;
  }
  lines.push('END:VCALENDAR');
  return { ics: lines.map(foldLine).join('\r\n') + '\r\n', count, until };
}
