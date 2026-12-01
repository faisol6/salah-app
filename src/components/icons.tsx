import type { Posture } from '../content/guide';

export function TabIcon({ name }: { name: 'times' | 'qibla' | 'learn' }) {
  const common = {
    width: 24,
    height: 24,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  if (name === 'times')
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    );
  if (name === 'qibla')
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="9" />
        <path d="M15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5z" />
      </svg>
    );
  return (
    <svg {...common}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
      <path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" />
    </svg>
  );
}

/** Simple line figures showing each prayer position. */
export function PostureFigure({ posture }: { posture: Posture }) {
  const head = (cx: number, cy: number) => <circle cx={cx} cy={cy} r="5" />;
  let body: React.ReactNode;
  switch (posture) {
    case 'takbir':
      body = (
        <>
          {head(32, 11)}
          <path d="M32 16v22M32 38l-5 18M32 38l5 18M32 21l-8 1-1-10M32 21l8 1 1-10" />
        </>
      );
      break;
    case 'ruku':
      body = (
        <>
          {head(13, 30)}
          <path d="M18 31h22M40 31v25M40 31l-2 25M23 31l14 12" />
        </>
      );
      break;
    case 'itidal':
      body = (
        <>
          {head(32, 11)}
          <path d="M32 16v22M32 38l-5 18M32 38l5 18M32 21l-6 15M32 21l6 15" />
        </>
      );
      break;
    case 'qunut':
      body = (
        <>
          {head(32, 11)}
          <path d="M32 16v22M32 38l-5 18M32 38l5 18M32 22l-9 6 1-8M32 22l9 6-1-8" />
        </>
      );
      break;
    case 'sujud':
      body = (
        <>
          {head(11, 52)}
          <path d="M16 48L42 30M42 30l-2 26M40 56h14M20 46l-4 11" />
        </>
      );
      break;
    case 'sit':
    case 'salam':
      body = (
        <>
          {head(posture === 'salam' ? 34 : 32, 17)}
          <path d="M32 22v24M32 46h-14M18 46l2 10h22M32 29l-4 15" />
          {posture === 'salam' && <path d="M42 14l5 3-5 3" />}
        </>
      );
      break;
    default:
      body = (
        <>
          {head(32, 11)}
          <path d="M32 16v22M32 38l-5 18M32 38l5 18M32 21l-6 7 12 0" />
        </>
      );
  }
  return (
    <svg className="posture" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 58h56" strokeWidth="1.5" opacity="0.35" />
      {body}
    </svg>
  );
}
