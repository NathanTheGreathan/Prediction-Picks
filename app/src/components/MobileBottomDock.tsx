import React from 'react';
import {
  Check,
  Home,
  LayoutGrid,
  ListChecks,
  LogIn,
  LogOut,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { formatChips } from '../engine/bettingEngine';
import { ALL_LEAGUES } from '../lib/mappers';
import { DbContest } from '../types/supabase';
import { League, MainTab } from '../types/wager';
import { LeagueFilterBar, LeagueTabItem } from './LeagueFilterBar';

interface MobileBottomDockProps {
  activeTab: MainTab;
  setActiveTab: (tab: MainTab) => void;
  betSlipCount: number;
  totalSlipStake: number;
  onOpenSlip: () => void;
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
  leagueTabs,
  selectedLeague,
  onSelectLeague,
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
  }> = [
    { id: 'HUB', label: 'Hub', icon: Home },
    { id: 'BOARD', label: 'Board', icon: LayoutGrid, badge: betSlipCount },
    { id: 'PICKS', label: 'Picks', icon: ListChecks },
    { id: 'LEADERBOARD', label: 'Standings', icon: Trophy },
  ];

  return (
    <>
      {/* Fixed Bottom Navigation Dock (Mobile / Tablet only; Desktop uses TopNavHeader) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 pointer-events-none">
        <div className="max-w-[430px] mx-auto pointer-events-auto flex flex-col">
          {/* Queued Betslip Action Strip */}
          {betSlipCount > 0 && (
            <div className="relative z-30 bg-[#111B2E]/96 backdrop-blur-md border-t border-[#DFB94E]/45 px-3.5 py-2 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onOpenSlip}
                className="flex items-center gap-2 text-left min-w-0 flex-1 min-h-[38px]"
              >
                <Receipt className="w-4 h-4 text-[#DFB94E] shrink-0" aria-hidden="true" />
                <div className="truncate text-[13px]">
                  <span className="font-semibold text-[#F4F7FB]">Bet slip</span>
                  <span className="text-[#8093B0] mx-1.5">·</span>
                  <span className="font-mono font-semibold text-[#DFB94E] tabular-nums">
                    {betSlipCount} {betSlipCount === 1 ? 'pick' : 'picks'} · {formatChips(totalSlipStake)}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={onOpenSlip}
                className="h-9 px-3.5 rounded-lg bg-[#DFB94E] text-[#070B14] font-bold text-[13px] hover:bg-[#EACA6B] active:scale-[0.98] transition-[background-color,transform] duration-150 ease-snappy whitespace-nowrap shrink-0"
              >
                Open slip
              </button>
            </div>
          )}

          {/* One-Handed League Filter Bar (BOARD tab only on mobile) */}
          {activeTab === 'BOARD' && (
            <div className="relative z-30">
              <LeagueFilterBar
                leagueTabs={leagueTabs}
                selectedLeague={selectedLeague}
                onSelectLeague={onSelectLeague}
                variant="dock"
              />
            </div>
          )}

          {/* 4-Tab Sticky Bottom Navigation Bar */}
          <nav
            aria-label="Primary bottom navigation"
            className="relative z-40 bg-[#0A101D]/96 backdrop-blur-md border-t border-[#1C2A44] grid grid-cols-4 items-center min-h-[62px] pb-safe"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative min-h-[62px] h-full flex flex-col items-center justify-center gap-1 transition-[color] duration-150 ease-snappy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#DFB94E] ${
                    isActive ? 'text-[#DFB94E]' : 'text-[#8093B0] hover:text-[#D8E2F0]'
                  }`}
                >
                  {isActive && (
                    <span className="absolute top-0 inset-x-4 h-[2px] bg-[#DFB94E] rounded-b-full" />
                  )}
                  <div className="relative">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                    {tab.badge && tab.badge > 0 ? (
                      <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DFB94E] text-[#070B14] font-mono text-[11px] font-bold flex items-center justify-center tabular-nums">
                        {tab.badge}
                      </span>
                    ) : null}
                  </div>
                  <span className="text-[12px] font-semibold leading-none">
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Settings & Rules Sheet (Bottom Sheet on Mobile, Centered Modal on Desktop) */}
      {simSheetOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#04070E]/80 backdrop-blur-[3px] flex items-end sm:items-center justify-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="League filters and tournament rules"
          onClick={() => setSimSheetOpen(false)}
        >
          <div
            className="w-full max-w-[440px] max-h-[90vh] overflow-y-auto bg-[#111B2E] border-t border-x sm:border border-[#2A3E63] rounded-t-3xl sm:rounded-2xl p-5 pb-[calc(24px+env(safe-area-inset-bottom,0px))] sm:pb-5 space-y-4 shadow-[0_-18px_48px_rgba(0,0,0,0.65)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[#3A4F75] mx-auto sm:hidden" />

            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[18px] font-bold tracking-[-0.02em] text-[#F4F7FB]">
                  Filters and tournament rules
                </h2>
                <p className="text-[13px] text-[#A7B6CC] mt-0.5">
                  {contest?.name ?? 'Daily tournament'} ·{' '}
                  {contest && contest.entry_fee_cents > 0 ? 'Paid contest' : 'Free-to-play'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSimSheetOpen(false)}
                aria-label="Close settings"
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-[#A7B6CC] hover:text-white hover:bg-white/[0.06] transition-[color,background-color] duration-150 ease-snappy"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Rules Summary */}
            <div className="bg-[#09101E] border border-[#1C2A44] rounded-xl p-3.5 space-y-2.5 text-[13px]">
              <div className="flex items-center gap-2 font-semibold text-[#F4F7FB]">
                <ShieldCheck className="w-4 h-4 text-[#DFB94E]" aria-hidden="true" />
                <span>Core tournament rules</span>
              </div>
              <div className="space-y-1.5 text-[12px] font-mono tabular-nums text-[#A7B6CC]">
                <div className="flex justify-between gap-2">
                  <span className="font-sans">Starting stack</span>
                  <span className="text-[#F4F7FB] font-semibold">
                    {formatChips(contest?.starting_chips ?? 20000)} chips
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="font-sans">Static wager sizing</span>
                  <span className="text-[#F4F7FB] font-semibold">
                    {formatChips(contest?.min_wager_chips ?? 1000)} to{' '}
                    {formatChips(contest?.max_wager_chips ?? 3000)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="font-sans">Minimum deployment</span>
                  <span className="text-[#F4F7FB] font-semibold">
                    {formatChips(contest?.min_deployment_chips ?? 12000)} chips
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="font-sans">Pricing and hedging</span>
                  <span className="text-[#F4F7FB] font-semibold">
                    {((contest?.vig_pct ?? 0.024) * 100).toFixed(1)}% vig · No hedging
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="font-sans">Format</span>
                  <span className="text-[#22C55E] font-semibold">
                    {contest && contest.entry_fee_cents > 0 ? 'Cash contest' : 'Free-to-play · Chips only'}
                  </span>
                </div>
              </div>
            </div>

            {/* 3-Column League Filter Checkbox Grid */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-semibold text-[#F4F7FB]">Visible leagues</span>
                <span className="font-mono text-[12px] text-[#A7B6CC] tabular-nums">
                  {activeLeagues.length} / {ALL_LEAGUES.length} shown
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {ALL_LEAGUES.map((league) => {
                  const checked = activeLeagues.includes(league);
                  return (
                    <button
                      key={league}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => onToggleLeague(league)}
                      className={`h-10 px-3 rounded-lg border text-[12px] font-mono font-semibold flex items-center justify-between transition-[background-color,border-color,color] duration-150 ease-snappy ${
                        checked
                          ? 'bg-[#DFB94E]/14 border-[#DFB94E]/55 text-[#F6E2A1]'
                          : 'bg-[#09101E] border-[#1C2A44] text-[#8093B0] hover:text-[#D8E2F0] hover:border-[#2A3E63]'
                      }`}
                    >
                      <span>{league}</span>
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border ${
                          checked
                            ? 'bg-[#DFB94E] border-[#DFB94E] text-[#070B14]'
                            : 'border-[#3A4F75]'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Account & Sync Controls */}
            <div className="space-y-2 pt-1">
              {isAuthenticated && (
                <div className="px-3.5 py-2.5 rounded-xl bg-[#09101E] border border-[#1C2A44] flex items-center justify-between text-[13px]">
                  <span className="inline-flex items-center gap-2 text-[#F4F7FB] font-semibold truncate">
                    <User className="w-4 h-4 text-[#DFB94E] shrink-0" aria-hidden="true" />
                    <span className="truncate">{username || 'Signed in'}</span>
                  </span>
                  <span className="font-mono text-[12px] text-[#22C55E] font-semibold">Active</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  onRefreshData();
                  setSimSheetOpen(false);
                }}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#09101E] border border-[#38BDF8]/45 text-[#38BDF8] hover:bg-[#14223B] font-semibold text-[13px] flex items-center justify-center gap-2 active:scale-[0.99] transition-[background-color,border-color,transform] duration-150 ease-snappy"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>Refresh live slate and standings</span>
              </button>

              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => {
                    onSignOut();
                    setSimSheetOpen(false);
                  }}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-[#1C2A44] text-[#A7B6CC] hover:text-white hover:border-[#F87171]/45 font-medium text-[13px] flex items-center justify-center gap-2 transition-[border-color,color] duration-150 ease-snappy"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSimSheetOpen(false);
                    onOpenAuth();
                  }}
                  className="w-full min-h-[46px] px-4 py-3 rounded-xl bg-[#DFB94E] text-[#070B14] hover:bg-[#EACA6B] font-bold text-[14px] flex items-center justify-center gap-2 active:scale-[0.99] transition-[background-color,transform] duration-150 ease-snappy"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  <span>Sign in or create account</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
