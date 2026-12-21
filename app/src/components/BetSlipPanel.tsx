import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Minus, Plus, X } from 'lucide-react';
import {
  calculateToWin,
  clampStake,
  formatAmericanOdds,
  formatChips,
  formatShortChips,
  formatSpread,
  getMarketLabel,
  MAX_STAKE,
  MIN_DEPLOYMENT,
  MIN_STAKE,
  QUICK_STAKES,
  SlipValidationResult,
  STAKE_STEP,
} from '../engine/bettingEngine';
import { BetSlipItem } from '../types/wager';
import { getTeamColors } from '../utils/teamColors';
import { TeamSportIcon } from './TeamSportIcon';

interface BetSlipPanelProps {
  isOpen: boolean;
  betSlip: BetSlipItem[];
  validation: SlipValidationResult;
  availableChips: number;
  totalWagered: number;
  submitError?: string | null;
  submitting?: boolean;
  onUpdateStake: (key: string, stake: number) => void;
  onRemoveItem: (key: string) => void;
  onPlacePicks: () => void;
  onClose: () => void;
}

interface WagerCardProps {
  item: BetSlipItem;
  availableChips: number;
  showRemove: boolean;
  onUpdateStake: (key: string, stake: number) => void;
  onRemoveItem: (key: string) => void;
}

