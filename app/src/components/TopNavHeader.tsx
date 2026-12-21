import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Flame,
  Receipt,
  Settings,
} from 'lucide-react';
import {
  formatChips,
  formatShortChips,
  MIN_DEPLOYMENT,
} from '../engine/bettingEngine';
import { MainTab } from '../types/wager';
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
  activeTab?: MainTab;
  betSlipCount?: number;
  onSelectTab?: (tab: MainTab) => void;
  onOpenSlip?: () => void;
  onGoBack: () => void;
  onGoHome: () => void;
  onOpenSimSheet: () => void;
  onOpenAuth?: () => void;
}

const DESKTOP_TABS: Array<{ id: MainTab; label: string }> = [
  { id: 'HUB', label: 'Hub' },
  { id: 'BOARD', label: 'Board' },
  { id: 'PICKS', label: 'Picks' },
  { id: 'LEADERBOARD', label: 'Standings' },
];

export const TopNavHeader: React.FC<TopNavHeaderProps> = ({
  totalStack,
  availableChips,
  pendingChips,
  totalWagered,
  burnedChips,
  minDeployment = MIN_DEPLOYMENT,
  canGoBack,
  isAuthenticated = true,
  activeTab = 'HUB',
  betSlipCount = 0,
  onSelectTab,
  onOpenSlip,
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
    <header className="sticky top-0 z-30 bg-[#0A101D]/92 backdrop-blur-md border-b border-[#1C2A44] shadow-[0_8px_24px_-16px_rgba(0,0,0,0.85)]">
      {/* Primary Single-Line Navigation Row */}
      <div className="max-w-[1180px] mx-auto px-3 lg:px-6 h-14 lg:h-[60px] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onGoBack}
            disabled={!canGoBack}
            aria-label={canGoBack ? 'Go back' : 'Back (at home)'}
            title={canGoBack ? 'Back' : 'At Hub'}
            className="lg:hidden h-10 w-10 rounded-lg bg-[#111B2E] border border-[#1C2A44] text-[#D8E2F0] hover:border-[#DFB94E]/50 hover:text-[#DFB94E] disabled:opacity-30 disabled:hover:border-[#1C2A44] disabled:hover:text-[#D8E2F0] disabled:cursor-default flex items-center justify-center transition-[border-color,color,transform] duration-150 ease-snappy shrink-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFB94E]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onGoHome}
            aria-label="Daily 20K Main Event Home"
            title="20K Royale"
            className="h-10 px-1.5 rounded-lg inline-flex items-center gap-2.5 shrink-0 hover:bg-white/[0.04] transition-[background-color,transform] duration-150 ease-snappy active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFB94E]"
          >
            <BrandCrownLogo className="w-7 h-6 shrink-0" />
            <span className="text-[17px] lg:text-[18px] font-extrabold tracking-[-0.03em] text-[#F4F7FB] leading-none">
              20K <span className="text-[#DFB94E]">Royale</span>
            </span>
          </button>

          {/* Single-Line Desktop Navigation */}
          {onSelectTab && (
            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-1 ml-6 pl-6 border-l border-[#1C2A44]"
            >
              {DESKTOP_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onSelectTab(tab.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative h-10 px-3.5 rounded-lg text-[14px] font-semibold transition-[color,background-color] duration-150 ease-snappy flex items-center gap-2 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFB94E] ${
                      isActive
                        ? 'text-[#F4F7FB] bg-white/[0.05]'
                        : 'text-[#A7B6CC] hover:text-[#F4F7FB] hover:bg-white/[0.03]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.id === 'BOARD' && betSlipCount > 0 && (
                      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#DFB94E] text-[#070B14] font-mono text-[11px] font-bold tabular-nums inline-flex items-center justify-center">
                        {betSlipCount}
                      </span>
                    )}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 inset-x-3 h-[2px] rounded-full bg-[#DFB94E]"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenSlip && betSlipCount > 0 && (
            <button
              type="button"
              onClick={onOpenSlip}
              className="hidden lg:inline-flex h-10 px-3.5 rounded-lg bg-[#DFB94E] hover:bg-[#EACA6B] text-[#070B14] font-bold text-[13px] items-center gap-2 transition-[background-color,transform] duration-150 ease-snappy active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EACA6B]"
            >
              <Receipt className="w-4 h-4" aria-hidden="true" />
              <span>Bet slip</span>
              <span className="font-mono text-xs font-bold px-1.5 py-0.5 rounded bg-[#070B14]/15 tabular-nums">
                {betSlipCount}
              </span>
            </button>
          )}

          {isAuthenticated ? (
            <div
              className="h-10 px-3 rounded-lg bg-[#111B2E] border border-[#1C2A44] surface-inset-top flex items-center gap-1.5 font-mono tabular-nums whitespace-nowrap"
              title={`Total stack: ${formatChips(totalStack)} · Available: ${formatChips(availableChips)} · Pending: ${formatChips(pendingChips)}`}
            >
              <span className="text-[13px] font-bold text-[#F4F7FB]">
                {formatChips(totalStack)}
              </span>
              <span className="text-[12px] font-medium text-[#A7B6CC]">
                chips
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="h-10 px-3.5 rounded-lg bg-[#DFB94E] hover:bg-[#EACA6B] text-[#070B14] font-bold text-[13px] whitespace-nowrap transition-[background-color,transform] duration-150 ease-snappy active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EACA6B]"
            >
              Sign in
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSimSheet}
            aria-label="Open league filters and tournament rules"
            title="Filters and rules"
            className="h-10 w-10 rounded-lg bg-[#111B2E] border border-[#1C2A44] hover:border-[#DFB94E]/50 text-[#A7B6CC] hover:text-[#DFB94E] flex items-center justify-center transition-[border-color,color,transform] duration-150 ease-snappy active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFB94E]"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Slim 12K Minimum Deployment Status Strip */}
      <div className="bg-[#09101E]/95 border-t border-[#1C2A44]/80">
        <div className="max-w-[1180px] mx-auto px-3 lg:px-6 h-8 flex items-center gap-3 text-[12px] font-mono tabular-nums">
          <div className="text-[#A7B6CC] whitespace-nowrap shrink-0 flex items-center gap-2">
            <span>
              <strong className="text-[#22C55E] font-semibold">
                {formatShortChips(availableChips)}
              </strong>{' '}
              avail
            </span>
            <span className="text-[#314569]" aria-hidden="true">/</span>
            <span>
              <strong className="text-[#38BDF8] font-semibold">
                {formatShortChips(pendingChips)}
              </strong>{' '}
              pend
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={totalWagered}
            aria-valuemin={0}
            aria-valuemax={minDeployment}
            aria-label={`Minimum ${formatChips(minDeployment)} chip deployment progress`}
            className="h-1.5 flex-1 min-w-[48px] rounded-full bg-[#152238] border border-[#243658] overflow-hidden"
          >
            <div
              className={`h-full rounded-full transition-[width,background-color] duration-[220ms] ease-snappy ${
                isCleared ? 'bg-[#22C55E]' : 'bg-[#FBBF24]'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <span className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0">
            {burnedChips > 0 ? (
              <>
                <Flame className="w-3.5 h-3.5 text-[#F87171]" aria-hidden="true" />
                <span className="text-[#F87171] font-semibold">
                  -{formatShortChips(burnedChips)} burned
                </span>
              </>
            ) : isCleared ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E]" aria-hidden="true" />
                <span className="text-[#22C55E] font-semibold">
                  {formatShortChips(minDeployment)} cleared
                </span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-[#FBBF24]" aria-hidden="true" />
                <span
                  className="text-[#FBBF24] font-semibold"
                  title={`${formatChips(shortfall)} chips short of ${formatChips(minDeployment)} minimum`}
                >
                  {formatShortChips(totalWagered)}/{formatShortChips(minDeployment)} min
                </span>
              </>
            )}
          </span>
        </div>
      </div>
    </header>
  );
};
