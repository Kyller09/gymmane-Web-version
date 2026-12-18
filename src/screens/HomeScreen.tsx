import React, { useMemo, useState } from 'react';
import {
  Award,
  Calculator,
  CalendarOff,
  CheckCircle2,
  ChevronRight,
  Dumbbell,
  Flame,
  ListChecks,
  MapPin,
  NotebookPen,
  Play,
  Ruler,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { BodyMap } from '../components/BodyMap';
import { ExerciseArt } from '../components/ExerciseArt';
import { useGym } from '../state/GymContext';
import type { LoggedSession, NavTab } from '../types/gym';
import { DIFFICULTY_LABELS, EQUIPMENT_LABELS, UI, getDateLocale } from '../utils/i18n';
import { getExerciseRenderBlocks } from '../utils/superset';
import {
  calculateWeekStreak,
  evaluateAwards,
  formatDuration,
  formatWeight,
  isoDay,
  muscleHeatFromSessions,
  sessionVolumeKg,
  sessionWorkingSets,
  toDisplayWeight,
  workoutsThisWeek,
} from '../utils/workoutMath';

export const HomeScreen: React.FC = () => {
  const {
    state,
    allExercises,
    getExerciseName,
    setTab,
    startWorkoutFromRoutine,
    toggleDayOff,
    deleteSession,
    updateSettings,
    lastRecap,
    dismissRecap,
  } = useGym();

  const { settings, sessions, routines, weeklyPlan, daysOff, foodLog, waterLog, nutritionGoals } =
    state;
  const lang = settings.lang;
  const t = UI[lang];
  const todayStr = isoDay(new Date());

  const [selectedSession, setSelectedSession] = useState<LoggedSession | null>(null);

  const streak = useMemo(() => calculateWeekStreak(sessions, daysOff), [sessions, daysOff]);
  const weekCount = useMemo(() => workoutsThisWeek(sessions), [sessions]);
  const awardsInfo = useMemo(
    () => evaluateAwards(sessions, routines.length, foodLog.length),
    [sessions, routines.length, foodLog.length]
  );

  // This week's metrics
  const weekMetrics = useMemo(() => {
    const now = new Date();
    const diff = (now.getDay() + 6) % 7;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diff);
    const monMs = monday.getTime();
    let vol = 0;
    let sets = 0;
    let duration = 0;
    for (const s of sessions) {
      if (new Date(s.date).getTime() >= monMs) {
        vol += sessionVolumeKg(s);
        sets += sessionWorkingSets(s);
        duration += s.durationSec;
      }
    }
    return { vol, sets, duration };
  }, [sessions]);

  // 7-day Monday..Sunday strip
  const weekStrip = useMemo(() => {
    const now = new Date();
    const diff = (now.getDay() + 6) % 7;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diff);
    const trainedSet = new Set(sessions.map((s) => isoDay(new Date(s.date))));
    const dayLabelsPt = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
    const dayLabelsEn = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const key = isoDay(d);
      return {
        key,
        label: lang === 'en' ? dayLabelsEn[i] : dayLabelsPt[i],
        num: d.getDate(),
        isToday: key === todayStr,
        trained: trainedSet.has(key),
        isOff: Boolean(daysOff[key]),
      };
    });
  }, [sessions, daysOff, todayStr, lang]);

  // Today's scheduled routine
  const todayWeekday = ((new Date().getDay() + 6) % 7) + 1; // 1=Mon..7=Sun
  const scheduledRoutineId = weeklyPlan[todayWeekday];
  const scheduledRoutine =
    routines.find((r) => r.id === scheduledRoutineId) ?? routines[0] ?? null;

  // Heatmap (12 weeks = 84 days, or 52 weeks = 364 days)
  const heatmapData = useMemo(() => {
    const days = settings.showHeatYear ? 182 : 84;
    const counts = new Map<string, number>();
    for (const s of sessions) {
      const k = isoDay(new Date(s.date));
      counts.set(k, (counts.get(k) ?? 0) + sessionWorkingSets(s));
    }
    const cells: { key: string; level: number; sets: number }[] = [];
    const now = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const k = isoDay(d);
      const sets = counts.get(k) ?? 0;
      const level = sets === 0 ? 0 : sets < 6 ? 1 : sets < 12 ? 2 : sets < 18 ? 3 : 4;
      cells.push({ key: k, level, sets });
    }
    return cells;
  }, [sessions, settings.showHeatYear]);

  // Today's nutrition summary
  const todayNutrition = useMemo(() => {
    const entries = foodLog.filter((f) => f.date === todayStr);
    const kcal = entries.reduce((a, e) => a + e.kcal, 0);
    const protein = entries.reduce((a, e) => a + e.protein, 0);
    const water = waterLog[todayStr] ?? 0;
    return { kcal: Math.round(kcal), protein: Math.round(protein), water };
  }, [foodLog, waterLog, todayStr]);

  // Recommended exercises
  const recommended = useMemo(() => {
    const favs = allExercises.filter((e) => state.favorites.includes(e.id));
    if (favs.length >= 6) return favs.slice(0, 6);
    const pool = [...favs, ...allExercises.filter((e) => e.art && !state.favorites.includes(e.id))];
    return pool.slice(0, 6);
  }, [allExercises, state.favorites]);

  const goalPct = Math.min(100, Math.round((weekCount / Math.max(1, settings.weeklyGoal)) * 100));

  const quickFolders: { id: NavTab; label: string; detail: string; icon: React.ReactNode }[] = [
    {
      id: 'nutrition',
      label: t.navNutrition,
      detail: `${todayNutrition.kcal} / ${nutritionGoals.kcal} kcal`,
      icon: <Utensils className="w-5 h-5 text-[var(--gm-accent)]" />,
    },
    {
      id: 'routines',
      label: t.navRoutines,
      detail: `${routines.length} ${lang === 'pt' ? 'salvas' : 'saved'}`,
      icon: <ListChecks className="w-5 h-5 text-[var(--gm-sage)]" />,
    },
    {
      id: 'tools',
      label: t.navTools,
      detail: lang === 'pt' ? '12 calculadoras' : '12 calculators',
      icon: <Calculator className="w-5 h-5 text-[var(--gm-info)]" />,
    },
    {
      id: 'measures',
      label: t.navMeasures,
      detail:
        state.bodyweight.length > 0
          ? formatWeight(state.bodyweight[state.bodyweight.length - 1].weightKg, settings.units)
          : lang === 'pt'
          ? 'Peso e medidas'
          : 'Body stats',
      icon: <Ruler className="w-5 h-5 text-[var(--gm-brass)]" />,
    },
    {
      id: 'notes',
      label: t.navNotes,
      detail: `${state.notes.length} ${lang === 'pt' ? 'notas' : 'notes'}`,
      icon: <NotebookPen className="w-5 h-5 text-[var(--gm-warn)]" />,
    },
    {
      id: 'places',
      label: t.navPlaces,
      detail:
        state.places.find((p) => p.id === settings.activePlaceId)?.name ??
        (lang === 'pt' ? 'Equipamentos' : 'Equipment'),
      icon: <MapPin className="w-5 h-5 text-[var(--gm-accent)]" />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-[var(--gm-text-secondary)]">
            {t.level} {awardsInfo.level} · {streak} {t.days} {t.streak.toLowerCase()}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-0.5">
            {lang === 'pt' ? `Olá, ${settings.name}` : `Hi, ${settings.name}`}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toggleDayOff(todayStr)}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
              daysOff[todayStr]
                ? 'bg-[var(--gm-sage-soft)] border-[var(--gm-sage)] text-[var(--gm-sage)]'
                : 'bg-[var(--gm-bg-raised)] border-[var(--gm-border)] text-[var(--gm-text-secondary)] hover:text-[var(--gm-text)]'
            }`}
          >
            <CalendarOff className="w-3.5 h-3.5" />
            <span>{daysOff[todayStr] ? t.dayOff : t.markDayOff}</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('awards')}
            className="min-h-[40px] px-3.5 rounded-xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] text-xs font-bold flex items-center gap-1.5 text-[var(--gm-text)] cursor-pointer hover:border-[var(--gm-accent)]"
          >
            <Award className="w-3.5 h-3.5 text-[var(--gm-accent)]" />
            <span className="font-mono-num">
              {awardsInfo.awards.filter((a) => a.unlocked).length}/{awardsInfo.awards.length}
            </span>
          </button>
        </div>
      </div>

      {/* Top Row: Hero Focus + Week Strip & KPIs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Hero Today's Routine / Start Workout */}
        <div className="lg:col-span-5 rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--gm-accent)] uppercase tracking-wider">
                {scheduledRoutine ? t.todaysRoutine : t.todaysFocus}
              </span>
              {streak > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--gm-warn)]">
                  <Flame className="w-3.5 h-3.5" />
                  <span className="font-mono-num">{streak}d</span>
                </span>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold mt-2 leading-snug">
              {scheduledRoutine
                ? scheduledRoutine.name
                : lang === 'pt'
                ? 'Monte seu treino no mapa corporal'
                : 'Tap muscles to build today’s session'}
            </h2>
            {scheduledRoutine && (
              <p className="text-xs text-[var(--gm-text-secondary)] mt-1.5">
                {scheduledRoutine.items
                  .slice(0, 3)
                  .map((i) => {
                    const ex = allExercises.find((e) => e.id === i.exerciseId);
                    return ex ? getExerciseName(ex) : '';
                  })
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {state.activeSession ? (
              <button
                type="button"
                onClick={() => setTab('session')}
                className="flex-1 min-h-[48px] px-4 rounded-2xl bg-[var(--gm-accent)] text-[#0A0A0A] font-extrabold text-sm flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>{t.keepTraining}</span>
              </button>
            ) : (
              <>
                {scheduledRoutine && (
                  <button
                    type="button"
                    onClick={() => startWorkoutFromRoutine(scheduledRoutine)}
                    className="flex-1 min-h-[48px] px-4 rounded-2xl bg-[var(--gm-ember)] text-[var(--gm-on-ember)] font-extrabold text-sm flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-transform active:scale-[0.99]"
                  >
                    <Play className="w-4 h-4 fill-current shrink-0" />
                    <span>{t.startWorkout}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setTab('train')}
                  className={`min-h-[48px] px-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
                    scheduledRoutine
                      ? 'bg-[var(--gm-bg-raised2)] text-[var(--gm-text)] hover:opacity-90'
                      : 'flex-1 bg-[var(--gm-ember)] text-[var(--gm-on-ember)]'
                  }`}
                >
                  <Dumbbell className="w-4 h-4 shrink-0" />
                  <span>{lang === 'pt' ? 'Mapa Corporal' : 'Body Map'}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Week Strip + This Week Stats */}
        <div className="lg:col-span-7 rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6 flex flex-col justify-between gap-5">
          <div className="grid grid-cols-7 gap-2">
            {weekStrip.map((d) => (
              <button
                key={d.key}
                type="button"
                onClick={() => toggleDayOff(d.key)}
                title={d.key}
                className={`min-h-[60px] rounded-2xl flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors border ${
                  d.trained
                    ? 'bg-[var(--gm-accent-soft)] border-[var(--gm-accent)] text-[var(--gm-text)]'
                    : d.isOff
                    ? 'bg-[var(--gm-sage-soft)] border-[var(--gm-sage)] text-[var(--gm-sage)]'
                    : d.isToday
                    ? 'bg-[var(--gm-bg-raised2)] border-[var(--gm-text-secondary)] text-[var(--gm-text)]'
                    : 'bg-[var(--gm-bg)] border-transparent text-[var(--gm-text-secondary)]'
                }`}
              >
                <span className="text-[11px] font-bold">{d.label}</span>
                <span className="font-mono-num text-sm font-extrabold">{d.num}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[var(--gm-border)]">
            <div>
              <div className="text-xs text-[var(--gm-text-secondary)]">{t.goal}</div>
              <div className="font-mono-num text-xl font-extrabold mt-0.5">
                {weekCount}/{settings.weeklyGoal}
              </div>
              <div className="w-full h-1.5 rounded-full bg-[var(--gm-bg-raised2)] mt-1.5 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--gm-accent)]"
                  style={{ width: `${goalPct}%` }}
                />
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--gm-text-secondary)]">{t.volume}</div>
              <div className="font-mono-num text-xl font-extrabold mt-0.5">
                {Math.round(toDisplayWeight(weekMetrics.vol, settings.units)).toLocaleString()}{' '}
                <span className="text-xs font-semibold text-[var(--gm-text-secondary)]">
                  {settings.units}
                </span>
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--gm-text-secondary)]">{t.sets}</div>
              <div className="font-mono-num text-xl font-extrabold mt-0.5">{weekMetrics.sets}</div>
            </div>
            <div>
              <div className="text-xs text-[var(--gm-text-secondary)]">
                {lang === 'pt' ? 'Tempo ativo' : 'Active time'}
              </div>
              <div className="font-mono-num text-xl font-extrabold mt-0.5">
                {Math.round(weekMetrics.duration / 60)}m
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Feature Folders */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {quickFolders.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className="min-h-[82px] rounded-2xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-4 text-left flex flex-col justify-between gap-2 cursor-pointer hover:border-[var(--gm-accent)] transition-colors"
          >
            <div className="flex items-center justify-between">
              {item.icon}
              <ChevronRight className="w-4 h-4 text-[var(--gm-text-tertiary)]" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-[var(--gm-text)]">{item.label}</div>
              <div className="text-xs text-[var(--gm-text-secondary)] truncate">{item.detail}</div>
            </div>
          </button>
        ))}
      </div>

      {/* Activity Heatmap + Recent Workouts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="text-base font-extrabold">{t.activity}</h2>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--gm-bg-raised2)]">
              <button
                type="button"
                onClick={() => updateSettings({ showHeatYear: false })}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                  !settings.showHeatYear
                    ? 'bg-[var(--gm-bg-raised)] text-[var(--gm-text)]'
                    : 'text-[var(--gm-text-secondary)]'
                }`}
              >
                {t.weeksView}
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ showHeatYear: true })}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                  settings.showHeatYear
                    ? 'bg-[var(--gm-bg-raised)] text-[var(--gm-text)]'
                    : 'text-[var(--gm-text-secondary)]'
                }`}
              >
                {t.yearView}
              </button>
            </div>
          </div>

          <div
            className="grid gap-1.5 overflow-x-auto pb-1"
            style={{
              gridTemplateRows: 'repeat(7, minmax(0, 1fr))',
              gridAutoFlow: 'column',
            }}
          >
            {heatmapData.map((cell) => {
              const bg =
                cell.level === 0
                  ? 'var(--gm-heat-empty)'
                  : cell.level === 1
                  ? 'color-mix(in srgb, var(--gm-accent) 30%, var(--gm-heat-empty))'
                  : cell.level === 2
                  ? 'color-mix(in srgb, var(--gm-accent) 55%, var(--gm-heat-empty))'
                  : cell.level === 3
                  ? 'color-mix(in srgb, var(--gm-accent) 80%, var(--gm-heat-empty))'
                  : 'var(--gm-accent)';
              return (
                <div
                  key={cell.key}
                  title={`${cell.key} · ${cell.sets} ${t.sets.toLowerCase()}`}
                  className="w-3.5 h-3.5 rounded-[4px]"
                  style={{ backgroundColor: bg }}
                />
              );
            })}
          </div>
          <div className="flex items-center justify-between text-xs text-[var(--gm-text-secondary)] mt-3">
            <span>
              {sessions.length} {t.workouts.toLowerCase()}
            </span>
            <button
              type="button"
              onClick={() => setTab('progress')}
              className="font-bold text-[var(--gm-accent)] hover:underline cursor-pointer"
            >
              {t.seeAll}
            </button>
          </div>
        </div>

        {/* Recent Workouts */}
        <div className="lg:col-span-5 rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-extrabold">{t.recentWorkouts}</h2>
            <button
              type="button"
              onClick={() => setTab('progress')}
              className="text-xs font-bold text-[var(--gm-accent)] hover:underline cursor-pointer"
            >
              {t.seeAll}
            </button>
          </div>

          {sessions.length === 0 ? (
            <p className="text-sm text-[var(--gm-text-secondary)] py-6 text-center">
              {lang === 'pt'
                ? 'Nenhum treino registrado ainda. Toque em Treinar para começar!'
                : 'No workouts logged yet. Tap Train to log your first session!'}
            </p>
          ) : (
            <div className="space-y-2.5">
              {sessions.slice(0, 4).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedSession(s)}
                  className="w-full min-h-[60px] rounded-2xl bg-[var(--gm-bg-raised2)] px-4 py-3 text-left flex items-center justify-between gap-3 cursor-pointer hover:opacity-90"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate">{s.name}</div>
                    <div className="text-xs text-[var(--gm-text-secondary)] font-mono-num">
                      {new Date(s.date).toLocaleDateString(getDateLocale(lang))} · {formatDuration(s.durationSec)} ·{' '}
                      {sessionWorkingSets(s)} {t.sets.toLowerCase()}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-num text-sm font-extrabold">
                      {formatWeight(sessionVolumeKg(s), settings.units)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recommended Exercises */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-extrabold">{t.recommended}</h2>
          <button
            type="button"
            onClick={() => setTab('exercises')}
            className="text-xs font-bold text-[var(--gm-accent)] hover:underline cursor-pointer"
          >
            {t.seeAll}
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {recommended.map((ex) => (
            <button
              key={ex.id}
              type="button"
              onClick={() => setTab('exercises')}
              className="rounded-2xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-3.5 flex items-center gap-3.5 text-left cursor-pointer hover:border-[var(--gm-accent)] transition-colors"
            >
              <ExerciseArt slug={ex.art} size="sm" animate={false} />
              <div className="min-w-0">
                <div className="text-sm font-bold truncate">{getExerciseName(ex)}</div>
                <div className="text-xs text-[var(--gm-text-secondary)] mt-0.5">
                  {EQUIPMENT_LABELS[lang][ex.equipment] ?? ex.equipment} ·{' '}
                  {DIFFICULTY_LABELS[lang][ex.difficulty] ?? ex.difficulty}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Workout Recap Celebration Modal */}
      {lastRecap && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[var(--gm-sage)]">
                <CheckCircle2 className="w-6 h-6" />
                <h3 className="text-lg font-extrabold text-[var(--gm-text)]">{t.workoutRecap}</h3>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={dismissRecap}
                className="min-w-[40px] min-h-[40px] rounded-full bg-[var(--gm-bg-raised2)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <div className="text-xl font-extrabold">{lastRecap.session.name}</div>
              <p className="text-xs text-[var(--gm-text-secondary)] font-mono-num mt-1">
                {formatDuration(lastRecap.session.durationSec)} ·{' '}
                {sessionWorkingSets(lastRecap.session)} {t.sets.toLowerCase()} ·{' '}
                {formatWeight(sessionVolumeKg(lastRecap.session), settings.units)}
              </p>
            </div>

            <BodyMap
              sex={settings.bodySex}
              lang={lang}
              compact
              heat={muscleHeatFromSessions([lastRecap.session], allExercises, 1)}
            />

            {(() => {
              const supersetBlocks = getExerciseRenderBlocks(lastRecap.session.exercises).filter(
                (b) => b.indices.length >= 2
              );
              if (supersetBlocks.length === 0) return null;
              return (
                <div className="rounded-2xl bg-[var(--gm-bg-raised2)] p-3.5 space-y-2">
                  {supersetBlocks.map((blk, idx) => (
                    <div key={idx} className="text-xs">
                      <span className="font-extrabold uppercase tracking-wider text-[var(--gm-accent)]">
                        {t.superset} {blk.label}
                      </span>
                      <span className="text-[var(--gm-text-secondary)]">
                        {' · '}
                        {blk.indices
                          .map((i) => lastRecap.session.exercises[i]?.name)
                          .filter(Boolean)
                          .join(' + ')}
                      </span>
                    </div>
                  ))}
                </div>
              );
            })()}

            {lastRecap.newPrs.length > 0 && (
              <div className="rounded-2xl bg-[var(--gm-accent-soft)] p-3.5 space-y-1.5">
                <div className="text-xs font-extrabold text-[var(--gm-accent)] uppercase">
                  {t.newPrs}
                </div>
                {lastRecap.newPrs.map((pr, idx) => (
                  <div key={idx} className="text-sm font-bold flex justify-between">
                    <span className="truncate pr-2">{pr.exerciseName}</span>
                    <span className="font-mono-num shrink-0">
                      {formatWeight(pr.valueKg, settings.units)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={dismissRecap}
              className="w-full min-h-[48px] rounded-2xl bg-[var(--gm-ember)] text-[var(--gm-on-ember)] font-extrabold text-sm cursor-pointer"
            >
              {lang === 'pt' ? 'Concluído' : 'Done'}
            </button>
          </div>
        </div>
      )}

      {/* Session Inspector Modal */}
      {selectedSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg max-h-[85dvh] overflow-y-auto rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-extrabold">{selectedSession.name}</h3>
                <p className="text-xs text-[var(--gm-text-secondary)] font-mono-num">
                  {new Date(selectedSession.date).toLocaleString(getDateLocale(lang))} ·{' '}
                  {formatDuration(selectedSession.durationSec)}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setSelectedSession(null)}
                className="min-w-[40px] min-h-[40px] rounded-full bg-[var(--gm-bg-raised2)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {getExerciseRenderBlocks(selectedSession.exercises).map((block, bIdx) => {
                if (block.indices.length >= 2) {
                  return (
                    <div
                      key={`his-grp-${bIdx}`}
                      className="rounded-2xl bg-[var(--gm-bg-raised2)] border border-[var(--gm-accent)]/40 p-3.5 space-y-3"
                    >
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--gm-accent)]">
                        {t.superset} {block.label} · {block.indices.length} {t.exercisesWord}
                      </div>
                      {block.indices.map((i, memberIdx) => {
                        const ex = selectedSession.exercises[i];
                        return (
                          <div
                            key={`${ex.id}-${i}`}
                            className={`space-y-1.5 ${
                              memberIdx > 0 ? 'border-t border-[var(--gm-border)] pt-2.5' : ''
                            }`}
                          >
                            <div className="text-sm font-extrabold">{ex.name}</div>
                            <div className="space-y-1">
                              {ex.sets.map((st, si) => (
                                <div
                                  key={st.id}
                                  className="flex items-center justify-between text-xs font-mono-num text-[var(--gm-text-secondary)]"
                                >
                                  <span>
                                    #{si + 1} · {st.kind}
                                  </span>
                                  <span className="font-bold text-[var(--gm-text)]">
                                    {formatWeight(st.weight, settings.units)} × {st.reps}
                                    {st.rpe ? ` @ RPE ${st.rpe}` : ''}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                }

                const i = block.indices[0];
                const ex = selectedSession.exercises[i];
                return (
                  <div
                    key={`${ex.id}-${i}`}
                    className="rounded-2xl bg-[var(--gm-bg-raised2)] p-3.5 space-y-2"
                  >
                    <div className="text-sm font-extrabold">{ex.name}</div>
                    <div className="space-y-1">
                      {ex.sets.map((st, si) => (
                        <div
                          key={st.id}
                          className="flex items-center justify-between text-xs font-mono-num text-[var(--gm-text-secondary)]"
                        >
                          <span>
                            #{si + 1} · {st.kind}
                          </span>
                          <span className="font-bold text-[var(--gm-text)]">
                            {formatWeight(st.weight, settings.units)} × {st.reps}
                            {st.rpe ? ` @ RPE ${st.rpe}` : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  deleteSession(selectedSession.id);
                  setSelectedSession(null);
                }}
                className="min-h-[44px] px-4 rounded-xl bg-[var(--gm-danger)]/15 text-[var(--gm-danger)] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>{lang === 'pt' ? 'Excluir treino' : 'Delete workout'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
