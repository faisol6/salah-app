import { useLocation } from './lib/location';
import { normalizeSettings } from './lib/prayer';
import { useStoredState } from './lib/storage';
import { PrayerTimesView } from './components/PrayerTimesView';
import { QiblaView } from './components/QiblaView';
import { LearnView } from './components/LearnView';
import { TabIcon } from './components/icons';

type Tab = 'times' | 'qibla' | 'learn';
const TABS: { key: Tab; label: string }[] = [
  { key: 'times', label: 'เวลาละหมาด' },
  { key: 'qibla', label: 'กิบลัต' },
  { key: 'learn', label: 'สอนละหมาด' },
];

const normalizeTab = (raw: unknown): Tab => (TABS.some((t) => t.key === raw) ? (raw as Tab) : 'times');

export default function App() {
  const [tab, setTab] = useStoredState<Tab>('salah.tab', normalizeTab);
  const [settings, setSettings] = useStoredState('salah.settings', normalizeSettings);
  const location = useLocation();

  return (
    <div className="app">
      <main className="content">
        {tab === 'times' && <PrayerTimesView location={location} settings={settings} onSettings={setSettings} />}
        {tab === 'qibla' && <QiblaView location={location} />}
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
