import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Flame,
  Settings,
} from 'lucide-react';
import {
  formatChips,
  formatShortChips,
  MIN_DEPLOYMENT,
} from '../engine/bettingEngine';
import { BrandCrownLogo } from './BrandCrownLogo';

interface TopNavHeaderProps {
  totalStack: number;
  availableChips: number;
  pendingChips: number;
  totalWagered: number;
  burnedChips: number;
  minDeployment?: number;
  canGoBack: boolean;
  isAuthenticated?: boolean;
  onGoBack: () => void;
  onGoHome: () => void;
  onOpenSimSheet: () => void;
  onOpenAuth?: () => void;
}

export const TopNavHeader: React.FC<TopNavHeaderProps> = ({
  totalStack,
  availableChips,
  pendingChips,
  totalWagered,
  burnedChips,
  minDeployment = MIN_DEPLOYMENT,
  canGoBack,
  isAuthenticated = true,
  onGoBack,
  onGoHome,
  onOpenSimSheet,
  onOpenAuth,
}) => {
  const isCleared = totalWagered >= minDeployment;
  const shortfall = Math.max(0, minDeployment - totalWagered);
  const progressPct =
    minDeployment > 0 ? Math.min(100, Math.round((totalWagered / minDeployment) * 100)) : 100;

  return (
    <header className="sticky top-0 z-30 bg-[#0A1120]/95 backdrop-blur-md border-b border-[#1E2E4A]">
      {/* Uniform h-14 Top Row — every control strictly h-10 */}
      <div className="px-3 h-14 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={onGoBack}
            disabled={!canGoBack}
            aria-label={canGoBack ? 'Go back' : 'Back (at home)'}
            title={canGoBack ? 'Back' : 'At Hub'}
            className="h-10 min-w-[40px] rounded-lg bg-[#131E33] border border-[#1E2E4A] text-slate-200 hover:border-[#D4AF37]/50 hover:text-[#D4AF37] disabled:opacity-35 disabled:hover:border-[#1E2E4A] disabled:hover:text-slate-200 disabled:cursor-default flex items-center justify-center transition-colors shrink-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onGoHome}
            aria-label="Daily 20K Main Event Home"
            title="Wager Royale 20K"
            className="h-10 px-1.5 rounded-lg inline-flex items-center gap-2 shrink-0 hover:bg-white/[0.04] transition-colors active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
          >
            <BrandCrownLogo className="w-7 h-6 shrink-0" />
            <span className="font-display text-sm font-bold tracking-wider text-white uppercase leading-none">
              20K <span className="text-[#D4AF37]">Royale</span>
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isAuthenticated ? (
            <div
              className="h-10 px-2.5 rounded-lg bg-[#131E33] border border-[#1E2E4A] flex items-center gap-1.5 font-mono tabular-nums whitespace-nowrap"
              title={`Total Stack: ${formatChips(totalStack)} · Available: ${formatChips(availableChips)} · Pending: ${formatChips(pendingChips)}`}
            >
              <span className="text-[12px] font-bold text-white">
                {formatChips(totalStack)}
              </span>
              <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wide">
                chips
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="h-10 px-3 rounded-lg bg-[#D4AF37] hover:bg-[#E5C158] text-[#0A1120] font-bold text-xs whitespace-nowrap transition-colors active:scale-[0.97]"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSimSheet}
            aria-label="Open League Filters and Tournament Controls"
            title="Filters & Controls"
            className="h-10 w-10 rounded-lg bg-[#131E33] border border-[#1E2E4A] hover:border-[#D4AF37]/50 text-slate-300 hover:text-[#D4AF37] flex items-center justify-center transition-colors active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Slim Single-Line Status & 12K Deployment Bar */}
      <div className="px-3 h-7 bg-[#0D1628]/90 border-t border-[#1E2E4A]/70 flex items-center gap-2.5 text-[10px] font-mono tabular-nums">
        <span className="text-slate-400 whitespace-nowrap shrink-0">
          <strong className="text-[#22C55E]">{formatShortChips(availableChips)}</strong> avail
          <span className="mx-1 text-slate-600" aria-hidden="true">·</span>
          <strong className="text-[#38BDF8]">{formatShortChips(pendingChips)}</strong> pend
        </span>

        <div
          role="progressbar"
          aria-valuenow={totalWagered}
          aria-valuemin={0}
          aria-valuemax={minDeployment}
          aria-label={`Minimum ${formatChips(minDeployment)} chip deployment progress`}
          className="h-1.5 flex-1 min-w-[44px] rounded-full bg-[#0A1120] border border-[#1E2E4A] overflow-hidden"
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ease-out ${
              isCleared ? 'bg-[#22C55E]' : 'bg-amber-400'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0">
          {burnedChips > 0 ? (
            <>
              <Flame className="w-3 h-3 text-rose-400" aria-hidden="true" />
              <span className="text-rose-400 font-bold">
                -{formatShortChips(burnedChips)}
              </span>
            </>
          ) : isCleared ? (
            <>
              <CheckCircle2 className="w-3 h-3 text-[#22C55E]" aria-hidden="true" />
              <span className="text-[#22C55E] font-bold">{formatShortChips(minDeployment)} OK</span>
            </>
          ) : (
            <>
              <AlertTriangle className="w-3 h-3 text-amber-400" aria-hidden="true" />
              <span
                className="text-amber-300 font-bold"
                title={`${formatChips(shortfall)} chips short of ${formatChips(minDeployment)} minimum`}
              >
                {formatShortChips(totalWagered)}/{formatShortChips(minDeployment)}
              </span>
            </>
          )}
        </span>
      </div>
    </header>
  );
};
