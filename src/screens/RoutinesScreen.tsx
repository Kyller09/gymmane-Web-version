import React, { useMemo, useState } from 'react';
import { BookOpen, Calendar, Link2, Pencil, Play, Plus, Search, Trash2, Unlink2, X } from 'lucide-react';
import programsJson from '../data/programs.json';
import { useGym } from '../state/GymContext';
import type { ProgramTemplate, Routine, RoutineItem } from '../types/gym';
import { UI, getDateLocale } from '../utils/i18n';
import {
  getExerciseRenderBlocks,
  getSupersetLabel,
  removeRoutineItemSafely,
  routineItemsToGroups,
  toggleRoutineLinkWithNext,
} from '../utils/superset';

const PROGRAMS = programsJson as ProgramTemplate[];

export const RoutinesScreen: React.FC = () => {
  const {
    state,
    allExercises,
    getExerciseName,
    startWorkoutFromRoutine,
    saveRoutine,
    deleteRoutine,
    setWeekdayRoutine,
    importProgramTemplate,
  } = useGym();

  const lang = state.settings.lang;
  const t = UI[lang];

  const [showBuilder, setShowBuilder] = useState(false);
  const [showPrograms, setShowPrograms] = useState(false);
  const [editingRoutineId, setEditingRoutineId] = useState<string | null>(null);
  const [editingLastDone, setEditingLastDone] = useState<string | undefined>(undefined);
  const [editingFolder, setEditingFolder] = useState<string | undefined>(undefined);
  const [rName, setRName] = useState('');
  const [rItems, setRItems] = useState<RoutineItem[]>([]);
  const [exSearch, setExSearch] = useState('');

  const weekdays =
    lang === 'pt'
      ? ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
      : lang === 'es'
      ? ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
      : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const searchPool = useMemo(() => {
    const q = exSearch.trim().toLowerCase();
    return allExercises
      .filter((e) => !q || e.name.toLowerCase().includes(q) || e.namePt.toLowerCase().includes(q))
      .slice(0, 20);
  }, [allExercises, exSearch]);

  const builderGroups = useMemo(() => routineItemsToGroups(rItems), [rItems]);

  const openCreateBuilder = () => {
    setEditingRoutineId(null);
    setEditingLastDone(undefined);
    setEditingFolder(undefined);
    setRName('');
    setRItems([]);
    setExSearch('');
    setShowBuilder(true);
  };

  const openEditBuilder = (routine: Routine) => {
    setEditingRoutineId(routine.id);
    setEditingLastDone(routine.lastDone);
    setEditingFolder(routine.folder);
    setRName(routine.name);
    setRItems(routine.items.map((it) => ({ ...it })));
    setExSearch('');
    setShowBuilder(true);
  };

  const handleSaveRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rName.trim() || rItems.length === 0) return;
    const cleanedItems = rItems.map((it, idx) =>
      idx === rItems.length - 1 ? { ...it, superset: false } : it
    );
    const routine: Routine = {
      id: editingRoutineId ?? `rt_${Date.now()}`,
      name: rName.trim(),
      items: cleanedItems,
      folder: editingFolder,
      lastDone: editingLastDone,
    };
    saveRoutine(routine);
    setEditingRoutineId(null);
    setEditingLastDone(undefined);
    setEditingFolder(undefined);
    setRName('');
    setRItems([]);
    setShowBuilder(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{t.navRoutines}</h1>
          <p className="text-xs text-[var(--gm-text-secondary)] mt-0.5">
            {lang === 'pt'
              ? 'Organize suas fichas, superséries, agenda semanal ou importe programas prontos.'
              : 'Manage workout routines, supersets, weekly schedule, or import ready-made programs.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPrograms(true)}
            className="min-h-[44px] px-4 rounded-xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer hover:border-[var(--gm-accent)]"
          >
            <BookOpen className="w-4 h-4 text-[var(--gm-accent)] shrink-0" />
            <span>{lang === 'pt' ? 'Programas (13)' : 'Programs (13)'}</span>
          </button>
          <button
            type="button"
            onClick={openCreateBuilder}
            className="min-h-[44px] px-4 rounded-xl bg-[var(--gm-ember)] text-[var(--gm-on-ember)] text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{t.newRoutine}</span>
          </button>
        </div>
      </div>

      {/* Weekly Schedule */}
      <div className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-extrabold">
          <Calendar className="w-4 h-4 text-[var(--gm-accent)]" />
          <span>{lang === 'pt' ? 'Agenda Semanal' : 'Weekly Plan'}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {weekdays.map((day, i) => {
            const wd = i + 1;
            const assigned = state.weeklyPlan[wd] ?? '';
            return (
              <div
                key={wd}
                className="rounded-2xl bg-[var(--gm-bg-raised2)] p-3 space-y-1.5"
              >
                <label
                  htmlFor={`wd-${wd}`}
                  className="block text-xs font-extrabold text-[var(--gm-text-secondary)]"
                >
                  {day}
                </label>
                <select
                  id={`wd-${wd}`}
                  value={assigned}
                  onChange={(e) => setWeekdayRoutine(wd, e.target.value)}
                  className="w-full min-h-[38px] rounded-xl bg-[var(--gm-bg-raised)] px-2 text-xs font-bold focus:outline-none"
                >
                  <option value="">{lang === 'pt' ? 'Descanso' : 'Rest'}</option>
                  {state.routines.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>
      </div>

      {/* Routines List */}
      {state.routines.length === 0 ? (
        <div className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-10 text-center space-y-3">
          <p className="text-sm text-[var(--gm-text-secondary)]">
            {lang === 'pt'
              ? 'Nenhuma rotina criada ainda. Crie uma ou importe um programa clássico.'
              : 'No routines yet. Create one or import a proven program template.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {state.routines.map((r) => {
            const groups = routineItemsToGroups(r.items);
            const blocks = getExerciseRenderBlocks(groups.map((supersetGroup) => ({ supersetGroup })));
            const supersetCount = blocks.filter((b) => b.indices.length >= 2).length;

            return (
              <div
                key={r.id}
                className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-extrabold leading-snug">{r.name}</h2>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-label={`${t.editRoutine}: ${r.name}`}
                        onClick={() => openEditBuilder(r)}
                        className="min-w-[36px] min-h-[36px] rounded-xl bg-[var(--gm-bg-raised2)] flex items-center justify-center text-[var(--gm-text-secondary)] hover:text-[var(--gm-accent)] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${r.name}`}
                        onClick={() => deleteRoutine(r.id)}
                        className="min-w-[36px] min-h-[36px] rounded-xl bg-[var(--gm-bg-raised2)] flex items-center justify-center text-[var(--gm-text-tertiary)] hover:text-[var(--gm-danger)] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--gm-text-secondary)] mt-1">
                    {r.items.length} {t.exercisesWord}
                    {supersetCount > 0
                      ? ` · ${supersetCount} ${t.superset.toLowerCase()}${supersetCount > 1 ? 's' : ''}`
                      : ''}
                    {r.lastDone
                      ? ` · ${lang === 'pt' ? 'Último:' : 'Last:'} ${new Date(
                          r.lastDone
                        ).toLocaleDateString(getDateLocale(lang))}`
                      : ''}
                  </p>

                  <div className="mt-3 space-y-2 text-xs text-[var(--gm-text-secondary)]">
                    {blocks.map((block, bIdx) => {
                      if (block.indices.length >= 2) {
                        return (
                          <div
                            key={`blk-${bIdx}`}
                            className="rounded-2xl bg-[var(--gm-bg-raised2)] border border-[var(--gm-accent)]/35 p-2.5 space-y-1.5"
                          >
                            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--gm-accent)]">
                              {t.superset} {block.label} · {block.indices.length} {t.exercisesWord}
                            </div>
                            {block.indices.map((idx, memberIdx) => {
                              const item = r.items[idx];
                              const ex = allExercises.find((e) => e.id === item.exerciseId);
                              return (
                                <div
                                  key={idx}
                                  className={`flex justify-between gap-2 text-[var(--gm-text)] ${
                                    memberIdx > 0 ? 'border-t border-[var(--gm-border)] pt-1.5' : ''
                                  }`}
                                >
                                  <span className="truncate font-semibold">
                                    {ex ? getExerciseName(ex) : item.exerciseId}
                                  </span>
                                  <span className="font-mono-num shrink-0 text-[var(--gm-text-secondary)]">
                                    {item.sets}×{item.reps ?? 10}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        );
                      }

                      const idx = block.indices[0];
                      const item = r.items[idx];
                      const ex = allExercises.find((e) => e.id === item.exerciseId);
                      return (
                        <div key={`solo-${idx}`} className="flex justify-between gap-2 px-1">
                          <span className="truncate">{ex ? getExerciseName(ex) : item.exerciseId}</span>
                          <span className="font-mono-num shrink-0">
                            {item.sets}×{item.reps ?? 10}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => startWorkoutFromRoutine(r)}
                  className="w-full min-h-[44px] rounded-xl bg-[var(--gm-ember)] text-[var(--gm-on-ember)] font-extrabold text-sm flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <span>{t.startWorkout}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Program Templates Modal */}
      {showPrograms && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl max-h-[85dvh] overflow-y-auto rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">
                {lang === 'pt' ? 'Programas Prontos' : 'Program Templates'}
              </h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowPrograms(false)}
                className="min-w-[40px] min-h-[40px] rounded-full bg-[var(--gm-bg-raised2)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {PROGRAMS.map((tpl) => (
                <div
                  key={tpl.id}
                  className="rounded-2xl bg-[var(--gm-bg-raised2)] p-4 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold">{tpl.name}</div>
                    <div className="text-xs text-[var(--gm-text-secondary)]">
                      {tpl.days.length} {lang === 'pt' ? 'dias/fichas' : 'days'} ·{' '}
                      {tpl.days.map((d) => d.name).slice(0, 3).join(', ')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      importProgramTemplate(tpl);
                      setShowPrograms(false);
                    }}
                    className="min-h-[40px] px-4 rounded-xl bg-[var(--gm-accent)] text-[#0A0A0A] text-xs font-extrabold shrink-0 cursor-pointer"
                  >
                    {lang === 'pt' ? 'Importar' : 'Import'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Routine Builder / Editor Modal */}
      {showBuilder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveRoutine}
            className="w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">
                {editingRoutineId ? t.editRoutine : t.newRoutine}
              </h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowBuilder(false)}
                className="min-w-[40px] min-h-[40px] rounded-full bg-[var(--gm-bg-raised2)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label htmlFor="routine-name" className="block text-xs font-bold mb-1">
                {lang === 'pt' ? 'Nome da rotina' : 'Routine name'}
              </label>
              <input
                id="routine-name"
                required
                value={rName}
                onChange={(e) => setRName(e.target.value)}
                placeholder={lang === 'pt' ? 'Ex: Upper A' : 'e.g. Upper A'}
                className="w-full min-h-[44px] rounded-xl bg-[var(--gm-bg-raised2)] px-3 text-sm font-bold focus:outline-none"
              />
            </div>

            {rItems.length > 0 && (
              <div className="space-y-1.5">
                {rItems.map((it, idx) => {
                  const ex = allExercises.find((e) => e.id === it.exerciseId);
                  const groupNum = builderGroups[idx];
                  const prevGroup = idx > 0 ? builderGroups[idx - 1] : undefined;
                  const startsGroup = groupNum !== undefined && groupNum !== prevGroup;
                  const isLinkedNext =
                    idx < rItems.length - 1 &&
                    groupNum !== undefined &&
                    builderGroups[idx + 1] === groupNum;

                  return (
                    <div key={`${it.exerciseId}-${idx}`} className="space-y-1.5">
                      {startsGroup && (
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--gm-accent)] pt-1 px-1">
                          {t.superset} {getSupersetLabel(groupNum)}
                        </div>
                      )}
                      <div
                        className={`rounded-xl px-3 py-2 flex items-center justify-between gap-2 ${
                          groupNum !== undefined
                            ? 'bg-[var(--gm-bg-raised2)] border border-[var(--gm-accent)]/45'
                            : 'bg-[var(--gm-bg-raised2)]'
                        }`}
                      >
                        <span className="text-xs font-bold truncate flex-1">
                          {ex ? getExerciseName(ex) : it.exerciseId}
                        </span>
                        <input
                          aria-label={`Sets for ${ex ? getExerciseName(ex) : it.exerciseId}`}
                          type="number"
                          min={1}
                          max={12}
                          value={it.sets}
                          onChange={(e) =>
                            setRItems((prev) =>
                              prev.map((x, i) =>
                                i === idx ? { ...x, sets: parseInt(e.target.value, 10) || 3 } : x
                              )
                            )
                          }
                          className="w-14 min-h-[36px] rounded-lg bg-[var(--gm-bg-raised)] text-center font-mono-num text-xs font-bold"
                        />
                        <span className="text-xs text-[var(--gm-text-secondary)]">×</span>
                        <input
                          aria-label={`Reps for ${ex ? getExerciseName(ex) : it.exerciseId}`}
                          type="number"
                          min={1}
                          max={50}
                          value={it.reps ?? 10}
                          onChange={(e) =>
                            setRItems((prev) =>
                              prev.map((x, i) =>
                                i === idx ? { ...x, reps: parseInt(e.target.value, 10) || 10 } : x
                              )
                            )
                          }
                          className="w-14 min-h-[36px] rounded-lg bg-[var(--gm-bg-raised)] text-center font-mono-num text-xs font-bold"
                        />
                        <button
                          type="button"
                          aria-label={`Remove ${ex ? getExerciseName(ex) : it.exerciseId}`}
                          onClick={() => setRItems((prev) => removeRoutineItemSafely(prev, idx))}
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[var(--gm-danger)] cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      {idx < rItems.length - 1 && (
                        <div className="flex justify-center">
                          <button
                            type="button"
                            onClick={() =>
                              setRItems((prev) => toggleRoutineLinkWithNext(prev, idx))
                            }
                            className={`min-h-[32px] px-3 rounded-lg text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                              isLinkedNext
                                ? 'bg-[var(--gm-accent-soft)] text-[var(--gm-accent)] border border-[var(--gm-accent)]/40'
                                : 'bg-transparent text-[var(--gm-text-tertiary)] hover:text-[var(--gm-text)] hover:bg-[var(--gm-bg-raised2)]'
                            }`}
                          >
                            {isLinkedNext ? (
                              <>
                                <Unlink2 className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  {t.unlinkNext} ({t.superset} {getSupersetLabel(groupNum!)})
                                </span>
                              </>
                            ) : (
                              <>
                                <Link2 className="w-3.5 h-3.5 shrink-0" />
                                <span>{t.linkNext}</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 text-[var(--gm-text-tertiary)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={exSearch}
                  onChange={(e) => setExSearch(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full min-h-[42px] rounded-xl bg-[var(--gm-bg-raised2)] pl-9 pr-3 text-xs focus:outline-none"
                />
              </div>
              <div className="max-h-44 overflow-y-auto space-y-1.5">
                {searchPool.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() =>
                      setRItems((prev) => [...prev, { exerciseId: ex.id, sets: 3, reps: 10 }])
                    }
                    className="w-full min-h-[42px] rounded-xl bg-[var(--gm-bg-raised2)] px-3 flex items-center justify-between text-xs font-bold text-left cursor-pointer"
                  >
                    <span className="truncate">{getExerciseName(ex)}</span>
                    <Plus className="w-4 h-4 text-[var(--gm-accent)] shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={!rName.trim() || rItems.length === 0}
              className="w-full min-h-[48px] rounded-2xl bg-[var(--gm-ember)] text-[var(--gm-on-ember)] font-extrabold text-sm cursor-pointer disabled:opacity-40"
            >
              {editingRoutineId ? t.saveChanges : lang === 'pt' ? 'Salvar Rotina' : 'Save Routine'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
