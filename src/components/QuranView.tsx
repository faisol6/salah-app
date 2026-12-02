import '@fontsource/amiri-quran/arabic-400.css';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  QURAN_META,
  SURAHS,
  arabicNumber,
  countCachedSurahs,
  downloadAllSurahs,
  loadSurah,
  searchSurahs,
  type Ayah,
} from '../lib/quran';
import { useStoredState } from '../lib/storage';
import { AyahArabic, SpecialReadingList, TajweedLegend, useTajweed } from './TajweedText';
import { PlayerBar, useRecitation } from './QuranPlayer';

// Basmalah exactly as QuranEnc gives it for 1:1, shown above every surah except 1 and 9.
const BASMALAH = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ';

interface Place {
  s: number;
  a: number;
}

const isPlace = (v: unknown): v is Place =>
  !!v && typeof (v as Place).s === 'number' && typeof (v as Place).a === 'number' && (v as Place).s >= 1 && (v as Place).s <= 114;
const normalizeLast = (v: unknown): Place | null => (isPlace(v) ? v : null);
const normalizeMarks = (v: unknown): Place[] => (Array.isArray(v) ? v.filter(isPlace).slice(0, 200) : []);
const normalizeSize = (v: unknown): number => (v === 0 || v === 1 || v === 2 ? v : 1);
const normalizeBool = (v: unknown): boolean => v !== false;

const SIZES = ['เล็ก', 'กลาง', 'ใหญ่'];

const surahTitle = (n: number) => SURAHS[n - 1];

export default function QuranView() {
  const [route, setRoute] = useState<{ surah: number; ayah?: number } | null>(null);
  const [last, setLast] = useStoredState<Place | null>('salah.quran.last', normalizeLast);
  const [marks, setMarks] = useStoredState<Place[]>('salah.quran.marks', normalizeMarks);
  const [size, setSize] = useStoredState('salah.quran.size', normalizeSize);
  const [showTh, setShowTh] = useStoredState('salah.quran.translation', normalizeBool);
  const [colours, setColours] = useStoredState('salah.quran.tajweed', normalizeBool);

  const toggleMark = useCallback(
    (p: Place) =>
      setMarks((m) => (m.some((x) => x.s === p.s && x.a === p.a) ? m.filter((x) => !(x.s === p.s && x.a === p.a)) : [p, ...m])),
    [setMarks],
  );

  if (route) {
    return (
      <Reader
        key={`${route.surah}-${route.ayah ?? 0}`}
        surah={route.surah}
        startAyah={route.ayah}
        onBack={() => {
          setRoute(null);
          window.scrollTo({ top: 0 });
        }}
        onOpen={(surah) => setRoute({ surah })}
        onRead={setLast}
        marks={marks}
        onToggleMark={toggleMark}
        size={size}
        onSize={setSize}
        showTh={showTh}
        onShowTh={setShowTh}
        colours={colours}
        onColours={setColours}
      />
    );
  }
  return <SurahList last={last} marks={marks} onOpen={(surah, ayah) => setRoute({ surah, ayah })} />;
}

