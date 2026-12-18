import React, { useMemo, useRef, useState } from 'react';
import {
  Award,
  Download,
  MapPin,
  Pin,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { useGym } from '../state/GymContext';
import type { BodySex, LangPref, NoteKind, ThemePref, UnitPref } from '../types/gym';
import { AWARD_COPY, EQUIPMENT_LABELS, UI } from '../utils/i18n';
import {
  evaluateAwards,
  formatWeight,
  fromDisplayWeight,
  isoDay,
  toDisplayWeight,
} from '../utils/workoutMath';

// 1. Journal / Notes Screen
export const NotesScreen: React.FC = () => {
  const { state, saveNote, deleteNote } = useGym();
  const lang = state.settings.lang;
  const t = UI[lang];

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [kind, setKind] = useState<NoteKind>('note');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    saveNote({
      date: isoDay(new Date()),
      kind,
      title: title.trim(),
      body: body.trim(),
      pinned: false,
    });
    setTitle('');
    setBody('');
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{t.navNotes}</h1>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleAdd}
          className="lg:col-span-5 rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-5 space-y-3"
        >
          <h2 className="text-sm font-extrabold">
            {lang === 'pt' ? 'Nova anotação' : 'New note'}
          </h2>
          <div className="grid grid-cols-4 gap-1.5">
            {(['note', 'plan', 'done', 'pain'] as NoteKind[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`min-h-[38px] rounded-xl text-xs font-bold capitalize cursor-pointer ${
                  kind === k
                    ? 'bg-[var(--gm-accent)] text-[#0A0A0A]'
                    : 'bg-[var(--gm-bg-raised2)] text-[var(--gm-text-secondary)]'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={lang === 'pt' ? 'Título…' : 'Title…'}
            className="w-full min-h-[44px] rounded-xl bg-[var(--gm-bg-raised2)] px-3 text-sm font-bold"
          />
          <textarea
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={lang === 'pt' ? 'Detalhes, ajustes de técnica…' : 'Details, cues…'}
            className="w-full rounded-xl bg-[var(--gm-bg-raised2)] p-3 text-sm"
          />
          <button
            type="submit"
            className="w-full min-h-[46px] rounded-xl bg-[var(--gm-ember)] text-[var(--gm-on-ember)] font-extrabold text-sm cursor-pointer"
          >
            {lang === 'pt' ? 'Salvar Nota' : 'Save Note'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {state.notes.map((n) => (
            <div
              key={n.id}
              className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-5 space-y-2"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-[var(--gm-accent)] uppercase">
                    {n.kind} · {n.date}
                  </div>
                  <h3 className="text-base font-extrabold mt-0.5">{n.title}</h3>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Pin note"
                    onClick={() => saveNote({ ...n, pinned: !n.pinned })}
                    className={`min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center cursor-pointer ${
                      n.pinned ? 'text-[var(--gm-accent)]' : 'text-[var(--gm-text-tertiary)]'
                    }`}
                  >
                    <Pin className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete note"
                    onClick={() => deleteNote(n.id)}
                    className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-[var(--gm-text-tertiary)] hover:text-[var(--gm-danger)] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              {n.body && <p className="text-sm text-[var(--gm-text-secondary)]">{n.body}</p>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// 2. Places Screen (Equipment Profiles)
export const PlacesScreen: React.FC = () => {
  const { state, savePlace, deletePlace, updateSettings } = useGym();
  const lang = state.settings.lang;
  const t = UI[lang];

  const [name, setName] = useState('');
  const [equip, setEquip] = useState<string[]>(['Dumbbell', 'Bodyweight']);
  const allEquip = ['Barbell', 'Dumbbell', 'Cable', 'Machine', 'Bodyweight', 'Kettlebell', 'Band'];

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const id = `place_${Date.now()}`;
    savePlace({
      id,
      name: name.trim(),
      equipment: equip,
      barWeightKg: 20,
      platesKg: [20, 15, 10, 5, 2.5, 1.25],
    });
    updateSettings({ activePlaceId: id });
    setName('');
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{t.navPlaces}</h1>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-3">
          {state.places.map((p) => {
            const active = state.settings.activePlaceId === p.id;
            return (
              <div
                key={p.id}
                className={`rounded-3xl p-5 border space-y-2 ${
                  active
                    ? 'bg-[var(--gm-accent-soft)] border-[var(--gm-accent)]'
                    : 'bg-[var(--gm-bg-raised)] border-[var(--gm-border)]'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[var(--gm-accent)]" />
                    <h2 className="text-base font-extrabold">{p.name}</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateSettings({ activePlaceId: p.id })}
                      className={`min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                        active
                          ? 'bg-[var(--gm-accent)] text-[#0A0A0A]'
                          : 'bg-[var(--gm-bg-raised2)] text-[var(--gm-text)]'
                      }`}
                    >
                      {active
                        ? lang === 'pt'
                          ? 'Ativo'
                          : 'Active'
                        : lang === 'pt'
                        ? 'Usar este'
                        : 'Select'}
                    </button>
                    {state.places.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Delete ${p.name}`}
                        onClick={() => deletePlace(p.id)}
                        className="min-w-[38px] min-h-[38px] rounded-xl bg-[var(--gm-bg-raised2)] flex items-center justify-center text-[var(--gm-danger)] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs text-[var(--gm-text-secondary)]">
                  {p.equipment.map((e) => EQUIPMENT_LABELS[lang][e] ?? e).join(' · ')}
                </p>
              </div>
            );
          })}
        </div>

        <form
          onSubmit={handleAdd}
          className="lg:col-span-5 rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-5 space-y-4"
        >
          <h2 className="text-sm font-extrabold">
            {lang === 'pt' ? 'Adicionar Local / Academia' : 'Add Gym / Equipment Profile'}
          </h2>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={lang === 'pt' ? 'Ex: Academia do Prédio' : 'e.g. Home Garage'}
            className="w-full min-h-[44px] rounded-xl bg-[var(--gm-bg-raised2)] px-3 text-sm font-bold"
          />
          <div className="flex flex-wrap gap-2">
            {allEquip.map((eq) => {
              const on = equip.includes(eq);
              return (
                <button
                  key={eq}
                  type="button"
                  onClick={() =>
                    setEquip((prev) =>
                      prev.includes(eq) ? prev.filter((x) => x !== eq) : [...prev, eq]
                    )
                  }
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-bold cursor-pointer ${
                    on
                      ? 'bg-[var(--gm-accent)] text-[#0A0A0A]'
                      : 'bg-[var(--gm-bg-raised2)] text-[var(--gm-text-secondary)]'
                  }`}
                >
                  {EQUIPMENT_LABELS[lang][eq] ?? eq}
                </button>
              );
            })}
          </div>
          <button
            type="submit"
            className="w-full min-h-[46px] rounded-xl bg-[var(--gm-ember)] text-[var(--gm-on-ember)] font-extrabold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{lang === 'pt' ? 'Salvar Local' : 'Save Place'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

