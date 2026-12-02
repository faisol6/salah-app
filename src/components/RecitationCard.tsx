import { createContext, useContext, useMemo } from 'react';
import type { Recitation } from '../content/recitations';
import { useStoredState } from '../lib/storage';

/** One switch for all cards: show the Thai meaning under every line (on by default, remembered). */
export const MeaningContext = createContext<{ show: boolean; toggle: () => void }>({ show: true, toggle: () => {} });

export function useMeaningToggle() {
  const [show, setShow] = useStoredState('salah.meaning', (v) => v !== false);
  return useMemo(() => ({ show, toggle: () => setShow((v) => !v) }), [show, setShow]);
}

/** Wraps the first occurrence of `word` in a <mark>; renders plain text when there is none. */
export function Highlight({ text, word }: { text: string; word?: string }) {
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

const STATUS_LABEL: Record<Recitation['status'], string> = { fard: 'ฟัรฎู', sunnah: 'ซุนนะฮ์', dua: 'ดุอาอ์', dhikr: 'ซิกร์' };

export function StatusBadge({ status }: { status: Recitation['status'] }) {
  return <span className={status === 'fard' ? 'badge fard' : 'badge'}>{STATUS_LABEL[status]}</span>;
}

export function RecitationCard({ rec, standalone }: { rec: Recitation; standalone?: boolean }) {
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
      {rec.when && <p className="when-line">🕒 {rec.when}</p>}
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
      {rec.caution && <p className="note">{rec.caution}</p>}
      {rec.source && <p className="source-line">ที่มา: {rec.source}</p>}
      {hasMeaning && (
        <button className="link" onClick={meaning.toggle}>
          {meaning.show ? 'ซ่อนคำแปล' : 'แสดงคำแปล'}
        </button>
      )}
    </div>
  );
}
