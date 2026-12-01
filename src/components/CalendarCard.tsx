import { useState } from 'react';
import { buildPrayerCalendar, type CalendarMeta } from '../lib/calendar';
import { distanceKm, type Place } from '../lib/location';
import type { PrayerSettings } from '../lib/prayer';
import { useStoredState } from '../lib/storage';

const DAY = 24 * 3600_000;
const DAY_OPTIONS = [7, 30, 60] as const;
const REMIND_OPTIONS = [0, 5, 10, 15] as const;

function normalizeMeta(raw: unknown): CalendarMeta | null {
  const m = raw as Partial<CalendarMeta> | null | undefined;
  if (m && typeof m.lat === 'number' && typeof m.lng === 'number' && typeof m.until === 'number' && typeof m.label === 'string')
    return { lat: m.lat, lng: m.lng, label: m.label, until: m.until, createdAt: Number(m.createdAt) || 0 };
  return null;
}

export function useCalendarMeta() {
  return useStoredState<CalendarMeta | null>('salah.calendar', normalizeMeta);
}

const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export const canShareCalendarFile = () =>
  typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([''], 'x.ics', { type: 'text/calendar' })] });

export function openCalendarFile(ics: string) {
  const file = new File([ics], 'salah-times.ics', { type: 'text/calendar' });
  const url = URL.createObjectURL(file);
  if (isIOS()) {
    // Safari opens text/calendar in its "Add All to Calendar" sheet.
    window.location.href = url;
  } else {
    const a = document.createElement('a');
    a.href = url;
    a.download = 'salah-times.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function shareCalendarFile(ics: string) {
  const file = new File([ics], 'salah-times.ics', { type: 'text/calendar' });
  await navigator.share({ files: [file], title: 'เวลาละหมาด' });
}

const fmtDate = (ms: number) => new Date(ms).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' });

/** Why the calendar needs remaking, or null when it is still good. */
export function calendarProblem(meta: CalendarMeta | null, place: Place, now: Date): string | null {
  if (!meta) return null;
  const km = distanceKm(meta, place);
  if (km > 20) return `ตอนนี้คุณอยู่ห่างจากที่ที่ใช้สร้างปฏิทิน (${meta.label}) ประมาณ ${Math.round(km)} กม. เวลาในปฏิทินอาจคลาดไปหลายนาที`;
  const left = (meta.until - now.getTime()) / DAY;
  if (left <= 0) return 'เวลาละหมาดในปฏิทินหมดแล้ว';
  if (left <= 3) return `เวลาละหมาดในปฏิทินจะหมดในอีก ${Math.ceil(left)} วัน`;
  return null;
}

export function CalendarBanner({ meta, place, now }: { meta: CalendarMeta | null; place: Place; now: Date }) {
  const problem = calendarProblem(meta, place, now);
  if (!problem) return null;
  return (
    <button
      className="banner"
      onClick={() => {
        const card = document.getElementById('calendar') as HTMLDetailsElement | null;
        if (!card) return;
        card.open = true;
        card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }}
    >
      <strong>สร้างปฏิทินแจ้งเตือนใหม่</strong>
      <span>{problem} แตะเพื่อสร้างใหม่</span>
    </button>
  );
}

interface Props {
  place: Place;
  settings: PrayerSettings;
  meta: CalendarMeta | null;
  onMeta: (m: CalendarMeta) => void;
}

export function CalendarCard({ place, settings, meta, onMeta }: Props) {
  const [days, setDays] = useState<(typeof DAY_OPTIONS)[number]>(30);
  const [remind, setRemind] = useState<(typeof REMIND_OPTIONS)[number]>(10);
  const [error, setError] = useState('');
  const [startOpen] = useState(!meta); // open the first time; afterwards the user decides
  const canShare = canShareCalendarFile();

  const build = () => {
    const now = new Date();
    const result = buildPrayerCalendar({ lat: place.lat, lng: place.lng, label: place.label, settings, from: now, days, remindBefore: remind });
    if (result.until) onMeta({ lat: place.lat, lng: place.lng, label: place.label, createdAt: now.getTime(), until: result.until.getTime() });
    return result.ics;
  };

  return (
    <details className="card calendar" id="calendar" open={startOpen}>
      <summary>แจ้งเตือนเวลาละหมาดผ่านปฏิทิน iPhone</summary>
      <p className="small muted">
        สร้างเวลาละหมาด 5 เวลาล่วงหน้าตามตำแหน่ง <b>{place.label}</b> และการตั้งค่าด้านบน แล้วเพิ่มลงแอปปฏิทิน
        ปฏิทินจะเด้งเตือนให้เองแม้ไม่ได้เปิดแอปนี้
      </p>
      {meta && (
        <p className="small">
          ปฏิทินล่าสุด: {meta.label} ใช้ได้ถึง {fmtDate(meta.until)}
        </p>
      )}

      <div className="field">
        <span>ล่วงหน้า</span>
        <div className="segmented">
          {DAY_OPTIONS.map((d) => (
            <button key={d} className={days === d ? 'on' : ''} onClick={() => setDays(d)}>
              {d} วัน
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span>เตือนก่อนถึงเวลา (นอกจากเตือนตรงเวลา)</span>
        <div className="segmented">
          {REMIND_OPTIONS.map((m) => (
            <button key={m} className={remind === m ? 'on' : ''} onClick={() => setRemind(m)}>
              {m === 0 ? 'ไม่ต้อง' : `${m} นาที`}
            </button>
          ))}
        </div>
      </div>

      <button
        className="btn primary wide"
        onClick={() => {
          setError('');
          openCalendarFile(build());
        }}
      >
        เพิ่มลงปฏิทิน
      </button>
      {canShare && (
        <button
          className="btn wide"
          onClick={() => {
            setError('');
            shareCalendarFile(build()).catch((e: unknown) => {
              if ((e as Error)?.name !== 'AbortError') setError('แชร์ไฟล์ไม่สำเร็จ ลองกดปุ่ม "เพิ่มลงปฏิทิน" แทน');
            });
          }}
        >
          ถ้าปุ่มบนไม่ได้ผล: แชร์ไฟล์ปฏิทิน
        </button>
      )}
      {error && <p className="error">{error}</p>}

      <details className="howto">
        <summary>วิธีใช้ครั้งแรก และเวลาย้ายที่</summary>
        <ol>
          <li>
            เปิดแอป <b>ปฏิทิน</b> › แตะ <b>ปฏิทิน</b> ด้านล่าง › <b>เพิ่มปฏิทิน</b> › ตั้งชื่อว่า <b>ละหมาด</b>
            (ทำครั้งเดียว)
          </li>
          <li>
            กลับมาที่แอปนี้ กด <b>เพิ่มลงปฏิทิน</b> แล้วเลือก <b>เพิ่มทั้งหมด</b> และเลือกปฏิทิน <b>ละหมาด</b>
          </li>
          <li>
            <b>เวลาย้ายที่หรือปฏิทินใกล้หมด</b> (แอปจะขึ้นแถบเตือนให้): ในแอปปฏิทิน แตะ <b>ปฏิทิน</b> › ⓘ ข้าง
            "ละหมาด" › <b>ลบปฏิทิน</b> แล้วสร้างปฏิทิน "ละหมาด" ใหม่ จากนั้นทำข้อ 2 อีกครั้ง เวลาจะได้ไม่ซ้ำกัน
          </li>
        </ol>
        <p className="small muted">
          เปิดเสียงเตือนได้ที่ การตั้งค่า › การแจ้งเตือน › ปฏิทิน ถ้าใช้ "ตำแหน่งปัจจุบัน" แอปจะอัปเดตตำแหน่งให้ทุกครั้งที่เปิด
          และขึ้นแถบเตือนเมื่อคุณอยู่ห่างจากที่ที่สร้างปฏิทินเกิน 20 กม.
        </p>
      </details>
    </details>
  );
}
