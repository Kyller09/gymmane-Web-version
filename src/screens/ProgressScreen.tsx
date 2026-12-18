import React, { useMemo, useState } from 'react';
import { Award, Flame, Trophy } from 'lucide-react';
import { BodyMap } from '../components/BodyMap';
import { useGym } from '../state/GymContext';
import { calcEstimated1RM } from '../utils/calculators';
import { MUSCLE_LABELS, UI, getDateLocale } from '../utils/i18n';
import {
  calculateWeekStreak,
  computePersonalRecords,
  evaluateAwards,
  formatWeight,
  muscleHeatFromSessions,
  sessionVolumeKg,
  sessionWorkingSets,
  toDisplayWeight,
} from '../utils/workoutMath';

export const ProgressScreen: React.FC = () => {
  const { state, allExercises, getExerciseName, setTab } = useGym();
  const lang = state.settings.lang;
  const units = state.settings.units;
  const t = UI[lang];

  const [heatDays, setHeatDays] = useState<7 | 30 | 90>(30);
  const [selectedExId, setSelectedExId] = useState<string>('');

  const prs = useMemo(() => computePersonalRecords(state.sessions), [state.sessions]);
  const streak = useMemo(
    () => calculateWeekStreak(state.sessions, state.daysOff),
    [state.sessions, state.daysOff]
  );
  const totalVolKg = useMemo(
    () => state.sessions.reduce((acc, s) => acc + sessionVolumeKg(s), 0),
    [state.sessions]
  );
  const totalSets = useMemo(
    () => state.sessions.reduce((acc, s) => acc + sessionWorkingSets(s), 0),
    [state.sessions]
  );

  const muscleHeat = useMemo(
    () => muscleHeatFromSessions(state.sessions, allExercises, heatDays),
    [state.sessions, allExercises, heatDays]
  );

  const awards = useMemo(
    () => evaluateAwards(state.sessions, state.routines.length, state.foodLog.length),
    [state.sessions, state.routines.length, state.foodLog.length]
  );

  const dateLocale = getDateLocale(lang);

  // Volume trend over recent sessions (oldest -> newest)
  const volumeSeries = useMemo(() => {
    const list = [...state.sessions].reverse().slice(-10);
    return list.map((s) => ({
      label: new Date(s.date).toLocaleDateString(dateLocale, { month: 'numeric', day: 'numeric' }),
      val: Math.round(toDisplayWeight(sessionVolumeKg(s), units)),
    }));
  }, [state.sessions, units, dateLocale]);

  // Strength 1RM curve for selected or top PR exercise
  const curveExId = selectedExId || prs[0]?.exerciseId || '';
  const strengthSeries = useMemo(() => {
    if (!curveExId) return [];
    const pts: { label: string; val: number }[] = [];
    for (const s of [...state.sessions].reverse()) {
      const ex = s.exercises.find((e) => e.id === curveExId);
      if (!ex) continue;
      let maxE1 = 0;
      for (const st of ex.sets) {
        if (!st.done || st.kind === 'warmup') continue;
        maxE1 = Math.max(maxE1, calcEstimated1RM(toDisplayWeight(st.weight, units), st.reps, st.rpe));
      }
      if (maxE1 > 0) {
        pts.push({
          label: new Date(s.date).toLocaleDateString(dateLocale, { month: 'numeric', day: 'numeric' }),
          val: maxE1,
        });
      }
    }
    return pts;
  }, [curveExId, state.sessions, units, dateLocale]);

  const renderSparkBars = (pts: { label: string; val: number }[], suffix: string) => {
    if (pts.length === 0) {
      return (
        <p className="text-xs text-[var(--gm-text-secondary)] py-8 text-center">
          {lang === 'pt' ? 'Sem dados suficientes ainda.' : 'Not enough data yet.'}
        </p>
      );
    }
    const maxVal = Math.max(1, ...pts.map((p) => p.val));
    return (
      <div className="space-y-2">
        <div className="h-40 flex items-end gap-2 pt-4">
          {pts.map((p, idx) => {
            const hPct = Math.max(10, Math.round((p.val / maxVal) * 100));
            return (
              <div key={idx} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                <span className="font-mono-num text-[10px] font-bold text-[var(--gm-text-secondary)]">
                  {p.val}
                </span>
                <div
                  className="w-full max-w-[34px] rounded-t-lg bg-[var(--gm-accent)]"
                  style={{ height: `${hPct}%` }}
                  title={`${p.label}: ${p.val} ${suffix}`}
                />
              </div>
            );
          })}
        </div>
        <div className="flex justify-between text-[10px] font-mono-num text-[var(--gm-text-tertiary)]">
          <span>{pts[0].label}</span>
          <span>{pts[pts.length - 1].label}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{t.navProgress}</h1>
          <p className="text-xs text-[var(--gm-text-secondary)] mt-0.5">
            {t.level} {awards.level} · {awards.xp} XP
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('measures')}
            className="min-h-[42px] px-4 rounded-xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] text-xs font-bold cursor-pointer hover:border-[var(--gm-accent)]"
          >
            {t.navMeasures}
          </button>
          <button
            type="button"
            onClick={() => setTab('awards')}
            className="min-h-[42px] px-4 rounded-xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:border-[var(--gm-accent)]"
          >
            <Award className="w-4 h-4 text-[var(--gm-accent)]" />
            <span>{t.navAwards}</span>
          </button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-5">
          <div className="text-xs text-[var(--gm-text-secondary)]">{t.workouts}</div>
          <div className="font-mono-num text-2xl font-extrabold mt-1">{state.sessions.length}</div>
        </div>
        <div className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-5">
          <div className="text-xs text-[var(--gm-text-secondary)]">{t.volume}</div>
          <div className="font-mono-num text-2xl font-extrabold mt-1">
            {Math.round(toDisplayWeight(totalVolKg, units)).toLocaleString()}{' '}
            <span className="text-xs font-semibold text-[var(--gm-text-secondary)]">{units}</span>
          </div>
        </div>
        <div className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-5">
          <div className="text-xs text-[var(--gm-text-secondary)]">{t.sets}</div>
          <div className="font-mono-num text-2xl font-extrabold mt-1">{totalSets}</div>
        </div>
        <div className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-5">
          <div className="text-xs text-[var(--gm-text-secondary)] flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-[var(--gm-warn)]" />
            <span>{t.streak}</span>
          </div>
          <div className="font-mono-num text-2xl font-extrabold mt-1">
            {streak} {t.days}
          </div>
        </div>
      </div>

      {/* Muscle Map + Volume Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold">
              {lang === 'pt' ? 'Músculos Treinados' : 'Muscle Coverage'}
            </h2>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--gm-bg-raised2)]">
              {([7, 30, 90] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setHeatDays(d)}
                  className={`px-2.5 py-1 rounded-lg font-mono-num text-xs font-bold cursor-pointer ${
                    heatDays === d
                      ? 'bg-[var(--gm-bg-raised)] text-[var(--gm-text)]'
                      : 'text-[var(--gm-text-secondary)]'
                  }`}
                >
                  {d}d
                </button>
              ))}
            </div>
          </div>
          <BodyMap sex={state.settings.bodySex} lang={lang} compact heat={muscleHeat} />
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6">
            <h2 className="text-base font-extrabold">
              {lang === 'pt' ? `Volume por Sessão (${units})` : `Session Volume (${units})`}
            </h2>
            {renderSparkBars(volumeSeries, units)}
          </div>

          <div className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold">
                {lang === 'pt' ? `Curva de Força (1RM est. ${units})` : `Strength Curve (Est. 1RM ${units})`}
              </h2>
              {prs.length > 0 && (
                <select
                  aria-label="Exercise strength curve"
                  value={curveExId}
                  onChange={(e) => setSelectedExId(e.target.value)}
                  className="max-w-[220px] min-h-[38px] rounded-xl bg-[var(--gm-bg-raised2)] px-3 text-xs font-bold focus:outline-none"
                >
                  {prs.map((pr) => {
                    const ex = allExercises.find((e) => e.id === pr.exerciseId);
                    return (
                      <option key={pr.exerciseId} value={pr.exerciseId}>
                        {ex ? getExerciseName(ex) : pr.name}
                      </option>
                    );
                  })}
                </select>
              )}
            </div>
            {renderSparkBars(strengthSeries, units)}
          </div>
        </div>
      </div>

      {/* Personal Records */}
      <div className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-[var(--gm-accent)]" />
          <h2 className="text-base font-extrabold">
            {lang === 'pt' ? 'Recordes Pessoais' : 'Personal Records'}
          </h2>
        </div>

        {prs.length === 0 ? (
          <p className="text-sm text-[var(--gm-text-secondary)]">
            {lang === 'pt'
              ? 'Conclua treinos para registrar seus recordes.'
              : 'Complete workouts to track personal records.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {prs.slice(0, 12).map((pr) => {
              const ex = allExercises.find((e) => e.id === pr.exerciseId);
              return (
                <div
                  key={pr.exerciseId}
                  className="rounded-2xl bg-[var(--gm-bg-raised2)] p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold truncate">
                      {ex ? getExerciseName(ex) : pr.name}
                    </div>
                    <div className="text-xs text-[var(--gm-text-secondary)]">
                      {MUSCLE_LABELS[lang][pr.primary] ?? pr.primary} ·{' '}
                      {new Date(pr.date).toLocaleDateString(dateLocale)}
                    </div>
                  </div>
                  <div className="text-right shrink-0 font-mono-num">
                    <div className="text-sm font-extrabold text-[var(--gm-accent)]">
                      {formatWeight(pr.bestWeightKg, units)} × {pr.bestReps}
                    </div>
                    <div className="text-[11px] text-[var(--gm-text-secondary)]">
                      1RM {formatWeight(pr.best1RmKg, units)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
