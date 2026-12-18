import React, { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { useGym } from '../state/GymContext';
import type { BodySex, LangPref, UnitPref } from '../types/gym';

export const OnboardingScreen: React.FC = () => {
  const { completeOnboarding, updateSettings } = useGym();
  const [name, setName] = useState('Atleta');
  const [lang, setLang] = useState<LangPref>('pt');
  const [units, setUnits] = useState<UnitPref>('kg');
  const [bodySex, setBodySex] = useState<BodySex>('male');
  const [weeklyGoal, setWeeklyGoal] = useState(4);
  const [loadDemo, setLoadDemo] = useState(true);

  const handleLang = (l: LangPref) => {
    setLang(l);
    updateSettings({ lang: l });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    completeOnboarding({
      name: name.trim() || (lang === 'pt' ? 'Atleta' : 'Athlete'),
      units,
      lang,
      bodySex,
      weeklyGoal,
      loadDemo,
    });
  };

  return (
    <div className="min-h-dvh bg-[var(--gm-bg)] text-[var(--gm-text)] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-2xl rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6 sm:p-10 shadow-xl">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={`${import.meta.env.BASE_URL}icons/Icon-192.png`}
              alt="GymMane"
              className="w-11 h-11 rounded-2xl object-cover"
            />
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">GymMane</h1>
              <p className="text-xs text-[var(--gm-text-secondary)]">
                {lang === 'pt'
                  ? 'Diário de treino offline · 100% privado no seu dispositivo'
                  : lang === 'es'
                  ? 'Diario de entrenamiento offline · 100% privado'
                  : 'Offline-first gym log · 100% private on your device'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--gm-bg-raised2)]">
            {(['pt', 'en', 'es'] as LangPref[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => handleLang(l)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase cursor-pointer transition-colors ${
                  lang === l
                    ? 'bg-[var(--gm-bg-raised)] text-[var(--gm-text)] shadow-sm'
                    : 'text-[var(--gm-text-secondary)] hover:text-[var(--gm-text)]'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <div>
            <label
              htmlFor="onboard-name"
              className="block text-sm font-bold text-[var(--gm-text-secondary)] mb-2"
            >
              {lang === 'pt'
                ? 'Como você quer ser chamado?'
                : lang === 'es'
                ? '¿Cómo te llamas?'
                : 'What should we call you?'}
            </label>
            <input
              id="onboard-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={32}
              className="w-full min-h-[48px] rounded-2xl bg-[var(--gm-bg-raised2)] border border-[var(--gm-border)] px-4 text-base font-semibold text-[var(--gm-text)] focus:outline-none focus:ring-2 focus:ring-[var(--gm-accent)]"
              placeholder={lang === 'pt' ? 'Seu nome' : 'Your name'}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-sm font-bold text-[var(--gm-text-secondary)] mb-2">
                {lang === 'pt' ? 'Unidade de peso' : 'Weight unit'}
              </span>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[var(--gm-bg-raised2)]">
                {(['kg', 'lb'] as UnitPref[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnits(u)}
                    className={`min-h-[44px] rounded-xl text-sm font-extrabold uppercase cursor-pointer transition-colors ${
                      units === u
                        ? 'bg-[var(--gm-ember)] text-[var(--gm-on-ember)]'
                        : 'text-[var(--gm-text-secondary)]'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-sm font-bold text-[var(--gm-text-secondary)] mb-2">
                {lang === 'pt' ? 'Mapa anatômico' : 'Body map silhouette'}
              </span>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[var(--gm-bg-raised2)]">
                {(['male', 'female'] as BodySex[]).map((sx) => (
                  <button
                    key={sx}
                    type="button"
                    onClick={() => setBodySex(sx)}
                    className={`min-h-[44px] rounded-xl text-sm font-bold cursor-pointer transition-colors ${
                      bodySex === sx
                        ? 'bg-[var(--gm-ember)] text-[var(--gm-on-ember)]'
                        : 'text-[var(--gm-text-secondary)]'
                    }`}
                  >
                    {sx === 'male'
                      ? lang === 'pt'
                        ? 'Masculino'
                        : 'Male'
                      : lang === 'pt'
                      ? 'Feminino'
                      : 'Female'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-bold text-[var(--gm-text-secondary)]">
                {lang === 'pt' ? 'Meta semanal de treinos' : 'Weekly training goal'}
              </span>
              <span className="font-mono-num text-sm font-extrabold text-[var(--gm-accent)]">
                {weeklyGoal} {lang === 'pt' ? 'dias/sem' : 'days/wk'}
              </span>
            </div>
            <div className="grid grid-cols-7 gap-2">
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setWeeklyGoal(n)}
                  className={`min-h-[44px] rounded-xl font-mono-num text-sm font-bold cursor-pointer transition-colors ${
                    weeklyGoal === n
                      ? 'bg-[var(--gm-accent)] text-[#0A0A0A]'
                      : 'bg-[var(--gm-bg-raised2)] text-[var(--gm-text-secondary)] hover:text-[var(--gm-text)]'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLoadDemo((v) => !v)}
            className="w-full flex items-center justify-between gap-4 rounded-2xl bg-[var(--gm-bg-raised2)] border border-[var(--gm-border)] p-4 text-left cursor-pointer"
          >
            <div>
              <div className="text-sm font-bold text-[var(--gm-text)]">
                {lang === 'pt'
                  ? 'Incluir treinos e rotinas de exemplo'
                  : 'Include sample workouts & routines'}
              </div>
              <div className="text-xs text-[var(--gm-text-secondary)] mt-0.5">
                {lang === 'pt'
                  ? 'Ideal para explorar gráficos, heatmap e recordes imediatamente.'
                  : 'Explore charts, activity heatmap, and personal records right away.'}
              </div>
            </div>
            <span
              className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                loadDemo
                  ? 'bg-[var(--gm-sage)] text-[#0A0A0A]'
                  : 'border border-[var(--gm-border)]'
              }`}
            >
              {loadDemo && <Check className="w-4 h-4 stroke-[3]" />}
            </span>
          </button>

          <button
            type="submit"
            className="w-full min-h-[52px] rounded-2xl bg-[var(--gm-ember)] text-[var(--gm-on-ember)] text-base font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.99]"
          >
            <span>
              {lang === 'pt'
                ? 'Começar a Treinar'
                : lang === 'es'
                ? 'Empezar a Entrenar'
                : 'Start Training'}
            </span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
};
