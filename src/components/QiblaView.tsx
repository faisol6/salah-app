import { useEffect, useRef, useState } from 'react';
import type { LocationApi } from '../lib/location';
import { angleDiff, compassPoint, distanceToKaabaKm, qiblaBearing, smoothHeading } from '../lib/qibla';
import { LocationBar } from './LocationBar';

type CompassState = 'idle' | 'requesting' | 'active' | 'denied' | 'unsupported';

interface IOSOrientationEvent extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
  webkitCompassAccuracy?: number;
}

type PermissionFn = () => Promise<'granted' | 'denied'>;

function useCompass() {
  const [state, setState] = useState<CompassState>('idle');
  const [heading, setHeading] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const smoothed = useRef<number | null>(null);

  const start = async () => {
    if (typeof window.DeviceOrientationEvent === 'undefined') {
      setState('unsupported');
      return;
    }
    const requestPermission = (window.DeviceOrientationEvent as unknown as { requestPermission?: PermissionFn })
      .requestPermission;
    if (typeof requestPermission === 'function') {
      // iOS: must be called from a tap.
      setState('requesting');
      try {
        if ((await requestPermission()) !== 'granted') {
          setState('denied');
          return;
        }
      } catch {
        setState('denied');
        return;
      }
    }
    setState('active');
  };

  useEffect(() => {
    if (state !== 'active') return;
    const update = (h: number) => {
      smoothed.current = smoothHeading(smoothed.current, h, 0.2);
      setHeading(smoothed.current);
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
    const timer = window.setTimeout(() => {
      if (smoothed.current === null) setState('unsupported');
    }, 3000);
    return () => {
      window.removeEventListener('deviceorientation', onIOS);
      window.removeEventListener('deviceorientationabsolute', onAbsolute);
      window.clearTimeout(timer);
    };
  }, [state]);

  return { state, heading, accuracy, start };
}

const TICKS = Array.from({ length: 72 }, (_, i) => i * 5);
const CARDINALS = [
  { deg: 0, label: 'N' },
  { deg: 90, label: 'E' },
  { deg: 180, label: 'S' },
  { deg: 270, label: 'W' },
];

export function QiblaView({ location }: { location: LocationApi }) {
  const { lat, lng } = location.place;
  const qibla = qiblaBearing(lat, lng);
  const distance = distanceToKaabaKm(lat, lng);
  const { state, heading, accuracy, start } = useCompass();

  const live = state === 'active' && heading !== null;
  const rotation = live ? -heading : 0;
  const diff = live ? angleDiff(heading, qibla) : null;
  const aligned = diff !== null && Math.abs(diff) <= 5;

  let guidance = '';
  if (diff !== null) {
    if (aligned) guidance = 'ตรงทิศกิบลัตแล้ว';
    else guidance = `${diff > 0 ? 'หมุนไปทางขวา' : 'หมุนไปทางซ้าย'} อีก ${Math.round(Math.abs(diff))}°`;
  }

  return (
    <>
      <header className="page-head">
        <h1>ทิศกิบลัต</h1>
        <p className="muted">
          {Math.round(qibla)}° จากทิศเหนือ (ทาง{compassPoint(qibla)}) · ห่างจากกะอ์บะฮ์ประมาณ{' '}
          {Math.round(distance).toLocaleString('th-TH')} กม.
        </p>
      </header>

      <LocationBar location={location} />

      <section className={aligned ? 'card compass-card aligned' : 'card compass-card'}>
        <div className="compass-wrap">
          <svg viewBox="0 0 300 300" className="compass" role="img" aria-label={`กิบลัตอยู่ที่ ${Math.round(qibla)} องศาจากทิศเหนือ`}>
            {/* fixed pointer: where the top of the phone is facing */}
            <path d="M150 6 L140 26 L160 26 Z" className="pointer" />
            <g transform={`rotate(${rotation} 150 150)`}>
              <circle cx="150" cy="150" r="118" className="dial" />
              {TICKS.map((d) => (
                <line
                  key={d}
                  x1="150"
                  y1={d % 30 === 0 ? 36 : 40}
                  x2="150"
                  y2="48"
                  className={d % 90 === 0 ? 'tick major' : 'tick'}
                  transform={`rotate(${d} 150 150)`}
                />
              ))}
              {/* hide a letter that would sit under the Kaaba marker */}
              {CARDINALS.filter((c) => Math.abs(angleDiff(c.deg, qibla)) > 20).map((c) => (
                <text
                  key={c.label}
                  x="150"
                  y="70"
                  className={c.label === 'N' ? 'cardinal north' : 'cardinal'}
                  transform={`rotate(${c.deg} 150 150)`}
                  textAnchor="middle"
                >
                  {c.label}
                </text>
              ))}
              <g transform={`rotate(${qibla} 150 150)`}>
                <line x1="150" y1="150" x2="150" y2="92" className="qibla-line" />
                <g transform="translate(150 78)">
                  <rect x="-13" y="-13" width="26" height="26" rx="2" className="kaaba" />
                  <rect x="-13" y="-6" width="26" height="4" className="kaaba-band" />
                </g>
              </g>
              <circle cx="150" cy="150" r="5" className="hub" />
            </g>
          </svg>
        </div>

        {state === 'idle' && (
          <>
            <button className="btn primary wide" onClick={start}>
              เริ่มใช้เข็มทิศ
            </button>
            <p className="muted small center">iPhone จะถามขออนุญาตใช้ "การเคลื่อนไหวและการวางแนว" ให้กด อนุญาต</p>
          </>
        )}
        {state === 'requesting' && <p className="center">กำลังขออนุญาต…</p>}
        {state === 'active' && heading === null && <p className="center">กำลังอ่านเข็มทิศ…</p>}
        {live && (
          <div className="guidance">
            <p className={aligned ? 'big ok' : 'big'}>{guidance}</p>
            <p className="muted small">
              โทรศัพท์หันไปที่ {Math.round(heading)}° · กิบลัต {Math.round(qibla)}°
            </p>
          </div>
        )}
        {state === 'denied' && (
          <p className="error">
            ไม่ได้รับอนุญาตให้ใช้เซ็นเซอร์ ปิดแอปแล้วเปิดใหม่เพื่อขออีกครั้ง หรือใช้มุม {Math.round(qibla)}° จากทิศเหนือ
            กับเข็มทิศของ iPhone แทน
          </p>
        )}
        {state === 'unsupported' && (
          <p className="error">
            อุปกรณ์นี้ไม่มีเซ็นเซอร์เข็มทิศ ให้ใช้มุม {Math.round(qibla)}° จากทิศเหนือ (ทาง{compassPoint(qibla)})
            กับเข็มทิศอื่นแทน
          </p>
        )}
        {live && accuracy !== null && (accuracy < 0 || accuracy > 20) && (
          <p className="warn">เข็มทิศยังไม่แม่นยำ ลองโบกโทรศัพท์เป็นรูปเลข 8 เพื่อปรับเทียบ</p>
        )}
      </section>

      <section className="card tips">
        <h3>วิธีใช้ให้แม่นยำ</h3>
        <ul>
          <li>วางโทรศัพท์ในแนวราบ หน้าจอหงายขึ้น</li>
          <li>หมุนตัวจนกล่องกะอ์บะฮ์อยู่ใต้ลูกศรด้านบน วงจะเปลี่ยนเป็นสีเขียวเมื่อตรง</li>
          <li>อยู่ห่างจากโลหะ แม่เหล็ก ลำโพง และเคสที่มีแม่เหล็ก</li>
          <li>ถ้าค่าแกว่ง ให้โบกโทรศัพท์เป็นรูปเลข 8 แล้วลองใหม่</li>
        </ul>
      </section>
    </>
  );
}
