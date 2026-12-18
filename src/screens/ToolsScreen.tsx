import React, { useState } from 'react';
import { useGym } from '../state/GymContext';
import {
  calcBmi,
  calcBodyFatNavy,
  calcDots,
  calcEstimated1RM,
  calcFfmi,
  calcPercentageOf1RM,
  calcPlatesPerSide,
  calcProteinRange,
  calcRpeTargetWeight,
  calcTdee,
  calcWarmupRamp,
  calcWaterLiters,
  calcWilks,
  DEFAULT_PLATES_KG,
  DEFAULT_PLATES_LB,
} from '../utils/calculators';
import { UI } from '../utils/i18n';

type ToolId =
  | 'rm'
  | 'plate'
  | 'warmup'
  | 'rpe'
  | 'dots'
  | 'wilks'
  | 'bmi'
  | 'bf'
  | 'ffmi'
  | 'cal'
  | 'protein'
  | 'water';

const TOOL_META: { id: ToolId; pt: string; en: string; descPt: string; descEn: string }[] = [
  { id: 'rm', pt: '1RM Estimado', en: '1RM Calculator', descPt: 'Força máxima e % de carga', descEn: 'Max lift & % table' },
  { id: 'plate', pt: 'Anilhas na Barra', en: 'Plate Loader', descPt: 'Peso exato por lado', descEn: 'Plates per side' },
  { id: 'warmup', pt: 'Rampa de Aquecimento', en: 'Warm-up Ramp', descPt: 'Séries progressivas', descEn: 'Progressive warm-up' },
  { id: 'rpe', pt: 'Carga por RPE', en: 'RPE Target', descPt: 'Ajuste por esforço', descEn: 'Weight by RPE/reps' },
  { id: 'dots', pt: 'Pontos DOTS', en: 'DOTS Score', descPt: 'Força relativa (IPF)', descEn: 'Relative powerlifting' },
  { id: 'wilks', pt: 'Pontos Wilks', en: 'Wilks Score', descPt: 'Comparativo de força', descEn: 'Classic strength index' },
  { id: 'bmi', pt: 'IMC', en: 'BMI', descPt: 'Índice de massa corporal', descEn: 'Body mass index' },
  { id: 'bf', pt: '% Gordura (Navy)', en: 'Body Fat %', descPt: 'Fórmula de medidas', descEn: 'Circumference method' },
  { id: 'ffmi', pt: 'FFMI', en: 'FFMI', descPt: 'Massa livre de gordura', descEn: 'Fat-free mass index' },
  { id: 'cal', pt: 'Calorias (TDEE)', en: 'TDEE Calories', descPt: 'Gasto energético diário', descEn: 'Daily energy expenditure' },
  { id: 'protein', pt: 'Proteína Diária', en: 'Protein Target', descPt: 'Faixa recomendada', descEn: 'Daily intake range' },
  { id: 'water', pt: 'Hidratação', en: 'Water Intake', descPt: 'Litros por dia', descEn: 'Daily liters' },
];

