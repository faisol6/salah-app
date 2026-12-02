import { useEffect, useRef, useState } from 'react';
import type { LocationApi } from '../lib/location';
import { angleDiff, compassPoint, distanceToKaabaKm, qiblaBearing, smoothHeading } from '../lib/qibla';
import { LocationBar } from './LocationBar';
import { compassNeedsPermission, pendingCompassPermission, requestCompassPermission } from '../lib/compass-permission';

type CompassState = 'probing' | 'idle' | 'requesting' | 'active' | 'denied' | 'unsupported';

interface IOSOrientationEvent extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
  webkitCompassAccuracy?: number;
}

function useCompass() {
  const [state, setState] = useState<CompassState>('probing');
  const [heading, setHeading] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const smoothed = useRef<number | null>(null);
  const needsTap = compassNeedsPermission();

  /** Fallback for the rare case the sensor could not start by itself. Must run inside a tap. */
  const start = () => {
    if (typeof window.DeviceOrientationEvent === 'undefined') {
      setState('unsupported');
      return;
    }
    setState('requesting');
    void requestCompassPermission().then((r) =>
      setState(r === 'granted' || r === 'not-needed' ? 'active' : r === 'denied' ? 'denied' : 'idle'),
    );
  };

  // On opening: use the permission asked for by the tap that opened this screen.
  // Without one (app reopened straight onto the compass), just listen: iPhone keeps sending
  // readings when access was granted earlier, so usually no tap is needed at all.
  useEffect(() => {
    if (typeof window.DeviceOrientationEvent === 'undefined') {
      setState('unsupported');
      return;
    }
    if (!needsTap) {
      setState('active');
      return;
    }
    const asked = pendingCompassPermission();
    if (!asked) return; // stays 'probing'
    let cancelled = false;
    setState('requesting');
    void asked.then((r) => {
      if (!cancelled) setState(r === 'granted' ? 'active' : r === 'denied' ? 'denied' : 'probing');
    });
    return () => {
      cancelled = true;
    };
    // Only when the screen opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (state !== 'active' && state !== 'probing') return;
    const update = (h: number) => {
      smoothed.current = smoothHeading(smoothed.current, h, 0.2);
      setHeading(smoothed.current);
      setState((s) => (s === 'probing' ? 'active' : s));
    };
    const onIOS = (e: Event) => {
      const ev = e as IOSOrientationEvent;
      if (typeof ev.webkitCompassHeading === 'number' && !Number.isNaN(ev.webkitCompassHeading)) {
        update(ev.webkitCompassHeading);
        setAccuracy(typeof ev.webkitCompassAccuracy === 'number' ? ev.webkitCompassAccuracy : null);
      }
    };
    const onAbsolute = (e: Event) => {
      const ev = e as DeviceOrientationEvent;
      if (ev.alpha === null) return;
      const screenAngle = screen.orientation?.angle ?? 0;
      update((360 - ev.alpha + screenAngle) % 360);
    };
    window.addEventListener('deviceorientation', onIOS);
    window.addEventListener('deviceorientationabsolute', onAbsolute);
    // No reading yet: while probing, fall back to the tap button; once active, the device has no compass.
    const timer = window.setTimeout(
      () => {
        if (smoothed.current === null) setState(state === 'probing' ? 'idle' : 'unsupported');
      },
      state === 'probing' ? 1500 : 3000,
    );
    return () => {
      window.removeEventListener('deviceorientation', onIOS);
      window.removeEventListener('deviceorientationabsolute', onAbsolute);
      window.clearTimeout(timer);
    };
  }, [state]);

  return { state, heading, accuracy, start, needsTap };
}

const C = 170; // centre of the 340 × 340 drawing
const TICKS = Array.from({ length: 72 }, (_, i) => i * 5);
const DEGREE_LABELS = [30, 60, 120, 150, 210, 240, 300, 330];
const CARDINALS = [
  { deg: 0, label: 'N' },
  { deg: 90, label: 'E' },
  { deg: 180, label: 'S' },
  { deg: 270, label: 'W' },
];

/** Where an angle lands on a circle of radius r, measured clockwise from the top. */
const polar = (deg: number, r: number): [number, number] => {
  const a = (deg * Math.PI) / 180;
  return [C + r * Math.sin(a), C - r * Math.cos(a)];
};

