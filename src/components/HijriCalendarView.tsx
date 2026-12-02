import { useMemo, useState } from 'react';
import { ISLAMIC_DAYS, WHITE_DAYS, occasionsInYear, upcoming, type DatedDay, type DayKind } from '../content/islamic-days';
import { buildAllDayCalendar } from '../lib/calendar';
import {
  HIJRI_MONTHS,
  monthKey,
  monthStatus,
  monthStart,
  type HijriRules,
  type Shift,
  addDays,
  dayOf,
  daysBetween,
  formatHijriThai,
  fromHijri,
  monthLength,
  sameDay,
  shiftMonth,
  toHijri,
} from '../lib/hijri';
import { distanceKm, type Place } from '../lib/location';
import { useNow } from '../lib/storage';
import { canShareCalendarFile, openCalendarFile, shareCalendarFile } from './CalendarCard';

const WEEKDAYS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
const KIND_LABEL: Record<DayKind, string> = {
  eid: 'วันอีด',
  fast: 'ศีลอด / อิบาดะฮ์',
  month: 'เริ่มเดือน',
  history: 'วันรำลึก',
  forbidden: 'ห้ามถือศีลอด',
};

const gDate = (d: Date) => d.toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const gShort = (d: Date) => d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' });

const arabicDigits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

function countdown(days: number): string {
  if (days === 0) return 'วันนี้';
  if (days === 1) return 'พรุ่งนี้';
  return `อีก ${days} วัน`;
}

interface Props {
  rules: HijriRules;
  onRules: (r: HijriRules) => void;
  place: Place;
}

// Mecca and Medina: within this many km the Saudi calendar is the one in use around you.
const HARAMAIN = [
  { lat: 21.4225, lng: 39.8262 },
  { lat: 24.4672, lng: 39.6111 },
];
const nearHaramain = (p: Place) => HARAMAIN.some((h) => distanceKm(h, p) <= 400);

const STATUS_TEXT = {
  saudi: { badge: 'ปฏิทินซาอุฯ (อุมมุลกุรอ)', tone: 'ok' },
  announced: { badge: '✓ ตรงกับประกาศจุฬาราชมนตรี', tone: 'ok' },
  recorded: { badge: '✓ บันทึกโดยคุณ', tone: 'ok' },
  estimated: { badge: '≈ ประมาณการ ยังไม่มีประกาศ (อาจต่าง ±1 วัน)', tone: 'warn' },
} as const;

