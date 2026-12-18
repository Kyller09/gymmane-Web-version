import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { LangPref } from '../types/gym';

interface Props {
  lang: LangPref;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<Props> = ({ lang, compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  const label =
    lang === 'pt' ? 'Instalar PWA' : lang === 'es' ? 'Instalar App' : 'Install App';
  const iosLabel =
    lang === 'pt' ? 'Instalar no iOS' : lang === 'es' ? 'Instalar en iOS' : 'Install on iOS';

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--gm-accent)] font-bold text-[#0A0A0A] transition-transform active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-3 py-2 text-xs min-h-[40px]' : 'px-4 py-2.5 text-sm min-h-[44px]'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{label}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--gm-border)] bg-[var(--gm-bg-raised2)] px-3.5 py-2 text-xs font-bold text-[var(--gm-text)] min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer hover:opacity-90"
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>{iosLabel}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-3xl bg-[var(--gm-bg-raised)] border border-[var(--gm-border)] p-6 shadow-2xl">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-extrabold text-[var(--gm-text)]">
                  {lang === 'pt' ? 'Instalar no iPhone / iPad' : 'Install on iPhone / iPad'}
                </h3>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setShowIOSGuide(false)}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full bg-[var(--gm-bg-raised2)] text-[var(--gm-text)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm text-[var(--gm-text-secondary)] list-decimal pl-5">
                <li>
                  {lang === 'pt'
                    ? 'Toque no botão Compartilhar na barra do Safari.'
                    : 'Tap the Share button in Safari toolbar.'}
                </li>
                <li>
                  {lang === 'pt'
                    ? 'Role para baixo e toque em Adicionar à Tela de Início.'
                    : 'Scroll down and tap Add to Home Screen.'}
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-[var(--gm-ember)] text-[var(--gm-on-ember)] text-sm font-bold cursor-pointer"
              >
                {lang === 'pt' ? 'Entendi' : 'Got it'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
