import { useState } from 'react';
import { OTHER_TEXTS, TOPICS, type Block, type Diagram, type TopicId } from '../content/others';
import { RECITATIONS } from '../content/recitations';
import { DUAS } from '../content/duas';
import { QASR_MIN_KM, QASR_STRICT_KM, qasrDistance, qasrStay, stayFullDays } from '../lib/travel';
import { RecitationCard } from './RecitationCard';

const TEXTS = { ...RECITATIONS, ...DUAS, ...OTHER_TEXTS };
const POSES = `${import.meta.env.BASE_URL}poses/`;

/** "Other prayers": a list of topics; tapping one opens it. */
export function OthersView() {
  const [open, setOpen] = useState<TopicId | null>(null);
  const topic = TOPICS.find((t) => t.id === open);

  if (topic) {
    return (
      <>
        <button
          className="btn back-btn"
          onClick={() => {
            setOpen(null);
            window.scrollTo({ top: 0 });
          }}
        >
          ‹ ละหมาดอื่น ๆ
        </button>
        <h2 className="topic-title">{topic.title}</h2>
        {topic.blocks.map((b, i) => (
          <BlockView key={i} block={b} />
        ))}
      </>
    );
  }

  return (
    <>
      <p className="note">
        เนื้อหาตามแนวทางมัซฮับชาฟิอี มัซฮับอื่นมีรายละเอียดต่างกัน ควรตรวจสอบกับอุสตาซหรือผู้รู้ในชุมชน
      </p>
      <ul className="topic-list">
        {TOPICS.map((t) => (
          <li key={t.id}>
            <button
              className="card topic-item"
              onClick={() => {
                setOpen(t.id);
                window.scrollTo({ top: 0 });
              }}
            >
              <TopicIcon id={t.id} />
              <span className="topic-text">
                <b>{t.title}</b>
                <span className="muted small">{t.summary}</span>
              </span>
              <span className="go">›</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function BlockView({ block }: { block: Block }) {
  switch (block.kind) {
    case 'p':
      return <p className="topic-p">{block.text}</p>;
    case 'warn':
      return <p className="note">⚠ {block.text}</p>;
    case 'list': {
      const Tag = block.ordered ? 'ol' : 'ul';
      return (
        <section className="card">
          <h3>{block.title}</h3>
          <Tag className="bullets">
            {block.items.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </Tag>
        </section>
      );
    }
    case 'steps':
      return (
        <section className="card">
          <h3>{block.title}</h3>
          <ol className="mini-steps">
            {block.items.map((s, i) => (
              <li key={s.t}>
                <span className="num">{i + 1}</span>
                <span>
                  <b>{s.t}</b>
                  <span className="muted small">{s.d}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      );
    case 'table':
      return (
        <section className="card">
          <h3>{block.title}</h3>
          <table className="rule-table">
            <thead>
              <tr>
                <th>{block.head[0]}</th>
                <th>{block.head[1]}</th>
              </tr>
            </thead>
            <tbody>
              {block.rows.map(([a, b]) => (
                <tr key={a}>
                  <td>{a}</td>
                  <td>{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      );
    case 'poses':
      return (
        <section className="card">
          <h3>{block.title}</h3>
          <div className="pose-strip">
            {block.items.map((p) => (
              <figure key={p.file + p.label}>
                <img src={`${POSES}${p.file}.webp`} alt={p.label} width={480} height={480} loading="lazy" decoding="async" />
                <figcaption>{p.label}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      );
    case 'texts':
      return (
        <section className="dua-group">
          {block.title && <h2 className="group-title">{block.title}</h2>}
          {block.ids.map((id) => (TEXTS[id] ? <RecitationCard key={id} rec={TEXTS[id]} standalone /> : null))}
        </section>
      );
    case 'diagram':
      return (
        <figure className="card diagram">
          <DiagramView name={block.name} />
          <figcaption className="muted small">{block.caption}</figcaption>
        </figure>
      );
    case 'tool':
      return <QasrTool />;
  }
}

// ---------- the qasr checker ----------

function QasrTool() {
  const [km, setKm] = useState('');
  const [days, setDays] = useState('');
  const kmNum = Number(km);
  const dayNum = Number(days);
  const dist = km.trim() ? qasrDistance(kmNum) : null;
  const stay = days.trim() && dayNum > 0 ? qasrStay(dayNum) : null;

  return (
    <section className="card qasr-tool">
      <h3>เช็กว่าย่อได้ไหม</h3>
      <label className="field">
        <span>ระยะทางเที่ยวเดียว (กม.)</span>
        <input type="number" inputMode="decimal" min={0} value={km} onChange={(e) => setKm(e.target.value)} placeholder="เช่น 120" />
      </label>
      {dist && (
        <p className={`verdict ${dist}`}>
          {dist === 'yes' && `✓ ระยะทางถึงเกณฑ์ (ตั้งแต่ ${QASR_STRICT_KM} กม. ทุกตำราเห็นตรงกัน)`}
          {dist === 'ask' && `≈ ระยะ ${QASR_MIN_KM}–${QASR_STRICT_KM} กม. ตำราแปลงหน่วยต่างกัน ควรถามอุสตาซก่อนตัดสิน`}
          {dist === 'no' && `✗ ต่ำกว่า ${QASR_MIN_KM} กม. ยังไม่ถึงเกณฑ์ที่ตำราใช้`}
        </p>
      )}
      <label className="field">
        <span>จำนวนวันที่จะอยู่ที่ปลายทาง (นับรวมวันถึงและวันออก)</span>
        <input type="number" inputMode="numeric" min={1} value={days} onChange={(e) => setDays(e.target.value)} placeholder="เช่น 3" />
      </label>
      {stay && (
        <p className={`verdict ${stay === 'ok' ? 'yes' : 'no'}`}>
          {stay === 'ok'
            ? `✓ พักเต็ม ${stayFullDays(dayNum)} วัน (ไม่ถึง 4) ย่อได้ตลอดที่อยู่ที่นั่น`
            : `✗ พักเต็ม ${stayFullDays(dayNum)} วัน (ตั้งแต่ 4 วัน) ย่อได้ระหว่างเดินทาง แต่เมื่อถึงที่พักต้องทำครบ`}
        </p>
      )}
      <p className="small muted">ระยะ 81 กม. เป็นเกณฑ์ที่แอปใช้ ตำราบางเล่มคิดเป็น 88–89 กม. ถ้าระยะอยู่ระหว่างนี้ ให้ถามผู้รู้ก่อนย่อ</p>
      <p className="small muted">เงื่อนไขอื่น (เดินทางเพื่อสิ่งที่ไม่ผิด ออกพ้นเขตบ้านเมืองแล้ว ตั้งเจตนาย่อ) ต้องครบด้วย</p>
    </section>
  );
}

// ---------- diagrams ----------

function DiagramView({ name }: { name: Diagram }) {
  if (name === 'qasr') return <QasrDiagram />;
  if (name === 'jamak') return <JamakDiagram />;
  return <LineupDiagram />;
}

/** Rak'ahs of each prayer when travelling: kept squares, and dashed squares for what is shortened. */
function QasrDiagram() {
  const prayers = [
    { name: 'ซุบฮิ', total: 2, kept: 2 },
    { name: 'ซุฮ์ริ', total: 4, kept: 2 },
    { name: 'อัศริ', total: 4, kept: 2 },
    { name: 'มัฆริบ', total: 3, kept: 3 },
    { name: 'อิชาอ์', total: 4, kept: 2 },
  ];
  const col = 64;
  return (
    <svg viewBox="0 0 330 192" className="diagram-svg" role="img" aria-label="ซุฮ์ริ อัศริ อิชาอ์ ย่อจาก 4 เหลือ 2 ร็อกอะฮ์ ซุบฮิและมัฆริบไม่ย่อ">
      {prayers.map((p, i) => {
        const x = 12 + i * col;
        return (
          <g key={p.name}>
            {Array.from({ length: p.total }, (_, k) => {
              const y = 118 - k * 26;
              const kept = k < p.kept;
              return <rect key={k} x={x + 8} y={y} width={38} height={22} rx={5} className={kept ? 'unit kept' : 'unit cut'} />;
            })}
            <text x={x + 27} y={160} textAnchor="middle" className="d-label">
              {p.name}
            </text>
            <text x={x + 27} y={180} textAnchor="middle" className={p.kept < p.total ? 'd-num cut' : 'd-num'}>
              {p.kept < p.total ? `${p.total} → ${p.kept}` : `${p.total}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Two time bands; arrows show which prayer moves in taqdim and in ta'khir. */
function JamakDiagram() {
  return (
    <svg viewBox="0 0 330 190" className="diagram-svg" role="img" aria-label="รวมตักดีม ทำอัศริในเวลาซุฮ์ริ รวมตะอ์คีร ทำซุฮ์ริในเวลาอัศริ">
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" className="d-arrow-head" />
        </marker>
      </defs>
      {[
        { y: 14, title: 'ตักดีม (รวมก่อน)', from: 'อัศริ', fromX: 245, toX: 120 },
        { y: 104, title: 'ตะอ์คีร (รวมหลัง)', from: 'ซุฮ์ริ', fromX: 85, toX: 210 },
      ].map((row) => (
        <g key={row.title}>
          <text x={6} y={row.y + 8} className="d-title">
            {row.title}
          </text>
          <rect x={6} y={row.y + 18} width={154} height={34} rx={8} className="band a" />
          <rect x={170} y={row.y + 18} width={154} height={34} rx={8} className="band b" />
          <text x={83} y={row.y + 40} textAnchor="middle" className="d-label">
            เวลาซุฮ์ริ
          </text>
          <text x={247} y={row.y + 40} textAnchor="middle" className="d-label">
            เวลาอัศริ
          </text>
          <path
            d={`M${row.fromX} ${row.y + 60} Q ${(row.fromX + row.toX) / 2} ${row.y + 82} ${row.toX} ${row.y + 60}`}
            className="d-arrow"
            markerEnd="url(#arrow)"
          />
          <text x={(row.fromX + row.toX) / 2} y={row.y + 84} textAnchor="middle" className="d-small">
            ย้าย{row.from}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** Top view of where people stand: one follower, a row, and men / boys / women rows. */
function LineupDiagram() {
  const person = (x: number, y: number, cls: string, label: string) => (
    <g key={`${x}-${y}`}>
      <circle cx={x} cy={y} r={11} className={`p ${cls}`} />
      <text x={x} y={y + 4} textAnchor="middle" className="p-text">
        {label}
      </text>
    </g>
  );
  return (
    <svg viewBox="0 0 330 220" className="diagram-svg" role="img" aria-label="ผังตำแหน่งยืนในละหมาดญะมาอะฮ์">
      <path d="M165 8 L157 22 L173 22 Z" className="d-arrow-head" />
      <text x={180} y={20} className="d-small">
        กิบลัต
      </text>

      {/* 1 follower */}
      <text x={52} y={48} textAnchor="middle" className="d-title">
        ผู้ตาม 1 คน
      </text>
      {person(44, 76, 'imam', 'อ')}
      {person(66, 88, 'man', 'ช')}

      {/* a row */}
      <text x={165} y={48} textAnchor="middle" className="d-title">
        2 คนขึ้นไป
      </text>
      {person(165, 76, 'imam', 'อ')}
      {[135, 155, 175, 195].map((x) => person(x, 108, 'man', 'ช'))}

      {/* mixed */}
      <text x={278} y={48} textAnchor="middle" className="d-title">
        ชาย เด็ก หญิง
      </text>
      {person(278, 76, 'imam', 'อ')}
      {[258, 278, 298].map((x) => person(x, 108, 'man', 'ช'))}
      {[268, 288].map((x) => person(x, 136, 'boy', 'ด'))}
      {[258, 278, 298].map((x) => person(x, 164, 'woman', 'ญ'))}

      <g className="legend-row">
        {[
          ['imam', 'อ = อิหม่าม'],
          ['man', 'ช = ชาย'],
          ['boy', 'ด = เด็กชาย'],
          ['woman', 'ญ = หญิง'],
        ].map(([cls, label], i) => (
          <g key={cls}>
            <circle cx={16 + i * 80} cy={204} r={6} className={`p ${cls}`} />
            <text x={26 + i * 80} y={208} className="d-small">
              {label}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

function TopicIcon({ id }: { id: TopicId }) {
  const common = {
    width: 26,
    height: 26,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    className: 'topic-icon',
  };
  switch (id) {
    case 'qasr':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="7" height="7" rx="1.5" />
          <rect x="13" y="4" width="7" height="7" rx="1.5" />
          <rect x="4" y="13" width="7" height="7" rx="1.5" strokeDasharray="2 2" />
          <rect x="13" y="13" width="7" height="7" rx="1.5" strokeDasharray="2 2" />
        </svg>
      );
    case 'jamak':
      return (
        <svg {...common}>
          <circle cx="8" cy="12" r="5" />
          <circle cx="16" cy="12" r="5" />
        </svg>
      );
    case 'vehicle':
      return (
        <svg {...common}>
          <path d="M3 13l2-6h14l2 6v5H3z" />
          <circle cx="7.5" cy="18" r="1.5" />
          <circle cx="16.5" cy="18" r="1.5" />
          <path d="M3 13h18" />
        </svg>
      );
    case 'jamaah':
      return (
        <svg {...common}>
          <circle cx="12" cy="5" r="2.2" />
          <circle cx="6" cy="14" r="2.2" />
          <circle cx="12" cy="14" r="2.2" />
          <circle cx="18" cy="14" r="2.2" />
          <path d="M3 20h18" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="7" r="3" />
          <path d="M6 21v-5a6 6 0 0 1 12 0v5" />
          <path d="M12 2v2" />
        </svg>
      );
  }
}
