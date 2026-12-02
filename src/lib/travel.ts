// Rules of thumb for the shortened (qasr) prayer, Shafi'i school.
// Two conditions can be checked by numbers; the rest (lawful trip, leaving the town, intention …) are in the text.

/** Two marhalah = 16 farsakh. Converted to km the figure is not exact: texts give roughly 80–90 km (commonly 81 or 89). Below 80 km nobody shortens; 80–89 is the range where texts differ. */
export const QASR_MIN_KM = 80;
export const QASR_STRICT_KM = 89;

export type QasrDistance = 'no' | 'ask' | 'yes';

/** One-way distance of the trip. Between the two figures the scholars' conversions differ: ask a teacher. */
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
