import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { LangPref } from '../types/gym';
import { UI } from '../utils/i18n';

export const OfflineIndicator: React.FC<{ lang: LangPref }> = ({ lang }) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-5 left-4 z-50 flex items-center gap-2 rounded-xl bg-[var(--gm-warn)] px-3.5 py-2 text-xs font-bold text-[#0A0A0A] shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>{UI[lang].offlineBanner}</span>
    </div>
  );
};
