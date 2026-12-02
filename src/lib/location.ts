import { useCallback, useEffect, useState } from 'react';
import { useStoredState } from './storage';

export interface Place {
  lat: number;
  lng: number;
  label: string;
  /** 'default' = never chosen (app's starting city), 'gps' = found by the phone, 'city' = picked from the list. */
  source: 'gps' | 'city' | 'default';
  /** Set when the user picked this city themselves, so GPS never overrides it. */
  picked?: boolean;
}

export const CITIES: Place[] = [
  { label: 'กรุงเทพฯ', lat: 13.7563, lng: 100.5018, source: 'city' },
  { label: 'ปัตตานี', lat: 6.8695, lng: 101.2501, source: 'city' },
  { label: 'ยะลา', lat: 6.5411, lng: 101.2804, source: 'city' },
  { label: 'นราธิวาส', lat: 6.4255, lng: 101.8253, source: 'city' },
  { label: 'หาดใหญ่', lat: 7.0084, lng: 100.4747, source: 'city' },
  { label: 'สงขลา', lat: 7.1898, lng: 100.5951, source: 'city' },
  { label: 'สตูล', lat: 6.6238, lng: 100.0674, source: 'city' },
  { label: 'ตรัง', lat: 7.5563, lng: 99.6114, source: 'city' },
  { label: 'กระบี่', lat: 8.0863, lng: 98.9063, source: 'city' },
  { label: 'ภูเก็ต', lat: 7.8804, lng: 98.3923, source: 'city' },
  { label: 'นครศรีธรรมราช', lat: 8.4304, lng: 99.9631, source: 'city' },
  { label: 'พระนครศรีอยุธยา', lat: 14.3532, lng: 100.5689, source: 'city' },
  { label: 'ขอนแก่น', lat: 16.4322, lng: 102.8236, source: 'city' },
  { label: 'เชียงใหม่', lat: 18.7883, lng: 98.9853, source: 'city' },
];

/** Great-circle distance in kilometres. */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

function normalizePlace(raw: unknown): Place {
  const p = raw as Partial<Place> | undefined;
  if (
    p &&
    typeof p.lat === 'number' &&
    typeof p.lng === 'number' &&
    Math.abs(p.lat) <= 90 &&
    Math.abs(p.lng) <= 180 &&
    typeof p.label === 'string'
  ) {
    const source = p.source === 'gps' ? 'gps' : p.picked ? 'city' : 'default';
    return { lat: p.lat, lng: p.lng, label: p.label, source, ...(p.picked ? { picked: true } : {}) };
  }
  return { ...CITIES[0], source: 'default' };
}

const DENIED_MSG =
  'ไม่ได้รับอนุญาตให้ใช้ตำแหน่ง เปิดได้ที่ การตั้งค่า › ความเป็นส่วนตัว › บริการหาตำแหน่ง › Safari (หรือชื่อแอป) หรือเลือกเมืองแทน';
const GEO_OPTIONS = { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 };
let lastAutoAsk = 0;

async function permissionState(): Promise<PermissionState | 'unknown'> {
  try {
    if (!navigator.permissions?.query) return 'unknown';
    return (await navigator.permissions.query({ name: 'geolocation' })).state;
  } catch {
    return 'unknown';
  }
}

export function useLocation() {
  const [place, setPlace] = useStoredState<Place>('salah.place', normalizePlace);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');

  /** Ask the phone for the current position. Automatic calls stay quiet about ordinary failures. */
  const locate = useCallback(
    (opts?: { auto?: boolean }) => {
      const auto = opts?.auto === true;
      if (!('geolocation' in navigator)) {
        if (!auto) setError('อุปกรณ์นี้หาตำแหน่งไม่ได้ กรุณาเลือกเมืองแทน');
        return;
      }
      setLocating(true);
      if (!auto) setError('');
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setPlace({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: 'ตำแหน่งปัจจุบัน', source: 'gps' });
          setError('');
          setLocating(false);
        },
        (err) => {
          setLocating(false);
          if (err.code === err.PERMISSION_DENIED) setError(DENIED_MSG);
          else if (!auto) setError('หาตำแหน่งไม่สำเร็จ ลองใหม่อีกครั้ง หรือเลือกเมืองแทน');
        },
        GEO_OPTIONS,
      );
    },
    [setPlace],
  );

  /**
   * Called when the user opens a screen that needs their position (the compass).
   * Asks for location straight away unless they picked a city themselves or denied it before.
   */
  const autoLocate = useCallback(async () => {
    if (place.source === 'city') return;
    if (Date.now() - lastAutoAsk < 2 * 60_000) return;
    if ((await permissionState()) === 'denied') {
      setError(DENIED_MSG);
      return;
    }
    lastAutoAsk = Date.now();
    locate({ auto: true });
  }, [place.source, locate]);

  // On launch, refresh quietly when location is already allowed (never shows a permission prompt by itself).
  useEffect(() => {
    if (place.source === 'city') return;
    let cancelled = false;
    permissionState().then((state) => {
      if (!cancelled && state === 'granted') locate({ auto: true });
    });
    return () => {
      cancelled = true;
    };
    // Only on launch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const chooseCity = useCallback(
    (label: string) => {
      const city = CITIES.find((c) => c.label === label);
      if (city) {
        setPlace({ ...city, picked: true });
        setError('');
      }
    },
    [setPlace],
  );

  return { place, locate, autoLocate, chooseCity, locating, error };
}

export type LocationApi = ReturnType<typeof useLocation>;
