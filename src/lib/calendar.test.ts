import { describe, expect, it } from 'vitest';
import { buildPrayerCalendar, escapeText, foldLine, icsDate } from './calendar';
import { DEFAULT_SETTINGS, dayTimes } from './prayer';
import { calendarProblem } from '../components/CalendarCard';

const BKK = { lat: 13.7563, lng: 100.5018, label: 'กรุงเทพฯ' };
const utf8 = (s: string) => new TextEncoder().encode(s).length;

describe('calendar file', () => {
  // One minute before a Subh, so the window holds exactly 30 of each prayer in any time zone.
  const fajr = dayTimes(BKK.lat, BKK.lng, new Date(2026, 11, 3, 12), DEFAULT_SETTINGS).fajr;
  const from = new Date(fajr.getTime() - 60_000);
  const { ics, count, until } = buildPrayerCalendar({ ...BKK, settings: DEFAULT_SETTINGS, from, days: 30, remindBefore: 10 });

  it('has five prayers a day', () => {
    expect(count).toBe(150);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(150);
    expect(until).not.toBeNull();
  });

  it('uses CRLF and keeps every physical line within 75 octets', () => {
    expect(ics.endsWith('\r\n')).toBe(true);
    expect(ics.replace(/\r\n/g, '')).not.toContain('\n');
    for (const line of ics.split('\r\n')) expect(utf8(line)).toBeLessThanOrEqual(75);
  });

  it('puts the first Subh at the computed UTC time with both alarms', () => {
    const unfolded = ics.replace(/\r\n /g, '');
    const first = unfolded.slice(unfolded.indexOf('BEGIN:VEVENT'), unfolded.indexOf('END:VEVENT'));
    expect(first).toContain(`DTSTART:${icsDate(fajr)}`);
    expect(first).toContain('ละหมาดซุบฮิ');
    expect(first).toContain('TRIGGER:PT0M');
    expect(first).toContain('TRIGGER:-PT10M');
  });

  it('starts with the next prayer and covers 24 hours per day', () => {
    const t = dayTimes(BKK.lat, BKK.lng, new Date(2026, 11, 3, 12), DEFAULT_SETTINGS);
    const afternoon = new Date(t.asr.getTime() + 60_000);
    const r = buildPrayerCalendar({ ...BKK, settings: DEFAULT_SETTINGS, from: afternoon, days: 1, remindBefore: 0 });
    expect(r.count).toBe(5);
    expect(r.ics.replace(/\r\n /g, '')).toContain(`DTSTART:${icsDate(t.maghrib)}`);
    expect(r.ics).not.toContain('TRIGGER:-PT');
  });

  it('asks for a new calendar after moving more than 20 km or near expiry', () => {
    const now = new Date(2026, 11, 3, 12);
    const meta = { lat: BKK.lat, lng: BKK.lng, label: 'กรุงเทพฯ', createdAt: 0, until: now.getTime() + 20 * 86400_000 };
    const yala = { lat: 6.5411, lng: 101.2804, label: 'ยะลา', source: 'city' as const };
    const nearby = { lat: 13.8, lng: 100.55, label: 'ตำแหน่งปัจจุบัน', source: 'gps' as const }; // ~7 km away
    expect(calendarProblem(null, yala, now)).toBeNull();
    expect(calendarProblem(meta, nearby, now)).toBeNull();
    expect(calendarProblem(meta, yala, now)).toContain('กม.');
    expect(calendarProblem({ ...meta, until: now.getTime() + 2 * 86400_000 }, nearby, now)).toContain('อีก 2 วัน');
    expect(calendarProblem({ ...meta, until: now.getTime() - 1 }, nearby, now)).toContain('หมดแล้ว');
  });

  it('escapes and folds safely', () => {
    expect(escapeText('a,b;c\\d\ne')).toBe('a\\,b\\;c\\\\d\\ne');
    const folded = foldLine('SUMMARY:' + 'ละหมาด'.repeat(20));
    for (const part of folded.split('\r\n')) expect(utf8(part)).toBeLessThanOrEqual(75);
    expect(folded.replace(/\r\n /g, '')).toBe('SUMMARY:' + 'ละหมาด'.repeat(20));
  });
});
