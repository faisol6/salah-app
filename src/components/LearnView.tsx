import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { CONDITIONS, PRAYER_INFO, WUDU_BREAKERS, WUDU_STEPS, buildSteps, type PrayerInfo } from '../content/guide';
import { NIYYAH, RECITATIONS, SHORT_SURAHS, type Recitation } from '../content/recitations';
import type { SalahKey } from '../lib/prayer';
import { useStoredState } from '../lib/storage';
import { ALL_POSE_FILES, PoseImage } from './PoseImage';

type SurahId = (typeof SHORT_SURAHS)[number];
const normalizeSurah = (raw: unknown): SurahId =>
  SHORT_SURAHS.includes(raw as SurahId) ? (raw as SurahId) : 'ikhlas';

/** One switch for all cards: show the Thai meaning under every line (on by default). */
const MeaningContext = createContext<{ show: boolean; toggle: () => void }>({ show: true, toggle: () => {} });

type Section = 'basics' | 'wudu' | 'practice' | 'texts';
const SECTIONS: { key: Section; label: string }[] = [
  { key: 'basics', label: 'พื้นฐาน' },
  { key: 'wudu', label: 'น้ำละหมาด' },
  { key: 'practice', label: 'ฝึกทีละขั้น' },
  { key: 'texts', label: 'บทอ่าน' },
];

export function LearnView() {
  const [section, setSection] = useState<Section>('basics');
  const [practice, setPractice] = useState<SalahKey>('fajr');
  const [showMeaning, setShowMeaning] = useStoredState('salah.meaning', (v) => v !== false);
  const meaning = useMemo(
    () => ({ show: showMeaning, toggle: () => setShowMeaning((v) => !v) }),
    [showMeaning, setShowMeaning],
  );

  return (
    <MeaningContext.Provider value={meaning}>
      <header className="page-head">
        <h1>สอนละหมาด</h1>
        <p className="muted">ตามแนวทางมัซฮับชาฟิอี</p>
      </header>

      <div className="segmented sections" role="tablist">
        {SECTIONS.map((s) => (
          <button key={s.key} role="tab" aria-selected={section === s.key} className={section === s.key ? 'on' : ''} onClick={() => setSection(s.key)}>
            {s.label}
          </button>
        ))}
      </div>

      {section === 'basics' && (
        <Basics
          onPractice={(k) => {
            setPractice(k);
            setSection('practice');
          }}
        />
      )}
      {section === 'wudu' && <Wudu />}
      {section === 'practice' && <Practice prayerKey={practice} onChange={setPractice} />}
      {section === 'texts' && <Texts />}
    </MeaningContext.Provider>
  );
}

function ReviewNote() {
  return (
    <p className="note">
      เนื้อหานี้เป็นแนวทางเบื้องต้น คำอ่านภาษาไทยเป็นการถอดเสียงโดยประมาณ
      ควรฝึกออกเสียงและตรวจสอบรายละเอียดกับอุสตาซหรือผู้รู้ในชุมชน
    </p>
  );
}