export function HijriCalendarView({ rules, onRules, place }: Props) {

  const now = useNow(60_000);
  const today = toHijri(now, rules);
  const [view, setView] = useState({ year: today.year, month: today.month });
  const [selected, setSelected] = useState(() => dayOf(now));

  const first = fromHijri({ year: view.year, month: view.month, day: 1 }, rules);
  const len = monthLength(view.year, view.month, rules);
  const byDay = useMemo(() => {
    const map = new Map<string, DatedDay[]>();
    for (const o of occasionsInYear(view.year, rules)) {
      if (o.hijri.month !== view.month) continue;
      const k = String(o.hijri.day);
      map.set(k, [...(map.get(k) ?? []), o]);
    }
    return map;
  }, [view.year, view.month, rules]);

  const next = upcoming(now, today.year, rules, 6);
  const selectedHijri = toHijri(selected, rules);
  const selectedOccasions = occasionsInYear(selectedHijri.year, rules).filter((o) => sameDay(o.date, selected));

  const go = (by: number) => setView((v) => shiftMonth(v.year, v.month, by));
  const goToday = () => {
    setView({ year: today.year, month: today.month });
    setSelected(dayOf(now));
  };

  const icsForYear = () => {
    const start = dayOf(now).getTime();
    const events = [...occasionsInYear(today.year, rules), ...occasionsInYear(today.year + 1, rules)]
      .filter((o) => o.hijri.day === o.info.day && o.date.getTime() >= start)
      .map((o) => ({
        uid: `${o.info.id}-${o.hijri.year}`,
        date: o.date,
        days: o.info.span ?? 1,
        title: `☪ ${o.info.name} ${o.hijri.year}`,
        description: `${formatHijriThai(o.hijri)}\n${o.info.note}\n${o.estimated ? 'ประมาณการ: วันจริงอาจต่างได้ 1 วันตามประกาศจุฬาราชมนตรี' : 'ตามประกาศ'}`,
      }));
    return buildAllDayCalendar(events);
  };

  return (
    <>
      <header className="page-head">
        <h1>ปฏิทินอิสลาม</h1>
        <p className="muted">{gDate(now)}</p>
      </header>

      {rules.thai && place.source === 'gps' && nearHaramain(place) && (
        <button className="banner" onClick={() => onRules({ ...rules, thai: false })}>
          <strong>คุณอยู่ที่ซาอุดีอาระเบีย</strong>
          <span>สลับเป็นปฏิทินซาอุฯ เพื่อให้วันตรงกับที่นี่ แตะเพื่อสลับ</span>
        </button>
      )}

      <section className="card hero hijri-hero">
        <p className="eyebrow">วันนี้</p>
        <h2 className="hero-name">{formatHijriThai(today)}</h2>
        <p className="ar hero-ar" lang="ar" dir="rtl">
          {arabicDigits(today.day)} {HIJRI_MONTHS[today.month - 1].ar} {arabicDigits(today.year)} هـ
        </p>
        {next[0] && (
          <p className="countdown">
            {countdown(daysBetween(now, next[0].date))} {daysBetween(now, next[0].date) > 1 ? 'ถึง' : ''}{' '}
            <b>{next[0].info.name}</b>
          </p>
        )}
      </section>

      <section className="card month">
        <div className="month-head">
          <button className="round" aria-label="เดือนก่อนหน้า" onClick={() => go(-1)}>
            ‹
          </button>
          <div className="month-title">
            <strong>
              {HIJRI_MONTHS[view.month - 1].th} {view.year}
            </strong>
            {first && (
              <span className="muted small">
                {gShort(first)} – {gShort(addDays(first, len - 1))}
              </span>
            )}
          </div>
          <button className="round" aria-label="เดือนถัดไป" onClick={() => go(1)}>
            ›
          </button>
        </div>

        <p className={`month-status ${STATUS_TEXT[monthStatus(view.year, view.month, rules)].tone}`}>
          {STATUS_TEXT[monthStatus(view.year, view.month, rules)].badge}
        </p>

        <div className="grid weekdays" aria-hidden>
          {WEEKDAYS.map((w, i) => (
            <span key={w} className={i === 5 ? 'fri' : ''}>
              {w}
            </span>
          ))}
        </div>
        {first && (
          <div className="grid days" role="grid">
            {Array.from({ length: first.getDay() }, (_, i) => (
              <span key={`b${i}`} />
            ))}
            {Array.from({ length: len }, (_, i) => {
              const day = i + 1;
              const date = addDays(first, i);
              const occ = byDay.get(String(day));
              const cls = [
                'day',
                sameDay(date, now) && 'today',
                sameDay(date, selected) && 'selected',
                date.getDay() === 5 && 'fri',
                occ && `has-${occ[0].info.kind}`,
                WHITE_DAYS.includes(day) && 'white',
              ]
                .filter(Boolean)
                .join(' ');
              return (
                <button key={day} className={cls} onClick={() => setSelected(date)} aria-label={`${day} ${HIJRI_MONTHS[view.month - 1].th} ตรงกับ ${gDate(date)}`}>
                  <span className="h">{day}</span>
                  <span className="g">{date.getDate()}</span>
                  {occ && <span className="dot" />}
                </button>
              );
            })}
          </div>
        )}
        <div className="month-foot">
          <button className="link" onClick={goToday}>
            กลับมาวันนี้
          </button>
          <span className="legend">
            <i className="dot eid" /> อีด <i className="dot fast" /> ศีลอด <i className="dot history" /> วันรำลึก
          </span>
        </div>
      </section>

      <section className="card day-detail">
        <strong>{formatHijriThai(selectedHijri)}</strong>
        <div className="muted small">{gDate(selected)}</div>
        {selectedOccasions.map((o) => (
          <div key={o.info.id} className="occasion">
            <span className={`badge kind-${o.info.kind}`}>{KIND_LABEL[o.info.kind]}</span> <b>{o.info.name}</b>
            <p>{o.info.note}</p>
          </div>
        ))}
        {WHITE_DAYS.includes(selectedHijri.day) &&
          selectedHijri.month !== 9 &&
          !selectedOccasions.some((o) => o.info.kind === 'forbidden') && (
            <p className="small">วันศีลอดสุนัต "อัยยามุลบีฎ" (13–15 ของทุกเดือน)</p>
          )}
        {selected.getDay() === 5 && <p className="small">วันศุกร์ ละหมาดญุมอะฮ์</p>}
        {(selected.getDay() === 1 || selected.getDay() === 4) &&
          selectedHijri.month !== 9 &&
          !selectedOccasions.some((o) => o.info.kind === 'eid' || o.info.kind === 'forbidden') && (
            <p className="small muted">ส่งเสริมให้ถือศีลอดสุนัตวันจันทร์และวันพฤหัสบดี</p>
          )}
      </section>

      <section className="card">
        <h3>วันสำคัญที่กำลังจะมาถึง</h3>
        <ul className="upcoming">
          {next.map((o) => {
            const n = daysBetween(now, o.date);
            return (
              <li key={`${o.info.id}-${o.hijri.year}`}>
                <button
                  className="up-item"
                  onClick={() => {
                    setView({ year: o.hijri.year, month: o.hijri.month });
                    setSelected(o.date);
                  }}
                >
                  <span>
                    <b>{o.info.name}</b>
                    <span className="muted small">
                      {' '}
                      · {formatHijriThai(o.hijri)} · {gShort(o.date)}{o.estimated ? ' (ประมาณ)' : ''}
                    </span>
                  </span>
                  <span className={n <= 7 ? 'when soon' : 'when'}>{countdown(n)}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <button className="btn wide" onClick={() => openCalendarFile(icsForYear())}>
          เพิ่มวันสำคัญลงปฏิทิน iPhone
        </button>
        {canShareCalendarFile() && (
          <button className="btn ghost wide" onClick={() => shareCalendarFile(icsForYear()).catch(() => {})}>
            ถ้าปุ่มบนไม่ได้ผล: แชร์ไฟล์ปฏิทิน
          </button>
        )}
        <p className="small muted">
          เพิ่มวันสำคัญทั้ง {ISLAMIC_DAYS.length} รายการ ตั้งแต่วันนี้ไปประมาณ 1 ปีครึ่ง พร้อมเตือน 8 โมงเช้าของวันก่อนหน้า
          ถ้าภายหลังเลื่อนวันตามประกาศ ให้ลบแล้วเพิ่มใหม่
        </p>
      </section>

      <section className="card">
        <h3>ปฏิทินของที่ไหน</h3>
        <div className="segmented">
          <button className={rules.thai ? 'on' : ''} onClick={() => onRules({ ...rules, thai: true })}>
            ไทย
          </button>
          <button className={!rules.thai ? 'on' : ''} onClick={() => onRules({ ...rules, thai: false })}>
            ซาอุฯ (ไปอุมเราะฮ์)
          </button>
        </div>
        <p className="small muted">
          {rules.thai
            ? 'ตามประกาศวันเริ่มเดือนของสำนักจุฬาราชมนตรี (ดูดวงจันทร์) เดือนที่ประกาศแล้วจะตรงกับไทยเป๊ะ เดือนที่ยังไม่ประกาศเป็นประมาณการ'
            : 'ปฏิทินอุมมุลกุรอที่ซาอุดีอาระเบียใช้ ตรงกับวันที่เห็นในมักกะฮ์และมะดีนะฮ์ เมื่อกลับไทยแล้วอย่าลืมสลับกลับ'}
        </p>
      </section>

      {rules.thai && (
        <section className="card">
          <h3>
            บันทึกประกาศ: {HIJRI_MONTHS[view.month - 1].th} {view.year}
          </h3>
          <p className="small muted">
            {monthStatus(view.year, view.month, rules) === 'announced'
              ? 'เดือนนี้ตรงกับประกาศจุฬาราชมนตรีที่ใส่ไว้ในแอปแล้ว'
              : 'เมื่อจุฬาราชมนตรีประกาศวันที่ 1 ของเดือนนี้ ให้เลือกให้ตรง (เลื่อนเดือนด้านบนไปที่เดือนที่ต้องการ) วันสำคัญและไฟล์ปฏิทินจะปรับตาม'}
          </p>
          {monthStatus(view.year, view.month, rules) !== 'announced' && (
            <>
              <div className="segmented">
                {(
                  [
                    [0, 'เริ่มตามที่คำนวณ'],
                    [1, 'เริ่มช้ากว่า 1 วัน'],
                  ] as [Shift, string][]
                ).map(([n, label]) => (
                  <button
                    key={n}
                    className={rules.shifts[monthKey(view.year, view.month)] === n ? 'on' : ''}
                    onClick={() => onRules({ ...rules, shifts: { ...rules.shifts, [monthKey(view.year, view.month)]: n } })}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="small muted">
                วันที่ 1 ของเดือนนี้ตอนนี้ตรงกับ <b>{gShort(monthStart(view.year, view.month, rules))}</b>
              </p>
              {rules.shifts[monthKey(view.year, view.month)] !== undefined && (
                <button
                  className="link"
                  onClick={() => {
                    const { [monthKey(view.year, view.month)]: _removed, ...rest } = rules.shifts;
                    onRules({ ...rules, shifts: rest });
                  }}
                >
                  ล้างที่บันทึกไว้
                </button>
              )}
            </>
          )}

          <h4 className="fallback-title">เดือนที่ยังไม่มีประกาศ</h4>
          <div className="segmented">
            {(
              [
                [0, 'เท่ากับคำนวณ'],
                [1, 'ช้ากว่า 1 วัน'],
              ] as [Shift, string][]
            ).map(([n, label]) => (
              <button key={n} className={rules.fallback === n ? 'on' : ''} onClick={() => onRules({ ...rules, fallback: n })}>
                {label}
              </button>
            ))}
          </div>
          <p className="small muted">
            ปีนี้ไทยประกาศช้ากว่าซาอุฯ 1 วันทั้ง 3 ครั้ง (รอมฎอน อีดิ้ลฟิฏรี อีดิ้ลอัฎฮา) แต่บางปีตรงกัน จึงตั้งค่าเริ่มต้นไว้ที่ "เท่ากับคำนวณ"
            และจะแก้เป็นวันจริงเมื่อมีประกาศ
          </p>
        </section>
      )}
    </>
  );
}
