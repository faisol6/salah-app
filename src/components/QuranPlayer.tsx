import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_RECITER, RECITERS, audioUrl, reciterById } from '../lib/recitation';
import { SURAHS } from '../lib/quran';
import { useStoredState } from '../lib/storage';

const normalizeReciter = (v: unknown): string =>
  typeof v === 'string' && RECITERS.some((r) => r.id === v) ? v : DEFAULT_RECITER;
const normalizeRepeat = (v: unknown): boolean => v === true;

export interface RecitationApi {
  reciter: string;
  setReciter: (id: string) => void;
  repeat: boolean;
  setRepeat: (v: boolean) => void;
  current: number | null;
  playing: boolean;
  loading: boolean;
  error: string;
  playAyah: (n: number) => void;
  toggle: (startAt: () => number) => void;
  next: () => void;
  prev: () => void;
  stop: () => void;
}

/**
 * Plays a surah ayah by ayah, moving on by itself (or repeating one ayah for memorising).
 * Streams from the CDN; the next ayah is fetched ahead so there is no gap between ayahs.
 */
export function useRecitation(surah: number, total: number): RecitationApi {
  const [reciter, setReciter] = useStoredState('salah.quran.reciter', normalizeReciter);
  const [repeat, setRepeat] = useStoredState('salah.quran.repeat', normalizeRepeat);
  const [current, setCurrent] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const audio = useRef<HTMLAudioElement | null>(null);
  const ahead = useRef<HTMLAudioElement | null>(null);
  // Latest values for the audio event handlers, which are attached once.
  const live = useRef({ current, repeat, total, reciter, surah });
  live.current = { current, repeat, total, reciter, surah };

  const playAyah = useCallback((n: number) => {
    const a = audio.current;
    if (!a) return;
    const { reciter: rid, surah: s, total: t } = live.current;
    setError('');
    setCurrent(n);
    setLoading(true);
    a.src = audioUrl(rid, s, n);
    a.play().catch(() => setLoading(false));
    if (n < t) {
      const p = ahead.current ?? new Audio();
      p.preload = 'auto';
      p.src = audioUrl(rid, s, n + 1);
      ahead.current = p;
    }
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: `ซูเราะฮ์${SURAHS[s - 1].th} อายะฮ์ ${n}`,
        artist: reciterById(rid).th,
        album: 'อัลกุรอาน',
      });
    }
  }, []);
  const playRef = useRef(playAyah);
  playRef.current = playAyah;

  useEffect(() => {
    const a = new Audio();
    a.preload = 'auto';
    audio.current = a;
    a.onplaying = () => {
      setPlaying(true);
      setLoading(false);
    };
    a.onpause = () => setPlaying(false);
    a.onwaiting = () => setLoading(true);
    a.onended = () => {
      const s = live.current;
      if (s.current === null) return;
      if (s.repeat) {
        a.currentTime = 0;
        void a.play();
      } else if (s.current < s.total) {
        playRef.current(s.current + 1);
      } else {
        setPlaying(false);
        setCurrent(null);
      }
    };
    a.onerror = () => {
      setLoading(false);
      setPlaying(false);
      setError(navigator.onLine ? 'เล่นเสียงอายะฮ์นี้ไม่ได้ ลองกอรีท่านอื่น' : 'ต้องต่ออินเทอร์เน็ตเพื่อฟังเสียงอ่าน');
    };
    // Lock-screen and headphone controls.
    if ('mediaSession' in navigator) {
      const ms = navigator.mediaSession;
      ms.setActionHandler('play', () => void a.play());
      ms.setActionHandler('pause', () => a.pause());
      ms.setActionHandler('nexttrack', () => {
        const s = live.current;
        if (s.current !== null && s.current < s.total) playRef.current(s.current + 1);
      });
      ms.setActionHandler('previoustrack', () => {
        const s = live.current;
        if (s.current !== null && s.current > 1) playRef.current(s.current - 1);
      });
    }
    return () => {
      a.pause();
      a.removeAttribute('src');
      ahead.current?.removeAttribute('src');
      if ('mediaSession' in navigator) {
        for (const action of ['play', 'pause', 'nexttrack', 'previoustrack'] as const)
          navigator.mediaSession.setActionHandler(action, null);
      }
    };
  }, []);

  // Changing the reciter while listening restarts the same ayah in the new voice.
  const changeReciter = (id: string) => {
    setReciter(id);
    live.current.reciter = id;
    if (current !== null && playing) playAyah(current);
  };

  return {
    reciter,
    setReciter: changeReciter,
    repeat,
    setRepeat,
    current,
    playing,
    loading,
    error,
    playAyah,
    toggle: (startAt) => {
      const a = audio.current;
      if (!a) return;
      if (current === null) playAyah(startAt());
      else if (playing) a.pause();
      else void a.play().catch(() => playAyah(current));
    },
    next: () => current !== null && current < total && playAyah(current + 1),
    prev: () => current !== null && current > 1 && playAyah(current - 1),
    stop: () => {
      audio.current?.pause();
      setCurrent(null);
    },
  };
}

/** Bar that stays above the menu while reading. */
export function PlayerBar({ api, surah, startAt }: { api: RecitationApi; surah: number; startAt: () => number }) {
  const r = reciterById(api.reciter);
  return (
    <div className="player-bar" role="region" aria-label="เสียงอ่านอัลกุรอาน">
      <div className="player-row">
        <button className="round" onClick={api.prev} disabled={api.current === null || api.current <= 1} aria-label="อายะฮ์ก่อนหน้า">
          ⏮
        </button>
        <button className="round play" onClick={() => api.toggle(startAt)} aria-label={api.playing ? 'หยุดชั่วคราว' : 'เล่น'}>
          {api.loading ? '…' : api.playing ? '❚❚' : '▶'}
        </button>
        <button
          className="round"
          onClick={api.next}
          disabled={api.current === null || api.current >= SURAHS[surah - 1].ayahs}
          aria-label="อายะฮ์ถัดไป"
        >
          ⏭
        </button>
        <div className="player-info">
          <b>{api.current === null ? 'ฟังเสียงอ่าน' : `${surah}:${api.current}`}</b>
          <select value={api.reciter} onChange={(e) => api.setReciter(e.target.value)} aria-label="เลือกกอรี">
            {RECITERS.map((x) => (
              <option key={x.id} value={x.id}>
                {x.th}
                {x.style ? ` (${x.style})` : ''}
              </option>
            ))}
          </select>
        </div>
        <button
          className={api.repeat ? 'round on' : 'round'}
          onClick={() => api.setRepeat(!api.repeat)}
          aria-pressed={api.repeat}
          aria-label={api.repeat ? 'เลิกวนซ้ำอายะฮ์' : 'วนซ้ำอายะฮ์นี้'}
          title="วนซ้ำอายะฮ์เดิม (ฝึกท่องจำ)"
        >
          🔁
        </button>
      </div>
      {api.error && <p className="error player-error">{api.error}</p>}
      {api.repeat && !api.error && <p className="player-note">วนซ้ำอายะฮ์เดิม สำหรับฝึกท่องจำ</p>}
      <span className="sr-only">{r.en}</span>
    </div>
  );
}
