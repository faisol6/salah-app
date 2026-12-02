import type { LocationApi } from '../lib/location';
import {
  DEFAULT_SETTINGS,
  METHODS,
  PRAYER_AR,
  PRAYER_KEYS,
  PRAYER_NAMES,
  currentSalah,
  dayTimes,
  formatCountdown,
  formatThaiDate,
  formatTime,
  nextSalah,
  type MethodKey,
  type PrayerKey,
  type PrayerSettings,
} from '../lib/prayer';
import { useNow } from '../lib/storage';
import { formatHijriThai, toHijri, type HijriRules } from '../lib/hijri';
import { CalendarBanner, CalendarCard, useCalendarMeta } from './CalendarCard';
import { LocationBar } from './LocationBar';

interface Props {
  location: LocationApi;
  settings: PrayerSettings;
  onSettings: (s: PrayerSettings) => void;
  hijriRules: HijriRules;
  onOpenDua: (section: 'adhan' | 'after') => void;
}

export function PrayerTimesView({ location, settings, onSettings, hijriRules, onOpenDua }: Props) {
  const now = useNow(1000);
  const { lat, lng } = location.place;
  const today = dayTimes(lat, lng, now, settings);
  const next = nextSalah(lat, lng, now, settings);
  const current = currentSalah(today, now);
  const [calendarMeta, setCalendarMeta] = useCalendarMeta();

  return (
    <>
      <header className="page-head">
        <h1>เวลาละหมาด</h1>
        <p className="muted">
          {formatThaiDate(now)}
          <br />
          {formatHijriThai(toHijri(now, hijriRules))}
        </p>
      </header>

      <LocationBar location={location} />
      <CalendarBanner meta={calendarMeta} place={location.place} now={now} />

      <section className="card hero">
        <p className="eyebrow">ละหมาดถัดไป</p>
        <div className="hero-row">
          <h2 className="hero-name">{PRAYER_NAMES[next.key]}</h2>
          <span className="ar hero-ar">{PRAYER_AR[next.key]}</span>
        </div>
        <p className="hero-time">{formatTime(next.time)}</p>
        <p className="countdown">อีก {formatCountdown(next.time.getTime() - now.getTime())}</p>
        {current && <p className="muted small">ขณะนี้อยู่ในเวลาละหมาด{PRAYER_NAMES[current]}</p>}
        <div className="hero-actions">
          <button className="chip-btn" onClick={() => onOpenDua('adhan')}>
            ดุอาอ์ตอนอะซาน
          </button>
          <button className="chip-btn" onClick={() => onOpenDua('after')}>
            ซิกร์หลังละหมาด
          </button>
        </div>
      </section>

      <ul className="card times">
        {PRAYER_KEYS.map((k) => {
          const t = today[k];
          const isNext = next.time.getTime() === t.getTime();
          const isPast = t.getTime() <= now.getTime();
          return (
            <li key={k} className={[isNext && 'next', isPast && 'past', k === 'sunrise' && 'sunrise'].filter(Boolean).join(' ')}>
              <span className="tname">
                {PRAYER_NAMES[k]}
                {k === 'sunrise' && <small>หมดเวลาซุบฮิ</small>}
              </span>
              <span className="ar tar">{PRAYER_AR[k]}</span>
              <time>{formatTime(t)}</time>
            </li>
          );
        })}
      </ul>

      <SettingsPanel settings={settings} onSettings={onSettings} />
      <CalendarCard place={location.place} settings={settings} meta={calendarMeta} onMeta={setCalendarMeta} />

      <p className="footnote">
        เวลาคำนวณจากตำแหน่งและวิธีคำนวณที่เลือก อาจต่างจากตารางของมัสยิดใกล้บ้าน 1–3 นาที
        แนะนำให้เทียบแล้วปรับนาทีในการตั้งค่าด้านบน
      </p>
    </>
  );
}

function SettingsPanel({ settings, onSettings }: { settings: PrayerSettings; onSettings: (s: PrayerSettings) => void }) {
  const adjust = (k: PrayerKey, delta: number) => {
    const v = Math.max(-30, Math.min(30, settings.adjustments[k] + delta));
    onSettings({ ...settings, adjustments: { ...settings.adjustments, [k]: v } });
  };
  return (
    <details className="card settings">
      <summary>ตั้งค่าการคำนวณ</summary>

      <label className="field">
        <span>วิธีคำนวณ</span>
        <select
          value={settings.method}
          onChange={(e) => onSettings({ ...settings, method: e.target.value as MethodKey })}
        >
          {METHODS.map((m) => (
            <option key={m.key} value={m.key}>
              {m.label}
            </option>
          ))}
        </select>
      </label>

      <div className="field">
        <span>เวลาอัศริ</span>
        <div className="segmented">
          <button
            className={settings.madhab === 'shafi' ? 'on' : ''}
            onClick={() => onSettings({ ...settings, madhab: 'shafi' })}
          >
            ชาฟิอี (เงา 1 เท่า)
          </button>
          <button
            className={settings.madhab === 'hanafi' ? 'on' : ''}
            onClick={() => onSettings({ ...settings, madhab: 'hanafi' })}
          >
            ฮะนะฟี (เงา 2 เท่า)
          </button>
        </div>
      </div>

      <div className="field">
        <span>ปรับเวลา (นาที) ให้ตรงกับมัสยิด</span>
        <ul className="adjust">
          {PRAYER_KEYS.map((k) => (
            <li key={k}>
              <span>{PRAYER_NAMES[k]}</span>
              <button className="round" aria-label={`ลด ${PRAYER_NAMES[k]} 1 นาที`} onClick={() => adjust(k, -1)}>
                −
              </button>
              <output>{settings.adjustments[k] > 0 ? `+${settings.adjustments[k]}` : settings.adjustments[k]}</output>
              <button className="round" aria-label={`เพิ่ม ${PRAYER_NAMES[k]} 1 นาที`} onClick={() => adjust(k, 1)}>
                +
              </button>
            </li>
          ))}
        </ul>
      </div>

      <button className="btn ghost" onClick={() => onSettings(DEFAULT_SETTINGS)}>
        คืนค่าเริ่มต้น
      </button>
    </details>
  );
}
