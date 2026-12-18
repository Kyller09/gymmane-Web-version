import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Dumbbell, Play, Plus, Search, Trash2 } from 'lucide-react';
import { BodyMap } from '../components/BodyMap';
import { ExerciseArt } from '../components/ExerciseArt';
import { useGym } from '../state/GymContext';
import type { Exercise, MuscleId } from '../types/gym';
import { MUSCLE_LABELS, UI } from '../utils/i18n';
import { pickSessionForMuscles } from '../utils/workoutMath';

const SPLIT_PRESETS: { id: string; labelPt: string; labelEn: string; muscles: MuscleId[] }[] = [
  {
    id: 'push',
    labelPt: 'Empurrar',
    labelEn: 'Push',
    muscles: ['chest', 'shoulders', 'triceps'],
  },
  {
    id: 'pull',
    labelPt: 'Puxar',
    labelEn: 'Pull',
    muscles: ['back', 'trapezius', 'biceps'],
  },
  {
    id: 'legs',
    labelPt: 'Pernas',
    labelEn: 'Legs',
    muscles: ['quads', 'hamstrings', 'glutes', 'calves'],
  },
  {
    id: 'core',
    labelPt: 'Core',
    labelEn: 'Core',
    muscles: ['abdomen', 'obliques', 'lowerback'],
  },
];

