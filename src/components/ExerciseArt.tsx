import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Dumbbell } from 'lucide-react';

interface ParsedArt {
  frames: string[];
  viewBox: string;
}

const artCache = new Map<string, ParsedArt>();
const artPending = new Map<string, Promise<ParsedArt | null>>();

function computeSvgBounds(frames: string[]): string {
  if (typeof document === 'undefined' || frames.length === 0) {
    return '0 0 512 512';
  }
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 512 512');
  svg.style.position = 'fixed';
  svg.style.left = '-99999px';
  svg.style.top = '-99999px';
  svg.style.width = '512px';
  svg.style.height = '512px';
  svg.style.visibility = 'hidden';
  svg.style.pointerEvents = 'none';

  const path = document.createElementNS(ns, 'path');
  svg.appendChild(path);

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  try {
    document.body.appendChild(svg);
    for (const d of frames) {
      path.setAttribute('d', d);
      const box = path.getBBox();
      if (box.width > 0 || box.height > 0) {
        if (box.x < minX) minX = box.x;
        if (box.y < minY) minY = box.y;
        if (box.x + box.width > maxX) maxX = box.x + box.width;
        if (box.y + box.height > maxY) maxY = box.y + box.height;
      }
    }
  } catch {
    return '0 0 512 512';
  } finally {
    if (svg.parentNode) {
      svg.parentNode.removeChild(svg);
    }
  }

  if (!Number.isFinite(minX) || maxX <= minX || maxY <= minY) {
    return '0 0 512 512';
  }
  const w = maxX - minX;
  const h = maxY - minY;
  const pad = Math.max(w, h) * 0.08;
  return `${(minX - pad).toFixed(1)} ${(minY - pad).toFixed(1)} ${(w + pad * 2).toFixed(1)} ${(h + pad * 2).toFixed(1)}`;
}

async function fetchArt(slug: string): Promise<ParsedArt | null> {
  if (!slug) return null;
  const cached = artCache.get(slug);
  if (cached) return cached;
  const pending = artPending.get(slug);
  if (pending) return pending;

  const p = (async () => {
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}art/${slug}.txt`);
      if (!res.ok) return null;
      const text = await res.text();
      const frames = text
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      if (frames.length === 0) return null;
      const parsed: ParsedArt = {
        frames,
        viewBox: computeSvgBounds(frames),
      };
      artCache.set(slug, parsed);
      return parsed;
    } catch {
      return null;
    } finally {
      artPending.delete(slug);
    }
  })();

  artPending.set(slug, p);
  return p;
}

interface ExerciseArtProps {
  slug?: string;
  animate?: boolean;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const ExerciseArt: React.FC<ExerciseArtProps> = ({
  slug = '',
  animate = true,
  className = '',
  size = 'md',
}) => {
  const [art, setArt] = useState<ParsedArt | null>(() => (slug ? artCache.get(slug) ?? null : null));
  const [frameIdx, setFrameIdx] = useState(0);
  const dirRef = useRef(1);

  useEffect(() => {
    let active = true;
    if (!slug) {
      setArt(null);
      return;
    }
    const hit = artCache.get(slug);
    if (hit) {
      setArt(hit);
      setFrameIdx(0);
      return;
    }
    fetchArt(slug).then((res) => {
      if (active) {
        setArt(res);
        setFrameIdx(0);
      }
    });
    return () => {
      active = false;
    };
  }, [slug]);

  const reduceMotion = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  useEffect(() => {
    if (!animate || reduceMotion || !art || art.frames.length < 2) return;
    dirRef.current = 1;
    const stepMs = Math.max(220, Math.round(1560 / Math.max(2, (art.frames.length - 1) * 2)));
    const timer = window.setInterval(() => {
      setFrameIdx((prev) => {
        const next = prev + dirRef.current;
        if (next >= art.frames.length - 1) {
          dirRef.current = -1;
          return art.frames.length - 1;
        }
        if (next <= 0) {
          dirRef.current = 1;
          return 0;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [art, animate, reduceMotion]);

  const sizeClass =
    size === 'sm' ? 'w-14 h-14 rounded-xl' : size === 'lg' ? 'w-full h-56 rounded-2xl' : 'w-20 h-20 rounded-2xl';

  return (
    <div
      className={`flex items-center justify-center bg-[var(--gm-bg-raised2)] border border-[var(--gm-border)] overflow-hidden shrink-0 ${sizeClass} ${className}`}
    >
      {art && art.frames[frameIdx] ? (
        <svg viewBox={art.viewBox} className="w-full h-full p-1.5" aria-hidden="true">
          <path d={art.frames[frameIdx]} fill="var(--gm-text)" fillRule="evenodd" />
        </svg>
      ) : (
        <Dumbbell className="w-1/3 h-1/3 text-[var(--gm-text-tertiary)]" />
      )}
    </div>
  );
};
