import { Suspense, lazy } from 'react';
import { useLocation } from './lib/location';
import { normalizeSettings } from './lib/prayer';
import { useStoredState } from './lib/storage';
import { PrayerTimesView } from './components/PrayerTimesView';
import { QiblaView } from './components/QiblaView';
import { LearnView } from './components/LearnView';
import { HijriCalendarView } from './components/HijriCalendarView';
import { TabIcon } from './components/icons';

// The Quran reader (and its font) only loads when the tab is opened.
const QuranView = lazy(() => import('./components/QuranView'));

type Tab = 'times' | 'qibla' | 'calendar' | 'quran' | 'learn';
const TABS: { key: Tab; label: string }[] = [
  { key: 'times', label: 'เวลาละหมาด' },
  { key: 'qibla', label: 'กิบลัต' },
  { key: 'calendar', label: 'ปฏิทิน' },
  { key: 'quran', label: 'อัลกุรอาน' },
  { key: 'learn', label: 'สอนละหมาด' },
];

const normalizeTab = (raw: unknown): Tab => (TABS.some((t) => t.key === raw) ? (raw as Tab) : 'times');
const normalizeOffset = (raw: unknown): number => (raw === 1 || raw === -1 ? raw : 0);

export default function App() {
  const [tab, setTab] = useStoredState<Tab>('salah.tab', normalizeTab);
  const [settings, setSettings] = useStoredState('salah.settings', normalizeSettings);
  const [hijriOffset, setHijriOffset] = useStoredState('salah.hijriOffset', normalizeOffset);
  const location = useLocation();

  return (
    <div className="app">
      <main className="content">
        {tab === 'times' && (
          <PrayerTimesView location={location} settings={settings} onSettings={setSettings} hijriOffset={hijriOffset} />
        )}
        {tab === 'qibla' && <QiblaView location={location} />}
        {tab === 'calendar' && <HijriCalendarView offset={hijriOffset} onOffset={setHijriOffset} />}
        {tab === 'quran' && (
          <Suspense fallback={<p className="muted center">กำลังโหลด…</p>}>
            <QuranView />
          </Suspense>
        )}
        {tab === 'learn' && <LearnView />}
      </main>
      <nav className="tabbar" aria-label="เมนูหลัก">
        {TABS.map((t) => (
          <button
            key={t.key}
            className={tab === t.key ? 'tab active' : 'tab'}
            aria-current={tab === t.key ? 'page' : undefined}
            onClick={() => {
              setTab(t.key);
              window.scrollTo({ top: 0 });
            }}
          >
            <TabIcon name={t.key} />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
