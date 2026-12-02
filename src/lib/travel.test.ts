import { describe, expect, it } from 'vitest';
import { QASR_MIN_KM, qasrDistance, qasrStay, stayFullDays } from './travel';

describe('qasr checks (Thai practice: 89 km)', () => {
  it('distance: below 89 km no, from 89 km yes', () => {
    expect(QASR_MIN_KM).toBe(89);
    expect(qasrDistance(30)).toBe('no');
    expect(qasrDistance(80)).toBe('no');
    expect(qasrDistance(88.9)).toBe('no');
    expect(qasrDistance(89)).toBe('yes');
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
