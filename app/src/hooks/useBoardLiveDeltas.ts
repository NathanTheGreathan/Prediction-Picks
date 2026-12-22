import { useEffect, useRef, useState } from 'react';
import { getSelectionKey } from '../engine/bettingEngine';
import { Game, MarketType, SelectionSide } from '../types/wager';

export type OddsFlashDirection = 'drift' | 'shorten';

export interface OddsFlashEntry {
  dir: OddsFlashDirection;
  seq: number;
  expiresAt: number;
}

export interface ScoreDeltaEntry {
  seq: number;
  expiresAt: number;
}

interface GameSnapshot {
  awayScore?: number;
  homeScore?: number;
  spreadAwayLine: number;
  spreadAwayOdds: number;
  spreadHomeLine: number;
  spreadHomeOdds: number;
  totalLine: number;
  totalOverOdds: number;
  totalUnderOdds: number;
  mlAwayOdds: number;
  mlHomeOdds: number;
}

const FLASH_DURATION_MS = 820;
const MAX_CONCURRENT_FLASHES = 12;

function toSnapshot(g: Game): GameSnapshot {
  return {
    awayScore: g.score?.away,
    homeScore: g.score?.home,
    spreadAwayLine: g.odds.spread.awayLine,
    spreadAwayOdds: g.odds.spread.awayOdds,
    spreadHomeLine: g.odds.spread.homeLine,
    spreadHomeOdds: g.odds.spread.homeOdds,
    totalLine: g.odds.total.line,
    totalOverOdds: g.odds.total.overOdds,
    totalUnderOdds: g.odds.total.underOdds,
    mlAwayOdds: g.odds.moneyline.awayOdds,
    mlHomeOdds: g.odds.moneyline.homeOdds,
  };
}

/**
 * Classifies a market line or American odds change:
 * - 'drift' (emerald): more favorable line or higher American payout for bettor
 * - 'shorten' (amber/red): worse line or shorter/juicier price
 */
function classifyMove(
  market: MarketType,
  side: SelectionSide,
  prevLine: number | null,
  nextLine: number | null,
  prevOdds: number,
  nextOdds: number
): OddsFlashDirection | null {
  if (prevLine !== null && nextLine !== null && prevLine !== nextLine) {
    if (market === 'SPREAD') {
      return nextLine > prevLine ? 'drift' : 'shorten';
    }
    if (market === 'TOTAL') {
      if (side === 'OVER') return nextLine < prevLine ? 'drift' : 'shorten';
      return nextLine > prevLine ? 'drift' : 'shorten';
    }
  }
  if (prevOdds !== 0 && nextOdds !== 0 && prevOdds !== nextOdds) {
    return nextOdds > prevOdds ? 'drift' : 'shorten';
  }
  return null;
}

/**
 * Tracks real-time odds steam/drift and live score deltas across board updates.
 * Coalesces rapid ticks per animation frame and caps simultaneous flashes during
 * high-volume blowout slates.
 */
