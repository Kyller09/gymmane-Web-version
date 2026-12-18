import React, { useMemo, useState } from 'react';
import { Droplets, Plus, Search, Trash2, X } from 'lucide-react';
import foodsJson from '../data/foods.json';
import { useGym } from '../state/GymContext';
import type { FoodItem, MealSlot } from '../types/gym';
import { UI } from '../utils/i18n';
import { isoDay } from '../utils/workoutMath';

const FOODS = foodsJson as FoodItem[];

const SLOTS: { id: MealSlot; pt: string; en: string; es: string }[] = [
  { id: 'breakfast', pt: 'Café da Manhã', en: 'Breakfast', es: 'Desayuno' },
  { id: 'lunch', pt: 'Almoço', en: 'Lunch', es: 'Almuerzo' },
  { id: 'dinner', pt: 'Jantar', en: 'Dinner', es: 'Cena' },
  { id: 'snack', pt: 'Lanches', en: 'Snacks', es: 'Merienda' },
];

export const NutritionScreen: React.FC = () => {
  const { state, addFoodEntry, removeFoodEntry, addWater, updateNutritionGoals } = useGym();
  const lang = state.settings.lang;
  const t = UI[lang];
  const todayStr = isoDay(new Date());

  const [query, setQuery] = useState('');
  const [slot, setSlot] = useState<MealSlot>('lunch');
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [grams, setGrams] = useState(100);
  const [showGoals, setShowGoals] = useState(false);

  const todayEntries = useMemo(
    () => state.foodLog.filter((f) => f.date === todayStr),
    [state.foodLog, todayStr]
  );

  const totals = useMemo(() => {
    return todayEntries.reduce(
      (acc, e) => ({
        kcal: acc.kcal + e.kcal,
        protein: acc.protein + e.protein,
        carbs: acc.carbs + e.carbs,
        fat: acc.fat + e.fat,
      }),
      { kcal: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }, [todayEntries]);

  const waterMl = state.waterLog[todayStr] ?? 0;

  const matchingFoods = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FOODS.slice(0, 24);
    return FOODS.filter(
      (f) =>
        f.pt.toLowerCase().includes(q) ||
        f.en.toLowerCase().includes(q) ||
        f.es.toLowerCase().includes(q)
    ).slice(0, 30);
  }, [query]);

  const foodName = (f: FoodItem) => (lang === 'pt' ? f.pt : lang === 'es' ? f.es : f.en);

  const handleLogFood = () => {
    if (!selectedFood || grams <= 0) return;
    const factor = grams / 100;
    addFoodEntry({
      date: todayStr,
      foodId: selectedFood.id,
      name: foodName(selectedFood),
      slot,
      grams,
      kcal: Math.round(selectedFood.kcal * factor),
      protein: Math.round(selectedFood.protein * factor * 10) / 10,
      carbs: Math.round(selectedFood.carbs * factor * 10) / 10,
      fat: Math.round(selectedFood.fat * factor * 10) / 10,
    });
    setSelectedFood(null);
  };

  const goals = state.nutritionGoals;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{t.navNutrition}</h1>
          <p className="text-xs text-[var(--gm-text-secondary)] mt-0.5">
            {FOODS.length} {lang === 'pt' ? 'alimentos offline' : 'offline foods catalog'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowGoals(true)}
          className="min-h-[42px] px-4 rounded-xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] text-xs font-bold cursor-pointer hover:border-[var(--gm-accent)]"
        >
          {lang === 'pt' ? 'Metas Diárias' : 'Daily Goals'}
        </button>
      </div>

      {/* Macro Summary + Water */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            {
              label: 'kcal',
              val: Math.round(totals.kcal),
              goal: goals.kcal,
              color: 'var(--gm-accent)',
            },
            {
              label: lang === 'pt' ? 'Proteína (g)' : 'Protein (g)',
              val: Math.round(totals.protein),
              goal: goals.protein,
              color: 'var(--gm-sage)',
            },
            {
              label: lang === 'pt' ? 'Carboidratos (g)' : 'Carbs (g)',
              val: Math.round(totals.carbs),
              goal: goals.carbs,
              color: 'var(--gm-info)',
            },
            {
              label: lang === 'pt' ? 'Gorduras (g)' : 'Fat (g)',
              val: Math.round(totals.fat),
              goal: goals.fat,
              color: 'var(--gm-warn)',
            },
          ].map((m) => {
            const pct = Math.min(100, Math.round((m.val / Math.max(1, m.goal)) * 100));
            return (
              <div key={m.label} className="space-y-2">
                <div className="text-xs font-bold text-[var(--gm-text-secondary)]">{m.label}</div>
                <div className="font-mono-num text-xl font-extrabold">
                  {m.val}
                  <span className="text-xs text-[var(--gm-text-tertiary)]">/{m.goal}</span>
                </div>
                <div className="w-full h-2 rounded-full bg-[var(--gm-bg-raised2)] overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${pct}%`, backgroundColor: m.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-4 rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Droplets className="w-5 h-5 text-[var(--gm-info)]" />
              <span className="text-sm font-extrabold">
                {lang === 'pt' ? 'Água' : 'Water'}
              </span>
            </div>
            <span className="font-mono-num text-lg font-extrabold">
              {(waterMl / 1000).toFixed(2)} / {(goals.waterMl / 1000).toFixed(1)} L
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[250, 500, -250].map((delta) => (
              <button
                key={delta}
                type="button"
                onClick={() => addWater(todayStr, delta)}
                className="min-h-[42px] rounded-xl bg-[var(--gm-bg-raised2)] font-mono-num text-xs font-extrabold cursor-pointer hover:opacity-90"
              >
                {delta > 0 ? `+${delta}ml` : `${delta}ml`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Food Search & Today's Meals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold">
              {lang === 'pt' ? 'Adicionar Alimento' : 'Add Food'}
            </h2>
            <select
              aria-label="Meal slot"
              value={slot}
              onChange={(e) => setSlot(e.target.value as MealSlot)}
              className="min-h-[38px] rounded-xl bg-[var(--gm-bg-raised2)] px-2.5 text-xs font-bold"
            >
              {SLOTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {lang === 'pt' ? s.pt : lang === 'es' ? s.es : s.en}
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[var(--gm-text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === 'pt' ? 'Buscar alimento (ex: Banana, Frango)…' : 'Search food…'}
              className="w-full min-h-[44px] rounded-xl bg-[var(--gm-bg-raised2)] pl-10 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--gm-accent)]"
            />
          </div>

          <div className="max-h-[380px] overflow-y-auto space-y-2 pr-1">
            {matchingFoods.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setSelectedFood(f);
                  setGrams(f.grams || 100);
                }}
                className="w-full min-h-[54px] rounded-xl bg-[var(--gm-bg-raised2)] px-3.5 py-2 flex items-center justify-between gap-3 text-left cursor-pointer hover:opacity-90"
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate">{foodName(f)}</div>
                  <div className="text-xs text-[var(--gm-text-secondary)] font-mono-num">
                    {f.kcal} kcal · P {f.protein}g · C {f.carbs}g · G {f.fat}g / 100g
                  </div>
                </div>
                <Plus className="w-4 h-4 text-[var(--gm-accent)] shrink-0" />
              </button>
            ))}
          </div>
        </div>

        {/* Meals Log */}
        <div className="lg:col-span-7 space-y-3">
          {SLOTS.map((s) => {
            const list = todayEntries.filter((e) => e.slot === s.id);
            const slotKcal = list.reduce((a, e) => a + e.kcal, 0);
            return (
              <div
                key={s.id}
                className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold">
                    {lang === 'pt' ? s.pt : lang === 'es' ? s.es : s.en}
                  </h3>
                  <span className="font-mono-num text-xs font-bold text-[var(--gm-text-secondary)]">
                    {slotKcal} kcal
                  </span>
                </div>
                {list.length === 0 ? (
                  <p className="text-xs text-[var(--gm-text-tertiary)]">
                    {lang === 'pt' ? 'Nenhum item registrado.' : 'Nothing logged yet.'}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {list.map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded-xl bg-[var(--gm-bg-raised2)] px-3.5 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold truncate">{entry.name}</div>
                          <div className="text-xs text-[var(--gm-text-secondary)] font-mono-num">
                            {entry.grams}g · {entry.kcal} kcal · P {entry.protein}g · C {entry.carbs}g
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${entry.name}`}
                          onClick={() => removeFoodEntry(entry.id)}
                          className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[var(--gm-text-tertiary)] hover:text-[var(--gm-danger)] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Food Portion Modal */}
      {selectedFood && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold truncate pr-2">{foodName(selectedFood)}</h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setSelectedFood(null)}
                className="min-w-[40px] min-h-[40px] rounded-full bg-[var(--gm-bg-raised2)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label htmlFor="food-grams" className="block text-xs font-bold mb-1">
                {lang === 'pt' ? 'Quantidade (g)' : 'Amount (g)'}
              </label>
              <input
                id="food-grams"
                type="number"
                min={1}
                value={grams}
                onChange={(e) => setGrams(Math.max(1, parseInt(e.target.value, 10) || 0))}
                className="w-full min-h-[46px] rounded-xl bg-[var(--gm-bg-raised2)] px-4 font-mono-num text-base font-bold"
              />
            </div>
            <div className="rounded-2xl bg-[var(--gm-bg-raised2)] p-3.5 text-xs font-mono-num flex justify-between">
              <span>{Math.round((selectedFood.kcal * grams) / 100)} kcal</span>
              <span>P {((selectedFood.protein * grams) / 100).toFixed(1)}g</span>
              <span>C {((selectedFood.carbs * grams) / 100).toFixed(1)}g</span>
              <span>G {((selectedFood.fat * grams) / 100).toFixed(1)}g</span>
            </div>
            <button
              type="button"
              onClick={handleLogFood}
              className="w-full min-h-[48px] rounded-2xl bg-[var(--gm-ember)] text-[var(--gm-on-ember)] font-extrabold text-sm cursor-pointer"
            >
              {lang === 'pt' ? 'Registrar' : 'Log Food'}
            </button>
          </div>
        </div>
      )}

      {/* Goals Modal */}
      {showGoals && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">
                {lang === 'pt' ? 'Metas Diárias' : 'Daily Goals'}
              </h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowGoals(false)}
                className="min-w-[40px] min-h-[40px] rounded-full bg-[var(--gm-bg-raised2)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {(
              [
                ['kcal', 'kcal'],
                ['protein', lang === 'pt' ? 'Proteína (g)' : 'Protein (g)'],
                ['carbs', lang === 'pt' ? 'Carboidratos (g)' : 'Carbs (g)'],
                ['fat', lang === 'pt' ? 'Gorduras (g)' : 'Fat (g)'],
                ['waterMl', lang === 'pt' ? 'Água (ml)' : 'Water (ml)'],
              ] as const
            ).map(([k, label]) => (
              <div key={k} className="flex items-center justify-between gap-3">
                <label htmlFor={`goal-${k}`} className="text-xs font-bold">
                  {label}
                </label>
                <input
                  id={`goal-${k}`}
                  type="number"
                  value={goals[k]}
                  onChange={(e) =>
                    updateNutritionGoals({ [k]: Math.max(0, parseInt(e.target.value, 10) || 0) })
                  }
                  className="w-28 min-h-[40px] rounded-xl bg-[var(--gm-bg-raised2)] px-3 text-right font-mono-num text-sm font-bold"
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