function arc(from: number, to: number, r: number): string {
  const [x1, y1] = polar(from, r);
  const [x2, y2] = polar(to, r);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

function CompassDial({ heading, qibla, aligned }: { heading: number | null; qibla: number; aligned: boolean }) {
  const rotation = heading === null ? 0 : -heading;
  const [kx, ky] = polar(qibla, 142);
  return (
    <svg
      viewBox="0 0 340 340"
      className={aligned ? 'compass aligned' : 'compass'}
      role="img"
      aria-label={`เข็มทิศ กิบลัตอยู่ที่ ${Math.round(qibla)} องศาจากทิศเหนือ`}
    >
      <defs>
        <radialGradient id="dialFace" cx="50%" cy="42%" r="62%">
          <stop offset="0%" className="dial-in" />
          <stop offset="100%" className="dial-out" />
        </radialGradient>
        <linearGradient id="bezel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" className="bezel-a" />
          <stop offset="50%" className="bezel-b" />
          <stop offset="100%" className="bezel-a" />
        </linearGradient>
        <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3.5" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* fixed parts: bezel, target zone and the pointer for where the phone is facing */}
      <circle cx={C} cy={C} r="166" className="bezel-ring" fill="url(#bezel)" />
      <circle cx={C} cy={C} r="158" className="bezel-inner" />
      <path d={arc(-9, 9, 162)} className="zone" filter={aligned ? 'url(#glow)' : undefined} />
      <path d="M170 21 L160 3 Q170 -2 180 3 Z" className="pointer" />

      {/* the dial turns opposite to the phone so north stays north */}
      <g transform={`rotate(${rotation} ${C} ${C})`}>
        <circle cx={C} cy={C} r="152" fill="url(#dialFace)" className="dial-face" />
        <circle cx={C} cy={C} r="96" className="dial-ring" />
        <circle cx={C} cy={C} r="58" className="dial-ring faint" />

        {TICKS.map((d) => {
          const major = d % 30 === 0;
          const [x1, y1] = polar(d, 150);
          const [x2, y2] = polar(d, major ? 135 : 142);
          return (
            <line
              key={d}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              className={d % 90 === 0 ? 'tick cardinal-tick' : major ? 'tick major' : 'tick'}
            />
          );
        })}

        {DEGREE_LABELS.map((d) => {
          const [x, y] = polar(d, 122);
          return (
            <text
              key={d}
              x={x}
              y={y}
              className="deg-label"
              textAnchor="middle"
              dominantBaseline="central"
              transform={`rotate(${d} ${x} ${y})`}
            >
              {d}
            </text>
          );
        })}

        {CARDINALS.map((c) => {
          const [x, y] = polar(c.deg, 112);
          return (
            <text
              key={c.label}
              x={x}
              y={y}
              className={c.label === 'N' ? 'cardinal north' : 'cardinal'}
              textAnchor="middle"
              dominantBaseline="central"
              transform={`rotate(${c.deg} ${x} ${y})`}
            >
              {c.label}
            </text>
          );
        })}

        {/* qibla needle and the Kaaba marker on the rim */}
        <g transform={`rotate(${qibla} ${C} ${C})`}>
          <path d={`M${C} ${C - 24} L${C - 7} ${C - 38} L${C} ${C - 92} L${C + 7} ${C - 38} Z`} className="needle" />
          <path d={`M${C} ${C + 24} L${C - 5} ${C + 34} L${C} ${C + 28} L${C + 5} ${C + 34} Z`} className="needle-tail" />
        </g>
        {/* counter-rotated so the Kaaba always stands upright on screen */}
        <g transform={`translate(${kx} ${ky}) rotate(${-rotation})`} className="kaaba-marker">
          <circle r="19" className="kaaba-badge" />
          <rect x="-10" y="-10" width="20" height="20" rx="2.5" className="kaaba-cube" />
          <rect x="-10" y="-5.5" width="20" height="4" className="kaaba-band" />
          <rect x="-2.6" y="1" width="5.2" height="9" rx="1" className="kaaba-door" />
        </g>
      </g>

      <circle cx={C} cy={C} r="15" className="hub" />
      <circle cx={C} cy={C} r="5.5" className="hub-dot" />
    </svg>
  );
}

export function QiblaView({ location }: { location: LocationApi }) {
  const { lat, lng } = location.place;
  const qibla = qiblaBearing(lat, lng);
  const distance = distanceToKaabaKm(lat, lng);
  const { state, heading, accuracy, start, needsTap } = useCompass();

  // Opening the compass asks for the current position right away.
  useEffect(() => {
    void location.autoLocate();
    // Only when the screen opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const live = state === 'active' && heading !== null;
  const diff = live ? angleDiff(heading, qibla) : null;
  const aligned = diff !== null && Math.abs(diff) <= 5;

  // One tap on iOS: allow the compass sensor and refresh the position (unless a city was picked).
  const onStart = () => {
    void start();
    if (location.place.source !== 'city') location.locate({ auto: true });
  };

  return (
    <>
      <header className="page-head">
        <h1>ทิศกิบลัต</h1>
        <p className="muted">
          กะอ์บะฮ์อยู่ทาง{compassPoint(qibla)} มุม {Math.round(qibla)}° จากทิศเหนือ
        </p>
      </header>

      <LocationBar location={location} />
      {location.locating && <p className="muted small center">กำลังหาตำแหน่งปัจจุบันเพื่อคำนวณทิศ…</p>}

      <section className={aligned ? 'card compass-card aligned' : 'card compass-card'}>
        <div className="compass-wrap">
          <CompassDial heading={live ? heading : null} qibla={qibla} aligned={aligned} />
        </div>

        {diff !== null ? (
          <div className="guidance" aria-live="polite">
            <p className={aligned ? 'big ok' : 'big'}>
              {aligned
                ? '✓ ตรงทิศกิบลัตแล้ว'
                : `${diff > 0 ? '↻ หมุนไปทางขวา' : '↺ หมุนไปทางซ้าย'} อีก ${Math.round(Math.abs(diff))}°`}
            </p>
          </div>
        ) : state === 'denied' || state === 'unsupported' ? null : (
          <p className="muted small center">
            {state === 'active' || state === 'requesting' || state === 'probing'
              ? 'กำลังอ่านเข็มทิศ…'
              : needsTap
                ? 'แตะปุ่มด้านล่างเพื่อเปิดเข็มทิศอีกครั้ง'
                : 'หมุนโทรศัพท์ให้ตรงกับทิศกิบลัต'}
          </p>
        )}

        {needsTap && state === 'idle' && (
          <>
            <button className="btn primary wide" onClick={onStart}>
              แตะเพื่อเปิดเข็มทิศ
            </button>
            <p className="muted small center">iPhone ยังไม่ให้แอปอ่านเข็มทิศ แตะครั้งเดียว แล้วกด "อนุญาต" ที่ "การเคลื่อนไหวและการวางแนว"</p>
          </>
        )}
        {state === 'denied' && (
          <>
            <p className="error">
              ไม่ได้รับอนุญาตให้ใช้เซ็นเซอร์ ปิดแอปแล้วเปิดใหม่เพื่อขออีกครั้ง หรือใช้มุม {Math.round(qibla)}°
              จากทิศเหนือกับเข็มทิศของ iPhone แทน
            </p>
            <button className="btn wide" onClick={onStart}>
              ลองอีกครั้ง
            </button>
          </>
        )}
        {state === 'unsupported' && (
          <p className="error">
            อุปกรณ์นี้ไม่มีเซ็นเซอร์เข็มทิศ ให้ใช้มุม {Math.round(qibla)}° จากทิศเหนือกับเข็มทิศอื่นแทน
          </p>
        )}
        {live && accuracy !== null && (accuracy < 0 || accuracy > 20) && (
          <p className="warn">เข็มทิศยังไม่แม่นยำ ลองโบกโทรศัพท์เป็นรูปเลข 8 เพื่อปรับเทียบ</p>
        )}

        <div className="stats">
          <div>
            <span className="muted small">กิบลัต</span>
            <b>{Math.round(qibla)}°</b>
          </div>
          <div>
            <span className="muted small">โทรศัพท์หัน</span>
            <b>{live ? `${Math.round(heading)}°` : '–'}</b>
          </div>
          <div>
            <span className="muted small">ถึงกะอ์บะฮ์</span>
            <b>{Math.round(distance).toLocaleString('th-TH')} กม.</b>
          </div>
        </div>
      </section>

      <section className="card tips">
        <h3>วิธีใช้ให้แม่นยำ</h3>
        <ul>
          <li>วางโทรศัพท์ในแนวราบ หน้าจอหงายขึ้น</li>
          <li>หมุนตัวจนป้ายกะอ์บะฮ์มาอยู่ใต้ลูกศรด้านบน วงจะเรืองสีเขียวเมื่อตรง</li>
          <li>อยู่ห่างจากโลหะ แม่เหล็ก ลำโพง และเคสที่มีแม่เหล็ก</li>
          <li>ถ้าค่าแกว่ง ให้โบกโทรศัพท์เป็นรูปเลข 8 แล้วลองใหม่</li>
        </ul>
      </section>
    </>
  );
}
