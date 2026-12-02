import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, currentSalah, dayTimes, nextSalah, normalizeSettings } from './prayer';
import { angleDiff, distanceToKaabaKm, qiblaBearing, smoothHeading } from './qibla';
import { PRAYER_INFO, buildSteps } from '../content/guide';
import { RECITATIONS, SHORT_SURAHS } from '../content/recitations';
import { DUAS } from '../content/duas';

const BKK = { lat: 13.7563, lng: 100.5018 };

describe('prayer times', () => {
  it('orders the day correctly', () => {
    const t = dayTimes(BKK.lat, BKK.lng, new Date(2026, 11, 2, 12), DEFAULT_SETTINGS);
    const order = [t.fajr, t.sunrise, t.dhuhr, t.asr, t.maghrib, t.isha].map((d) => d.getTime());
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('rolls over to tomorrow Subh after Isha', () => {
    const isha = dayTimes(BKK.lat, BKK.lng, new Date(2026, 11, 2, 12), DEFAULT_SETTINGS).isha;
    const late = new Date(isha.getTime() + 30 * 60_000);
    const next = nextSalah(BKK.lat, BKK.lng, late, DEFAULT_SETTINGS);
    expect(next.key).toBe('fajr');
    expect(next.time.getTime()).toBeGreaterThan(late.getTime());
    expect(next.time.getTime() - late.getTime()).toBeLessThan(24 * 3600_000);
  });

  it('applies minute adjustments', () => {
    const d = new Date(2026, 11, 2, 12);
    const base = dayTimes(BKK.lat, BKK.lng, d, DEFAULT_SETTINGS);
    const s = { ...DEFAULT_SETTINGS, adjustments: { ...DEFAULT_SETTINGS.adjustments, maghrib: 3 } };
    expect(dayTimes(BKK.lat, BKK.lng, d, s).maghrib.getTime() - base.maghrib.getTime()).toBe(3 * 60_000);
  });

  it('knows the current prayer window', () => {
    const t = dayTimes(BKK.lat, BKK.lng, new Date(2026, 11, 2, 12), DEFAULT_SETTINGS);
    expect(currentSalah(t, new Date(t.asr.getTime() + 60_000))).toBe('asr');
    expect(currentSalah(t, new Date(t.sunrise.getTime() + 60_000))).toBeNull();
  });

  it('repairs broken stored settings', () => {
    expect(normalizeSettings({ method: 'Nope', adjustments: { fajr: 99 } })).toEqual({
      ...DEFAULT_SETTINGS,
      adjustments: { ...DEFAULT_SETTINGS.adjustments, fajr: 30 },
    });
  });
});

describe('qibla', () => {
  it('points west-north-west from Bangkok', () => {
    const b = qiblaBearing(BKK.lat, BKK.lng);
    // Independent great-circle initial bearing for these coordinates is 286.88°.
    expect(b).toBeCloseTo(286.88, 1);
    expect(distanceToKaabaKm(BKK.lat, BKK.lng)).toBeGreaterThan(6400);
    expect(distanceToKaabaKm(BKK.lat, BKK.lng)).toBeLessThan(6700);
  });

  it('takes the short way round', () => {
    expect(angleDiff(350, 10)).toBe(20);
    expect(angleDiff(10, 350)).toBe(-20);
    expect(smoothHeading(359, 1, 0.5)).toBeCloseTo(0);
  });
});

describe('prayer guide', () => {
  for (const p of PRAYER_INFO) {
    it(`${p.key} has ${p.rakaat} rak'ahs`, () => {
      const steps = buildSteps(p);
      expect(steps.filter((s) => s.posture === 'ruku')).toHaveLength(p.rakaat);
      expect(steps.filter((s) => s.posture === 'sujud')).toHaveLength(p.rakaat * 2);
      expect(steps.filter((s) => s.title === 'ตะชะฮ์ฮุดแรก')).toHaveLength(p.rakaat > 2 ? 1 : 0);
      expect(steps.filter((s) => s.posture === 'qunut')).toHaveLength(p.key === 'fajr' ? 1 : 0);
      expect(steps.filter((s) => s.recitations.includes('surah'))).toHaveLength(2);
      expect(steps.at(-2)?.posture).toBe('salam');
      expect(steps.at(-1)?.title).toContain('หลังละหมาด');
      for (const s of steps)
        for (const id of s.recitations) expect(id === 'niyyah' || id === 'surah' || id in RECITATIONS || id in DUAS).toBe(true);
    });
  }
  it('every highlight cue matches words in its line', () => {
    const cues = Object.values(RECITATIONS).flatMap((r) => r.lines.filter((l) => l.cue));
    expect(cues.length).toBeGreaterThan(0);
    for (const l of cues) {
      expect(l.ar).toContain(l.cue!.ar);
      expect(l.th).toContain(l.cue!.th);
    }
  });

  it('every short surah exists with a meaning on each ayah', () => {
    for (const id of SHORT_SURAHS) {
      const rec = RECITATIONS[id];
      expect(rec.about).toBeTruthy();
      expect(rec.lines.every((l) => l.mean)).toBe(true);
    }
  });
});

describe('wudu pictures', () => {
  it('every step has a picture file and the order matches the steps', async () => {
    const { existsSync } = await import('node:fs');
    const { WUDU_STEPS } = await import('../content/guide');
    expect(WUDU_STEPS.map((s) => s.image)).toEqual(['hands', 'hands', 'mouth', 'nose', 'face', 'arms', 'head', 'ears', 'feet', 'dua']);
    for (const s of WUDU_STEPS) expect(existsSync(new URL(`../../public/wudu/${s.image}.webp`, import.meta.url)), s.image).toBe(true);
  });
});
