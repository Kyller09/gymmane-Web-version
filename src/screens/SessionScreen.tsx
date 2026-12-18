import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Disc,
  Link2,
  Lock,
  Pause,
  Play,
  Plus,
  Search,
  SkipForward,
  Timer,
  Trash2,
  Unlink2,
  Unlock,
  X,
} from 'lucide-react';
import { ExerciseArt } from '../components/ExerciseArt';
import { useGym } from '../state/GymContext';
import type { SetKind } from '../types/gym';
import { calcEstimated1RM, calcPlatesPerSide, DEFAULT_PLATES_KG, DEFAULT_PLATES_LB } from '../utils/calculators';
import { SET_KIND_LABELS, UI } from '../utils/i18n';
import {
  getExerciseRenderBlocks,
  getGroupRoundProgress,
  normalizeSupersetGroups,
  toggleExerciseLinkWithNext,
} from '../utils/superset';
import {
  formatDuration,
  fromDisplayWeight,
  toDisplayWeight,
} from '../utils/workoutMath';

const SET_KINDS: SetKind[] = ['normal', 'warmup', 'drop', 'failure', 'restPause', 'cluster'];

export const SessionScreen: React.FC = () => {
  const {
    state,
    allExercises,
    getExerciseName,
    restTimer,
    adjustRest,
    skipRest,
    updateActiveSession,
    toggleSetDone,
    finishActiveSession,
    discardActiveSession,
    setTab,
  } = useGym();

  const lang = state.settings.lang;
  const units = state.settings.units;
  const t = UI[lang];
  const session = state.activeSession;

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [plateWeightKg, setPlateWeightKg] = useState<number | null>(null);
  const [showAddExercise, setShowAddExercise] = useState(false);
  const [addSearch, setAddSearch] = useState('');
  const [showFinishModal, setShowFinishModal] = useState(false);
  const [energy, setEnergy] = useState(4);
  const [sessionNote, setSessionNote] = useState('');

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const elapsedSec = useMemo(() => {
    if (!session) return 0;
    const end = session.pausedAt ?? nowMs;
    return Math.max(0, Math.floor((end - session.startedAt - session.pausedTotalMs) / 1000));
  }, [session, nowMs]);

  const addPool = useMemo(() => {
    const q = addSearch.trim().toLowerCase();
    return allExercises
      .filter((e) => {
        if (!q) return true;
        return (
          e.name.toLowerCase().includes(q) ||
          e.namePt.toLowerCase().includes(q) ||
          e.primary.toLowerCase().includes(q)
        );
      })
      .slice(0, 25);
  }, [allExercises, addSearch]);

  const renderBlocks = useMemo(
    () => (session ? getExerciseRenderBlocks(session.exercises) : []),
    [session]
  );

  if (!session) {
    return (
      <div className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-8 text-center space-y-4">
        <p className="text-base font-bold">
          {lang === 'pt' ? 'Nenhum treino ativo no momento.' : 'No active workout right now.'}
        </p>
        <button
          type="button"
          onClick={() => setTab('train')}
          className="min-h-[46px] px-6 rounded-2xl bg-[var(--gm-ember)] text-[var(--gm-on-ember)] font-extrabold text-sm cursor-pointer"
        >
          {t.startWorkout}
        </button>
      </div>
    );
  }

  const togglePause = () => {
    updateActiveSession((cur) => {
      if (cur.pausedAt) {
        return {
          ...cur,
          pausedTotalMs: cur.pausedTotalMs + (Date.now() - cur.pausedAt),
          pausedAt: undefined,
        };
      }
      return { ...cur, pausedAt: Date.now() };
    });
  };

  const updateSetField = (
    exIdx: number,
    setIdx: number,
    patch: Partial<{ reps: number; weight: number; kind: SetKind; rpe: number | undefined }>
  ) => {
    if (session.locked) return;
    updateActiveSession((cur) => ({
      ...cur,
      exercises: cur.exercises.map((ex, ei) =>
        ei !== exIdx
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((s, si) => (si !== setIdx ? s : { ...s, ...patch })),
            }
      ),
    }));
  };

  const addSet = (exIdx: number) => {
    if (session.locked) return;
    updateActiveSession((cur) => ({
      ...cur,
      exercises: cur.exercises.map((ex, ei) => {
        if (ei !== exIdx) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: `${ex.id}-${Date.now()}-${ex.sets.length}`,
              reps: last?.reps ?? 10,
              weight: last?.weight ?? 20,
              kind: 'normal',
              done: false,
            },
          ],
        };
      }),
    }));
  };

  const removeSet = (exIdx: number, setIdx: number) => {
    if (session.locked) return;
    updateActiveSession((cur) => ({
      ...cur,
      exercises: cur.exercises.map((ex, ei) =>
        ei !== exIdx ? ex : { ...ex, sets: ex.sets.filter((_, si) => si !== setIdx) }
      ),
    }));
  };

  const removeExercise = (exIdx: number) => {
    if (session.locked) return;
    updateActiveSession((cur) => ({
      ...cur,
      exercises: normalizeSupersetGroups(cur.exercises.filter((_, ei) => ei !== exIdx)),
    }));
  };

  const toggleLinkNext = (exIdx: number) => {
    if (session.locked) return;
    updateActiveSession((cur) => ({
      ...cur,
      exercises: toggleExerciseLinkWithNext(cur.exercises, exIdx),
    }));
  };

  const barWeight =
    units === 'kg'
      ? state.settings.barWeightKg
      : toDisplayWeight(state.settings.barWeightKg, 'lb');
  const plateLookup =
    plateWeightKg !== null
      ? calcPlatesPerSide(
          toDisplayWeight(plateWeightKg, units),
          barWeight,
          units === 'kg' ? DEFAULT_PLATES_KG : DEFAULT_PLATES_LB
        )
      : null;

  const restPct =
    restTimer.totalSec > 0
      ? Math.round((restTimer.remainingSec / restTimer.totalSec) * 100)
      : 0;

  const renderExerciseContent = (exIdx: number, isNextInGroup = false) => {
    const ex = session.exercises[exIdx];
    const meta = allExercises.find((e) => e.id === ex.id);
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <ExerciseArt slug={meta?.art} size="sm" animate />
            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="text-base font-extrabold truncate">{ex.name}</h2>
                {isNextInGroup && !restTimer.running && (
                  <span
                    aria-label={t.nextInGroup}
                    className="w-2 h-2 rounded-full bg-[var(--gm-accent)] shrink-0"
                  />
                )}
              </div>
              <p className="text-xs text-[var(--gm-text-secondary)]">
                {ex.sets.filter((s) => s.done).length}/{ex.sets.length} {t.sets.toLowerCase()}
                {isNextInGroup && !restTimer.running ? ` · ${t.nextInGroup}` : ''}
              </p>
            </div>
          </div>
          {!session.locked && (
            <button
              type="button"
              aria-label={`Remove ${ex.name}`}
              onClick={() => removeExercise(exIdx)}
              className="min-w-[40px] min-h-[40px] rounded-xl bg-[var(--gm-bg-raised2)] flex items-center justify-center text-[var(--gm-text-secondary)] hover:text-[var(--gm-danger)] cursor-pointer shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Sets Table */}
        <div className="space-y-2">
          <div className="grid grid-cols-12 gap-2 text-[11px] font-bold text-[var(--gm-text-tertiary)] px-1">
            <div className="col-span-2">{lang === 'pt' ? 'Tipo' : 'Kind'}</div>
            <div className="col-span-3">
              {t.weight} ({units})
            </div>
            <div className="col-span-3">{t.reps}</div>
            <div className="col-span-2">{t.rpe}</div>
            <div className="col-span-2 text-right">{t.setDone}</div>
          </div>

          {ex.sets.map((st, setIdx) => {
            const displayW = toDisplayWeight(st.weight, units);
            const e1rm = calcEstimated1RM(displayW, st.reps, st.rpe);
            return (
              <div
                key={st.id}
                className={`grid grid-cols-12 gap-2 items-center rounded-2xl p-2 transition-colors ${
                  st.done
                    ? 'bg-[var(--gm-sage-soft)] border border-[var(--gm-sage)]/40'
                    : 'bg-[var(--gm-bg-raised2)]'
                }`}
              >
                <div className="col-span-2">
                  <select
                    aria-label={`Set ${setIdx + 1} kind`}
                    disabled={session.locked}
                    value={st.kind}
                    onChange={(e) =>
                      updateSetField(exIdx, setIdx, { kind: e.target.value as SetKind })
                    }
                    className="w-full min-h-[40px] rounded-xl bg-[var(--gm-bg-raised)] px-1.5 text-xs font-bold text-[var(--gm-text)] focus:outline-none"
                  >
                    {SET_KINDS.map((k) => (
                      <option key={k} value={k}>
                        {SET_KIND_LABELS[lang][k]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-span-3 flex items-center gap-1">
                  <input
                    aria-label={`Set ${setIdx + 1} weight`}
                    type="number"
                    step="0.5"
                    min="0"
                    disabled={session.locked}
                    value={displayW}
                    onChange={(e) =>
                      updateSetField(exIdx, setIdx, {
                        weight: fromDisplayWeight(parseFloat(e.target.value) || 0, units),
                      })
                    }
                    className="w-full min-h-[40px] rounded-xl bg-[var(--gm-bg-raised)] px-2 font-mono-num text-sm font-bold text-center focus:outline-none focus:ring-2 focus:ring-[var(--gm-accent)]"
                  />
                  <button
                    type="button"
                    aria-label="Plates per side"
                    title={lang === 'pt' ? 'Anilhas por lado' : 'Plates per side'}
                    onClick={() => setPlateWeightKg(st.weight)}
                    className="hidden sm:flex min-w-[32px] min-h-[36px] rounded-lg bg-[var(--gm-bg-raised)] items-center justify-center text-[var(--gm-text-secondary)] hover:text-[var(--gm-accent)] cursor-pointer"
                  >
                    <Disc className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="col-span-3">
                  <input
                    aria-label={`Set ${setIdx + 1} reps`}
                    type="number"
                    min="0"
                    disabled={session.locked}
                    value={st.reps}
                    onChange={(e) =>
                      updateSetField(exIdx, setIdx, {
                        reps: Math.max(0, parseInt(e.target.value, 10) || 0),
                      })
                    }
                    className="w-full min-h-[40px] rounded-xl bg-[var(--gm-bg-raised)] px-2 font-mono-num text-sm font-bold text-center focus:outline-none focus:ring-2 focus:ring-[var(--gm-accent)]"
                  />
                </div>

                <div className="col-span-2">
                  <select
                    aria-label={`Set ${setIdx + 1} RPE`}
                    disabled={session.locked}
                    value={st.rpe ?? ''}
                    onChange={(e) =>
                      updateSetField(exIdx, setIdx, {
                        rpe: e.target.value ? parseFloat(e.target.value) : undefined,
                      })
                    }
                    className="w-full min-h-[40px] rounded-xl bg-[var(--gm-bg-raised)] px-1 font-mono-num text-xs font-bold text-center focus:outline-none"
                  >
                    <option value="">—</option>
                    {[6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-span-2 flex items-center justify-end gap-1">
                  <button
                    type="button"
                    aria-label={`Complete set ${setIdx + 1} of ${ex.name}`}
                    onClick={() => toggleSetDone(exIdx, setIdx)}
                    className={`min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center cursor-pointer transition-colors ${
                      st.done
                        ? 'bg-[var(--gm-sage)] text-[#0A0A0A]'
                        : 'bg-[var(--gm-bg-raised)] text-[var(--gm-text)] hover:border-[var(--gm-accent)] border border-[var(--gm-border)]'
                    }`}
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                  </button>
                  {!session.locked && ex.sets.length > 1 && (
                    <button
                      type="button"
                      aria-label={`Delete set ${setIdx + 1}`}
                      onClick={() => removeSet(exIdx, setIdx)}
                      className="hidden sm:flex min-w-[32px] min-h-[40px] rounded-lg items-center justify-center text-[var(--gm-text-tertiary)] hover:text-[var(--gm-danger)] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {st.weight > 0 && st.reps > 0 && (
                  <div className="col-span-12 text-[11px] font-mono-num text-[var(--gm-text-secondary)] px-1 flex justify-between">
                    <span>
                      1RM est: {e1rm} {units}
                    </span>
                    {st.rpe != null && <span>RIR: {(10 - st.rpe).toFixed(1)}</span>}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {!session.locked && (
          <button
            type="button"
            onClick={() => addSet(exIdx)}
            className="w-full min-h-[42px] rounded-xl bg-[var(--gm-bg-raised2)] text-xs font-extrabold text-[var(--gm-text)] hover:opacity-90 cursor-pointer"
          >
            {t.addSet}
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5 pb-24">
      {/* Live Header Bar */}
      <div className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--gm-accent)]">
            <span className="font-mono-num text-sm">{formatDuration(elapsedSec)}</span>
            <span>·</span>
            <span>
              {session.pausedAt
                ? lang === 'pt'
                  ? 'Pausado'
                  : 'Paused'
                : lang === 'pt'
                ? 'Em andamento'
                : 'In progress'}
            </span>
          </div>
          <h1 className="text-xl font-extrabold truncate mt-0.5">{session.name}</h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={session.locked ? 'Unlock' : 'Lock'}
            onClick={() => updateActiveSession((c) => ({ ...c, locked: !c.locked }))}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[var(--gm-bg-raised2)] flex items-center justify-center cursor-pointer"
          >
            {session.locked ? (
              <Lock className="w-4 h-4 text-[var(--gm-warn)]" />
            ) : (
              <Unlock className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            aria-label={session.pausedAt ? 'Resume' : 'Pause'}
            onClick={togglePause}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[var(--gm-bg-raised2)] flex items-center justify-center cursor-pointer"
          >
            {session.pausedAt ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setShowFinishModal(true)}
            className="min-h-[44px] px-4 rounded-xl bg-[var(--gm-sage)] text-[#0A0A0A] font-extrabold text-sm flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{t.finishSession}</span>
          </button>
        </div>
      </div>

      {/* Rest Timer Banner */}
      {restTimer.running && (
        <div className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-accent)] p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[var(--gm-accent-soft)] flex items-center justify-center">
              <Timer className="w-6 h-6 text-[var(--gm-accent)]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[var(--gm-text-secondary)] uppercase">
                {t.restTimer}
              </div>
              <div className="font-mono-num text-2xl font-extrabold text-[var(--gm-accent)]">
                {formatDuration(restTimer.remainingSec)}
              </div>
            </div>
          </div>

          <div className="flex-1 min-w-[140px] h-2 rounded-full bg-[var(--gm-bg-raised2)] overflow-hidden">
            <div
              className="h-full bg-[var(--gm-accent)] transition-all duration-300"
              style={{ width: `${restPct}%` }}
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => adjustRest(-15)}
              className="min-h-[40px] px-3 rounded-xl bg-[var(--gm-bg-raised2)] font-mono-num text-xs font-bold cursor-pointer"
            >
              -15s
            </button>
            <button
              type="button"
              onClick={() => adjustRest(15)}
              className="min-h-[40px] px-3 rounded-xl bg-[var(--gm-bg-raised2)] font-mono-num text-xs font-bold cursor-pointer"
            >
              +15s
            </button>
            <button
              type="button"
              onClick={skipRest}
              className="min-h-[40px] px-3.5 rounded-xl bg-[var(--gm-ember)] text-[var(--gm-on-ember)] text-xs font-extrabold flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5 shrink-0" />
              <span>{t.skipRest}</span>
            </button>
          </div>
        </div>
      )}

      {/* Logged Exercises & Grouped Superset Blocks */}
      <div className="space-y-4">
        {renderBlocks.map((block, bIdx) => {
          if (block.indices.length >= 2) {
            const progress = getGroupRoundProgress(session.exercises, block.indices);
            const lastIdx = block.indices[block.indices.length - 1];
            const canExtendNext = !session.locked && lastIdx < session.exercises.length - 1;

            return (
              <div
                key={`grp-${block.groupId}-${bIdx}`}
                className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-accent)]/55 p-4 sm:p-5 space-y-5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--gm-accent)]">
                      {t.superset} {block.label} · {block.indices.length} {t.exercisesWord}
                    </div>
                    <p className="text-xs text-[var(--gm-text-secondary)] mt-0.5">
                      {t.roundLabel}{' '}
                      <span className="font-mono-num font-bold text-[var(--gm-text)]">
                        {Math.min(progress.completedRounds + (progress.nextPendingIndex !== undefined ? 1 : 0), progress.totalRounds)}/{progress.totalRounds}
                      </span>
                      {' · '}
                      {progress.nextPendingIndex !== undefined
                        ? `${t.nextInGroup}: ${session.exercises[progress.nextPendingIndex].name}`
                        : t.supersetRestHint}
                    </p>
                  </div>
                </div>

                {block.indices.map((exIdx, memberPos) => (
                  <div
                    key={`${session.exercises[exIdx].id}-${exIdx}`}
                    className={memberPos > 0 ? 'border-t border-[var(--gm-border)] pt-5 space-y-3' : 'space-y-3'}
                  >
                    {renderExerciseContent(exIdx, progress.nextPendingIndex === exIdx)}

                    {!session.locked && memberPos < block.indices.length - 1 && (
                      <div className="flex justify-center pt-1">
                        <button
                          type="button"
                          onClick={() => toggleLinkNext(exIdx)}
                          className="min-h-[36px] px-3.5 rounded-xl bg-[var(--gm-bg-raised2)] text-xs font-bold text-[var(--gm-text-secondary)] hover:text-[var(--gm-accent)] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <Unlink2 className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.unlinkNext}</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}

                {canExtendNext && (
                  <div className="border-t border-[var(--gm-border)] pt-3 flex justify-center">
                    <button
                      type="button"
                      onClick={() => toggleLinkNext(lastIdx)}
                      className="min-h-[38px] px-4 rounded-xl bg-[var(--gm-bg-raised2)] text-xs font-bold text-[var(--gm-text-secondary)] hover:text-[var(--gm-accent)] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Link2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{t.linkNext}</span>
                    </button>
                  </div>
                )}
              </div>
            );
          }

          const exIdx = block.indices[0];
          const ex = session.exercises[exIdx];
          const canLinkNext = !session.locked && exIdx < session.exercises.length - 1;

          return (
            <div
              key={`${ex.id}-${exIdx}`}
              className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-4 sm:p-5 space-y-3"
            >
              {renderExerciseContent(exIdx, false)}

              {canLinkNext && (
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => toggleLinkNext(exIdx)}
                    className="min-h-[36px] px-3.5 rounded-xl bg-[var(--gm-bg-raised2)] text-xs font-bold text-[var(--gm-text-secondary)] hover:text-[var(--gm-accent)] flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Link2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.linkNext}</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add Exercise + Discard Buttons */}
      {!session.locked && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowAddExercise(true)}
            className="flex-1 min-h-[48px] rounded-2xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] font-extrabold text-sm flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer hover:border-[var(--gm-accent)]"
          >
            <Plus className="w-4 h-4 text-[var(--gm-accent)] shrink-0" />
            <span>{t.addExercise}</span>
          </button>
          <button
            type="button"
            onClick={discardActiveSession}
            className="min-h-[48px] px-5 rounded-2xl bg-[var(--gm-danger)]/15 text-[var(--gm-danger)] font-bold text-sm whitespace-nowrap cursor-pointer"
          >
            {t.discardSession}
          </button>
        </div>
      )}

      {/* Plate Calculator Quick Modal */}
      {plateLookup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">
                {lang === 'pt' ? 'Anilhas por Lado' : 'Plates Per Side'}
              </h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setPlateWeightKg(null)}
                className="min-w-[40px] min-h-[40px] rounded-full bg-[var(--gm-bg-raised2)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--gm-text-secondary)] font-mono-num">
              {lang === 'pt' ? 'Barra' : 'Bar'}: {barWeight} {units} · Total:{' '}
              {plateLookup.loadedTotal} {units}
            </p>
            {plateLookup.perSide.length === 0 ? (
              <p className="text-sm text-[var(--gm-text-secondary)] py-3">
                {lang === 'pt' ? 'Apenas a barra.' : 'Bar only.'}
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {plateLookup.perSide.map((p) => (
                  <div
                    key={p.weight}
                    className="rounded-2xl bg-[var(--gm-bg-raised2)] px-4 py-2.5 font-mono-num text-sm font-extrabold"
                  >
                    {p.count}× {p.weight} {units}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Exercise Modal */}
      {showAddExercise && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
          <div className="w-full max-w-md max-h-[82dvh] flex flex-col rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">{t.addExercise}</h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowAddExercise(false)}
                className="min-w-[40px] min-h-[40px] rounded-full bg-[var(--gm-bg-raised2)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--gm-text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={addSearch}
                onChange={(e) => setAddSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full min-h-[44px] rounded-xl bg-[var(--gm-bg-raised2)] pl-10 pr-3 text-sm focus:outline-none"
              />
            </div>
            <div className="overflow-y-auto space-y-2 flex-1">
              {addPool.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => {
                    updateActiveSession((cur) => ({
                      ...cur,
                      exercises: [
                        ...cur.exercises,
                        {
                          id: ex.id,
                          name: getExerciseName(ex),
                          primary: ex.primary,
                          restSec: state.settings.defaultRestSec,
                          sets: [
                            {
                              id: `${ex.id}-${Date.now()}-0`,
                              reps: 10,
                              weight: 20,
                              kind: 'normal',
                              done: false,
                            },
                          ],
                        },
                      ],
                    }));
                    setShowAddExercise(false);
                  }}
                  className="w-full min-h-[54px] rounded-xl bg-[var(--gm-bg-raised2)] px-3 py-2 flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate">{getExerciseName(ex)}</div>
                    <div className="text-xs text-[var(--gm-text-secondary)]">{ex.equipment}</div>
                  </div>
                  <Plus className="w-4 h-4 text-[var(--gm-accent)] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Finish Workout Modal */}
      {showFinishModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">{t.saveWorkout}</h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowFinishModal(false)}
                className="min-w-[40px] min-h-[40px] rounded-full bg-[var(--gm-bg-raised2)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <span className="block text-xs font-bold text-[var(--gm-text-secondary)] mb-2">
                {lang === 'pt' ? 'Como foi a energia?' : 'Energy rating'}
              </span>
              <div className="grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setEnergy(v)}
                    className={`min-h-[44px] rounded-xl font-mono-num text-sm font-extrabold cursor-pointer ${
                      energy === v
                        ? 'bg-[var(--gm-accent)] text-[#0A0A0A]'
                        : 'bg-[var(--gm-bg-raised2)] text-[var(--gm-text-secondary)]'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="finish-note"
                className="block text-xs font-bold text-[var(--gm-text-secondary)] mb-1.5"
              >
                {lang === 'pt' ? 'Notas da sessão (opcional)' : 'Session note (optional)'}
              </label>
              <textarea
                id="finish-note"
                rows={3}
                value={sessionNote}
                onChange={(e) => setSessionNote(e.target.value)}
                className="w-full rounded-2xl bg-[var(--gm-bg-raised2)] p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--gm-accent)]"
                placeholder={lang === 'pt' ? 'Como se sentiu, ajustes...' : 'How it felt, cues...'}
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setShowFinishModal(false);
                finishActiveSession(energy, sessionNote);
              }}
              className="w-full min-h-[50px] rounded-2xl bg-[var(--gm-sage)] text-[#0A0A0A] font-extrabold text-sm cursor-pointer"
            >
              {t.saveWorkout}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
