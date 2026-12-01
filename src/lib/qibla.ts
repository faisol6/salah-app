import { Coordinates, Qibla } from 'adhan';

export const KAABA = { lat: 21.422487, lng: 39.826206 };

/** Bearing to the Kaaba in degrees clockwise from true north. */
export function qiblaBearing(lat: number, lng: number): number {
  return Qibla(new Coordinates(lat, lng));
}

/** Great-circle distance to the Kaaba in kilometres. */
export function distanceToKaabaKm(lat: number, lng: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(KAABA.lat - lat);
  const dLng = toRad(KAABA.lng - lng);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat)) * Math.cos(toRad(KAABA.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** Signed smallest turn from `from` to `to`, in (-180, 180]. Positive = turn right (clockwise). */
export function angleDiff(from: number, to: number): number {
  const d = (((to - from) % 360) + 540) % 360 - 180;
  return d === -180 ? 180 : d;
}

/** Low-pass filter for compass headings that handles the 359° → 0° wrap. */
export function smoothHeading(prev: number | null, next: number, factor = 0.25): number {
  if (prev === null) return ((next % 360) + 360) % 360;
  return (((prev + angleDiff(prev, next) * factor) % 360) + 360) % 360;
}

const POINTS = ['เหนือ', 'ตะวันออกเฉียงเหนือ', 'ตะวันออก', 'ตะวันออกเฉียงใต้', 'ใต้', 'ตะวันตกเฉียงใต้', 'ตะวันตก', 'ตะวันตกเฉียงเหนือ'];

export function compassPoint(deg: number): string {
  return POINTS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}
