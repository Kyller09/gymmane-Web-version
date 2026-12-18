import React, { useMemo } from 'react';
import bodySvgData from '../data/bodySvg.json';
import type { BodySex, MuscleId } from '../types/gym';
import { MUSCLE_LABELS } from '../utils/i18n';
import type { LangPref } from '../types/gym';

interface BodySvgShape {
  viewW: number;
  viewH: number;
  baseMain: string[];
  baseLite: string[];
  fills: Record<string, string[]>;
}

const DATA = bodySvgData as Record<BodySex, BodySvgShape>;

interface BodyMapProps {
  sex: BodySex;
  lang: LangPref;
  selected?: string[];
  heat?: Record<string, number>;
  onToggle?: (muscle: MuscleId) => void;
  view?: 'both' | 'front' | 'back';
  compact?: boolean;
  className?: string;
}

const MUSCLE_ORDER: MuscleId[] = [
  'chest',
  'shoulders',
  'biceps',
  'forearm',
  'abdomen',
  'obliques',
  'quads',
  'trapezius',
  'back',
  'lowerback',
  'triceps',
  'glutes',
  'hamstrings',
  'calves',
];

export const BodyMap: React.FC<BodyMapProps> = ({
  sex,
  lang,
  selected = [],
  heat,
  onToggle,
  view = 'both',
  compact = false,
  className = '',
}) => {
  const shape = DATA[sex] ?? DATA.male;
  const maxHeat = useMemo(() => {
    if (!heat) return 0;
    return Math.max(0, ...Object.values(heat));
  }, [heat]);

  const viewBox =
    view === 'front'
      ? `0 0 ${shape.viewW / 2} ${shape.viewH}`
      : view === 'back'
      ? `${shape.viewW / 2} 0 ${shape.viewW / 2} ${shape.viewH}`
      : `0 0 ${shape.viewW} ${shape.viewH}`;

  const getFill = (muscle: string): string => {
    if (selected.includes(muscle)) {
      return 'var(--gm-accent)';
    }
    if (heat && maxHeat > 0) {
      const val = heat[muscle] ?? 0;
      if (val <= 0) return 'var(--gm-heat-empty)';
      const ratio = Math.min(1, val / maxHeat);
      if (ratio < 0.25) return 'color-mix(in srgb, var(--gm-accent) 30%, var(--gm-heat-empty))';
      if (ratio < 0.55) return 'color-mix(in srgb, var(--gm-accent) 55%, var(--gm-heat-empty))';
      if (ratio < 0.8) return 'color-mix(in srgb, var(--gm-accent) 80%, var(--gm-heat-empty))';
      return 'var(--gm-accent)';
    }
    return 'var(--gm-bg-raised2)';
  };

  return (
    <div className={`w-full flex flex-col items-center ${className}`}>
      <svg
        viewBox={viewBox}
        className={`w-full ${compact ? 'max-h-52' : 'max-h-[340px]'} select-none`}
        role="img"
        aria-label={lang === 'pt' ? 'Mapa anatômico de músculos' : 'Anatomical muscle map'}
      >
        {/* Base body silhouette */}
        <g fill="var(--gm-bg-raised2)" opacity="0.9">
          {shape.baseMain.map((d, idx) => (
            <path key={`bm-${idx}`} d={d} />
          ))}
        </g>
        <g fill="var(--gm-border)" opacity="0.55">
          {shape.baseLite.map((d, idx) => (
            <path key={`bl-${idx}`} d={d} />
          ))}
        </g>

        {/* Interactive muscle groups */}
        {MUSCLE_ORDER.map((muscle) => {
          const paths = shape.fills[muscle] ?? [];
          if (paths.length === 0) return null;
          const isSelected = selected.includes(muscle);
          const fill = getFill(muscle);
          return (
            <g
              key={muscle}
              onClick={onToggle ? () => onToggle(muscle) : undefined}
              className={onToggle ? 'cursor-pointer transition-opacity hover:opacity-90' : undefined}
              role={onToggle ? 'button' : undefined}
              tabIndex={onToggle ? 0 : undefined}
              aria-label={onToggle ? MUSCLE_LABELS[lang][muscle] : undefined}
              aria-pressed={onToggle ? isSelected : undefined}
              onKeyDown={
                onToggle
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onToggle(muscle);
                      }
                    }
                  : undefined
              }
            >
              {paths.map((d, idx) => (
                <path
                  key={`${muscle}-${idx}`}
                  d={d}
                  fill={fill}
                  stroke={isSelected ? 'var(--gm-text)' : 'var(--gm-bg)'}
                  strokeWidth={isSelected ? 1.8 : 0.7}
                />
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