// 3. Body Measurements Screen
export const MeasuresScreen: React.FC = () => {
  const { state, addBodyweight, addBodyMeasure } = useGym();
  const lang = state.settings.lang;
  const units = state.settings.units;
  const t = UI[lang];

  const [bwInput, setBwInput] = useState(
    state.bodyweight.length > 0
      ? toDisplayWeight(state.bodyweight[state.bodyweight.length - 1].weightKg, units)
      : 75
  );
  const [mKey, setMKey] = useState('waist');
  const [mVal, setMVal] = useState(80);

  const measureKeys = [
    ['neck', lang === 'pt' ? 'Pescoço' : 'Neck'],
    ['shoulders', lang === 'pt' ? 'Ombros' : 'Shoulders'],
    ['chest', lang === 'pt' ? 'Peito' : 'Chest'],
    ['arm', lang === 'pt' ? 'Braço' : 'Arm'],
    ['forearm', lang === 'pt' ? 'Antebraço' : 'Forearm'],
    ['waist', lang === 'pt' ? 'Cintura' : 'Waist'],
    ['hips', lang === 'pt' ? 'Quadril' : 'Hips'],
    ['thigh', lang === 'pt' ? 'Coxa' : 'Thigh'],
    ['calf', lang === 'pt' ? 'Panturrilha' : 'Calf'],
    ['bodyfat', lang === 'pt' ? '% Gordura' : 'Body Fat %'],
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{t.navMeasures}</h1>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6 space-y-4">
          <h2 className="text-base font-extrabold">
            {lang === 'pt' ? 'Peso Corporal' : 'Bodyweight'}
          </h2>
          <div className="flex gap-2">
            <input
              aria-label="Bodyweight"
              type="number"
              step="0.1"
              value={bwInput}
              onChange={(e) => setBwInput(parseFloat(e.target.value) || 0)}
              className="flex-1 min-h-[46px] rounded-xl bg-[var(--gm-bg-raised2)] px-4 font-mono-num text-base font-bold"
            />
            <button
              type="button"
              onClick={() => addBodyweight(fromDisplayWeight(bwInput, units))}
              className="min-h-[46px] px-5 rounded-xl bg-[var(--gm-ember)] text-[var(--gm-on-ember)] font-extrabold text-sm cursor-pointer"
            >
              {lang === 'pt' ? 'Registrar' : 'Log'}
            </button>
          </div>
          <div className="space-y-2">
            {[...state.bodyweight].reverse().slice(0, 6).map((b) => (
              <div
                key={b.id}
                className="rounded-xl bg-[var(--gm-bg-raised2)] px-4 py-2.5 flex justify-between font-mono-num text-xs"
              >
                <span className="text-[var(--gm-text-secondary)]">{b.date}</span>
                <span className="font-extrabold">{formatWeight(b.weightKg, units)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6 space-y-4">
          <h2 className="text-base font-extrabold">
            {lang === 'pt' ? 'Medidas Corporais (cm / %)' : 'Body Measurements (cm / %)'}
          </h2>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Measurement type"
              value={mKey}
              onChange={(e) => setMKey(e.target.value)}
              className="min-h-[46px] rounded-xl bg-[var(--gm-bg-raised2)] px-3 text-xs font-bold"
            >
              {measureKeys.map(([k, lbl]) => (
                <option key={k} value={k}>
                  {lbl}
                </option>
              ))}
            </select>
            <input
              aria-label="Measurement value"
              type="number"
              step="0.1"
              value={mVal}
              onChange={(e) => setMVal(parseFloat(e.target.value) || 0)}
              className="flex-1 min-w-[100px] min-h-[46px] rounded-xl bg-[var(--gm-bg-raised2)] px-4 font-mono-num text-base font-bold"
            />
            <button
              type="button"
              onClick={() => addBodyMeasure(mKey, mVal)}
              className="min-h-[46px] px-5 rounded-xl bg-[var(--gm-ember)] text-[var(--gm-on-ember)] font-extrabold text-sm cursor-pointer"
            >
              {lang === 'pt' ? 'Salvar' : 'Save'}
            </button>
          </div>
          <div className="space-y-2">
            {[...state.measures].reverse().slice(0, 8).map((m) => (
              <div
                key={m.id}
                className="rounded-xl bg-[var(--gm-bg-raised2)] px-4 py-2.5 flex justify-between font-mono-num text-xs"
              >
                <span className="text-[var(--gm-text-secondary)]">
                  {measureKeys.find((x) => x[0] === m.key)?.[1] ?? m.key} · {m.date}
                </span>
                <span className="font-extrabold">
                  {m.value} {m.key === 'bodyfat' ? '%' : 'cm'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// 4. Awards Screen
export const AwardsScreen: React.FC = () => {
  const { state } = useGym();
  const lang = state.settings.lang;
  const t = UI[lang];

  const info = useMemo(
    () => evaluateAwards(state.sessions, state.routines.length, state.foodLog.length),
    [state.sessions, state.routines.length, state.foodLog.length]
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{t.navAwards}</h1>
          <p className="text-xs text-[var(--gm-text-secondary)] font-mono-num mt-0.5">
            {t.level} {info.level} · {info.xp} / {info.nextLevelXp} XP
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {info.awards.map((a) => {
          const [name, desc] = AWARD_COPY[lang][a.id] ?? [a.id, ''];
          return (
            <div
              key={a.id}
              className={`rounded-3xl p-5 border space-y-3 ${
                a.unlocked
                  ? 'bg-[var(--gm-accent-soft)] border-[var(--gm-accent)]'
                  : 'bg-[var(--gm-bg-raised)] border-[var(--gm-border)] opacity-75'
              }`}
            >
              <div className="flex items-center justify-between">
                <Award
                  className={`w-6 h-6 ${
                    a.unlocked ? 'text-[var(--gm-accent)]' : 'text-[var(--gm-text-tertiary)]'
                  }`}
                />
                <span className="font-mono-num text-xs font-bold">
                  {Math.min(a.current, a.target)}/{a.target}
                </span>
              </div>
              <div>
                <h2 className="text-base font-extrabold">{name}</h2>
                <p className="text-xs text-[var(--gm-text-secondary)] mt-0.5">{desc}</p>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[var(--gm-bg-raised2)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--gm-accent)]"
                  style={{ width: `${Math.round(a.progress * 100)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// 5. Settings & Backup Screen
export const SettingsScreen: React.FC = () => {
  const {
    state,
    updateSettings,
    exportBackupJson,
    exportWorkoutsCsv,
    importBackupJson,
    resetAllData,
    loadDemoData,
  } = useGym();
  const s = state.settings;
  const lang = s.lang;
  const t = UI[lang];
  const fileRef = useRef<HTMLInputElement>(null);
  const [importMsg, setImportMsg] = useState('');

  const downloadFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = importBackupJson(text);
    setImportMsg(
      ok
        ? lang === 'pt'
          ? 'Backup restaurado com sucesso!'
          : 'Backup restored!'
        : lang === 'pt'
        ? 'Arquivo inválido.'
        : 'Invalid backup file.'
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{t.navSettings}</h1>
        <PWAInstallButton lang={lang} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Appearance & Preferences */}
        <div className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6 space-y-5">
          <h2 className="text-base font-extrabold">
            {lang === 'pt' ? 'Preferências' : 'Preferences'}
          </h2>

          <div>
            <label htmlFor="set-name" className="block text-xs font-bold text-[var(--gm-text-secondary)] mb-1">
              {lang === 'pt' ? 'Nome do perfil' : 'Profile name'}
            </label>
            <input
              id="set-name"
              value={s.name}
              onChange={(e) => updateSettings({ name: e.target.value })}
              className="w-full min-h-[44px] rounded-xl bg-[var(--gm-bg-raised2)] px-3 text-sm font-bold"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-bold">{lang === 'pt' ? 'Tema' : 'Theme'}</span>
            <div className="flex gap-1 p-1 rounded-xl bg-[var(--gm-bg-raised2)]">
              {(['dark', 'amoled', 'light'] as ThemePref[]).map((th) => (
                <button
                  key={th}
                  type="button"
                  onClick={() => updateSettings({ theme: th })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                    s.theme === th
                      ? 'bg-[var(--gm-ember)] text-[var(--gm-on-ember)]'
                      : 'text-[var(--gm-text-secondary)]'
                  }`}
                >
                  {th}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-bold">{lang === 'pt' ? 'Idioma' : 'Language'}</span>
            <div className="flex gap-1 p-1 rounded-xl bg-[var(--gm-bg-raised2)]">
              {(['pt', 'en', 'es'] as LangPref[]).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => updateSettings({ lang: l })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase cursor-pointer ${
                    s.lang === l
                      ? 'bg-[var(--gm-ember)] text-[var(--gm-on-ember)]'
                      : 'text-[var(--gm-text-secondary)]'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-bold">{lang === 'pt' ? 'Unidades' : 'Units'}</span>
            <div className="flex gap-1 p-1 rounded-xl bg-[var(--gm-bg-raised2)]">
              {(['kg', 'lb'] as UnitPref[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => updateSettings({ units: u })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase cursor-pointer ${
                    s.units === u
                      ? 'bg-[var(--gm-ember)] text-[var(--gm-on-ember)]'
                      : 'text-[var(--gm-text-secondary)]'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-bold">{lang === 'pt' ? 'Silhueta' : 'Body map'}</span>
            <div className="flex gap-1 p-1 rounded-xl bg-[var(--gm-bg-raised2)]">
              {(['male', 'female'] as BodySex[]).map((sx) => (
                <button
                  key={sx}
                  type="button"
                  onClick={() => updateSettings({ bodySex: sx })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    s.bodySex === sx
                      ? 'bg-[var(--gm-ember)] text-[var(--gm-on-ember)]'
                      : 'text-[var(--gm-text-secondary)]'
                  }`}
                >
                  {sx === 'male' ? (lang === 'pt' ? 'Masc' : 'Male') : lang === 'pt' ? 'Fem' : 'Female'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <label htmlFor="set-rest" className="text-sm font-bold">
              {lang === 'pt' ? 'Descanso padrão (seg)' : 'Default rest (sec)'}
            </label>
            <input
              id="set-rest"
              type="number"
              min={15}
              max={600}
              step={15}
              value={s.defaultRestSec}
              onChange={(e) =>
                updateSettings({ defaultRestSec: Math.max(15, parseInt(e.target.value, 10) || 90) })
              }
              className="w-24 min-h-[40px] rounded-xl bg-[var(--gm-bg-raised2)] px-3 text-right font-mono-num text-sm font-bold"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-bold">
              {lang === 'pt' ? 'Som do timer' : 'Rest timer chime'}
            </span>
            <button
              type="button"
              onClick={() => updateSettings({ soundOn: !s.soundOn })}
              className={`min-h-[38px] px-4 rounded-xl text-xs font-extrabold cursor-pointer ${
                s.soundOn
                  ? 'bg-[var(--gm-sage)] text-[#0A0A0A]'
                  : 'bg-[var(--gm-bg-raised2)] text-[var(--gm-text-secondary)]'
              }`}
            >
              {s.soundOn ? (lang === 'pt' ? 'Ativo' : 'On') : lang === 'pt' ? 'Mudo' : 'Off'}
            </button>
          </div>
        </div>

        {/* Data & Backups */}
        <div className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6 space-y-4">
          <h2 className="text-base font-extrabold">
            {lang === 'pt' ? 'Seus Dados (100% Offline)' : 'Your Data (100% Offline)'}
          </h2>
          <p className="text-xs text-[var(--gm-text-secondary)] leading-relaxed">
            {lang === 'pt'
              ? 'Seus treinos, rotinas, medidas e alimentação ficam salvos apenas no armazenamento local do seu navegador. Faça backups em JSON ou exporte em CSV quando quiser.'
              : 'All workouts, routines, measurements, and nutrition entries stay strictly on your device. Export JSON backups or CSV anytime.'}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={() =>
                downloadFile(`gymmane-backup-${isoDay(new Date())}.json`, exportBackupJson(), 'application/json')
              }
              className="min-h-[46px] px-4 rounded-xl bg-[var(--gm-bg-raised2)] text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer hover:opacity-90"
            >
              <Download className="w-4 h-4 text-[var(--gm-accent)]" />
              <span>{lang === 'pt' ? 'Exportar Backup JSON' : 'Export JSON Backup'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                downloadFile(`gymmane-workouts-${isoDay(new Date())}.csv`, exportWorkoutsCsv(), 'text/csv')
              }
              className="min-h-[46px] px-4 rounded-xl bg-[var(--gm-bg-raised2)] text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer hover:opacity-90"
            >
              <Download className="w-4 h-4 text-[var(--gm-sage)]" />
              <span>{lang === 'pt' ? 'Exportar Treinos CSV' : 'Export CSV'}</span>
            </button>

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="min-h-[46px] px-4 rounded-xl bg-[var(--gm-bg-raised2)] text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer hover:opacity-90"
            >
              <Upload className="w-4 h-4 text-[var(--gm-info)]" />
              <span>{lang === 'pt' ? 'Restaurar JSON' : 'Restore JSON'}</span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              onChange={handleImport}
              className="hidden"
            />

            <button
              type="button"
              onClick={loadDemoData}
              className="min-h-[46px] px-4 rounded-xl bg-[var(--gm-bg-raised2)] text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer hover:opacity-90"
            >
              <RotateCcw className="w-4 h-4 text-[var(--gm-warn)]" />
              <span>{lang === 'pt' ? 'Carregar Dados Demo' : 'Load Demo Data'}</span>
            </button>
          </div>

          {importMsg && (
            <p className="text-xs font-bold text-[var(--gm-sage)]">{importMsg}</p>
          )}

          <div className="pt-4 border-t border-[var(--gm-border)]">
            <button
              type="button"
              onClick={resetAllData}
              className="w-full min-h-[46px] rounded-xl bg-[var(--gm-danger)]/15 text-[var(--gm-danger)] text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>{lang === 'pt' ? 'Apagar todos os dados' : 'Delete all data'}</span>
            </button>
          </div>
        </div>

        {/* Credits & License */}
        <div className="rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6 space-y-2.5 lg:col-span-2">
          <h2 className="text-base font-extrabold">
            {lang === 'pt' ? 'Créditos e Licença' : 'Credits & License'}
          </h2>
          <p className="text-xs text-[var(--gm-text-secondary)] leading-relaxed">
            {lang === 'pt' ? (
              <>
                <strong className="text-[var(--gm-text)]">Based on GymMane by InlitX</strong> (
                <a
                  href="https://github.com/InlitX/GymMane"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[var(--gm-accent)] underline"
                >
                  github.com/InlitX/GymMane
                </a>
                ), distribuído sob a licença <strong className="text-[var(--gm-text)]">GNU GPL-3.0</strong>.
              </>
            ) : (
              <>
                <strong className="text-[var(--gm-text)]">Based on GymMane by InlitX</strong> (
                <a
                  href="https://github.com/InlitX/GymMane"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[var(--gm-accent)] underline"
                >
                  github.com/InlitX/GymMane
                </a>
                ), distributed under the <strong className="text-[var(--gm-text)]">GNU GPL-3.0</strong> license.
              </>
            )}
          </p>
          <p className="text-xs text-[var(--gm-text-secondary)] leading-relaxed">
            {lang === 'pt'
              ? 'Ilustrações de exercícios originadas de Workout Guide (Bryl Lim) e Everkinetic sob licença CC BY-SA 4.0.'
              : 'Exercise illustrations originate from Workout Guide (Bryl Lim) and Everkinetic under CC BY-SA 4.0.'}
          </p>
        </div>
      </div>
    </div>
  );
};
