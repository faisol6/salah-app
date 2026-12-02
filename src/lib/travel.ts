// Rules of thumb for the shortened (qasr) prayer, Shafi'i school.
// Two conditions can be checked by numbers; the rest (lawful trip, leaving the town, intention …) are in the text.

/**
 * Two marhalah = 16 farsakh. The km figure depends on the conversion used by the scholars (commonly 81 km,
 * other works 88–89 km). The app uses 81 km as the starting point and shows a note that the figure can differ.
 */
export const QASR_MIN_KM = 81;
/** Above this figure every conversion agrees, so no note is needed. */
export const QASR_STRICT_KM = 89;

export type QasrDistance = 'no' | 'ask' | 'yes';

/** One-way distance of the trip. Between 81 and 89 km the conversions differ: the app shows a note to ask a teacher. */
export function qasrDistance(km: number): QasrDistance {
  if (!Number.isFinite(km) || km < QASR_MIN_KM) return 'no';
  return km < QASR_STRICT_KM ? 'ask' : 'yes';
}

/**
 * Staying in one place: shortening stops once you intend to stay 4 full days there,
 * not counting the day you arrive and the day you leave.
 * `totalDays` = calendar days at the destination counting both arrival and departure.
 */
export function stayFullDays(totalDays: number): number {
  return Math.max(0, Math.floor(totalDays) - 2);
}

export function qasrStay(totalDays: number): 'ok' | 'too-long' {
  return stayFullDays(totalDays) >= 4 ? 'too-long' : 'ok';
}
