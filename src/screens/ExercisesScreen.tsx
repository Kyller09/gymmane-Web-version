import React, { useMemo, useState } from 'react';
import { Heart, Play, Plus, Search, X } from 'lucide-react';
import { BodyMap } from '../components/BodyMap';
import { ExerciseArt } from '../components/ExerciseArt';
import { useGym } from '../state/GymContext';
import type { Exercise, MuscleId } from '../types/gym';
import { calcEstimated1RM } from '../utils/calculators';
import { DIFFICULTY_LABELS, EQUIPMENT_LABELS, MUSCLE_LABELS, UI, getDateLocale } from '../utils/i18n';
import { ALL_MUSCLES, formatWeight } from '../utils/workoutMath';

const EQUIPMENTS = ['All', 'Barbell', 'Dumbbell', 'Cable', 'Machine', 'Bodyweight', 'Kettlebell', 'Band'];

export const ExercisesScreen: React.FC = () => {
  const {
    state,
    allExercises,
    getExerciseName,
    getExerciseSteps,
    toggleFavorite,
    addCustomExercise,
    startWorkoutFromExercises,
  } = useGym();

  const lang = state.settings.lang;
  const units = state.settings.units;
  const t = UI[lang];

  const [query, setQuery] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<string>('all');
  const [equipFilter, setEquipFilter] = useState<string>('All');
  const [favOnly, setFavOnly] = useState(false);
  const [detailEx, setDetailEx] = useState<Exercise | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  // Create custom exercise form
  const [newName, setNewName] = useState('');
  const [newPrimary, setNewPrimary] = useState<MuscleId>('chest');
  const [newEquip, setNewEquip] = useState('Barbell');
  const [newDiff, setNewDiff] = useState('Intermediate');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allExercises.filter((ex) => {
      if (favOnly && !state.favorites.includes(ex.id)) return false;
      if (muscleFilter !== 'all' && ex.primary !== muscleFilter) return false;
      if (equipFilter !== 'All' && ex.equipment !== equipFilter) return false;
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.namePt.toLowerCase().includes(q) ||
        (MUSCLE_LABELS[lang][ex.primary] ?? '').toLowerCase().includes(q)
      );
    });
  }, [allExercises, favOnly, state.favorites, muscleFilter, equipFilter, query, lang]);

  const exerciseHistory = useMemo(() => {
    if (!detailEx) return [];
    const entries: { date: string; bestWeightKg: number; bestReps: number; e1rmKg: number }[] = [];
    for (const s of state.sessions) {
      const match = s.exercises.find((e) => e.id === detailEx.id);
      if (!match) continue;
      let topW = 0;
      let topR = 0;
      let topE1 = 0;
      for (const st of match.sets) {
        if (!st.done || st.kind === 'warmup') continue;
        const e1 = calcEstimated1RM(st.weight, st.reps, st.rpe);
        if (e1 > topE1) topE1 = e1;
        if (st.weight > topW) {
          topW = st.weight;
          topR = st.reps;
        }
      }
      if (topE1 > 0 || topW > 0) {
        entries.push({ date: s.date, bestWeightKg: topW, bestReps: topR, e1rmKg: topE1 });
      }
    }
    return entries;
  }, [detailEx, state.sessions]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created = addCustomExercise({
      name: newName.trim(),
      namePt: newName.trim(),
      primary: newPrimary,
      secondary: [],
      equipment: newEquip,
      difficulty: newDiff,
      art: '',
      steps: [],
      stepsPt: [],
    });
    setNewName('');
    setShowCreate(false);
    setDetailEx(created);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{t.navExercises}</h1>
          <p className="text-xs text-[var(--gm-text-secondary)] font-mono-num mt-0.5">
            {filtered.length} / {allExercises.length} {lang === 'pt' ? 'exercícios' : 'exercises'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="min-h-[44px] px-4 rounded-xl bg-[var(--gm-ember)] text-[var(--gm-on-ember)] font-extrabold text-xs flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t.createExercise}</span>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-4 space-y-3">
        <div className="flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[var(--gm-text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full min-h-[44px] rounded-xl bg-[var(--gm-bg-raised2)] pl-10 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--gm-accent)]"
            />
          </div>

          <select
            aria-label="Muscle filter"
            value={muscleFilter}
            onChange={(e) => setMuscleFilter(e.target.value)}
            className="min-h-[44px] rounded-xl bg-[var(--gm-bg-raised2)] px-3 text-xs font-bold text-[var(--gm-text)] focus:outline-none"
          >
            <option value="all">{lang === 'pt' ? 'Todos os músculos' : 'All muscles'}</option>
            {ALL_MUSCLES.map((m) => (
              <option key={m} value={m}>
                {MUSCLE_LABELS[lang][m]}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setFavOnly((v) => !v)}
            className={`min-h-[44px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              favOnly
                ? 'bg-[var(--gm-accent)] text-[#0A0A0A]'
                : 'bg-[var(--gm-bg-raised2)] text-[var(--gm-text-secondary)]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${favOnly ? 'fill-current' : ''}`} />
            <span>{lang === 'pt' ? 'Favoritos' : 'Favorites'}</span>
          </button>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {EQUIPMENTS.map((eq) => (
            <button
              key={eq}
              type="button"
              onClick={() => setEquipFilter(eq)}
              className={`min-h-[36px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                equipFilter === eq
                  ? 'bg-[var(--gm-ember)] text-[var(--gm-on-ember)]'
                  : 'bg-[var(--gm-bg-raised2)] text-[var(--gm-text-secondary)] hover:text-[var(--gm-text)]'
              }`}
            >
              {EQUIPMENT_LABELS[lang][eq] ?? eq}
            </button>
          ))}
        </div>
      </div>

      {/* Exercise Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-10 text-center space-y-3">
          <p className="text-sm text-[var(--gm-text-secondary)]">
            {lang === 'pt' ? 'Nenhum exercício encontrado.' : 'No exercises match your filters.'}
          </p>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="min-h-[42px] px-4 rounded-xl bg-[var(--gm-accent)] text-[#0A0A0A] text-xs font-extrabold cursor-pointer"
          >
            {t.createExercise}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.slice(0, 90).map((ex) => {
            const isFav = state.favorites.includes(ex.id);
            return (
              <div
                key={ex.id}
                className="rounded-2xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-3.5 flex items-center justify-between gap-3 hover:border-[var(--gm-accent)] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setDetailEx(ex)}
                  className="flex items-center gap-3.5 min-w-0 flex-1 text-left cursor-pointer"
                >
                  <ExerciseArt slug={ex.art} size="sm" animate={false} />
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold truncate">{getExerciseName(ex)}</div>
                    <div className="text-xs text-[var(--gm-text-secondary)] truncate mt-0.5">
                      {MUSCLE_LABELS[lang][ex.primary] ?? ex.primary} ·{' '}
                      {EQUIPMENT_LABELS[lang][ex.equipment] ?? ex.equipment}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  aria-label={`Favorite ${getExerciseName(ex)}`}
                  onClick={() => toggleFavorite(ex.id)}
                  className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center cursor-pointer text-[var(--gm-text-secondary)] hover:text-[var(--gm-accent)] shrink-0"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      isFav ? 'fill-[var(--gm-accent)] text-[var(--gm-accent)]' : ''
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Exercise Detail Modal */}
      {detailEx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl max-h-[88dvh] flex flex-col overflow-hidden rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)]">
            <div className="flex items-start justify-between gap-3 p-5 sm:p-6 pb-3 shrink-0">
              <div>
                <h2 className="text-xl font-extrabold">{getExerciseName(detailEx)}</h2>
                <p className="text-xs text-[var(--gm-text-secondary)] mt-0.5">
                  {MUSCLE_LABELS[lang][detailEx.primary] ?? detailEx.primary} ·{' '}
                  {EQUIPMENT_LABELS[lang][detailEx.equipment] ?? detailEx.equipment} ·{' '}
                  {DIFFICULTY_LABELS[lang][detailEx.difficulty] ?? detailEx.difficulty}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setDetailEx(null)}
                className="min-w-[40px] min-h-[40px] rounded-full bg-[var(--gm-bg-raised2)] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 sm:px-6 space-y-5 pb-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <ExerciseArt slug={detailEx.art} size="lg" animate />
                <BodyMap
                  sex={state.settings.bodySex}
                  lang={lang}
                  compact
                  selected={[detailEx.primary, ...detailEx.secondary]}
                />
              </div>

              {getExerciseSteps(detailEx).length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-extrabold uppercase text-[var(--gm-text-secondary)]">
                    {lang === 'pt' ? 'Execução passo a passo' : 'Instructions'}
                  </h3>
                  <ol className="space-y-2 text-sm text-[var(--gm-text)] list-decimal pl-5">
                    {getExerciseSteps(detailEx).map((step, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {exerciseHistory.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-extrabold uppercase text-[var(--gm-text-secondary)]">
                    {lang === 'pt' ? 'Seu histórico' : 'Your history'}
                  </h3>
                  <div className="space-y-1.5">
                    {exerciseHistory.slice(0, 5).map((h, i) => (
                      <div
                        key={i}
                        className="rounded-xl bg-[var(--gm-bg-raised2)] px-3.5 py-2 flex justify-between text-xs font-mono-num"
                      >
                        <span className="text-[var(--gm-text-secondary)]">
                          {new Date(h.date).toLocaleDateString(getDateLocale(lang))}
                        </span>
                        <span className="font-bold">
                          {formatWeight(h.bestWeightKg, units)} × {h.bestReps} · 1RM{' '}
                          {formatWeight(h.e1rmKg, units)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-2.5 p-5 sm:p-6 pt-3 border-t border-[var(--gm-border)] shrink-0">
              <button
                type="button"
                onClick={() => toggleFavorite(detailEx.id)}
                className="min-h-[46px] px-4 rounded-xl bg-[var(--gm-bg-raised2)] font-bold text-sm flex items-center gap-2 cursor-pointer"
              >
                <Heart
                  className={`w-4 h-4 ${
                    state.favorites.includes(detailEx.id)
                      ? 'fill-[var(--gm-accent)] text-[var(--gm-accent)]'
                      : ''
                  }`}
                />
                <span>{lang === 'pt' ? 'Favoritar' : 'Favorite'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = detailEx;
                  setDetailEx(null);
                  startWorkoutFromExercises(getExerciseName(target), [target]);
                }}
                className="flex-1 min-h-[46px] rounded-xl bg-[var(--gm-ember)] text-[var(--gm-on-ember)] font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{lang === 'pt' ? 'Treinar agora' : 'Train now'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Custom Exercise Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">{t.createExercise}</h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowCreate(false)}
                className="min-w-[40px] min-h-[40px] rounded-full bg-[var(--gm-bg-raised2)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label htmlFor="custom-ex-name" className="block text-xs font-bold mb-1">
                {lang === 'pt' ? 'Nome do exercício' : 'Exercise name'}
              </label>
              <input
                id="custom-ex-name"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-[var(--gm-bg-raised2)] px-3 text-sm font-semibold focus:outline-none"
                placeholder={lang === 'pt' ? 'Ex: Supino na máquina' : 'e.g. Chest Press Machine'}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="custom-ex-muscle" className="block text-xs font-bold mb-1">
                  {lang === 'pt' ? 'Músculo principal' : 'Primary muscle'}
                </label>
                <select
                  id="custom-ex-muscle"
                  value={newPrimary}
                  onChange={(e) => setNewPrimary(e.target.value as MuscleId)}
                  className="w-full min-h-[44px] rounded-xl bg-[var(--gm-bg-raised2)] px-2 text-xs font-bold"
                >
                  {ALL_MUSCLES.map((m) => (
                    <option key={m} value={m}>
                      {MUSCLE_LABELS[lang][m]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="custom-ex-equip" className="block text-xs font-bold mb-1">
                  {lang === 'pt' ? 'Equipamento' : 'Equipment'}
                </label>
                <select
                  id="custom-ex-equip"
                  value={newEquip}
                  onChange={(e) => setNewEquip(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl bg-[var(--gm-bg-raised2)] px-2 text-xs font-bold"
                >
                  {EQUIPMENTS.filter((e) => e !== 'All').map((eq) => (
                    <option key={eq} value={eq}>
                      {EQUIPMENT_LABELS[lang][eq] ?? eq}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="custom-ex-diff" className="block text-xs font-bold mb-1">
                {lang === 'pt' ? 'Nível' : 'Difficulty'}
              </label>
              <select
                id="custom-ex-diff"
                value={newDiff}
                onChange={(e) => setNewDiff(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-[var(--gm-bg-raised2)] px-2 text-xs font-bold"
              >
                <option value="Beginner">{lang === 'pt' ? 'Iniciante' : 'Beginner'}</option>
                <option value="Intermediate">{lang === 'pt' ? 'Intermediário' : 'Intermediate'}</option>
                <option value="Advanced">{lang === 'pt' ? 'Avançado' : 'Advanced'}</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-2xl bg-[var(--gm-ember)] text-[var(--gm-on-ember)] font-extrabold text-sm cursor-pointer"
            >
              {lang === 'pt' ? 'Salvar Exercício' : 'Save Exercise'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
