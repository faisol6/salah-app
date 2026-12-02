import { describe, expect, it } from 'vitest';
import { RECITERS, audioUrl, globalAyah, reciterById } from './recitation';

describe('recitation audio', () => {
  it('numbers ayahs across the whole Quran', () => {
    expect(globalAyah(1, 1)).toBe(1);
    expect(globalAyah(2, 1)).toBe(8);
    expect(globalAyah(2, 255)).toBe(262); // Ayat al-Kursi, as the AlQuran Cloud API returns it
    expect(globalAyah(114, 6)).toBe(6236);
  });

  it('builds the CDN address with each reciter’s checked bitrate', () => {
    expect(audioUrl('ar.alafasy', 2, 255)).toBe('https://cdn.islamic.network/quran/audio/128/ar.alafasy/262.mp3');
    expect(audioUrl('ar.abdulsamad', 1, 1)).toBe('https://cdn.islamic.network/quran/audio/64/ar.abdulsamad/1.mp3');
  });

  it('falls back to the first reciter for an unknown id, and ids are unique', () => {
    expect(reciterById('nope').id).toBe('ar.alafasy');
    expect(new Set(RECITERS.map((r) => r.id)).size).toBe(RECITERS.length);
  });
});
