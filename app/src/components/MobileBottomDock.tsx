import React from 'react';
import {
  BarChart3,
  Check,
  Home,
  LayoutGrid,
  ListChecks,
  LogIn,
  LogOut,
  RefreshCw,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { formatChips } from '../engine/bettingEngine';
import { ALL_LEAGUES } from '../lib/mappers';
import { DbContest } from '../types/supabase';
import { League, MainTab } from '../types/wager';
import { LeagueTabItem } from './LeagueFilterBar';

interface MobileBottomDockProps {
  activeTab: MainTab;
  setActiveTab: (tab: MainTab) => void;
  betSlipCount: number;
  totalSlipStake: number;
  onOpenSlip: () => void;
  boardBadgeCount?: number;
  liveGameCount?: number;
  lockedGameCount?: number;
  onOpenFieldExposure?: () => void;
  leagueTabs: LeagueTabItem[];
  selectedLeague: League | 'ALL';
  onSelectLeague: (league: League | 'ALL') => void;
  simSheetOpen: boolean;
  setSimSheetOpen: (open: boolean) => void;
  activeLeagues: League[];
  onToggleLeague: (league: League) => void;
  contest: DbContest | null;
  isAuthenticated: boolean;
  username: string | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onRefreshData: () => void;
}

export const MobileBottomDock: React.FC<MobileBottomDockProps> = ({
  activeTab,
  setActiveTab,
  betSlipCount,
  totalSlipStake,
  onOpenSlip,
  boardBadgeCount = 0,
  liveGameCount = 0,
  lockedGameCount = 0,
  onOpenFieldExposure,
  simSheetOpen,
  setSimSheetOpen,
  activeLeagues,
  onToggleLeague,
  contest,
  isAuthenticated,
  username,
  onOpenAuth,
  onSignOut,
  onRefreshData,
}) => {
  const tabs: Array<{
    id: MainTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    isLiveBadge?: boolean;
  }> = [
    { id: 'HUB', label: 'Hub', icon: Home },
    {
      id: 'BOARD',
      label: 'Board',
      icon: LayoutGrid,
      badge: boardBadgeCount > 0 ? boardBadgeCount : undefined,
      isLiveBadge: liveGameCount > 0,
    },
    { id: 'PICKS', label: 'Picks', icon: ListChecks },
    { id: 'LEADERBOARD', label: 'Standings', icon: Trophy },
  ];

  const showUtilityStrip = betSlipCount > 0 || (lockedGameCount > 0 && Boolean(onOpenFieldExposure));

  return (
    <>
      {/* Fixed Mobile Bottom Bar + Collapsed Gold-Accented Bet Slip & Exposure Strip */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 pointer-events-none">
        <div className="max-w-[430px] mx-auto pointer-events-auto flex flex-col">
          {/* Collapsed Mobile Bet Slip / Field Exposure Trigger Bar */}
          {showUtilityStrip && (
            <div
              className={`w-full bg-[#141519] px-3 h-11 flex items-center justify-between gap-2 ${
                betSlipCount > 0 ? 'border-t-2 border-[#D4AF37]' : 'border-t border-[#272932]'
              }`}
            >
              {betSlipCount > 0 ? (
                <button
                  type="button"
                  onClick={onOpenSlip}
                  className="flex items-center justify-between gap-2 flex-1 min-w-0 h-full text-left"
                >
                  <div className="flex items-center gap-1.5 min-w-0 text-[13px] tabular-nums">
                    <span className="font-bold text-[#F5F6F8]">Bet slip</span>
                    <span className="text-[#6E727D]" aria-hidden="true">•</span>
                    <span className="font-semibold text-[#E5C158] truncate">
                      {betSlipCount} {betSlipCount === 1 ? 'pick' : 'picks'} · {formatChips(totalSlipStake)}
                    </span>
                  </div>
                  <span className="h-7 px-2.5 rounded-md bg-[#D4AF37] text-[#0B0C0E] font-bold text-[12px] inline-flex items-center shrink-0">
                    Open slip
                  </span>
                </button>
              ) : (
                <div className="text-[12px] text-[#9A9EA8] tabular-nums truncate">
                  {liveGameCount > 0 ? (
                    <span className="inline-flex items-center gap-1.5 text-[#F5F6F8] font-semibold">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-live-beacon" aria-hidden="true" />
                      {liveGameCount} live · Tip-off picks revealed
                    </span>
                  ) : (
                    <span>{lockedGameCount} locked games · Picks revealed</span>
                  )}
                </div>
              )}

              {lockedGameCount > 0 && onOpenFieldExposure && (
                <button
                  type="button"
                  onClick={onOpenFieldExposure}
                  className="h-7 px-2.5 rounded-md bg-[#1C1E24] border border-[#272932] hover:border-[#D4AF37] text-[#F5F6F8] font-semibold text-[11px] inline-flex items-center gap-1 shrink-0 transition-[border-color] duration-150"
                >
                  <BarChart3 className="w-3 h-3 text-[#D4AF37]" aria-hidden="true" />
                  <span>Exposure</span>
                </button>
              )}
            </div>
          )}

          {/* 4-Tab Sticky Bottom Navigation Bar */}
          <nav
            aria-label="Primary bottom navigation"
            className="bg-[#141519] border-t border-[#272932] grid grid-cols-4 items-center min-h-[56px] pb-safe"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[56px] h-full flex flex-col items-center justify-center gap-1 transition-[color] duration-150 ease-snappy focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-[#D4AF37] ${
                    isActive ? 'text-[#E5C158]' : 'text-[#9A9EA8] hover:text-[#F5F6F8]'
                  }`}
                >
                  <div className="relative">
                    <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                    {tab.badge && tab.badge > 0 ? (
                      <span
                        className={`absolute -top-1.5 -right-3 min-w-[16px] h-[16px] px-1 rounded-[4px] text-[10px] font-bold flex items-center justify-center tabular-nums ${
                          tab.isLiveBadge
                            ? 'bg-[#22C55E] text-[#0B0C0E]'
                            : 'bg-[#272932] text-[#F5F6F8]'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    ) : null}
                  </div>
                  <span className="text-[11px] font-semibold leading-none">
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Flat Matte Settings & Rules Sheet */}
      {simSheetOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="League filters and tournament rules"
          onClick={() => setSimSheetOpen(false)}
        >
          <div
            className="w-full max-w-[430px] max-h-[90vh] overflow-y-auto bg-[#141519] border-t sm:border border-[#272932] rounded-t-xl sm:rounded-lg pb-[calc(20px+env(safe-area-inset-bottom,0px))] sm:pb-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-[#272932] flex items-center justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-bold text-[#F5F6F8]">
                  Filters and rules
                </h2>
                <p className="text-[12px] text-[#9A9EA8]">
                  {contest?.name ?? 'Daily tournament'} ·{' '}
                  {contest && contest.entry_fee_cents > 0 ? 'Paid contest' : 'Free-to-play'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSimSheetOpen(false)}
                aria-label="Close settings"
                className="h-8 w-8 rounded-md flex items-center justify-center text-[#9A9EA8] hover:text-[#F5F6F8] hover:bg-[#1C1E24] transition-[color,background-color] duration-150"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              {/* Hairline-Divided Tournament Rules */}
              <div className="border border-[#272932] rounded-md bg-[#0B0C0E] divide-y divide-[#272932] text-[12px] tabular-nums">
                <div className="px-3 py-2 flex justify-between gap-2">
                  <span className="text-[#9A9EA8]">Starting stack</span>
                  <span className="text-[#F5F6F8] font-semibold">
                    {formatChips(contest?.starting_chips ?? 20000)} chips
                  </span>
                </div>
                <div className="px-3 py-2 flex justify-between gap-2">
                  <span className="text-[#9A9EA8]">Static wager sizing</span>
                  <span className="text-[#F5F6F8] font-semibold">
                    {formatChips(contest?.min_wager_chips ?? 1000)} – {formatChips(contest?.max_wager_chips ?? 3000)}
                  </span>
                </div>
                <div className="px-3 py-2 flex justify-between gap-2">
                  <span className="text-[#9A9EA8]">Minimum deployment</span>
                  <span className="text-[#F5F6F8] font-semibold">
                    {formatChips(contest?.min_deployment_chips ?? 12000)} chips
                  </span>
                </div>
                <div className="px-3 py-2 flex justify-between gap-2">
                  <span className="text-[#9A9EA8]">Pricing and hedging</span>
                  <span className="text-[#F5F6F8] font-semibold">
                    {((contest?.vig_pct ?? 0.024) * 100).toFixed(1)}% vig · No hedging
                  </span>
                </div>
                <div className="px-3 py-2 flex justify-between gap-2">
                  <span className="text-[#9A9EA8]">Format</span>
                  <span className="text-[#E5C158] font-semibold">
                    {contest && contest.entry_fee_cents > 0 ? 'Cash contest' : 'Free-to-play · Chips only'}
                  </span>
                </div>
              </div>

              {/* Visible Leagues Grid */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-semibold text-[#F5F6F8]">Visible leagues</span>
                  <span className="text-[#9A9EA8] tabular-nums">
                    {activeLeagues.length} / {ALL_LEAGUES.length}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {ALL_LEAGUES.map((league) => {
                    const checked = activeLeagues.includes(league);
                    return (
                      <button
                        key={league}
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() => onToggleLeague(league)}
                        className={`h-9 px-2.5 rounded-md border text-[12px] font-semibold flex items-center justify-between transition-[background-color,border-color,color] duration-150 ease-snappy ${
                          checked
                            ? 'bg-[#D4AF37]/[0.14] border-[#D4AF37] text-[#E5C158]'
                            : 'bg-[#1C1E24] border-[#272932] text-[#9A9EA8] hover:text-[#F5F6F8]'
                        }`}
                      >
                        <span>{league}</span>
                        <span
                          className={`w-3.5 h-3.5 rounded-[3px] flex items-center justify-center border ${
                            checked
                              ? 'bg-[#D4AF37] border-[#D4AF37] text-[#0B0C0E]'
                              : 'border-[#4E515B]'
                          }`}
                        >
                          {checked && <Check className="w-2.5 h-2.5 stroke-[3]" aria-hidden="true" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Account & Sync */}
              <div className="space-y-2 pt-1">
                {isAuthenticated && (
                  <div className="px-3 py-2 rounded-md bg-[#0B0C0E] border border-[#272932] flex items-center justify-between text-[12px]">
                    <span className="inline-flex items-center gap-2 text-[#F5F6F8] font-semibold truncate">
                      <User className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" aria-hidden="true" />
                      <span className="truncate">{username || 'Signed in'}</span>
                    </span>
                    <span className="text-[#22C55E] font-semibold">Active</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onRefreshData();
                    setSimSheetOpen(false);
                  }}
                  className="w-full h-10 px-3 rounded-md bg-[#1C1E24] border border-[#272932] hover:border-[#3A3D4A] text-[#F5F6F8] font-semibold text-[13px] flex items-center justify-center gap-2 transition-[border-color,background-color] duration-150"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Refresh live slate</span>
                </button>

                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={() => {
                      onSignOut();
                      setSimSheetOpen(false);
                    }}
                    className="w-full h-10 px-3 rounded-md border border-[#272932] text-[#9A9EA8] hover:text-[#F5F6F8] hover:border-[#EF4444]/60 font-medium text-[13px] flex items-center justify-center gap-2 transition-[border-color,color] duration-150"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSimSheetOpen(false);
                      onOpenAuth();
                    }}
                    className="w-full h-10 px-3 rounded-md bg-[#D4AF37] text-[#0B0C0E] hover:bg-[#E5C158] font-bold text-[13px] flex items-center justify-center gap-2 transition-[background-color] duration-150"
                  >
                    <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sign in or create account</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
