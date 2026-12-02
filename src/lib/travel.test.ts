import { describe, expect, it } from 'vitest';
import { QASR_MIN_KM, QASR_STRICT_KM, qasrDistance, qasrStay, stayFullDays } from './travel';

describe('qasr checks', () => {
  it('distance: under the minimum no, between the two conversions ask, beyond yes', () => {
    expect(qasrDistance(30)).toBe('no');
    expect(qasrDistance(79.9)).toBe('no');
    expect(qasrDistance(QASR_MIN_KM - 0.1)).toBe('no');
    expect(qasrDistance(QASR_MIN_KM)).toBe('ask');
    expect(qasrDistance(80)).toBe('ask');
    expect(qasrDistance(81)).toBe('ask');
    expect(qasrDistance(85)).toBe('ask');
    expect(qasrDistance(QASR_STRICT_KM)).toBe('yes');
    expect(qasrDistance(400)).toBe('yes');
    expect(qasrDistance(NaN)).toBe('no');
  });

  it('stay: arrival and departure days do not count; 4 full days stops qasr', () => {
    expect(stayFullDays(1)).toBe(0);
    expect(stayFullDays(5)).toBe(3);
    expect(stayFullDays(6)).toBe(4);
    expect(qasrStay(5)).toBe('ok');
    expect(qasrStay(6)).toBe('too-long');
    expect(qasrStay(14)).toBe('too-long');
  });
});