export const ToolsScreen: React.FC = () => {
  const { state } = useGym();
  const lang = state.settings.lang;
  const units = state.settings.units;
  const t = UI[lang];

  const [activeTool, setActiveTool] = useState<ToolId>('rm');

  // Shared calculator inputs
  const [weight, setWeight] = useState(100);
  const [reps, setReps] = useState(5);
  const [pct, setPct] = useState(85);
  const [barW, setBarW] = useState(20);
  const [rpeDone, setRpeDone] = useState(8.5);
  const [targetReps, setTargetReps] = useState(8);
  const [targetRpe, setTargetRpe] = useState(8);

  const [sex, setSex] = useState<'male' | 'female'>(state.settings.bodySex);
  const [bw, setBw] = useState(78);
  const [heightCm, setHeightCm] = useState(178);
  const [age, setAge] = useState(27);
  const [waistCm, setWaistCm] = useState(81);
  const [neckCm, setNeckCm] = useState(38);
  const [hipCm, setHipCm] = useState(96);
  const [bfPct, setBfPct] = useState(15);
  const [squat, setSquat] = useState(140);
  const [bench, setBench] = useState(100);
  const [deadlift, setDeadlift] = useState(180);
  const [activity, setActivity] = useState(1.55);
  const [goal, setGoal] = useState<'lose' | 'maintain' | 'gain'>('gain');
  const [trainMin, setTrainMin] = useState(60);

  const renderResult = (): { big: string; sub: string } => {
    switch (activeTool) {
      case 'rm': {
        const rm = calcEstimated1RM(weight, reps);
        const pctW = calcPercentageOf1RM(rm, pct);
        return {
          big: `${rm} ${units}`,
          sub: `${pct}% = ${pctW} ${units}`,
        };
      }
      case 'plate': {
        const p = calcPlatesPerSide(
          weight,
          barW,
          units === 'kg' ? DEFAULT_PLATES_KG : DEFAULT_PLATES_LB
        );
        return {
          big: `${p.loadedTotal} ${units}`,
          sub:
            p.perSide.length > 0
              ? p.perSide.map((x) => `${x.count}×${x.weight}${units}`).join(' + ')
              : lang === 'pt'
              ? 'Apenas a barra'
              : 'Bar only',
        };
      }
      case 'warmup': {
        const sets = calcWarmupRamp(weight, barW);
        return {
          big: `${weight} ${units}`,
          sub: sets.map((s) => `${s.weight}${units}×${s.reps}`).join(' → '),
        };
      }
      case 'rpe': {
        const w = calcRpeTargetWeight(weight, reps, rpeDone, targetReps, targetRpe);
        return {
          big: `${w} ${units}`,
          sub: `${targetReps} reps @ RPE ${targetRpe}`,
        };
      }
      case 'dots':
        return {
          big: String(calcDots(bw, squat + bench + deadlift, sex)),
          sub: `Total ${squat + bench + deadlift} kg`,
        };
      case 'wilks':
        return {
          big: String(calcWilks(bw, squat + bench + deadlift, sex)),
          sub: `Total ${squat + bench + deadlift} kg`,
        };
      case 'bmi': {
        const b = calcBmi(bw, heightCm);
        return { big: String(b.bmi), sub: b.category.toUpperCase() };
      }
      case 'bf':
        return {
          big: `${calcBodyFatNavy(sex, heightCm, waistCm, neckCm, hipCm)}%`,
          sub: 'US Navy Method',
        };
      case 'ffmi':
        return {
          big: String(calcFfmi(bw, heightCm, bfPct)),
          sub: lang === 'pt' ? 'Índice ajustado pela altura' : 'Normalized FFMI',
        };
      case 'cal': {
        const c = calcTdee(sex, bw, heightCm, age, activity);
        return {
          big: `${c.tdee} kcal`,
          sub: `BMR ${c.bmr} kcal`,
        };
      }
      case 'protein': {
        const [lo, hi] = calcProteinRange(bw, goal);
        return { big: `${lo}–${hi} g`, sub: lang === 'pt' ? 'Por dia' : 'Per day' };
      }
      case 'water':
        return {
          big: `${calcWaterLiters(bw, trainMin)} L`,
          sub: `${bw} kg · ${trainMin} min`,
        };
    }
  };

  const result = renderResult();
  const numInput = (
    id: string,
    label: string,
    val: number,
    onChange: (n: number) => void,
    step = 1
  ) => (
    <div className="flex items-center justify-between gap-3 py-2 border-b border-[var(--gm-border)] last:border-b-0">
      <label htmlFor={id} className="text-sm font-bold text-[var(--gm-text)]">
        {label}
      </label>
      <input
        id={id}
        type="number"
        step={step}
        value={val}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        className="w-28 min-h-[42px] rounded-xl bg-[var(--gm-bg-raised2)] px-3 text-right font-mono-num text-sm font-extrabold focus:outline-none focus:ring-2 focus:ring-[var(--gm-accent)]"
      />
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{t.navTools}</h1>
        <p className="text-xs text-[var(--gm-text-secondary)] mt-0.5">
          {lang === 'pt'
            ? 'Todas as 12 calculadoras de força, carga e composição corporal.'
            : 'All 12 strength, plate loading, and body composition calculators.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Selector Grid */}
        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3">
          {TOOL_META.map((tool) => {
            const active = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => setActiveTool(tool.id)}
                className={`min-h-[82px] rounded-2xl p-4 text-left border cursor-pointer transition-colors ${
                  active
                    ? 'bg-[var(--gm-accent-soft)] border-[var(--gm-accent)] text-[var(--gm-text)]'
                    : 'bg-[var(--gm-bg-raised)] border-[var(--gm-border)] hover:border-[var(--gm-accent)]'
                }`}
              >
                <div className="text-sm font-extrabold">
                  {lang === 'pt' ? tool.pt : tool.en}
                </div>
                <div className="text-xs text-[var(--gm-text-secondary)] mt-1">
                  {lang === 'pt' ? tool.descPt : tool.descEn}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Calculator Panel */}
        <div className="lg:col-span-5 rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6 space-y-5">
          <div className="rounded-2xl bg-[var(--gm-bg-raised2)] p-5 text-center space-y-1">
            <div className="text-xs font-bold uppercase text-[var(--gm-text-tertiary)]">
              {lang === 'pt' ? 'Resultado' : 'Result'}
            </div>
            <div className="font-mono-num text-3xl sm:text-4xl font-extrabold text-[var(--gm-accent)]">
              {result.big}
            </div>
            <div className="text-xs font-semibold text-[var(--gm-text-secondary)]">{result.sub}</div>
          </div>

          <div>
            {(activeTool === 'rm' || activeTool === 'rpe') && (
              <>
                {numInput('t-w', `${t.weight} (${units})`, weight, setWeight, 2.5)}
                {numInput('t-r', t.reps, reps, setReps, 1)}
              </>
            )}
            {activeTool === 'rm' && numInput('t-pct', '% 1RM', pct, setPct, 5)}
            {activeTool === 'rpe' && (
              <>
                {numInput('t-rpe', 'RPE', rpeDone, setRpeDone, 0.5)}
                {numInput('t-tr', lang === 'pt' ? 'Reps alvo' : 'Target reps', targetReps, setTargetReps, 1)}
                {numInput('t-trpe', lang === 'pt' ? 'RPE alvo' : 'Target RPE', targetRpe, setTargetRpe, 0.5)}
              </>
            )}
            {(activeTool === 'plate' || activeTool === 'warmup') && (
              <>
                {numInput('t-pw', `${lang === 'pt' ? 'Carga alvo' : 'Target weight'} (${units})`, weight, setWeight, 2.5)}
                {numInput('t-bar', `${lang === 'pt' ? 'Barra' : 'Bar'} (${units})`, barW, setBarW, 2.5)}
              </>
            )}
            {(activeTool === 'dots' || activeTool === 'wilks' || activeTool === 'bf' || activeTool === 'cal') && (
              <div className="flex items-center justify-between py-2 border-b border-[var(--gm-border)]">
                <span className="text-sm font-bold">{lang === 'pt' ? 'Sexo' : 'Sex'}</span>
                <div className="flex gap-1 p-1 rounded-xl bg-[var(--gm-bg-raised2)]">
                  {(['male', 'female'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSex(s)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                        sex === s ? 'bg-[var(--gm-ember)] text-[var(--gm-on-ember)]' : ''
                      }`}
                    >
                      {s === 'male' ? 'M' : 'F'}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {(activeTool === 'dots' || activeTool === 'wilks') && (
              <>
                {numInput('t-bw', `${lang === 'pt' ? 'Peso corporal' : 'Bodyweight'} (kg)`, bw, setBw, 0.5)}
                {numInput('t-sq', 'Squat (kg)', squat, setSquat, 2.5)}
                {numInput('t-bn', 'Bench (kg)', bench, setBench, 2.5)}
                {numInput('t-dl', 'Deadlift (kg)', deadlift, setDeadlift, 2.5)}
              </>
            )}
            {(activeTool === 'bmi' || activeTool === 'ffmi' || activeTool === 'cal' || activeTool === 'protein' || activeTool === 'water') &&
              numInput('t-bw2', `${lang === 'pt' ? 'Peso corporal' : 'Bodyweight'} (kg)`, bw, setBw, 0.5)}
            {(activeTool === 'bmi' || activeTool === 'bf' || activeTool === 'ffmi' || activeTool === 'cal') &&
              numInput('t-ht', `${lang === 'pt' ? 'Altura' : 'Height'} (cm)`, heightCm, setHeightCm, 1)}
            {activeTool === 'bf' && (
              <>
                {numInput('t-waist', `${lang === 'pt' ? 'Cintura' : 'Waist'} (cm)`, waistCm, setWaistCm, 0.5)}
                {numInput('t-neck', `${lang === 'pt' ? 'Pescoço' : 'Neck'} (cm)`, neckCm, setNeckCm, 0.5)}
                {sex === 'female' &&
                  numInput('t-hip', `${lang === 'pt' ? 'Quadril' : 'Hip'} (cm)`, hipCm, setHipCm, 0.5)}
              </>
            )}
            {activeTool === 'ffmi' && numInput('t-bf', '% Gordura / BF%', bfPct, setBfPct, 0.5)}
            {activeTool === 'cal' && (
              <>
                {numInput('t-age', lang === 'pt' ? 'Idade' : 'Age', age, setAge, 1)}
                <div className="flex items-center justify-between py-2">
                  <label htmlFor="t-act" className="text-sm font-bold">
                    {lang === 'pt' ? 'Atividade' : 'Activity'}
                  </label>
                  <select
                    id="t-act"
                    value={activity}
                    onChange={(e) => setActivity(parseFloat(e.target.value))}
                    className="min-h-[40px] rounded-xl bg-[var(--gm-bg-raised2)] px-3 text-xs font-bold"
                  >
                    <option value={1.2}>1.2 · Sedentary</option>
                    <option value={1.375}>1.375 · Light</option>
                    <option value={1.55}>1.55 · Moderate</option>
                    <option value={1.725}>1.725 · Heavy</option>
                  </select>
                </div>
              </>
            )}
            {activeTool === 'protein' && (
              <div className="flex items-center justify-between py-2">
                <span className="text-sm font-bold">{lang === 'pt' ? 'Objetivo' : 'Goal'}</span>
                <select
                  aria-label="Goal"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value as 'lose' | 'maintain' | 'gain')}
                  className="min-h-[40px] rounded-xl bg-[var(--gm-bg-raised2)] px-3 text-xs font-bold"
                >
                  <option value="lose">{lang === 'pt' ? 'Cut / Definir' : 'Fat Loss'}</option>
                  <option value="maintain">{lang === 'pt' ? 'Manter' : 'Maintain'}</option>
                  <option value="gain">{lang === 'pt' ? 'Ganhar massa' : 'Muscle Gain'}</option>
                </select>
              </div>
            )}
            {activeTool === 'water' &&
              numInput('t-min', lang === 'pt' ? 'Treino (min/dia)' : 'Workout (min/day)', trainMin, setTrainMin, 10)}
          </div>
        </div>
      </div>
    </div>
  );
};