export const TrainScreen: React.FC = () => {
  const { state, allExercises, getExerciseName, startWorkoutFromExercises, updateSettings } =
    useGym();
  const lang = state.settings.lang;
  const t = UI[lang];

  const [step, setStep] = useState<'select' | 'review'>('select');
  const [selectedMuscles, setSelectedMuscles] = useState<MuscleId[]>(['chest', 'triceps']);
  const [pickedExercises, setPickedExercises] = useState<Exercise[]>([]);
  const [sessionTitle, setSessionTitle] = useState('');
  const [search, setSearch] = useState('');

  const activePlace = state.places.find((p) => p.id === state.settings.activePlaceId);

  const toggleMuscle = (m: MuscleId) => {
    setSelectedMuscles((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
    );
  };

  const applyPreset = (muscles: MuscleId[]) => {
    setSelectedMuscles(muscles);
  };

  const handleContinue = () => {
    const picks = pickSessionForMuscles(
      selectedMuscles,
      allExercises,
      activePlace?.equipment,
      6
    );
    setPickedExercises(picks);
    const title = selectedMuscles
      .slice(0, 3)
      .map((m) => MUSCLE_LABELS[lang][m])
      .join(' · ');
    setSessionTitle(title || (lang === 'pt' ? 'Treino Livre' : 'Custom Workout'));
    setStep('review');
  };

  const filteredAddPool = useMemo(() => {
    const q = search.trim().toLowerCase();
    const pickedIds = new Set(pickedExercises.map((e) => e.id));
    return allExercises
      .filter((e) => !pickedIds.has(e.id))
      .filter((e) => {
        if (!q) {
          return selectedMuscles.length === 0 || selectedMuscles.includes(e.primary as MuscleId);
        }
        return (
          e.name.toLowerCase().includes(q) ||
          e.namePt.toLowerCase().includes(q) ||
          e.equipment.toLowerCase().includes(q)
        );
      })
      .slice(0, 24);
  }, [allExercises, pickedExercises, search, selectedMuscles]);

  if (step === 'review') {
    return (
      <div className="space-y-6 pb-20">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setStep('select')}
            className="min-h-[44px] px-4 rounded-xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] text-sm font-bold flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{lang === 'pt' ? 'Voltar' : 'Back'}</span>
          </button>
          <div className="text-right">
            <span className="text-xs font-bold text-[var(--gm-text-secondary)] uppercase">
              {t.step2}
            </span>
            <h1 className="text-xl font-extrabold">{t.buildSession}</h1>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Selected Exercises List */}
          <div className="lg:col-span-7 space-y-4">
            <div>
              <label
                htmlFor="session-name-input"
                className="block text-xs font-bold text-[var(--gm-text-secondary)] mb-1.5"
              >
                {lang === 'pt' ? 'Nome do treino' : 'Workout name'}
              </label>
              <input
                id="session-name-input"
                type="text"
                value={sessionTitle}
                onChange={(e) => setSessionTitle(e.target.value)}
                className="w-full min-h-[46px] rounded-2xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] px-4 text-base font-bold focus:outline-none focus:ring-2 focus:ring-[var(--gm-accent)]"
              />
            </div>

            {pickedExercises.length === 0 ? (
              <div className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-8 text-center text-sm text-[var(--gm-text-secondary)]">
                {lang === 'pt'
                  ? 'Nenhum exercício selecionado. Adicione exercícios ao lado.'
                  : 'No exercises selected. Add exercises from the library.'}
              </div>
            ) : (
              <div className="space-y-3">
                {pickedExercises.map((ex) => (
                  <div
                    key={ex.id}
                    className="rounded-2xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <ExerciseArt slug={ex.art} size="sm" animate />
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold truncate">
                          {getExerciseName(ex)}
                        </div>
                        <div className="text-xs text-[var(--gm-text-secondary)]">
                          {MUSCLE_LABELS[lang][ex.primary] ?? ex.primary} · {ex.equipment}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${getExerciseName(ex)}`}
                      onClick={() =>
                        setPickedExercises((prev) => prev.filter((x) => x.id !== ex.id))
                      }
                      className="min-w-[44px] min-h-[44px] rounded-xl bg-[var(--gm-bg-raised2)] text-[var(--gm-text-secondary)] hover:text-[var(--gm-danger)] flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              disabled={pickedExercises.length === 0}
              onClick={() =>
                startWorkoutFromExercises(
                  sessionTitle.trim() || (lang === 'pt' ? 'Treino' : 'Workout'),
                  pickedExercises
                )
              }
              className="w-full min-h-[52px] rounded-2xl bg-[var(--gm-ember)] text-[var(--gm-on-ember)] font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>
                {t.startSession} · {pickedExercises.length}{' '}
                {lang === 'pt' ? 'exercícios' : 'exercises'}
              </span>
            </button>
          </div>

          {/* Add more exercises */}
          <div className="lg:col-span-5 rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-5 space-y-4">
            <h2 className="text-base font-extrabold">{t.addExercise}</h2>
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--gm-text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full min-h-[44px] rounded-xl bg-[var(--gm-bg-raised2)] pl-10 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--gm-accent)]"
              />
            </div>

            <div className="max-h-[420px] overflow-y-auto space-y-2 pr-1">
              {filteredAddPool.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => setPickedExercises((prev) => [...prev, ex])}
                  className="w-full min-h-[56px] rounded-xl bg-[var(--gm-bg-raised2)] px-3 py-2 flex items-center justify-between gap-3 text-left cursor-pointer hover:opacity-90"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ExerciseArt slug={ex.art} size="sm" animate={false} />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">{getExerciseName(ex)}</div>
                      <div className="text-[11px] text-[var(--gm-text-secondary)]">
                        {MUSCLE_LABELS[lang][ex.primary] ?? ex.primary} · {ex.equipment}
                      </div>
                    </div>
                  </div>
                  <Plus className="w-4 h-4 text-[var(--gm-accent)] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-[var(--gm-text-secondary)] uppercase">
            {t.step1}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-0.5">
            {t.chooseFocus}
          </h1>
          <p className="text-sm text-[var(--gm-text-secondary)] mt-1">{t.tapMuscles}</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)]">
            {(['male', 'female'] as const).map((sx) => (
              <button
                key={sx}
                type="button"
                onClick={() => updateSettings({ bodySex: sx })}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  state.settings.bodySex === sx
                    ? 'bg-[var(--gm-bg-raised2)] text-[var(--gm-text)]'
                    : 'text-[var(--gm-text-secondary)]'
                }`}
              >
                {sx === 'male' ? (lang === 'pt' ? 'Masc' : 'Male') : lang === 'pt' ? 'Fem' : 'Female'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Body Map */}
        <div className="lg:col-span-7 rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6">
          <BodyMap
            sex={state.settings.bodySex}
            lang={lang}
            selected={selectedMuscles}
            onToggle={toggleMuscle}
          />
          <div className="grid grid-cols-2 text-center text-xs font-bold text-[var(--gm-text-secondary)] mt-2">
            <span>{t.front}</span>
            <span>{t.back}</span>
          </div>
        </div>

        {/* Split Presets + Muscle Selector + Place filter */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-5 space-y-4">
            <h2 className="text-sm font-extrabold text-[var(--gm-text-secondary)] uppercase">
              {lang === 'pt' ? 'Atalhos de Divisão' : 'Quick Splits'}
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              {SPLIT_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p.muscles)}
                  className="min-h-[44px] rounded-xl bg-[var(--gm-bg-raised2)] px-3.5 text-sm font-bold text-left hover:opacity-90 cursor-pointer flex items-center justify-between"
                >
                  <span>{lang === 'pt' ? p.labelPt : p.labelEn}</span>
                  <Dumbbell className="w-3.5 h-3.5 text-[var(--gm-accent)]" />
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[var(--gm-text-secondary)] uppercase">
                {lang === 'pt' ? 'Músculos' : 'Muscles'}
              </h2>
              {selectedMuscles.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedMuscles([])}
                  className="text-xs font-bold text-[var(--gm-accent)] cursor-pointer"
                >
                  {lang === 'pt' ? 'Limpar' : 'Clear'}
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(MUSCLE_LABELS[lang]) as MuscleId[]).map((m) => {
                const active = selectedMuscles.includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => toggleMuscle(m)}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--gm-accent)] text-[#0A0A0A]'
                        : 'bg-[var(--gm-bg-raised2)] text-[var(--gm-text-secondary)] hover:text-[var(--gm-text)]'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" />}
                    <span>{MUSCLE_LABELS[lang][m]}</span>
                  </button>
                );
              })}
            </div>

            {activePlace && (
              <div className="pt-2 border-t border-[var(--gm-border)] text-xs text-[var(--gm-text-secondary)]">
                {lang === 'pt' ? 'Local ativo:' : 'Active gym:'}{' '}
                <strong className="text-[var(--gm-text)]">{activePlace.name}</strong>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={selectedMuscles.length === 0}
            onClick={handleContinue}
            className="w-full min-h-[52px] rounded-2xl bg-[var(--gm-ember)] text-[var(--gm-on-ember)] font-extrabold text-base cursor-pointer disabled:opacity-40 transition-transform active:scale-[0.99]"
          >
            {t.continueBtn} ({selectedMuscles.length})
          </button>
        </div>
      </div>
    </div>
  );
};
