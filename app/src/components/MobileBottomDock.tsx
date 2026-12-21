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
      {/* Fixed Bottom Navigation Dock Constrained to 430px Shell */}
      <div className="fixed bottom-0 inset-x-0 z-40 pointer-events-none">
        <div className="max-w-[430px] mx-auto pointer-events-auto flex flex-col">
          {/* Queued Betslip Action Strip */}
          {betSlipCount > 0 && (
            <div className="relative z-30 bg-[#131E33]/95 backdrop-blur-md border-t border-[#D4AF37]/45 px-4 py-2 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onOpenSlip}
                className="flex items-center gap-2 text-left min-w-0 flex-1 min-h-[36px]"
              >
                <Receipt className="w-4 h-4 text-[#D4AF37] shrink-0" aria-hidden="true" />
                <div className="truncate text-xs">
                  <span className="font-semibold text-white">Bet Slip</span>
                  <span className="text-slate-400 mx-1.5">·</span>
                  <span className="font-mono font-semibold text-[#D4AF37] tabular-nums">
                    {betSlipCount} {betSlipCount === 1 ? 'pick' : 'picks'} · {formatChips(totalSlipStake)}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={onOpenSlip}
                className="px-3.5 py-1.5 rounded-lg bg-[#D4AF37] text-[#0A1120] font-bold text-xs hover:bg-[#E5C158] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
              >
                Open Slip
              </button>
            </div>
          )}

          {/* One-Handed League Filter Bar (BOARD tab only) */}
          {activeTab === 'BOARD' && (
            <div className="relative z-30">
              <LeagueFilterBar
                leagueTabs={leagueTabs}
                selectedLeague={selectedLeague}
                onSelectLeague={onSelectLeague}
              />
            </div>
          )}

          {/* 4-Tab Sticky Bottom Navigation Bar */}
          <nav
            aria-label="Primary Bottom Navigation"
            className="relative z-40 bg-[#0D1628]/95 backdrop-blur-md border-t border-[#1E2E4A] grid grid-cols-4 items-center min-h-[60px] pb-safe"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative min-h-[60px] h-full flex flex-col items-center justify-center gap-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D4AF37] ${
                    isActive ? 'text-[#D4AF37]' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {isActive && (
                    <span className="absolute top-0 inset-x-4 h-[2px] bg-[#D4AF37] rounded-b" />
                  )}
                  <div className="relative">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                    {tab.badge && tab.badge > 0 ? (
                      <span className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#D4AF37] text-[#0A1120] font-mono text-[10px] font-extrabold flex items-center justify-center tabular-nums shadow-sm">
                        {tab.badge}
                      </span>
                    ) : null}
                  </div>
                  <span className="text-[11px] font-semibold tracking-tight">
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Settings & Rules Bottom Sheet */}
      {simSheetOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-end justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="League Filters and Tournament Settings"
          onClick={() => setSimSheetOpen(false)}
        >
          <div
            className="w-full max-w-[430px] max-h-[90vh] overflow-y-auto bg-[#131E33] border-t border-x border-[#243656] rounded-t-3xl p-5 pb-[calc(24px+env(safe-area-inset-bottom,0px))] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 rounded-full bg-slate-600 mx-auto" />

            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  Filters &amp; Tournament Rules
                </h2>
                <p className="text-xs text-slate-400">
                  {contest?.name ?? 'Daily Tournament'} ·{' '}
                  {contest && contest.entry_fee_cents > 0 ? 'Paid Contest' : 'Free-to-Play'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSimSheetOpen(false)}
                aria-label="Close Settings"
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.06]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Rules Summary */}
            <div className="bg-[#0D1628] border border-[#1E2E4A] rounded-xl p-3.5 space-y-2 text-[11px]">
              <div className="flex items-center gap-1.5 font-semibold text-slate-200">
                <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
                <span>Core Tournament Rules</span>
              </div>
              <div className="space-y-1 font-mono text-slate-400">
                <div className="flex justify-between">
                  <span>Starting stack</span>
                  <span className="text-white">
                    {formatChips(contest?.starting_chips ?? 20000)} chips
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Wager sizing (static)</span>
                  <span className="text-white">
                    {formatChips(contest?.min_wager_chips ?? 1000)} – {formatChips(contest?.max_wager_chips ?? 3000)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Minimum deployment</span>
                  <span className="text-white">
                    {formatChips(contest?.min_deployment_chips ?? 12000)} chips
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Pricing / rules</span>
                  <span className="text-white">
                    {((contest?.vig_pct ?? 0.024) * 100).toFixed(1)}% vig · No hedging
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Format</span>
                  <span className="text-[#22C55E]">
                    {contest && contest.entry_fee_cents > 0 ? 'Cash Contest' : 'Free-to-Play · Chips Only'}
                  </span>
                </div>
              </div>
            </div>

            {/* 3-Column League Filter Checkbox Grid */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">Visible Leagues</span>
                <span className="font-mono text-[11px] text-slate-400">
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
                      className={`h-10 px-2.5 rounded-lg border text-xs font-mono font-semibold flex items-center justify-between transition-colors ${
                        checked
                          ? 'bg-[#D4AF37]/15 border-[#D4AF37]/60 text-[#D4AF37]'
                          : 'bg-[#0D1628] border-[#1E2E4A] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span>{league}</span>
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border ${
                          checked
                            ? 'bg-[#D4AF37] border-[#D4AF37] text-[#0A1120]'
                            : 'border-slate-600'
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
                <div className="px-3.5 py-2.5 rounded-xl bg-[#0D1628] border border-[#1E2E4A] flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 text-slate-200 font-semibold truncate">
                    <User className="w-4 h-4 text-[#D4AF37] shrink-0" aria-hidden="true" />
                    <span className="truncate">{username || 'Signed in'}</span>
                  </span>
                  <span className="font-mono text-[10px] text-[#22C55E] uppercase">Active</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  onRefreshData();
                  setSimSheetOpen(false);
                }}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0D1628] border border-[#38BDF8]/50 text-[#38BDF8] hover:bg-[#17243D] font-bold text-xs flex items-center justify-center gap-2 active:scale-[0.99] transition-all"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>Refresh Live Slate &amp; Standings</span>
              </button>

              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => {
                    onSignOut();
                    setSimSheetOpen(false);
                  }}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-[#1E2E4A] text-slate-300 hover:text-white hover:border-rose-500/40 font-medium text-xs flex items-center justify-center gap-2"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSimSheetOpen(false);
                    onOpenAuth();
                  }}
                  className="w-full min-h-[46px] px-4 py-3 rounded-xl bg-[#D4AF37] text-[#0A1120] hover:bg-[#E5C158] font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.99] transition-all"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  <span>Sign In / Create Account</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