export function useBoardLiveDeltas(games: Game[]) {
  const prevSnapshotsRef = useRef<Map<string, GameSnapshot>>(new Map());
  const pendingGamesRef = useRef<Game[] | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const cleanupTimerRef = useRef<number | null>(null);
  const seqRef = useRef(0);

  const [oddsFlashes, setOddsFlashes] = useState<Record<string, OddsFlashEntry>>({});
  const [scoreDeltas, setScoreDeltas] = useState<Record<string, ScoreDeltaEntry>>({});

  useEffect(() => {
    pendingGamesRef.current = games;
    if (rafIdRef.current !== null) return;

    rafIdRef.current = window.requestAnimationFrame(() => {
      rafIdRef.current = null;
      const latestGames = pendingGamesRef.current;
      pendingGamesRef.current = null;
      if (!latestGames) return;

      const prevMap = prevSnapshotsRef.current;
      const nextMap = new Map<string, GameSnapshot>();
      const now = Date.now();
      const expiresAt = now + FLASH_DURATION_MS;

      const newFlashes: Array<[string, OddsFlashDirection]> = [];
      const newScores: string[] = [];

      for (const game of latestGames) {
        const snap = toSnapshot(game);
        nextMap.set(game.id, snap);

        const prev = prevMap.get(game.id);
        if (!prev) continue;

        if (
          typeof snap.awayScore === 'number' &&
          typeof prev.awayScore === 'number' &&
          snap.awayScore !== prev.awayScore
        ) {
          newScores.push(`${game.id}_AWAY`);
        }
        if (
          typeof snap.homeScore === 'number' &&
          typeof prev.homeScore === 'number' &&
          snap.homeScore !== prev.homeScore
        ) {
          newScores.push(`${game.id}_HOME`);
        }

        const checks: Array<[MarketType, SelectionSide, number | null, number | null, number, number]> = [
          ['SPREAD', 'AWAY', prev.spreadAwayLine, snap.spreadAwayLine, prev.spreadAwayOdds, snap.spreadAwayOdds],
          ['SPREAD', 'HOME', prev.spreadHomeLine, snap.spreadHomeLine, prev.spreadHomeOdds, snap.spreadHomeOdds],
          ['TOTAL', 'OVER', prev.totalLine, snap.totalLine, prev.totalOverOdds, snap.totalOverOdds],
          ['TOTAL', 'UNDER', prev.totalLine, snap.totalLine, prev.totalUnderOdds, snap.totalUnderOdds],
          ['MONEYLINE', 'AWAY', null, null, prev.mlAwayOdds, snap.mlAwayOdds],
          ['MONEYLINE', 'HOME', null, null, prev.mlHomeOdds, snap.mlHomeOdds],
        ];

        for (const [market, side, pLine, nLine, pOdds, nOdds] of checks) {
          const dir = classifyMove(market, side, pLine, nLine, pOdds, nOdds);
          if (dir) {
            newFlashes.push([getSelectionKey(game.id, market, side), dir]);
          }
        }
      }

      prevSnapshotsRef.current = nextMap;

      if (newFlashes.length > 0) {
        setOddsFlashes((prev) => {
          const pruned: Record<string, OddsFlashEntry> = {};
          let count = 0;
          for (const [k, v] of Object.entries(prev)) {
            if (v.expiresAt > now) {
              pruned[k] = v;
              count += 1;
            }
          }
          // Cap simultaneous flashes so blowout slates never turn noisy
          for (const [selKey, dir] of newFlashes) {
            if (!pruned[selKey] && count >= MAX_CONCURRENT_FLASHES) break;
            if (!pruned[selKey]) count += 1;
            seqRef.current += 1;
            pruned[selKey] = { dir, seq: seqRef.current, expiresAt };
          }
          return pruned;
        });
      }

      if (newScores.length > 0) {
        setScoreDeltas((prev) => {
          const pruned: Record<string, ScoreDeltaEntry> = {};
          for (const [k, v] of Object.entries(prev)) {
            if (v.expiresAt > now) pruned[k] = v;
          }
          for (const scoreKey of newScores) {
            seqRef.current += 1;
            pruned[scoreKey] = { seq: seqRef.current, expiresAt };
          }
          return pruned;
        });
      }

      if (newFlashes.length > 0 || newScores.length > 0) {
        if (cleanupTimerRef.current !== null) {
          window.clearTimeout(cleanupTimerRef.current);
        }
        cleanupTimerRef.current = window.setTimeout(() => {
          cleanupTimerRef.current = null;
          const cutoff = Date.now();
          setOddsFlashes((prev) => {
            const next: Record<string, OddsFlashEntry> = {};
            let changed = false;
            for (const [k, v] of Object.entries(prev)) {
              if (v.expiresAt > cutoff) next[k] = v;
              else changed = true;
            }
            return changed ? next : prev;
          });
          setScoreDeltas((prev) => {
            const next: Record<string, ScoreDeltaEntry> = {};
            let changed = false;
            for (const [k, v] of Object.entries(prev)) {
              if (v.expiresAt > cutoff) next[k] = v;
              else changed = true;
            }
            return changed ? next : prev;
          });
        }, FLASH_DURATION_MS + 40);
      }
    });
  }, [games]);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) window.cancelAnimationFrame(rafIdRef.current);
      if (cleanupTimerRef.current !== null) window.clearTimeout(cleanupTimerRef.current);
    };
  }, []);

  return { oddsFlashes, scoreDeltas };
}
