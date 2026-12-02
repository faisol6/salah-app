import { Suspense, lazy } from 'react';
import { useLocation } from './lib/location';
import { normalizeSettings } from './lib/prayer';
import { useStoredState } from './lib/storage';
import type { DuaSectionKey } from './content/duas';
import { PrayerTimesView } from './components/PrayerTimesView';
import { QiblaView } from './components/QiblaView';
import { LearnView } from './components/LearnView';
import { HijriCalendarView } from './components/HijriCalendarView';
import { TabIcon } from './components/icons';

// Heavier screens (and their Quran font) only load when opened.
const QuranView = lazy(() => import('./components/QuranView'));
const DuaView = lazy(() => import('./components/DuaView'));

type Tab = 'times' | 'calendar' | 'quran' | 'dua' | 'learn';
const TABS: { key: Tab; label: string }[] = [
  { key: 'times', label: 'เวลาละหมาด' },
  { key: 'calendar', label: 'ปฏิทิน' },
  { key: 'quran', label: 'อัลกุรอาน' },
  { key: 'dua', label: 'ดุอาอ์' },
  { key: 'learn', label: 'สอนละหมาด' },
];

type TimesView = 'times' | 'qibla';

// The old separate Qibla tab now lives inside the prayer-times tab.
const normalizeTab = (raw: unknown): Tab =>
  raw === 'qibla' ? 'times' : TABS.some((t) => t.key === raw) ? (raw as Tab) : 'times';
const normalizeTimesView = (raw: unknown): TimesView => (raw === 'qibla' ? 'qibla' : 'times');
const normalizeOffset = (raw: unknown): number => (raw === 1 || raw === -1 ? raw : 0);
const normalizeDuaSection = (raw: unknown): DuaSectionKey =>
  raw === 'after' || raw === 'salawat' ? raw : 'adhan';

const Loading = () => <p className="muted center">กำลังโหลด…</p>;

export default function App() {
  const [tab, setTab] = useStoredState<Tab>('salah.tab', normalizeTab);
  const [timesView, setTimesView] = useStoredState<TimesView>('salah.timesView', normalizeTimesView);
  const [duaSection, setDuaSection] = useStoredState<DuaSectionKey>('salah.duaSection', normalizeDuaSection);
  const [settings, setSettings] = useStoredState('salah.settings', normalizeSettings);
  const [hijriOffset, setHijriOffset] = useStoredState('salah.hijriOffset', normalizeOffset);
  const location = useLocation();

  const go = (t: Tab) => {
    setTab(t);
    window.scrollTo({ top: 0 });
  };
  const openDua = (section: DuaSectionKey) => {
    setDuaSection(section);
    go('dua');
  };

  return (
    <div className="app">
      <main className="content">
        {tab === 'times' && (
          <>
            <div className="segmented view-switch" role="tablist" aria-label="เวลาละหมาดหรือทิศกิบลัต">
              {(
                [
                  ['times', 'เวลาละหมาด'],
                  ['qibla', 'ทิศกิบลัต'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  role="tab"
                  aria-selected={timesView === key}
                  className={timesView === key ? 'on' : ''}
                  onClick={() => {
                    setTimesView(key);
                    window.scrollTo({ top: 0 });
                  }}
                >
                  <TabIcon name={key} />
                  {label}
                </button>
              ))}
            </div>
            {timesView === 'times' ? (
              <PrayerTimesView
                location={location}
                settings={settings}
                onSettings={setSettings}
                hijriOffset={hijriOffset}
                onOpenDua={openDua}
              />
            ) : (
              <QiblaView location={location} />
            )}
          </>
        )}
        {tab === 'calendar' && <HijriCalendarView offset={hijriOffset} onOffset={setHijriOffset} />}
        {tab === 'quran' && (
          <Suspense fallback={<Loading />}>
            <QuranView />
          </Suspense>
        )}
        {tab === 'dua' && (
          <Suspense fallback={<Loading />}>
            <DuaView section={duaSection} onSection={setDuaSection} />
          </Suspense>
        )}
        {tab === 'learn' && <LearnView onOpenDua={openDua} />}
      </main>
      <nav className="tabbar" aria-label="เมนูหลัก">
        {TABS.map((t) => (
          <button
            key={t.key}
            className={tab === t.key ? 'tab active' : 'tab'}
            aria-current={tab === t.key ? 'page' : undefined}
            onClick={() => go(t.key)}
          >
            <TabIcon name={t.key} />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
