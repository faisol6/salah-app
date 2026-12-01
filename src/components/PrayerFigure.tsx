import { useEffect, useRef, useState } from 'react';
import type { Posture } from '../content/guide';

/**
 * A faceless side-view figure on a prayer mat, facing the qibla (left).
 * Each posture is a set of joint angles; switching posture animates between them,
 * so the learner sees the movement (e.g. rising from sujud to sitting).
 *
 * Angles are absolute degrees: 0 = straight up, 90 = forward (left), 180 = down, 270 = backward.
 */
interface Pose {
  hipX: number;
  hipY: number;
  torso: number;
  head: number;
  upperArm: number;
  forearm: number;
  thigh: number;
  shin: number;
  foot: number;
  /** Small arrow showing the head turning for salam (0 = hidden, 1 = shown). */
  turn: number;
}

const L = { torso: 30, neck: 4, head: 9, upperArm: 17, forearm: 16, thigh: 25, shin: 24, foot: 9 };

const POSES: Record<Posture, Pose> = {
  stand: { hipX: 66, hipY: 62, torso: 0, head: 4, upperArm: 192, forearm: 62, thigh: 180, shin: 180, foot: 90, turn: 0 },
  takbir: { hipX: 66, hipY: 62, torso: 0, head: 4, upperArm: 228, forearm: 2, thigh: 180, shin: 180, foot: 90, turn: 0 },
  itidal: { hipX: 66, hipY: 62, torso: 0, head: 0, upperArm: 182, forearm: 178, thigh: 180, shin: 180, foot: 90, turn: 0 },
  qunut: { hipX: 66, hipY: 62, torso: 0, head: 8, upperArm: 168, forearm: 82, thigh: 180, shin: 180, foot: 90, turn: 0 },
  ruku: { hipX: 70, hipY: 62, torso: 90, head: 92, upperArm: 196, forearm: 196, thigh: 180, shin: 180, foot: 90, turn: 0 },
  sujud: { hipX: 82, hipY: 84, torso: 116, head: 140, upperArm: 150, forearm: 95, thigh: 180, shin: 270, foot: 200, turn: 0 },
  sit: { hipX: 70, hipY: 92, torso: 2, head: 6, upperArm: 176, forearm: 120, thigh: 100, shin: 262, foot: 160, turn: 0 },
  salam: { hipX: 70, hipY: 95, torso: 2, head: 6, upperArm: 176, forearm: 120, thigh: 98, shin: 262, foot: 160, turn: 1 },
};

const KEYS = Object.keys(POSES.stand) as (keyof Pose)[];

function dir(deg: number): [number, number] {
  const r = (deg * Math.PI) / 180;
  return [-Math.sin(r), -Math.cos(r)];
}
function step(from: [number, number], deg: number, len: number): [number, number] {
  const [dx, dy] = dir(deg);
  return [from[0] + dx * len, from[1] + dy * len];
}

function skeleton(p: Pose) {
  const hip: [number, number] = [p.hipX, p.hipY];
  const shoulder = step(hip, p.torso, L.torso);
  const neck = step(shoulder, p.torso, L.neck);
  const head = step(neck, p.head, L.head);
  const elbow = step(shoulder, p.upperArm, L.upperArm);
  const hand = step(elbow, p.forearm, L.forearm);
  const knee = step(hip, p.thigh, L.thigh);
  const ankle = step(knee, p.shin, L.shin);
  const toe = step(ankle, p.foot, L.foot);
  return { hip, shoulder, neck, head, elbow, hand, knee, ankle, toe };
}

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

function useAnimatedPose(target: Pose, durationMs = 750): Pose {
  const [pose, setPose] = useState(target);
  const current = useRef(target);

  useEffect(() => {
    const from = current.current;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      current.current = target;
      setPose(target);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = easeInOut(Math.min(1, (now - start) / durationMs));
      const next = {} as Pose;
      for (const k of KEYS) next[k] = from[k] + (target[k] - from[k]) * t;
      current.current = next;
      setPose(next);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, durationMs]);

  return pose;
}

const line = (a: [number, number], b: [number, number]) => `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
const poly = (...pts: [number, number][]) =>
  pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');

export function PrayerFigure({ posture }: { posture: Posture }) {
  const pose = useAnimatedPose(POSES[posture]);
  const s = skeleton(pose);
  // Far-side limbs: same pose, shifted slightly back, drawn behind in a darker tone.
  const off = 3.5;
  const far = (p: [number, number]): [number, number] => [p[0] + off, p[1] - 1];

  return (
    <svg className="figure" viewBox="0 0 140 124" role="img" aria-label="ภาพท่าละหมาด">
      {/* prayer mat with a mihrab arch at the qibla end */}
      <g className="mat">
        <rect x="8" y="112" width="124" height="7" rx="2" />
        <path d="M12 112v-3a5 5 0 0 1 10 0v3" className="mat-arch" />
        <path d="M30 115.5h96" className="mat-line" />
      </g>
      <text x="14" y="10" className="qibla-hint">
        ← กิบลัต
      </text>

      {/* far side */}
      <g className="limb far">
        <path d={poly(far(s.hip), far(s.knee), far(s.ankle), far(s.toe))} strokeWidth="10" />
        <path d={poly(far(s.shoulder), far(s.elbow), far(s.hand))} strokeWidth="7" />
      </g>

      {/* outline pass so the white robe stands out on light backgrounds */}
      <g className="limb outline">
        <path d={poly(s.hip, s.knee, s.ankle, s.toe)} strokeWidth="13" />
        <path d={line(s.shoulder, s.hip)} strokeWidth="19" />
        <path d={poly(s.hip, [(s.hip[0] + s.knee[0]) / 2, (s.hip[1] + s.knee[1]) / 2])} strokeWidth="17" />
        <path d={poly(s.shoulder, s.elbow, s.hand)} strokeWidth="9.5" />
        <circle cx={s.head[0]} cy={s.head[1]} r="9" className="outline-fill" />
      </g>

      {/* body: robe from shoulder to hip, flaring over the thigh */}
      <g className="limb near">
        <path d={poly(s.hip, s.knee, s.ankle, s.toe)} strokeWidth="11" />
        <path d={line(s.shoulder, s.hip)} strokeWidth="17" className="robe" />
        <path d={poly(s.hip, [(s.hip[0] + s.knee[0]) / 2, (s.hip[1] + s.knee[1]) / 2])} strokeWidth="15" className="robe" />
        <path d={poly(s.shoulder, s.elbow, s.hand)} strokeWidth="7.5" className="sleeve" />
      </g>
      <circle cx={s.hand[0]} cy={s.hand[1]} r="3.3" className="skin" />

      {/* head with a kopiah (prayer cap), no face */}
      <g transform={`translate(${s.head[0].toFixed(1)} ${s.head[1].toFixed(1)}) rotate(${(-pose.head).toFixed(1)})`}>
        <circle r="8" className="skin" />
        <path d="M-8 -1.5a8 8 0 0 1 16 0z" className="cap" />
      </g>

      {pose.turn > 0.01 && (
        <g opacity={pose.turn} className="turn">
          <path d={`M${s.head[0] + 12} ${s.head[1] - 6}a12 12 0 0 1 0 12`} />
          <path d={`M${s.head[0] + 9} ${s.head[1] + 4}l3 2 1-4`} />
        </g>
      )}
    </svg>
  );
}