function SurahList({ last, marks, onOpen }: { last: Place | null; marks: Place[]; onOpen: (s: number, a?: number) => void }) {
  const [query, setQuery] = useState('');
  const results = searchSurahs(query);

  return (
    <>
      <header className="page-head">
        <h1>อัลกุรอาน</h1>
        <p className="muted">ภาษาอาหรับพร้อมคำแปลความหมายภาษาไทย</p>
      </header>

      {last && (
        <button className="card continue" onClick={() => onOpen(last.s, last.a)}>
          <span className="eyebrow">อ่านต่อ</span>
          <strong>
            ซูเราะฮ์{surahTitle(last.s).th} อายะฮ์ {last.a}
          </strong>
          <span className="ar">{surahTitle(last.s).ar}</span>
        </button>
      )}

      {marks.length > 0 && (
        <details className="card marks">
          <summary>บุ๊กมาร์ก ({marks.length})</summary>
          <ul>
            {marks.map((m) => (
              <li key={`${m.s}:${m.a}`}>
                <button className="link" onClick={() => onOpen(m.s, m.a)}>
                  {surahTitle(m.s).th} {m.s}:{m.a}
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}

      <input
        className="search"
        type="search"
        inputMode="search"
        placeholder="ค้นหาซูเราะฮ์ เช่น ยาสีน, kahf, 67"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="ค้นหาซูเราะฮ์"
      />

      <ul className="card surah-list">
        {results.map((s) => (
          <li key={s.n}>
            <button onClick={() => onOpen(s.n)}>
              <span className="snum">{s.n}</span>
              <span className="sname">
                <b>{s.th}</b>
                <span className="muted small">
                  {s.latin} · {s.ayahs} อายะฮ์
                </span>
              </span>
              <span className="ar sar">{s.ar}</span>
            </button>
          </li>
        ))}
        {results.length === 0 && <li className="muted empty">ไม่พบซูเราะฮ์ที่ค้นหา</li>}
      </ul>

      <SpecialReadingList names={(n) => surahTitle(n).th} onOpen={(s, a) => onOpen(s, a)} />
      <OfflineCard />
      <Credits />
    </>
  );
}

function OfflineCard() {
  const [cached, setCached] = useState<number | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    countCachedSurahs().then(setCached, () => setCached(null));
  }, []);

  if (!('caches' in window)) return null;
  const complete = cached === 114;

  return (
    <section className="card">
      <h3>อ่านแบบออฟไลน์</h3>
      <p className="small muted">
        ซูเราะฮ์ที่เคยเปิดอ่านจะถูกเก็บไว้ในเครื่องโดยอัตโนมัติ หรือกดโหลดทั้งเล่มไว้ก่อน (ประมาณ 1–4 MB)
      </p>
      <p className="small">
        เก็บไว้แล้ว <b>{progress ?? cached ?? '–'}</b> / 114 ซูเราะฮ์
      </p>
      {progress !== null && (
        <div className="progress" aria-hidden>
          <div style={{ width: `${(progress / 114) * 100}%` }} />
        </div>
      )}
      {!complete && progress === null && (
        <button
          className="btn wide"
          onClick={async () => {
            setError('');
            setProgress(0);
            try {
              await downloadAllSurahs(setProgress);
              setCached(114);
            } catch {
              setError('โหลดไม่ครบ ตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง');
              setCached(await countCachedSurahs().catch(() => null));
            } finally {
              setProgress(null);
            }
          }}
        >
          โหลดอัลกุรอานทั้งเล่มไว้อ่านออฟไลน์
        </button>
      )}
      {complete && <p className="small ok-text">✓ อ่านได้ครบทุกซูเราะฮ์แม้ไม่มีอินเทอร์เน็ต</p>}
      {error && <p className="error">{error}</p>}
    </section>
  );
}

function Credits() {
  return (
    <section className="card credits small">
      <h3>ที่มาของข้อความ</h3>
      <p>
        ข้อความภาษาอาหรับและ <b>{QURAN_META.title}</b> (คำแปลความหมายอัลกุรอานภาษาไทย โดยศูนย์แปล Rowwad) เวอร์ชัน{' '}
        <b>{QURAN_META.version}</b> ปรับปรุงเมื่อ {QURAN_META.lastUpdate}
      </p>
      <p className="muted">{QURAN_META.description}</p>
      <p>
        ที่มา:{' '}
        <a href={QURAN_META.source} target="_blank" rel="noreferrer">
          QuranEnc.com
        </a>{' '}
        แสดงตามต้นฉบับทุกตัวอักษร ไม่มีการแก้ไข เพิ่มเติม หรือตัดทอน
      </p>
      <p>
        เสียงอ่าน: สตรีมจาก{' '}
        <a href="https://alquran.cloud/cdn" target="_blank" rel="noreferrer">
          AlQuran Cloud (Islamic Network)
        </a>{' '}
        ลิขสิทธิ์เสียงเป็นของกอรีแต่ละท่าน ใช้เพื่อการศึกษาตามเงื่อนไขของผู้ให้บริการ
      </p>
    </section>
  );
}

interface ReaderProps {
  surah: number;
  startAyah?: number;
  onBack: () => void;
  onOpen: (surah: number) => void;
  onRead: (p: Place) => void;
  marks: Place[];
  onToggleMark: (p: Place) => void;
  size: number;
  onSize: (n: number) => void;
  showTh: boolean;
  onShowTh: (v: boolean) => void;
  colours: boolean;
  onColours: (v: boolean) => void;
}

function Reader({
  surah,
  startAyah,
  onBack,
  onOpen,
  onRead,
  marks,
  onToggleMark,
  size,
  onSize,
  showTh,
  onShowTh,
  colours,
  onColours,
}: ReaderProps) {
  const info = surahTitle(surah);
  const [ayat, setAyat] = useState<Ayah[] | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const tajweed = useTajweed(surah, ayat);
  const player = useRecitation(surah, info.ayahs);

  /** First ayah on screen below the header: where "play" starts. */
  const firstVisibleAyah = () => {
    const items = listRef.current?.querySelectorAll<HTMLElement>('[data-ayah]');
    if (items) for (const el of items) if (el.getBoundingClientRect().bottom > 110) return Number(el.dataset.ayah);
    return 1;
  };

  // Keep the ayah being recited in view.
  useEffect(() => {
    if (player.current === null) return;
    document.getElementById(`a-${player.current}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [player.current]);

  useEffect(() => {
    let cancelled = false;
    setError('');
    loadSurah(surah).then(
      (a) => !cancelled && setAyat(a),
      () => !cancelled && setError(navigator.onLine ? 'โหลดซูเราะฮ์นี้ไม่สำเร็จ' : 'ยังไม่ได้เก็บซูเราะฮ์นี้ไว้อ่านออฟไลน์ ต้องต่ออินเทอร์เน็ตก่อน'),
    );
    return () => {
      cancelled = true;
    };
  }, [surah, attempt]);

  // Jump to the requested ayah once the text is on screen; otherwise start at the top.
  useLayoutEffect(() => {
    if (!ayat) return;
    if (startAyah && startAyah > 1) document.getElementById(`a-${startAyah}`)?.scrollIntoView({ block: 'start' });
    else window.scrollTo({ top: 0 });
  }, [ayat, startAyah]);

  // Remember the first ayah visible below the sticky header as the reading position.
  useEffect(() => {
    if (!ayat) return;
    let timer = 0;
    const onScroll = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const items = listRef.current?.querySelectorAll<HTMLElement>('[data-ayah]');
        if (!items) return;
        for (const el of items) {
          if (el.getBoundingClientRect().bottom > 110) {
            onRead({ s: surah, a: Number(el.dataset.ayah) });
            break;
          }
        }
      }, 400);
    };
    onRead({ s: surah, a: startAyah ?? 1 });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ayat, surah]);

  return (
    <div className={`reader size-${size}`}>
      <div className="reader-bar">
        <button className="round" onClick={onBack} aria-label="กลับไปรายชื่อซูเราะฮ์">
          ‹
        </button>
        <div className="reader-title">
          <strong>
            {surah}. {info.th}
          </strong>
          <span className="muted small">
            {info.latin} · {info.ayahs} อายะฮ์
          </span>
        </div>
        <button className="round" onClick={() => onSize((size + 1) % 3)} aria-label={`ขนาดตัวอักษร: ${SIZES[size]}`}>
          Aa
        </button>
        <button
          className={showTh ? 'round on' : 'round'}
          onClick={() => onShowTh(!showTh)}
          aria-pressed={showTh}
          aria-label={showTh ? 'ซ่อนคำแปล' : 'แสดงคำแปล'}
        >
          ไทย
        </button>
        <button
          className={colours ? 'round on' : 'round'}
          onClick={() => onColours(!colours)}
          aria-pressed={colours}
          aria-label={colours ? 'ซ่อนสีตัจญ์วีด' : 'แสดงสีตัจญ์วีด'}
        >
          สี
        </button>
      </div>

      <div className="surah-banner">
        <span className="ar">سُورَةُ {info.ar}</span>
      </div>
      {colours && <TajweedLegend />}
      {surah !== 1 && surah !== 9 && (
        <p className="ar basmalah" lang="ar" dir="rtl">
          {BASMALAH}
        </p>
      )}

      {error && (
        <div className="card">
          <p className="error">{error}</p>
          <button className="btn" onClick={() => setAttempt((n) => n + 1)}>
            ลองอีกครั้ง
          </button>
        </div>
      )}
      {!ayat && !error && <p className="muted center">กำลังโหลด…</p>}

      {ayat && (
        <div className="ayat" ref={listRef}>
          {ayat.map(([n, ar, th, notes]) => {
            const marked = marks.some((m) => m.s === surah && m.a === n);
            return (
              <article
                key={n}
                id={`a-${n}`}
                data-ayah={n}
                className={['ayah', marked && 'marked', player.current === n && 'playing'].filter(Boolean).join(' ')}
              >
                <AyahArabic n={n} text={ar} marks={tajweed.get(n)} enabled={colours} />
                {showTh && <p className="ayah-th">{th}</p>}
                {showTh && notes && <p className="ayah-note">{notes}</p>}
                <div className="ayah-actions">
                  <span className="muted small">
                    {surah}:{n}
                  </span>
                  <button
                    className="link"
                    onClick={() => (player.current === n && player.playing ? player.toggle(() => n) : player.playAyah(n))}
                  >
                    {player.current === n && player.playing ? '❚❚ หยุด' : '▶ ฟัง'}
                  </button>
                  <button className="link" onClick={() => onToggleMark({ s: surah, a: n })} aria-pressed={marked}>
                    {marked ? '★ บุ๊กมาร์กแล้ว' : '☆ บุ๊กมาร์ก'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {ayat && <PlayerBar api={player} surah={surah} startAt={firstVisibleAyah} />}

      {ayat && (
        <div className="reader-nav">
          <button className="btn" disabled={surah === 1} onClick={() => onOpen(surah - 1)}>
            ‹ {surah > 1 ? surahTitle(surah - 1).th : ''}
          </button>
          <button className="btn" disabled={surah === 114} onClick={() => onOpen(surah + 1)}>
            {surah < 114 ? surahTitle(surah + 1).th : ''} ›
          </button>
        </div>
      )}
    </div>
  );
}
