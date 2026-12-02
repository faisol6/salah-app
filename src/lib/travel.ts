// Rules of thumb for the shortened (qasr) prayer, Shafi'i school, as commonly practised in Thailand.
// Two conditions can be checked by numbers; the rest (lawful trip, leaving the town, intention …) are in the text.

/**
 * Two marhalah (16 farsakh) in km. Thai practice, widely used and in line with the figure
 * commonly given by the Chularatchamontri's office: 89 km (about 90). Other works give 80–88 km;
 * the app follows the Thai practice and says so.
 */
export const QASR_MIN_KM = 89;

export type QasrDistance = 'no' | 'yes';

/** One-way distance of the trip, measured from the edge of the home area to the destination. */
export function qasrDistance(km: number): QasrDistance {
  if (!Number.isFinite(km) || km < QASR_MIN_KM) return 'no';
  return 'yes';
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
