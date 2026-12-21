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
    <div className="bg-[#09101E] border border-[#1C2A44] rounded-2xl p-4 space-y-3.5">
      {/* Bet Card Header */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              {renderCardSportIcon()}
              <h3 className="text-[15px] font-bold text-[#F4F7FB] leading-snug truncate">
                {item.selectionTitle}
              </h3>
            </div>
            <span
              className={`shrink-0 min-w-[66px] px-2.5 py-1.5 rounded-lg border font-mono text-[14px] font-bold leading-none tabular-nums inline-flex items-center justify-center text-center ${
                item.odds > 0
                  ? 'bg-[#DFB94E]/12 border-[#DFB94E]/45 text-[#DFB94E]'
                  : 'bg-[#111B2E] border-[#2A3E63] text-[#38BDF8]'
              }`}
            >
              {formatAmericanOdds(item.odds)}
            </span>
          </div>

          <div className="text-[13px] font-semibold text-[#D8E2F0] flex items-center gap-2">
            <span>{marketDetailText}</span>
            {item.oddsUpdated && (
              <span className="px-1.5 py-0.5 rounded bg-[#FBBF24]/16 border border-[#FBBF24]/45 text-[#FDE68A] font-mono text-[11px] font-semibold">
                Odds updated
              </span>
            )}
          </div>

          <div className="text-[12px] text-[#8093B0] truncate font-mono tabular-nums">
            {item.league} · {item.awayHomeLabel} · {item.startTimeLabel}
          </div>
        </div>

        {showRemove && (
          <button
            type="button"
            onClick={() => onRemoveItem(item.key)}
            aria-label={`Remove ${item.selectionTitle}`}
            className="min-w-[36px] min-h-[36px] -mr-1 -mt-1 flex items-center justify-center rounded-lg text-[#8093B0] hover:text-[#F87171] hover:bg-white/[0.05] transition-[color,background-color] duration-150 ease-snappy shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Connected Segmented Quick Stake Control (1k / 2k / 3k) */}
      <div className="pt-2.5 border-t border-[#1C2A44]/85">
        <div
          role="radiogroup"
          aria-label={`Quick stake presets for ${item.selectionTitle}`}
          className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#070B14] border border-[#1C2A44]"
        >
          {QUICK_STAKES.map((preset) => {
            const disabled = preset > availableChips;
            const active = item.stake === preset;
            return (
              <button
                key={preset}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={disabled}
                onClick={() => onUpdateStake(item.key, preset)}
                className={`h-9 rounded-lg font-mono text-[13px] font-bold tabular-nums transition-[background-color,color,transform] duration-150 ease-snappy active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFB94E] ${
                  active
                    ? 'bg-[#DFB94E] text-[#070B14]'
                    : disabled
                    ? 'text-[#4B5D7A] cursor-not-allowed'
                    : 'text-[#D8E2F0] hover:bg-[#111B2E] hover:text-white'
                }`}
              >
                {formatShortChips(preset)}
              </button>
            );
          })}
        </div>
      </div>

      {/* 44px Stepper & Clamped Chip Input */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() =>
            onUpdateStake(item.key, Math.max(MIN_STAKE, item.stake - STAKE_STEP))
          }
          disabled={!canDecrement}
          aria-label="Decrease wager by 500 chips"
          className="min-h-[44px] px-3 rounded-xl border border-[#2A3E63] bg-[#111B2E] hover:bg-[#172540] hover:border-[#3A5380] text-[#F4F7FB] disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center gap-1 font-mono text-[12px] font-bold tabular-nums transition-[background-color,border-color,transform] duration-150 ease-snappy active:scale-[0.98]"
        >
          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>500</span>
        </button>

        <div className="flex-1 min-w-0 min-h-[44px] rounded-xl border border-[#2A3E63] bg-[#070B14] px-3 flex items-center justify-center focus-within:border-[#DFB94E] transition-[border-color] duration-150 ease-snappy">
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
            className="w-full bg-transparent text-center font-mono text-[16px] font-bold text-[#DFB94E] tabular-nums focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() =>
            onUpdateStake(item.key, Math.min(maxWager, item.stake + STAKE_STEP))
          }
          disabled={!canIncrement}
          aria-label="Increase wager by 500 chips"
          className="min-h-[44px] px-3 rounded-xl border border-[#2A3E63] bg-[#111B2E] hover:bg-[#172540] hover:border-[#3A5380] text-[#F4F7FB] disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center gap-1 font-mono text-[12px] font-bold tabular-nums transition-[background-color,border-color,transform] duration-150 ease-snappy active:scale-[0.98]"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>500</span>
        </button>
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
      }, 230);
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
      className={`fixed inset-0 z-50 flex items-end lg:items-stretch justify-center lg:justify-end transition-[opacity,background-color] duration-[220ms] ease-snappy ${
        isVisible
          ? 'bg-[#04070E]/80 backdrop-blur-[3px] opacity-100 pointer-events-auto'
          : 'bg-black/0 opacity-0 pointer-events-none'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Bet slip"
      onClick={onClose}
    >
      <section
        aria-label="Bet slip drawer"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-[430px] lg:max-w-[420px] bg-[#111B2E] border-t border-x lg:border-t-0 lg:border-r-0 lg:border-l border-[#2A3E63] rounded-t-3xl lg:rounded-none shadow-[0_-18px_48px_rgba(0,0,0,0.72)] flex flex-col max-h-[88vh] lg:max-h-none lg:h-full transform transition-[transform] duration-[220ms] ease-snappy ${
          isVisible
            ? 'translate-y-0 lg:translate-x-0'
            : 'translate-y-full lg:translate-y-0 lg:translate-x-full'
        }`}
      >
        {/* Top Drag Handle Pill (Mobile only) */}
        <div className="pt-3 pb-1 flex justify-center shrink-0 lg:hidden">
          <div className="w-10 h-1 rounded-full bg-[#3A4F75]" aria-hidden="true" />
        </div>

        {/* Drawer Header */}
        <header className="px-4 py-3 lg:py-4 border-b border-[#1C2A44] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-full bg-[#DFB94E] text-[#070B14] font-mono text-[12px] font-bold flex items-center justify-center tabular-nums">
              {displayedItems.length}
            </span>
            <h2 className="text-[18px] font-bold tracking-[-0.02em] text-[#F4F7FB]">
              Bet slip
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono text-[12px] text-[#A7B6CC] tabular-nums">
              {formatChips(availableChips)} avail
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close bet slip"
              className="min-w-[40px] min-h-[40px] -mr-1.5 rounded-xl flex items-center justify-center text-[#A7B6CC] hover:text-white hover:bg-white/[0.08] transition-[color,background-color] duration-150 ease-snappy"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Scrollable Cards */}
        <div className="px-4 py-4 space-y-3 overflow-y-auto flex-1">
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
            <div className="p-3 rounded-xl bg-[#22C55E]/12 border border-[#22C55E]/35 text-[13px] text-emerald-100 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#22C55E]" aria-hidden="true" />
              <span>Submitting clears the 12,000 minimum deployment rule.</span>
            </div>
          )}
        </div>

        {/* Footer Strip */}
        <div className="px-4 pt-3 pb-[calc(18px+env(safe-area-inset-bottom,0px))] border-t border-[#1C2A44] bg-[#0A1221] space-y-2.5 shrink-0">
          {activeError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#F87171]/12 border border-[#F87171]/35 text-[13px] text-rose-100 flex items-start gap-2"
            >
              <AlertCircle
                className="w-4 h-4 shrink-0 mt-0.5 text-[#F87171]"
                aria-hidden="true"
              />
              <span className="leading-snug">{activeError}</span>
            </div>
          )}

          <div className="flex items-center justify-between text-[13px] font-mono tabular-nums px-0.5">
            <span className="font-sans text-[#A7B6CC]">Remaining chips</span>
            <strong className="text-[#F4F7FB] font-bold">{formatChips(remainingChips)}</strong>
          </div>

          <button
            type="button"
            onClick={onPlacePicks}
            disabled={!validation.valid || betSlip.length === 0 || submitting}
            className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-[#DFB94E] hover:bg-[#EACA6B] disabled:bg-[#19263E] disabled:text-[#6B7E9E] disabled:cursor-not-allowed text-[#070B14] font-bold text-[14px] inline-flex items-center justify-center gap-2 transition-[background-color,transform] duration-150 ease-snappy active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EACA6B]"
          >
            <span className="tabular-nums">
              {submitting
                ? 'Placing wager...'
                : `Place wager · ${formatChips(totalStake)} chips`}
            </span>
          </button>

          <p className="text-[13px] text-center font-mono tabular-nums text-[#A7B6CC]">
            To win:{' '}
            <strong className="text-[#22C55E]">
              +{formatChips(totalToWin)} chips
            </strong>
          </p>
        </div>
      </section>
    </div>
  );
};