const WagerCard: React.FC<WagerCardProps> = ({
  item,
  availableChips,
  showRemove,
  onUpdateStake,
  onRemoveItem,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draftValue, setDraftValue] = useState('');

  const maxWager = Math.min(MAX_STAKE, availableChips);
  const canDecrement = item.stake - STAKE_STEP >= MIN_STAKE;
  const canIncrement = item.stake + STAKE_STEP <= maxWager;

  let marketDetailText = getMarketLabel(item.market);
  if (item.market === 'SPREAD' && item.line !== undefined) {
    marketDetailText = `Spread (${formatSpread(item.line)})`;
  } else if (item.market === 'TOTAL' && item.line !== undefined) {
    marketDetailText = `Total (${item.line})`;
  }

  const commitDraft = () => {
    setIsEditing(false);
    const parsed = Number.parseInt(draftValue.replace(/[^0-9]/g, ''), 10);
    if (!Number.isFinite(parsed)) return;
    const clamped = clampStake(parsed, availableChips);
    if (clamped > 0) {
      onUpdateStake(item.key, clamped);
    }
  };

  const renderCardSportIcon = () => {
    if (item.market === 'TOTAL') {
      const [awayPrimary, awaySecondary] = getTeamColors(
        item.league,
        item.awayTeamName,
        item.awayTeamAbbr
      );
      const [homePrimary, homeSecondary] = getTeamColors(
        item.league,
        item.homeTeamName,
        item.homeTeamAbbr
      );
      return (
        <span className="inline-flex items-center -space-x-1.5 shrink-0">
          <TeamSportIcon
            league={item.league}
            teamName={item.awayTeamName}
            primaryColor={awayPrimary}
            secondaryColor={awaySecondary}
            size={20}
          />
          <TeamSportIcon
            league={item.league}
            teamName={item.homeTeamName}
            primaryColor={homePrimary}
            secondaryColor={homeSecondary}
            size={20}
          />
        </span>
      );
    }

    const pickedName = item.side === 'AWAY' ? item.awayTeamName : item.homeTeamName;
    const pickedAbbr = item.side === 'AWAY' ? item.awayTeamAbbr : item.homeTeamAbbr;
    const [primary, secondary] = getTeamColors(item.league, pickedName, pickedAbbr);
    return (
      <TeamSportIcon
        league={item.league}
        teamName={pickedName}
        primaryColor={primary}
        secondaryColor={secondary}
        size={22}
      />
    );
  };

  return (
    <div className="bg-[#0D1628] border border-[#1E2E4A] rounded-2xl p-4 space-y-3.5 shadow-[0_6px_20px_rgba(0,0,0,0.3)]">
      {/* Bet Card Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              {renderCardSportIcon()}
              <h3 className="text-[15px] font-bold text-white leading-snug truncate">
                {item.selectionTitle}
              </h3>
            </div>
            <span
              className={`shrink-0 min-w-[68px] px-3 py-1.5 rounded-lg border font-mono text-base font-extrabold leading-none tabular-nums inline-flex items-center justify-center text-center ${
                item.odds > 0
                  ? 'bg-[#D4AF37]/12 border-[#D4AF37]/45 text-[#D4AF37]'
                  : 'bg-[#16233B] border-[#263B5E] text-[#38BDF8]'
              }`}
            >
              {formatAmericanOdds(item.odds)}
            </span>
          </div>

          <div className="text-xs font-semibold text-slate-200 flex items-center gap-2">
            <span>{marketDetailText}</span>
            {item.oddsUpdated && (
              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 font-mono text-[10px] font-bold">
                Odds Updated
              </span>
            )}
          </div>

          <div className="text-[11px] text-slate-400 truncate font-mono tabular-nums">
            {item.league} · {item.awayHomeLabel} · {item.startTimeLabel}
          </div>
        </div>

        {showRemove && (
          <button
            type="button"
            onClick={() => onRemoveItem(item.key)}
            aria-label={`Remove ${item.selectionTitle}`}
            className="min-w-[36px] min-h-[36px] -mr-1 -mt-1 flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-400 hover:bg-white/[0.05] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Quick Select 1k / 2k / 3k */}
      <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-[#1E2E4A]/80">
        {QUICK_STAKES.map((preset) => {
          const disabled = preset > availableChips;
          const active = item.stake === preset;
          return (
            <button
              key={preset}
              type="button"
              disabled={disabled}
              onClick={() => onUpdateStake(item.key, preset)}
              className={`h-9 rounded-lg border font-mono text-xs font-bold tabular-nums transition-colors active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${
                active
                  ? 'bg-[#D4AF37] border-[#E5C158] text-[#0A1120]'
                  : disabled
                  ? 'bg-[#080E1B] border-[#192338] text-slate-600 cursor-not-allowed'
                  : 'bg-[#131E33] border-[#243656] text-slate-200 hover:border-[#D4AF37]/60'
              }`}
            >
              {formatShortChips(preset)}
            </button>
          );
        })}
      </div>

      {/* 44px Stepper & Clamped Chip Input */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onUpdateStake(item.key, Math.max(MIN_STAKE, item.stake - STAKE_STEP))
            }
            disabled={!canDecrement}
            aria-label="Decrease wager by 500 chips"
            className="min-h-[44px] px-3 rounded-xl border border-[#243656] bg-[#131E33] hover:bg-[#192844] hover:border-[#354E7A] text-slate-100 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center gap-1 font-mono text-xs font-bold tabular-nums transition-colors active:scale-[0.98]"
          >
            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>500</span>
          </button>

          <div className="flex-1 min-h-[44px] rounded-xl border border-[#2B4068] bg-[#080E1B] px-3 flex items-center justify-center focus-within:border-[#D4AF37] transition-colors">
            <input
              type="text"
              inputMode="numeric"
              aria-label={`Wager chips for ${item.selectionTitle}`}
              value={isEditing ? draftValue : formatChips(item.stake)}
              onFocus={() => {
                setIsEditing(true);
                setDraftValue(String(item.stake));
              }}
              onChange={(e) => {
                const cleaned = e.target.value.replace(/[^0-9]/g, '');
                setDraftValue(cleaned);
                const parsed = Number.parseInt(cleaned, 10);
                if (Number.isFinite(parsed) && parsed >= MIN_STAKE && parsed <= maxWager) {
                  onUpdateStake(item.key, parsed);
                }
              }}
              onBlur={commitDraft}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.currentTarget.blur();
                }
              }}
              className="w-full bg-transparent text-center font-mono text-base font-extrabold text-[#D4AF37] tabular-nums focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() =>
              onUpdateStake(item.key, Math.min(maxWager, item.stake + STAKE_STEP))
            }
            disabled={!canIncrement}
            aria-label="Increase wager by 500 chips"
            className="min-h-[44px] px-3 rounded-xl border border-[#243656] bg-[#131E33] hover:bg-[#192844] hover:border-[#354E7A] text-slate-100 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center gap-1 font-mono text-xs font-bold tabular-nums transition-colors active:scale-[0.98]"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>500</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const BetSlipPanel: React.FC<BetSlipPanelProps> = ({
  isOpen,
  betSlip,
  validation,
  availableChips,
  totalWagered,
  submitError = null,
  submitting = false,
  onUpdateStake,
  onRemoveItem,
  onPlacePicks,
  onClose,
}) => {
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);
  const snapshotSlipRef = useRef<BetSlipItem[]>(betSlip);

  if (betSlip.length > 0) {
    snapshotSlipRef.current = betSlip;
  }

  useEffect(() => {
    let rafId1: number | undefined;
    let rafId2: number | undefined;
    let closeTimer: number | undefined;

    if (isOpen) {
      setShouldRender(true);
      rafId1 = window.requestAnimationFrame(() => {
        rafId2 = window.requestAnimationFrame(() => {
          setIsVisible(true);
        });
      });
    } else {
      setIsVisible(false);
      closeTimer = window.setTimeout(() => {
        setShouldRender(false);
      }, 290);
    }

    return () => {
      if (rafId1 !== undefined) window.cancelAnimationFrame(rafId1);
      if (rafId2 !== undefined) window.cancelAnimationFrame(rafId2);
      if (closeTimer !== undefined) window.clearTimeout(closeTimer);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!shouldRender) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [shouldRender, onClose]);

  if (!shouldRender) {
    return null;
  }

  const displayedItems = betSlip.length > 0 ? betSlip : snapshotSlipRef.current;
  const activeError = submitError || validation.error;
  const totalStake =
    betSlip.length > 0
      ? validation.totalSlipStake
      : displayedItems.reduce((sum, item) => sum + item.stake, 0);
  const totalToWin = displayedItems.reduce(
    (sum, item) => sum + calculateToWin(item.stake, item.odds),
    0
  );
  const remainingChips = Math.max(0, availableChips - totalStake);
  const projectedWagered = totalWagered + totalStake;
  const clearsMinNow =
    totalWagered < MIN_DEPLOYMENT && projectedWagered >= MIN_DEPLOYMENT;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center transition-opacity duration-300 ease-out ${
        isVisible
          ? 'bg-black/75 backdrop-blur-[2px] opacity-100 pointer-events-auto'
          : 'bg-black/0 opacity-0 pointer-events-none'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Betslip"
      onClick={onClose}
    >
      <section
        aria-label="Betslip Drawer"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-[430px] bg-[#131E33] border-t border-x border-[#243656] rounded-t-3xl shadow-[0_-16px_44px_rgba(0,0,0,0.65)] flex flex-col max-h-[88vh] transform transition-transform duration-300 ease-out ${
          isVisible ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        {/* Top Drag Handle Pill */}
        <div className="pt-3 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-slate-500/75" aria-hidden="true" />
        </div>

        {/* Drawer Header */}
        <header className="px-4 py-2.5 border-b border-[#1E2E4A] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-full bg-[#D4AF37] text-[#0A1120] font-mono text-xs font-extrabold flex items-center justify-center tabular-nums">
              {displayedItems.length}
            </span>
            <h2 className="text-lg font-bold tracking-tight text-white">Betslip</h2>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] text-slate-400 tabular-nums">
              {formatChips(availableChips)} avail
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Betslip"
              className="min-w-[44px] min-h-[44px] -mr-2 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Scrollable Cards */}
        <div className="px-4 py-3.5 space-y-3 overflow-y-auto">
          {displayedItems.map((item) => (
            <WagerCard
              key={item.key}
              item={item}
              availableChips={availableChips}
              showRemove={displayedItems.length > 1}
              onUpdateStake={onUpdateStake}
              onRemoveItem={onRemoveItem}
            />
          ))}

          {clearsMinNow && !activeError && (
            <div className="p-3 rounded-xl bg-[#22C55E]/12 border border-[#22C55E]/35 text-xs text-emerald-200 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#22C55E]" aria-hidden="true" />
              <span>Submitting clears the 12,000 minimum deployment rule.</span>
            </div>
          )}
        </div>

        {/* Footer Strip */}
        <div className="px-4 pt-2.5 pb-[calc(16px+env(safe-area-inset-bottom,0px))] border-t border-[#1E2E4A] bg-[#0F182A] space-y-2 shrink-0">
          {activeError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-500/12 border border-rose-500/35 text-xs text-rose-200 flex items-start gap-2"
            >
              <AlertCircle
                className="w-4 h-4 shrink-0 mt-0.5 text-rose-400"
                aria-hidden="true"
              />
              <span className="leading-snug">{activeError}</span>
            </div>
          )}

          <div className="flex items-center justify-between text-xs font-mono tabular-nums px-0.5 py-0.5">
            <span className="font-sans text-slate-300">Remaining Chips</span>
            <strong className="text-white font-bold">{formatChips(remainingChips)}</strong>
          </div>

          <button
            type="button"
            onClick={onPlacePicks}
            disabled={!validation.valid || betSlip.length === 0 || submitting}
            className="w-full min-h-[50px] py-3.5 px-4 rounded-xl bg-[#D4AF37] hover:bg-[#E5C158] disabled:bg-[#1B2840] disabled:text-slate-500 disabled:cursor-not-allowed text-[#0A1120] font-bold text-sm inline-flex items-center justify-center gap-2 transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C158]"
          >
            <span className="tabular-nums">
              {submitting
                ? 'Placing Wager...'
                : `Place Wager ${formatChips(totalStake)}`}
            </span>
          </button>

          <p className="text-xs text-center font-mono tabular-nums text-slate-300">
            Payout:{' '}
            <strong className="text-[#22C55E]">
              {formatChips(totalToWin)} chips to win
            </strong>
          </p>
        </div>
      </section>
    </div>
  );
};
