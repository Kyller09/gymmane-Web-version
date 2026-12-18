import React from 'react';
import {
  Award,
  BarChart3,
  Calculator,
  Dumbbell,
  Home,
  ListChecks,
  MapPin,
  NotebookPen,
  Play,
  Ruler,
  Settings,
  Utensils,
} from 'lucide-react';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ExercisesScreen } from './screens/ExercisesScreen';
import { HomeScreen } from './screens/HomeScreen';
import { NutritionScreen } from './screens/NutritionScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { ProgressScreen } from './screens/ProgressScreen';
import { RoutinesScreen } from './screens/RoutinesScreen';
import {
  AwardsScreen,
  MeasuresScreen,
  NotesScreen,
  PlacesScreen,
  SettingsScreen,
} from './screens/SecondaryScreens';
import { SessionScreen } from './screens/SessionScreen';
import { ToolsScreen } from './screens/ToolsScreen';
import { TrainScreen } from './screens/TrainScreen';
import { GymProvider, useGym } from './state/GymContext';
import type { NavTab } from './types/gym';
import { UI } from './utils/i18n';

const AppShell: React.FC = () => {
  const { state, tab, setTab } = useGym();
  const lang = state.settings.lang;
  const t = UI[lang];

  if (!state.settings.onboarded) {
    return (
      <>
        <OnboardingScreen />
        <OfflineIndicator lang={lang} />
      </>
    );
  }

  const primaryNav: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: t.navHome, icon: <Home className="w-5 h-5" /> },
    { id: 'progress', label: t.navProgress, icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'exercises', label: t.navExercises, icon: <Dumbbell className="w-5 h-5" /> },
    { id: 'routines', label: t.navRoutines, icon: <ListChecks className="w-5 h-5" /> },
  ];

  const secondaryNav: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'nutrition', label: t.navNutrition, icon: <Utensils className="w-4 h-4" /> },
    { id: 'tools', label: t.navTools, icon: <Calculator className="w-4 h-4" /> },
    { id: 'notes', label: t.navNotes, icon: <NotebookPen className="w-4 h-4" /> },
    { id: 'measures', label: t.navMeasures, icon: <Ruler className="w-4 h-4" /> },
    { id: 'places', label: t.navPlaces, icon: <MapPin className="w-4 h-4" /> },
    { id: 'awards', label: t.navAwards, icon: <Award className="w-4 h-4" /> },
  ];

  const renderScreen = () => {
    switch (tab) {
      case 'home':
        return <HomeScreen />;
      case 'train':
        return <TrainScreen />;
      case 'session':
        return <SessionScreen />;
      case 'progress':
        return <ProgressScreen />;
      case 'exercises':
        return <ExercisesScreen />;
      case 'routines':
        return <RoutinesScreen />;
      case 'nutrition':
        return <NutritionScreen />;
      case 'tools':
        return <ToolsScreen />;
      case 'notes':
        return <NotesScreen />;
      case 'places':
        return <PlacesScreen />;
      case 'measures':
        return <MeasuresScreen />;
      case 'awards':
        return <AwardsScreen />;
      case 'settings':
        return <SettingsScreen />;
    }
  };

  return (
    <div className="min-h-dvh bg-[var(--gm-bg)] text-[var(--gm-text)] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-dvh p-4">
        <div className="flex-1 rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-4 flex flex-col justify-between">
          <div className="space-y-5">
            <div className="flex items-center gap-3 px-2">
              <img
                src={`${import.meta.env.BASE_URL}icons/Icon-192.png`}
                alt="GymMane"
                className="w-9 h-9 rounded-xl object-cover"
              />
              <span className="text-lg font-extrabold tracking-tight">GymMane</span>
            </div>

            <button
              type="button"
              onClick={() => setTab(state.activeSession ? 'session' : 'train')}
              className="w-full min-h-[46px] rounded-2xl bg-[var(--gm-ember)] text-[var(--gm-on-ember)] font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.98]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{state.activeSession ? t.keepTraining : t.startWorkout}</span>
            </button>

            <nav aria-label="Primary navigation" className="space-y-1">
              {primaryNav.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`w-full min-h-[42px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--gm-bg-raised2)] text-[var(--gm-text)]'
                        : 'text-[var(--gm-text-secondary)] hover:text-[var(--gm-text)]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="pt-2 border-t border-[var(--gm-border)] space-y-1">
              {secondaryNav.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`w-full min-h-[38px] px-3.5 rounded-xl flex items-center gap-3 text-xs font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--gm-bg-raised2)] text-[var(--gm-text)]'
                        : 'text-[var(--gm-text-secondary)] hover:text-[var(--gm-text)]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-[var(--gm-border)]">
            <PWAInstallButton lang={lang} compact />
            <button
              type="button"
              onClick={() => setTab('settings')}
              className={`w-full min-h-[40px] px-3.5 rounded-xl flex items-center gap-3 text-xs font-bold cursor-pointer ${
                tab === 'settings'
                  ? 'bg-[var(--gm-bg-raised2)] text-[var(--gm-text)]'
                  : 'text-[var(--gm-text-secondary)] hover:text-[var(--gm-text)]'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>{t.navSettings}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Header */}
      <header className="lg:hidden sticky top-0 z-30 h-14 px-4 flex items-center justify-between bg-[var(--gm-nav-bg)] backdrop-blur-md border-b border-[var(--gm-border)]">
        <button
          type="button"
          onClick={() => setTab('home')}
          className="flex items-center gap-2.5 cursor-pointer"
        >
          <img
            src={`${import.meta.env.BASE_URL}icons/Icon-192.png`}
            alt="GymMane"
            className="w-7 h-7 rounded-lg object-cover"
          />
          <span className="text-base font-extrabold tracking-tight">GymMane</span>
        </button>

        <div className="flex items-center gap-2">
          <PWAInstallButton lang={lang} compact />
          <button
            type="button"
            aria-label={t.navSettings}
            onClick={() => setTab('settings')}
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[var(--gm-text)] cursor-pointer"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 max-w-6xl w-full mx-auto">
        {renderScreen()}
      </main>

      {/* Mobile Parked Session Pill */}
      {state.activeSession && tab !== 'session' && (
        <div className="lg:hidden fixed bottom-18 left-4 right-4 z-30">
          <button
            type="button"
            onClick={() => setTab('session')}
            className="w-full min-h-[46px] px-4 rounded-2xl bg-[var(--gm-accent)] text-[#0A0A0A] font-extrabold text-xs flex items-center justify-between shadow-lg cursor-pointer"
          >
            <span className="truncate">{state.activeSession.name}</span>
            <span className="flex items-center gap-1 shrink-0">
              <Play className="w-3.5 h-3.5 fill-current" />
              {t.keepTraining}
            </span>
          </button>
        </div>
      )}

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[var(--gm-nav-bg)] backdrop-blur-md border-t border-[var(--gm-border)] grid grid-cols-5 items-center px-2"
      >
        {(
          [
            { id: 'home', label: t.navHome, icon: <Home className="w-5 h-5" /> },
            { id: 'progress', label: t.navProgress, icon: <BarChart3 className="w-5 h-5" /> },
            {
              id: state.activeSession ? 'session' : 'train',
              label: t.navTrain,
              icon: <Play className="w-5 h-5 fill-current" />,
              cta: true,
            },
            { id: 'exercises', label: t.navExercises, icon: <Dumbbell className="w-5 h-5" /> },
            { id: 'routines', label: t.navRoutines, icon: <ListChecks className="w-5 h-5" /> },
          ] as { id: NavTab; label: string; icon: React.ReactNode; cta?: boolean }[]
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl cursor-pointer ${
                item.cta
                  ? 'bg-[var(--gm-ember)] text-[var(--gm-on-ember)] mx-1'
                  : active
                  ? 'text-[var(--gm-accent)]'
                  : 'text-[var(--gm-text-secondary)]'
              }`}
            >
              {item.icon}
              <span className="text-[10px] font-bold leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      <OfflineIndicator lang={lang} />
    </div>
  );
};

export default function App() {
  return (
    <GymProvider>
      <AppShell />
    </GymProvider>
  );
}
