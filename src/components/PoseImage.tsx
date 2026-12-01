import { useEffect, useRef, useState } from 'react';
import type { Posture } from '../content/guide';

// Images: github.com/BernardoDeveloper/salah-imagens (CC0). Figures face the qibla on the right.
const BASE = `${import.meta.env.BASE_URL}poses/`;

const IMAGES: Record<Posture, { files: string[]; alt: string }> = {
  upright: { files: ['itidal'], alt: 'ยืนตรง ปล่อยมือข้างลำตัว' },
  takbir: { files: ['takbir'], alt: 'ยกมือระดับใบหู กล่าวตักบีร' },
  stand: { files: ['qiyam'], alt: 'ยืน วางมือขวาทับมือซ้ายใต้อก' },
  ruku: { files: ['ruku'], alt: 'รุกูอ์ ก้มหลังตรง มือจับเข่า' },
  itidal: { files: ['itidal'], alt: 'อิอ์ติดาล เงยขึ้นยืนตรง' },
  qunut: { files: ['itidal'], alt: 'ยืนตรงในอิอ์ติดาล แล้วยกมือขอดุอาอ์กุนูต' },
  sujud: { files: ['sujud'], alt: 'สุญูด หน้าผาก จมูก ฝ่ามือ เข่า และปลายเท้าแตะพื้น' },
  sit: { files: ['jalsa'], alt: 'นั่งระหว่างสองสุญูด' },
  tashahhud: { files: ['tashahhud'], alt: 'นั่งตะชะฮ์ฮุด ชี้นิ้วชี้ขวา' },
  salam: { files: ['salam_right', 'salam_left'], alt: 'ให้สลาม หันขวาแล้วหันซ้าย' },
};

/** Shows the photo-style illustration for a posture and cross-fades when the posture changes. */
export function PoseImage({ posture }: { posture: Posture }) {
  const [shown, setShown] = useState(posture);
  const [leaving, setLeaving] = useState<Posture | null>(null);
  const prev = useRef(posture);

  useEffect(() => {
    if (prev.current === posture) return;
    setLeaving(prev.current);
    setShown(posture);
    prev.current = posture;
    const t = window.setTimeout(() => setLeaving(null), 450);
    return () => window.clearTimeout(t);
  }, [posture]);

  const render = (p: Posture, className: string) => {
    const img = IMAGES[p];
    return (
      <div className={`pose-frame ${className}`} key={`${p}-${className}`}>
        {img.files.map((f, i) => (
          <figure key={f} className="pose-cell">
            <img src={`${BASE}${f}.webp`} alt={i === 0 ? img.alt : ''} width={480} height={480} decoding="async" />
            {img.files.length > 1 && <figcaption>{i === 0 ? '1. หันขวา' : '2. หันซ้าย'}</figcaption>}
          </figure>
        ))}
      </div>
    );
  };

  return (
    <div className="pose-stage">
      {leaving && leaving !== shown && render(leaving, 'leaving')}
      {render(shown, leaving ? 'entering' : 'current')}
    </div>
  );
}

/** Every image file, so the stepper can preload them and transitions never flash empty. */
export const ALL_POSE_FILES = [...new Set(Object.values(IMAGES).flatMap((i) => i.files))].map((f) => `${BASE}${f}.webp`);
