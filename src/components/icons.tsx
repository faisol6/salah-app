export function TabIcon({ name }: { name: 'times' | 'qibla' | 'calendar' | 'quran' | 'dua' | 'learn' }) {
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
  if (name === 'calendar')
    return (
      <svg {...common}>
        <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
        <path d="M8 3v4M16 3v4M3.5 10h17" />
        <path d="M14.5 13.2a2.6 2.6 0 1 0 0 4.6 2 2 0 1 1 0-4.6z" />
      </svg>
    );
  if (name === 'quran')
    return (
      <svg {...common}>
        <path d="M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z" />
        <path d="M12 6.5V20" />
      </svg>
    );
  if (name === 'dua')
    return (
      <svg {...common}>
        <path d="M7.5 21v-4.8L4.7 10.6a1.3 1.3 0 0 1 2.3-1.3l2.2 3.4V5.4a1.3 1.3 0 0 1 2.6 0V14" />
        <path d="M16.5 21v-4.8l2.8-5.6a1.3 1.3 0 0 0-2.3-1.3l-2.2 3.4V5.4a1.3 1.3 0 0 0-2.6 0" />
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
