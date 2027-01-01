import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Minus, Plus, X } from 'lucide-react';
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
  submitting?: boolean;
  onUpdateStake: (key: string, stake: number) => void;
  onRemoveItem: (key: string) => void;
}

const WagerCard: React.FC<WagerCardProps> = ({
  item,
  availableChips,
  showRemove,
  submitting = false,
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
        <span className="inline-flex items-center gap-0.5 shrink-0">
          <TeamSportIcon
            league={item.league}
            teamName={item.awayTeamName}
            abbr={item.awayTeamAbbr}
            primaryColor={awayPrimary}
            secondaryColor={awaySecondary}
            size={18}
          />
          <TeamSportIcon
            league={item.league}
            teamName={item.homeTeamName}
            abbr={item.homeTeamAbbr}
            primaryColor={homePrimary}
            secondaryColor={homeSecondary}
            size={18}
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
        abbr={pickedAbbr}
        primaryColor={primary}
        secondaryColor={secondary}
        size={20}
      />
    );
  };

  return (
    <div className="relative p-3.5 space-y-3 bg-[#141519] overflow-hidden">
      {(submitting || item.oddsUpdated) && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <span className="block w-full h-full sync-shimmer-bar" />
        </span>
      )}
      {/* Bet Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {renderCardSportIcon()}
              <h3 className="text-[14px] font-bold text-[#F5F6F8] leading-snug truncate">
                {item.selectionTitle}
              </h3>
            </div>
            <span className="shrink-0 px-2 py-1 rounded-md bg-[#1C1E24] border border-[#272932] text-[13px] font-bold text-[#E5C158] leading-none tabular-nums">
              {formatAmericanOdds(item.odds)}
            </span>
          </div>

          <div className="text-[12px] text-[#D2D5DD] flex items-center gap-2">
            <span>{marketDetailText}</span>
            {item.oddsUpdated && (
              <span className="px-1.5 py-0.5 rounded bg-[#D4AF37]/[0.14] border border-[#D4AF37] text-[#E5C158] text-[10px] font-semibold">
                Line updated
              </span>
            )}
          </div>

          <div className="text-[11px] text-[#9A9EA8] truncate tabular-nums">
            {item.league} · {item.awayHomeLabel} · {item.startTimeLabel}
          </div>
        </div>

        {showRemove && (
          <button
            type="button"
            onClick={() => onRemoveItem(item.key)}
            aria-label={`Remove ${item.selectionTitle}`}
            className="h-7 w-7 flex items-center justify-center rounded-md text-[#9A9EA8] hover:text-[#EF4444] hover:bg-[#1C1E24] transition-[color,background-color] duration-150 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Crisp Rectangular Quick Stake Presets (1k / 2k / 3k) */}
      <div
        role="radiogroup"
        aria-label={`Quick chip presets for ${item.selectionTitle}`}
        className="grid grid-cols-3 gap-1.5"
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
              className={`h-9 rounded-md border text-[12px] font-bold tabular-nums transition-[background-color,border-color,color,scale] duration-[130ms] ease-snappy focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D4AF37] ${
                active
                  ? 'bg-[#D4AF37]/[0.14] border-[#D4AF37] text-[#E5C158] active:scale-[0.97]'
                  : disabled
                  ? 'bg-[#101114] border-[#20222A] text-[#5C606B] cursor-not-allowed'
                  : 'bg-[#1C1E24] border-[#272932] text-[#F5F6F8] hover:border-[#3A3D4A] active:scale-[0.97]'
              }`}
            >
              {formatShortChips(preset)}
            </button>
          );
        })}
      </div>

      {/* Stepper & Numeric Input */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() =>
            onUpdateStake(item.key, Math.max(MIN_STAKE, item.stake - STAKE_STEP))
          }
          disabled={!canDecrement}
          aria-label="Decrease pick by 500 chips"
          className="h-10 px-3 rounded-md border border-[#272932] bg-[#1C1E24] hover:border-[#3A3D4A] text-[#F5F6F8] disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center gap-1 text-[12px] font-semibold tabular-nums transition-[border-color,scale] duration-[130ms] ease-snappy active:scale-[0.97]"
        >
          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>500</span>
        </button>

        <div className="flex-1 min-w-0 h-10 rounded-md border border-[#272932] bg-[#0B0C0E] px-3 flex items-center justify-center focus-within:border-[#D4AF37] transition-[border-color] duration-150">
          <input
            type="text"
            inputMode="numeric"
            aria-label={`Pick chips for ${item.selectionTitle}`}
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
            className="w-full bg-transparent text-center font-broadcast text-[20px] font-bold text-[#E5C158] tabular-nums focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() =>
            onUpdateStake(item.key, Math.min(maxWager, item.stake + STAKE_STEP))
          }
          disabled={!canIncrement}
          aria-label="Increase pick by 500 chips"
          className="h-10 px-3 rounded-md border border-[#272932] bg-[#1C1E24] hover:border-[#3A3D4A] text-[#F5F6F8] disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center gap-1 text-[12px] font-semibold tabular-nums transition-[border-color,scale] duration-[130ms] ease-snappy active:scale-[0.97]"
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
      }, 260);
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
      className={`fixed inset-0 z-50 flex items-end lg:items-stretch justify-center lg:justify-end transition-[opacity,background-color] duration-[180ms] ease-out ${
        isVisible
          ? 'bg-black/80 opacity-100 pointer-events-auto'
          : 'bg-black/0 opacity-0 pointer-events-none'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Pick slip"
      onClick={onClose}
    >
      <section
        aria-label="Pick slip drawer"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-[430px] lg:max-w-[400px] bg-[#141519] border-t lg:border-t-0 lg:border-l border-[#272932] rounded-t-xl lg:rounded-none flex flex-col max-h-[88vh] lg:max-h-none lg:h-full transition-transform duration-[260ms] ease-spring will-change-transform ${
          isVisible
            ? 'translate-y-0 lg:translate-x-0'
            : 'translate-y-full lg:translate-y-0 lg:translate-x-full'
        }`}
      >
        {/* Header */}
        <header className="px-4 h-12 border-b border-[#272932] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <span className="min-w-[20px] h-5 px-1.5 rounded-[4px] bg-[#D4AF37] text-[#0B0C0E] text-[11px] font-bold flex items-center justify-center tabular-nums">
              {displayedItems.length}
            </span>
            <h2 className="text-[15px] font-bold text-[#F5F6F8]">Pick slip</h2>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-[12px] text-[#9A9EA8] tabular-nums">
              {formatChips(availableChips)} avail
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close pick slip"
              className="h-8 w-8 -mr-1 rounded-md flex items-center justify-center text-[#9A9EA8] hover:text-[#F5F6F8] hover:bg-[#1C1E24] transition-[color,background-color] duration-150"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Wager List */}
        <div className="divide-y divide-[#272932] overflow-y-auto flex-1">
          {displayedItems.map((item) => (
            <WagerCard
              key={item.key}
              item={item}
              availableChips={availableChips}
              showRemove={displayedItems.length > 1}
              submitting={submitting}
              onUpdateStake={onUpdateStake}
              onRemoveItem={onRemoveItem}
            />
          ))}

          {clearsMinNow && !activeError && (
            <div className="px-4 py-2.5 bg-[#0B0C0E] text-[12px] text-[#E5C158] flex items-center gap-2">
              <Check className="w-3.5 h-3.5 shrink-0 text-[#D4AF37]" aria-hidden="true" />
              <span>Submitting clears the 12,000 minimum deployment requirement.</span>
            </div>
          )}
        </div>

        {/* Footer Execution Bar */}
        <div className="px-4 pt-3 pb-[calc(16px+env(safe-area-inset-bottom,0px))] border-t border-[#272932] bg-[#0B0C0E] space-y-2.5 shrink-0">
          {activeError && (
            <div
              role="alert"
              className="px-3 py-2 rounded-md bg-[#141519] border border-[#272932] border-l-2 border-l-[#EF4444] text-[12px] text-[#F5F6F8] flex items-start gap-2"
            >
              <AlertCircle
                className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#EF4444]"
                aria-hidden="true"
              />
              <span className="leading-snug">{activeError}</span>
            </div>
          )}

          <div className="flex items-center justify-between text-[12px] tabular-nums">
            <span className="text-[#9A9EA8]">Remaining chips</span>
            <strong className="text-[#F5F6F8] font-semibold">{formatChips(remainingChips)}</strong>
          </div>

          <button
            type="button"
            onClick={onPlacePicks}
            disabled={!validation.valid || betSlip.length === 0 || submitting}
            className="w-full h-11 px-4 rounded-md bg-[#D4AF37] hover:bg-[#E5C158] disabled:bg-[#1C1E24] disabled:text-[#6E727D] disabled:cursor-not-allowed text-[#0B0C0E] font-bold text-[14px] inline-flex items-center justify-center transition-[background-color,scale] duration-[130ms] ease-snappy active:scale-[0.98] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E5C158]"
          >
            <span className="tabular-nums">
              {submitting
                ? displayedItems.length > 1
                  ? 'Locking picks...'
                  : 'Locking pick...'
                : `${displayedItems.length > 1 ? 'Lock picks' : 'Lock pick'} · ${formatChips(totalStake)} chips`}
            </span>
          </button>

          <p className="text-[12px] text-center tabular-nums text-[#9A9EA8]">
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
