import { Suspense, lazy, useState } from 'react';
import { useLocation } from './lib/location';
import { normalizeSettings } from './lib/prayer';
import { DEFAULT_RULES, type HijriRules, type Shift } from './lib/hijri';
import { useStoredState } from './lib/storage';
import { DUA_SECTION_KEYS, type DuaSectionKey } from './content/duas';
import { PrayerTimesView } from './components/PrayerTimesView';
import { QiblaView } from './components/QiblaView';
import { LearnView } from './components/LearnView';
import { HijriCalendarView } from './components/HijriCalendarView';
import { TabIcon } from './components/icons';
import { requestCompassPermission } from './lib/compass-permission';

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
const normalizeRules = (raw: unknown): HijriRules => {
  const r = (raw ?? {}) as Partial<HijriRules>;
  const shifts: Record<string, Shift> = {};
  if (r.shifts && typeof r.shifts === 'object')
    for (const [k, v] of Object.entries(r.shifts)) if (/^\d+-\d+$/.test(k) && (v === 0 || v === 1)) shifts[k] = v;
  return { thai: r.thai !== false, shifts, fallback: r.fallback === 1 ? 1 : DEFAULT_RULES.fallback };
};
const normalizeDuaSection = (raw: unknown): DuaSectionKey =>
  DUA_SECTION_KEYS.includes(raw as DuaSectionKey) ? (raw as DuaSectionKey) : 'adhan';

const Loading = () => <p className="muted center">กำลังโหลด…</p>;

export default function App() {
  const [tab, setTab] = useStoredState<Tab>('salah.tab', normalizeTab);
  // Not remembered: the app opens on prayer times, so reaching the compass always takes a tap,
  // and that tap is what iPhone needs to allow the compass sensor.
  const [timesView, setTimesView] = useState<TimesView>('times');
  const [duaSection, setDuaSection] = useStoredState<DuaSectionKey>('salah.duaSection', normalizeDuaSection);
  const [settings, setSettings] = useStoredState('salah.settings', normalizeSettings);
  const [hijriRules, setHijriRules] = useStoredState('salah.hijriRules', normalizeRules);
  const location = useLocation();

  const go = (t: Tab) => {
    if (t === 'times' && timesView === 'qibla') void requestCompassPermission();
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
                    // Ask inside this tap (iPhone requires it), so the compass starts by itself.
                    if (key === 'qibla') void requestCompassPermission();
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
                hijriRules={hijriRules}
                onOpenDua={openDua}
              />
            ) : (
              <QiblaView location={location} />
            )}
          </>
        )}
        {tab === 'calendar' && <HijriCalendarView rules={hijriRules} onRules={setHijriRules} place={location.place} />}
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
