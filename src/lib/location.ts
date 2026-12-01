import { useCallback, useEffect, useState } from 'react';
import { useStoredState } from './storage';

export interface Place {
  lat: number;
  lng: number;
  label: string;
  source: 'gps' | 'city';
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
    return { lat: p.lat, lng: p.lng, label: p.label, source: p.source === 'gps' ? 'gps' : 'city' };
  }
  return CITIES[0];
}

export function useLocation() {
  const [place, setPlace] = useStoredState<Place>('salah.place', normalizePlace);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');

  const locate = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setError('อุปกรณ์นี้หาตำแหน่งไม่ได้ กรุณาเลือกเมืองแทน');
      return;
    }
    setLocating(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPlace({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: 'ตำแหน่งปัจจุบัน', source: 'gps' });
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        setError(
          err.code === err.PERMISSION_DENIED
            ? 'ไม่ได้รับอนุญาตให้ใช้ตำแหน่ง เปิดได้ที่ การตั้งค่า › ความเป็นส่วนตัว › บริการหาตำแหน่ง › Safari หรือเลือกเมืองแทน'
            : 'หาตำแหน่งไม่สำเร็จ ลองใหม่อีกครั้ง หรือเลือกเมืองแทน',
        );
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 },
    );
  }, [setPlace]);

  // If the user chose GPS before and location permission is already granted,
  // refresh quietly on launch so times (and the moved-away banner) follow them.
  useEffect(() => {
    if (place.source !== 'gps' || !navigator.permissions?.query || !('geolocation' in navigator)) return;
    let cancelled = false;
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((status) => {
        if (cancelled || status.state !== 'granted') return;
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            if (!cancelled)
              setPlace({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: 'ตำแหน่งปัจจุบัน', source: 'gps' });
          },
          () => {},
          { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 },
        );
      })
      .catch(() => {});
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
        setPlace(city);
        setError('');
      }
    },
    [setPlace],
  );

  return { place, locate, chooseCity, locating, error };
}

export type LocationApi = ReturnType<typeof useLocation>;
