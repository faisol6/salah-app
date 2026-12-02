import '@fontsource/amiri-quran/arabic-400.css';
import { useEffect, useState } from 'react';
import { DUAS, DUA_SECTIONS, type DuaItem, type DuaSectionKey } from '../content/duas';
import { RECITATIONS } from '../content/recitations';
import { QURAN_META, arabicNumber, loadSurah } from '../lib/quran';
import { MeaningContext, RecitationCard, useMeaningToggle } from './RecitationCard';

const TEXTS = { ...RECITATIONS, ...DUAS };

interface Props {
  section: DuaSectionKey;
  onSection: (s: DuaSectionKey) => void;
}

export default function DuaView({ section, onSection }: Props) {
  const meaning = useMeaningToggle();
  const current = DUA_SECTIONS.find((s) => s.key === section) ?? DUA_SECTIONS[0];

  return (
    <MeaningContext.Provider value={meaning}>
      <header className="page-head">
        <h1>ดุอาอ์และซิกร์</h1>
        <p className="muted">อะซาน หลังละหมาด ดุอาอ์ประจำวัน และศอลาวาต</p>
      </header>

      <div className="segmented sections" role="tablist">
        {DUA_SECTIONS.map((s) => (
          <button
            key={s.key}
            role="tab"
            aria-selected={s.key === current.key}
            className={s.key === current.key ? 'on' : ''}
            onClick={() => {
              onSection(s.key);
              window.scrollTo({ top: 0 });
            }}
          >
            {s.label}
          </button>
        ))}
      </div>

      <p className="note">
        คำอ่านภาษาไทยเป็นการถอดเสียงโดยประมาณ ควรฝึกออกเสียงและตรวจสอบสำนวนกับอุสตาซหรือผู้รู้ในชุมชน
      </p>
      <p className="muted">{current.intro}</p>

      {current.groups.length > 4 && (
        <nav className="chips dua-chips" aria-label="หมวดดุอาอ์">
          {current.groups.map((g, i) => (
            <button
              key={g.title}
              className="chip"
              onClick={() => document.getElementById(`dua-g-${i}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            >
              {g.title}
            </button>
          ))}
        </nav>
      )}

      {current.groups.map((g, i) => (
        <section key={g.title} id={`dua-g-${i}`} className="dua-group">
          <h2 className="group-title">{g.title}</h2>
          {g.note && <p className="small muted">{g.note}</p>}
          {g.items.map((item) => (
            <DuaItemView key={itemKey(item)} item={item} />
          ))}
        </section>
      ))}
    </MeaningContext.Provider>
  );
}

const itemKey = (i: DuaItem) => (i.kind === 'text' ? i.id : i.kind === 'quran' ? `q${i.surah}:${i.ayah}` : 'tasbih');

function DuaItemView({ item }: { item: DuaItem }) {
  if (item.kind === 'tasbih') return <TasbihCounter />;
  if (item.kind === 'quran') return <QuranAyahCard {...item} />;
  const rec = TEXTS[item.id];
  return rec ? <RecitationCard rec={rec} standalone /> : null;
}

/** Shows one ayah exactly as stored from QuranEnc (shared with the Quran tab and its offline cache). */
function QuranAyahCard({ surah, ayah, title, when, about, source }: Extract<DuaItem, { kind: 'quran' }>) {
  const [text, setText] = useState<{ ar: string; th: string } | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadSurah(surah).then(
      (ayat) => {
        const a = ayat.find((x) => x[0] === ayah);
        if (!cancelled && a) setText({ ar: a[1], th: a[2] });
      },
      () => !cancelled && setError(true),
    );
    return () => {
      cancelled = true;
    };
  }, [surah, ayah]);

  return (
    <div className="card recitation">
      <div className="rec-head">
        <strong>{title}</strong>
        <span className="badge">อัลกุรอาน</span>
      </div>
      {when && <p className="when-line">🕒 {when}</p>}
      {about && <p className="about">{about}</p>}
      {error && <p className="error">ยังไม่ได้เก็บไว้อ่านออฟไลน์ ต้องต่ออินเทอร์เน็ตก่อน</p>}
      {!text && !error && <p className="muted small">กำลังโหลด…</p>}
      {text && (
        <>
          <p className="ar quran" lang="ar" dir="rtl">
            {text.ar} <span className="ayah-end">{'۝' + arabicNumber(ayah)}</span>
          </p>
          <p className="ayah-th">{text.th}</p>
          <p className="source-line">
            ข้อความและคำแปลจาก QuranEnc.com ({QURAN_META.title} v{QURAN_META.version})
          </p>
        </>
      )}
      {source && <p className="source-line">ที่มาของความประเสริฐ: {source}</p>}
    </div>
  );
}

const ROUNDS = [
  { ar: 'سُبْحَانَ اللهِ', th: 'ซุบหานัลลอฮ์', target: 33 },
  { ar: 'اَلْحَمْدُ لِلّٰهِ', th: 'อัลหัมดุลิลลาฮ์', target: 33 },
  { ar: 'اَللهُ أَكْبَرُ', th: 'อัลลอฮุอักบัร', target: 33 },
  { ar: 'لَا إِلٰهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيْكَ لَهُ…', th: 'ลาอิลาฮะ อิลลัลลอฮุ วะห์ดะฮู… (ครบ 100)', target: 1 },
];

/** Tap anywhere on the big button to count; moves to the next phrase after 33. */
function TasbihCounter() {
  // One state object updated functionally, so fast taps are never lost.
  const [{ round, count }, setProgress] = useState({ round: 0, count: 0 });
  const done = round >= ROUNDS.length;
  const r = ROUNDS[Math.min(round, ROUNDS.length - 1)];
  const total = ROUNDS.slice(0, round).reduce((t, x) => t + x.target, 0) + (done ? 0 : count);

  // A short buzz each time a phrase is finished (Android; iPhone ignores it).
  useEffect(() => {
    if (round > 0) navigator.vibrate?.(60);
  }, [round]);

  const tap = () =>
    setProgress((p) => {
      if (p.round >= ROUNDS.length) return p;
      const next = p.count + 1;
      return next >= ROUNDS[p.round].target ? { round: p.round + 1, count: 0 } : { round: p.round, count: next };
    });
  const setRound = (n: number) => setProgress({ round: n, count: 0 });
  const setCount = (n: number) => setProgress((p) => ({ ...p, count: n }));

  return (
    <div className="card tasbih">
      <div className="rec-head">
        <strong>ที่นับตัสบีหฺ</strong>
        <span className="badge">{total} / 100</span>
      </div>
      <button className={done ? 'tasbih-btn done' : 'tasbih-btn'} onClick={tap} aria-live="polite">
        {done ? (
          <span className="tasbih-done">ครบ 100 แล้ว ✓</span>
        ) : (
          <>
            <span className="ar tasbih-ar" lang="ar" dir="rtl">
              {r.ar}
            </span>
            <span className="tasbih-th">{r.th}</span>
            <span className="tasbih-count">
              {count}
              <small> / {r.target}</small>
            </span>
            <span className="muted small">แตะเพื่อนับ</span>
          </>
        )}
      </button>
      <div className="tasbih-steps" aria-hidden>
        {ROUNDS.map((x, i) => (
          <span key={x.th} className={i < round ? 'on' : i === round ? 'now' : ''} />
        ))}
      </div>
      <button
        className="link"
        onClick={() => {
          setRound(0);
          setCount(0);
        }}
      >
        เริ่มนับใหม่
      </button>
    </div>
  );
}
