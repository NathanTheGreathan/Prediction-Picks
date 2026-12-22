import React from 'react';
import {
  ArrowLeft,
  Check,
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
  boardBadgeCount?: number;
  liveGameCount?: number;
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
  boardBadgeCount = 0,
  liveGameCount = 0,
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
    <header className="sticky top-0 z-30 bg-[#141519] border-b border-[#272932]">
      {/* Razor-Thin Primary Utility Bar (48px) */}
      <div className="max-w-[1180px] mx-auto px-3 lg:px-6 h-12 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 h-full">
          {canGoBack && (
            <button
              type="button"
              onClick={onGoBack}
              aria-label="Go back"
              title="Back"
              className="lg:hidden h-8 w-8 rounded-md bg-[#1C1E24] border border-[#272932] text-[#F5F6F8] hover:border-[#D4AF37] hover:text-[#E5C158] flex items-center justify-center transition-[border-color,color] duration-150 ease-snappy shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4AF37]"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={onGoHome}
            aria-label="Daily 20K Main Event Home"
            title="20K Royale"
            className="h-9 pr-1 inline-flex items-center gap-2 shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4AF37] rounded-md"
          >
            <BrandCrownLogo className="w-6 h-5 shrink-0" />
            <span className="font-broadcast text-[20px] font-bold tracking-[0.02em] text-[#F5F6F8] uppercase leading-none">
              20K <span className="text-[#D4AF37]">Royale</span>
            </span>
          </button>

          {/* Underlined Desktop Primary Navigation */}
          {onSelectTab && (
            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-stretch h-full ml-6 border-l border-[#272932] pl-4 gap-1"
            >
              {DESKTOP_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onSelectTab(tab.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative px-3.5 h-full text-[13px] font-semibold border-b-2 transition-[color,border-color] duration-150 ease-snappy inline-flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#D4AF37] ${
                      isActive
                        ? 'border-[#D4AF37] text-[#F5F6F8]'
                        : 'border-transparent text-[#9A9EA8] hover:text-[#F5F6F8]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.id === 'BOARD' && boardBadgeCount > 0 && (
                      <span
                        title={liveGameCount > 0 ? `${liveGameCount} live games` : `${boardBadgeCount} games on slate`}
                        className={`min-w-[18px] h-[18px] px-1 rounded-[4px] text-[10px] font-bold tabular-nums inline-flex items-center justify-center ${
                          liveGameCount > 0
                            ? 'bg-[#22C55E]/20 text-[#22C55E]'
                            : 'bg-[#1C1E24] text-[#9A9EA8] border border-[#272932]'
                        }`}
                      >
                        {boardBadgeCount}
                      </span>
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
              className="hidden lg:inline-flex h-8 px-3 rounded-md bg-[#D4AF37] hover:bg-[#E5C158] text-[#0B0C0E] font-bold text-[12px] items-center gap-1.5 transition-[background-color] duration-150 ease-snappy focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E5C158]"
            >
              <Receipt className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="tabular-nums">Bet slip · {betSlipCount}</span>
            </button>
          )}

          {isAuthenticated ? (
            <div
              className="h-9 rounded-md bg-[#1C1E24] border border-[#272932] grid grid-cols-2 divide-x divide-[#272932] tabular-nums whitespace-nowrap overflow-hidden"
              title={`Total stack: ${formatChips(totalStack)} · Available: ${formatChips(availableChips)} · Pending: ${formatChips(pendingChips)}`}
            >
              <div className="px-2 flex flex-col justify-center leading-none">
                <span className="text-[9px] font-medium text-[#9A9EA8]">Total</span>
                <span className="font-broadcast text-[15px] font-bold text-[#F5F6F8] mt-0.5">
                  {formatChips(totalStack)}
                </span>
              </div>
              <div className="px-2 flex flex-col justify-center leading-none">
                <span className="text-[9px] font-medium text-[#9A9EA8]">Avail</span>
                <span className="font-broadcast text-[15px] font-bold text-[#E5C158] mt-0.5">
                  {formatChips(availableChips)}
                </span>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="h-8 px-3 rounded-md bg-[#D4AF37] hover:bg-[#E5C158] text-[#0B0C0E] font-bold text-[12px] whitespace-nowrap transition-[background-color] duration-150 ease-snappy focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E5C158]"
            >
              Sign in
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSimSheet}
            aria-label="Open league filters and tournament rules"
            title="Filters and rules"
            className="h-8 w-8 rounded-md bg-[#1C1E24] border border-[#272932] hover:border-[#D4AF37] text-[#9A9EA8] hover:text-[#E5C158] flex items-center justify-center transition-[border-color,color] duration-150 ease-snappy focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4AF37]"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Slim Inline 12K Deployment Utility Strip (28px) */}
      <div className="bg-[#0B0C0E] border-t border-[#272932]">
        <div className="max-w-[1180px] mx-auto px-3 lg:px-6 h-7 flex items-center gap-2.5 text-[11px] tabular-nums">
          <div className="text-[#9A9EA8] whitespace-nowrap shrink-0 flex items-center gap-1.5">
            <span>
              <strong className="text-[#F5F6F8] font-semibold">
                {formatShortChips(totalStack)}
              </strong>{' '}
              total
            </span>
            <span className="text-[#3A3D4A]" aria-hidden="true">·</span>
            <span>
              <strong className="text-[#E5C158] font-semibold">
                {formatShortChips(availableChips)}
              </strong>{' '}
              avail
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={totalWagered}
            aria-valuemin={0}
            aria-valuemax={minDeployment}
            aria-label={`Minimum ${formatChips(minDeployment)} chip deployment progress`}
            className="h-1 flex-1 min-w-[44px] bg-[#1C1E24] overflow-hidden"
          >
            <div
              className={`h-full transition-[width,background-color] duration-200 ease-snappy ${
                isCleared ? 'bg-[#D4AF37]' : 'bg-[#9A9EA8]'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 font-semibold">
            {burnedChips > 0 ? (
              <>
                <Flame className="w-3 h-3 text-[#EF4444]" aria-hidden="true" />
                <span className="text-[#EF4444]">
                  -{formatShortChips(burnedChips)} burn
                </span>
              </>
            ) : isCleared ? (
              <>
                <Check className="w-3 h-3 text-[#D4AF37]" aria-hidden="true" />
                <span className="text-[#E5C158]">
                  {formatShortChips(minDeployment)} cleared
                </span>
              </>
            ) : (
              <span
                className="text-[#9A9EA8]"
                title={`${formatChips(shortfall)} chips short of ${formatChips(minDeployment)} minimum`}
              >
                <strong className="text-[#F5F6F8]">{formatShortChips(totalWagered)}</strong> /{' '}
                {formatShortChips(minDeployment)} min
              </span>
            )}
          </span>
        </div>
      </div>
    </header>
  );
};