function Basics({ onPractice }: { onPractice: (k: SalahKey) => void }) {
  return (
    <>
      <ReviewNote />
      <section className="card">
        <h3>ละหมาดฟัรฎู 5 เวลา</h3>
        <ul className="prayer-list">
          {PRAYER_INFO.map((p) => (
            <li key={p.key}>
              <button className="prayer-item" onClick={() => onPractice(p.key)}>
                <div className="pi-head">
                  <strong>{p.name}</strong>
                  <span className="ar">{p.ar}</span>
                  <span className="badge">{p.rakaat} ร็อกอะฮ์</span>
                </div>
                <div className="muted small">{p.time}</div>
                <div className="muted small">
                  {p.loudRakaat > 0
                    ? `อ่านออกเสียงใน ${p.loudRakaat} ร็อกอะฮ์แรก`
                    : 'อ่านเบา ๆ ทุกร็อกอะฮ์'}
                  <span className="go">ฝึก ›</span>
                </div>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h3>เงื่อนไขก่อนละหมาด</h3>
        <ul className="bullets">
          {CONDITIONS.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h3>สิ่งที่ทำให้เสียน้ำละหมาด</h3>
        <ul className="bullets">
          {WUDU_BREAKERS.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h3>คำศัพท์ที่ควรรู้</h3>
        <dl className="glossary">
          <dt>ร็อกอะฮ์</dt>
          <dd>หนึ่งรอบของการละหมาด ตั้งแต่ยืน รุกูอ์ จนสุญูดครบสองครั้ง</dd>
          <dt>ฟัรฎู</dt>
          <dd>สิ่งที่จำเป็น ถ้าขาดไปละหมาดใช้ไม่ได้</dd>
          <dt>ซุนนะฮ์</dt>
          <dd>สิ่งที่ส่งเสริมให้ทำ ได้ผลบุญ ถ้าไม่ทำละหมาดยังใช้ได้</dd>
          <dt>ออกเสียง / เบา</dt>
          <dd>ละหมาดที่อ่านออกเสียง อิหม่ามหรือผู้ละหมาดคนเดียวอ่านให้ได้ยิน ส่วนอ่านเบาคือให้ตัวเองได้ยิน</dd>
          <dt>ฏุมะอ์นีนะฮ์</dt>
          <dd>การหยุดนิ่งสักครู่ในแต่ละท่า เป็นฟัรฎู</dd>
        </dl>
      </section>
    </>
  );
}

function Wudu() {
  return (
    <>
      <ReviewNote />
      <ol className="steps">
        {WUDU_STEPS.map((s, i) => (
          <li key={s.title} className="card step">
            <div className="step-head">
              <span className="num">{i + 1}</span>
              <h3>{s.title}</h3>
              <StatusBadge status={s.status} />
            </div>
            <p>{s.body}</p>
            {s.recitations?.map((id) => <RecitationCard key={id} rec={RECITATIONS[id]} />)}
          </li>
        ))}
      </ol>
    </>
  );
}

function Practice({ prayerKey, onChange }: { prayerKey: SalahKey; onChange: (k: SalahKey) => void }) {
  const prayer = PRAYER_INFO.find((p) => p.key === prayerKey)!;
  const steps = useMemo(() => buildSteps(prayer), [prayer]);
  const [index, setIndex] = useState(0);
  const [surah, setSurah] = useStoredState<SurahId>('salah.surah', normalizeSurah);
  const step = steps[Math.min(index, steps.length - 1)];

  // Warm the cache so switching steps never shows a blank frame.
  useEffect(() => {
    for (const src of ALL_POSE_FILES) new Image().src = src;
  }, []);

  const choose = (k: SalahKey) => {
    onChange(k);
    setIndex(0);
  };
  const go = (i: number) => {
    setIndex(Math.max(0, Math.min(steps.length - 1, i)));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <div className="chips">
        {PRAYER_INFO.map((p) => (
          <button key={p.key} className={p.key === prayerKey ? 'chip on' : 'chip'} onClick={() => choose(p.key)}>
            {p.name} · {p.rakaat}
          </button>
        ))}
      </div>

      <section className="card stepper">
        <div className="progress" aria-hidden>
          <div style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
        </div>
        <p className="eyebrow">
          {prayer.name} · ร็อกอะฮ์ที่ {step.rakah} จาก {prayer.rakaat} · ขั้นที่ {index + 1}/{steps.length}
        </p>
        <PoseImage posture={step.posture} />
        <div className="step-title">
          <h2>{step.title}</h2>
          {step.voice && (
            <span className={step.voice === 'jahr' ? 'badge loud' : 'badge'}>
              {step.voice === 'jahr' ? 'อ่านออกเสียง' : 'อ่านเบา ๆ'}
            </span>
          )}
        </div>
        <p>{step.body}</p>
        {step.recitations.map((id) => {
          if (id === 'niyyah') return <RecitationCard key={id} rec={niyyahRecitation(prayer)} />;
          if (id === 'surah')
            return (
              <div key={id}>
                <div className="chips surah-chips" role="radiogroup" aria-label="เลือกซูเราะฮ์">
                  {SHORT_SURAHS.map((sid) => (
                    <button
                      key={sid}
                      role="radio"
                      aria-checked={sid === surah}
                      className={sid === surah ? 'chip on' : 'chip'}
                      onClick={() => setSurah(sid)}
                    >
                      {RECITATIONS[sid].title.replace('ซูเราะฮ์', '')}
                    </button>
                  ))}
                </div>
                <RecitationCard rec={RECITATIONS[surah]} />
              </div>
            );
          return <RecitationCard key={id} rec={RECITATIONS[id]} />;
        })}
        <div className="stepper-nav">
          <button className="btn" onClick={() => go(index - 1)} disabled={index === 0}>
            ‹ ก่อนหน้า
          </button>
          {index < steps.length - 1 ? (
            <button className="btn primary" onClick={() => go(index + 1)}>
              ถัดไป ›
            </button>
          ) : (
            <button className="btn primary" onClick={() => go(0)}>
              เริ่มใหม่
            </button>
          )}
        </div>
      </section>

      <details className="card overview">
        <summary>ดูลำดับทั้งหมด</summary>
        <ol>
          {steps.map((s, i) => (
            <li key={s.id}>
              <button className={i === index ? 'link on' : 'link'} onClick={() => go(i)}>
                <span className="muted small">ร.{s.rakah}</span> {s.title}
              </button>
            </li>
          ))}
        </ol>
      </details>
      <p className="footnote">
        ภาพท่าละหมาดจาก{' '}
        <a href="https://github.com/BernardoDeveloper/salah-imagens" target="_blank" rel="noreferrer">
          salah-imagens
        </a>{' '}
        (CC0) เป็นภาพวาดที่สร้างด้วย AI แล้วผ่านการตรวจทาน
      </p>
    </>
  );
}

function niyyahRecitation(p: PrayerInfo): Recitation {
  return {
    id: `niyyah-${p.key}`,
    title: `เหนียตละหมาด${p.name}`,
    status: 'sunnah',
    note: 'การกล่าวออกมาเป็นซุนนะฮ์ ส่วนเจตนาในใจขณะตักบีรเป็นฟัรฎู',
    lines: [NIYYAH[p.key]],
  };
}

function Texts() {
  const order = [
    'takbir-ihram',
    'takbir',
    'iftitah',
    'taawwudh',
    'fatiha',
    ...SHORT_SURAHS,
    'ruku',
    'itidal',
    'qunut',
    'sujud',
    'between',
    'tashahhud',
    'salawat-short',
    'salawat-ibrahim',
    'salam',
    'wudu-niyyah',
    'wudu-dua',
  ];
  return (
    <>
      <ReviewNote />
      {order.map((id) => (
        <RecitationCard key={id} rec={RECITATIONS[id]} standalone />
      ))}
    </>
  );
}

/** Wraps the first occurrence of `word` in a <mark>; renders plain text when there is none. */
function Highlight({ text, word }: { text: string; word?: string }) {
  const i = word ? text.indexOf(word) : -1;
  if (!word || i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="cue-mark">{word}</mark>
      {text.slice(i + word.length)}
    </>
  );
}

function StatusBadge({ status }: { status: 'fard' | 'sunnah' }) {
  return <span className={status === 'fard' ? 'badge fard' : 'badge'}>{status === 'fard' ? 'ฟัรฎู' : 'ซุนนะฮ์'}</span>;
}

function RecitationCard({ rec, standalone }: { rec: Recitation; standalone?: boolean }) {
  const meaning = useContext(MeaningContext);
  const hasMeaning = rec.lines.some((l) => l.mean);
  return (
    <div className={standalone ? 'card recitation' : 'recitation'}>
      <div className="rec-head">
        <strong>{rec.title}</strong>
        {rec.repeat && <span className="badge">×{rec.repeat}</span>}
        <StatusBadge status={rec.status} />
      </div>
      {rec.about && <p className="about">{rec.about}</p>}
      {rec.note && <p className="muted small">{rec.note}</p>}
      {rec.lines.map((l) => (
        <div key={l.ar} className={l.cue ? 'line has-cue' : 'line'}>
          {l.cue && (
            <p className="cue">
              <span aria-hidden>☝</span> {l.cue.label}
            </p>
          )}
          <p className="ar arabic" lang="ar" dir="rtl">
            <Highlight text={l.ar} word={l.cue?.ar} />
          </p>
          <p className="translit">
            <Highlight text={l.th} word={l.cue?.th} />
          </p>
          {meaning.show && l.mean && <p className="meaning">{l.mean}</p>}
        </div>
      ))}
      {hasMeaning && (
        <button className="link" onClick={meaning.toggle}>
          {meaning.show ? 'ซ่อนคำแปล' : 'แสดงคำแปล'}
        </button>
      )}
    </div>
  );
}
