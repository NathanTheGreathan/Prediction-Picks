import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { AlertCircle, CheckCircle2, Info, Pause, Play, Radio, Receipt, X } from 'lucide-react';
import { AuthModal, AuthModalMode } from './components/AuthModal';
import { BetSlipPanel } from './components/BetSlipPanel';
import { FieldExposureSheet } from './components/FieldExposureSheet';
import { LeaderboardView } from './components/LeaderboardView';
import { buildLeagueTabsForSlate, LeagueFilterBar } from './components/LeagueFilterBar';
import { MobileBottomDock } from './components/MobileBottomDock';
import { PicksAndFeedView } from './components/PicksAndFeedView';
import { RoyaleHubView } from './components/RoyaleHubView';
import { SportsbookBoard } from './components/SportsbookBoard';
import { TopNavHeader } from './components/TopNavHeader';
import {
  clampStake,
  computeOpenGameHeat,
  DEFAULT_STAKE,
  formatAmericanOdds,
  formatChips,
  formatShortChips,
  getMarketKey,
  getSelectionDetails,
  getSelectionKey,
  MIN_DEPLOYMENT,
  MIN_STAKE,
  STARTING_STACK,
  validateBetSlip,
} from './engine/bettingEngine';
import {
  ALL_LEAGUES,
  extractRpcErrorCode,
  mapAppGameRowToGame,
  mapDbWagerToPlacedPick,
  mapFeedEventToLiveFeedEntry,
  mapFieldExposureRows,
  mapLeaderboardRows,
  mapRevealedPickToPlacedPick,
  toDbMarketType,
} from './lib/mappers';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  DbAppGamesBoardRow,
  DbBetFeedEvent,
  DbContest,
  DbContestLeaderboardRow,
  DbEntry,
  DbEntryMarketLock,
  DbFieldExposureRow,
  DbRevealedPickRow,
  DbWager,
} from './types/supabase';
import {
  BetSlipItem,
  Game,
  LeaderboardRow,
  League,
  LiveFeedEntry,
  MainTab,
  MarketExposureSummary,
  MarketType,
  OpenGameHeatSummary,
  PastContestResult,
  PicksSubTab,
  PlacedPick,
  SelectionSide,
} from './types/wager';

interface NavSnapshot {
  tab: MainTab;
  picksSubTab: PicksSubTab;
  league: League | 'ALL';
}

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function makeFallbackUserRow(
  username: string | null,
  startingChips: number
): LeaderboardRow {
  return {
    player: {
      id: 'GUEST',
      handle: username || 'Guest',
      initials: (username || 'GU').slice(0, 2).toUpperCase(),
      accentColor: '#D4AF37',
      isHuman: true,
      availableChips: startingChips,
      pendingChips: 0,
      burnedChips: 0,
      totalWagered: 0,
      wins: 0,
      losses: 0,
      pushes: 0,
      hiddenPregameCount: 0,
      exposedPicks: [],
    },
    rank: 0,
    rankDelta: 0,
    totalStack: startingChips,
    maxPotentialStack: startingChips,
    payoutAmount: 0,
    inTheMoney: false,
    gapToLeader: 0,
    gapToBubble: 0,
    aliveToWin: true,
    sweatCount: 0,
    winPercent: null,
    clearedMin: false,
    shortfall: MIN_DEPLOYMENT,
  };
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('SIGN_IN');

  const [contest, setContest] = useState<DbContest | null>(null);
  const [entry, setEntry] = useState<DbEntry | null>(null);
  const [enteringContest, setEnteringContest] = useState(false);

  const [games, setGames] = useState<Game[]>([]);
  const [userWagers, setUserWagers] = useState<DbWager[]>([]);
  const [marketLocks, setMarketLocks] = useState<DbEntryMarketLock[]>([]);
  const [liveFeed, setLiveFeed] = useState<LiveFeedEntry[]>([]);
  const [leaderboardRows, setLeaderboardRows] = useState<DbContestLeaderboardRow[]>([]);
  const [pastResults, setPastResults] = useState<PastContestResult[]>([]);
  const [isFeedPaused, setIsFeedPaused] = useState(false);

  const [betSlip, setBetSlip] = useState<BetSlipItem[]>([]);
  const [slipSubmitting, setSlipSubmitting] = useState(false);
  const [activeLeagues, setActiveLeagues] = useState<League[]>(ALL_LEAGUES);
  const [activeTab, setActiveTab] = useState<MainTab>('HUB');
  const [picksSubTab, setPicksSubTab] = useState<PicksSubTab>('OPEN');
  const [selectedLeague, setSelectedLeague] = useState<League | 'ALL'>('ALL');

  const [mobileSlipOpen, setMobileSlipOpen] = useState(false);
  const [simSheetOpen, setSimSheetOpen] = useState(false);
  const [exposureGameId, setExposureGameId] = useState<string | null>(null);
  const [revealedPicks, setRevealedPicks] = useState<PlacedPick[]>([]);
  const [revealedExposureRows, setRevealedExposureRows] = useState<DbFieldExposureRow[]>([]);
  const [revealedLoading, setRevealedLoading] = useState(false);
  const [allLockedPicks, setAllLockedPicks] = useState<PlacedPick[]>([]);

  const [slipSubmitError, setSlipSubmitError] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    message: string;
    tone: 'success' | 'info' | 'warning';
  } | null>(null);
  const [navHistory, setNavHistory] = useState<NavSnapshot[]>([]);
  const [loading, setLoading] = useState(true);

  const dismissClearTimerRef = useRef<number | null>(null);
  const isFeedPausedRef = useRef(isFeedPaused);
  isFeedPausedRef.current = isFeedPaused;

  const showFeedback = useCallback(
    (message: string, tone: 'success' | 'info' | 'warning' = 'success') => {
      setFeedbackBanner({ message, tone });
    },
    []
  );

  useEffect(() => {
    if (!feedbackBanner) return;
    const t = window.setTimeout(() => setFeedbackBanner(null), 4600);
    return () => window.clearTimeout(t);
  }, [feedbackBanner]);

  const cancelPendingClear = useCallback(() => {
    if (dismissClearTimerRef.current !== null) {
      window.clearTimeout(dismissClearTimerRef.current);
      dismissClearTimerRef.current = null;
    }
  }, []);

  useEffect(() => cancelPendingClear, [cancelPendingClear]);

  // ── 1) Auth Session Listener ──
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
    });

    const { data: authSub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession ?? null);
      if (!nextSession) {
        setUsername(null);
        setEntry(null);
        setUserWagers([]);
        setMarketLocks([]);
        setBetSlip([]);
      }
    });

    return () => {
      mounted = false;
      authSub.subscription.unsubscribe();
    };
  }, []);

  // ── 2) Load One-Time Profile Username ──
  useEffect(() => {
    if (!isSupabaseConfigured || !session?.user?.id) return;
    let active = true;

    supabase
      .from('profiles')
      .select('username')
      .eq('id', session.user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          showFeedback(`Could not load profile: ${error.message}`, 'warning');
          return;
        }
        if (data?.username) {
          setUsername(data.username);
        } else {
          setUsername(null);
          setAuthModalMode('USERNAME');
          setAuthModalOpen(true);
        }
      });

    return () => {
      active = false;
    };
  }, [session?.user?.id, showFeedback]);

  // ── 3) Data Fetchers ──
  const fetchGamesBoard = useCallback(async (targetContest: DbContest | null) => {
    if (!isSupabaseConfigured || !targetContest) return [] as Game[];

    let query = supabase
      .from('app_games_board')
      .select('*')
      .eq('slate_date', targetContest.slate_date)
      .order('starts_at', { ascending: true });

    if (targetContest.allowed_leagues && targetContest.allowed_leagues.length > 0) {
      query = query.in('league', targetContest.allowed_leagues);
    }

    const { data, error } = await query;
    if (error) {
      showFeedback(`Could not load slate: ${error.message}`, 'warning');
      return [] as Game[];
    }
    const mapped = ((data ?? []) as DbAppGamesBoardRow[]).map(mapAppGameRowToGame);
    setGames(mapped);
    return mapped;
  }, [showFeedback]);

  const fetchFeed = useCallback(async (contestId: string) => {
    if (!isSupabaseConfigured) return;
    const { data, error } = await supabase
      .from('bet_feed_events')
      .select('*')
      .eq('contest_id', contestId)
      .order('placed_at', { ascending: false })
      .limit(40);

    if (error) {
      showFeedback(`Could not load live feed: ${error.message}`, 'warning');
      return;
    }
    setLiveFeed(((data ?? []) as DbBetFeedEvent[]).map((r) => mapFeedEventToLiveFeedEntry(r)));
  }, [showFeedback]);

  const fetchLeaderboard = useCallback(async (contestId: string) => {
    if (!isSupabaseConfigured) return;
    const { data, error } = await supabase
      .from('contest_leaderboard')
      .select('*')
      .eq('contest_id', contestId)
      .order('current_rank', { ascending: true });

    if (error) {
      showFeedback(`Could not load standings: ${error.message}`, 'warning');
      return;
    }
    setLeaderboardRows((data ?? []) as DbContestLeaderboardRow[]);
  }, [showFeedback]);

  const fetchEntryAndWagers = useCallback(
    async (contestId: string, userId: string | null) => {
      if (!isSupabaseConfigured || !userId) {
        setEntry(null);
        setUserWagers([]);
        setMarketLocks([]);
        return;
      }

      const { data: entryData, error: entryError } = await supabase
        .from('entries')
        .select('*')
        .eq('contest_id', contestId)
        .eq('user_id', userId)
        .order('entry_number', { ascending: true })
        .limit(1)
        .maybeSingle();

      if (entryError) {
        showFeedback(`Could not load entry: ${entryError.message}`, 'warning');
        return;
      }

      const activeEntry = (entryData as DbEntry | null) ?? null;
      setEntry(activeEntry);

      if (!activeEntry) {
        setUserWagers([]);
        setMarketLocks([]);
        return;
      }

      const [{ data: wagersData }, { data: locksData }] = await Promise.all([
        supabase
          .from('wagers')
          .select('*')
          .eq('entry_id', activeEntry.id)
          .order('placed_at', { ascending: false }),
        supabase
          .from('entry_market_locks')
          .select('*')
          .eq('entry_id', activeEntry.id),
      ]);

      setUserWagers((wagersData ?? []) as DbWager[]);
      setMarketLocks((locksData ?? []) as DbEntryMarketLock[]);
    },
    [showFeedback]
  );

  const fetchPastContests = useCallback(async (userId: string | null) => {
    if (!isSupabaseConfigured) return;
    const { data: settled } = await supabase
      .from('contests')
      .select('*')
      .eq('status', 'SETTLED')
      .order('slate_date', { ascending: false })
      .limit(10);

    if (!settled || settled.length === 0) {
      setPastResults([]);
      return;
    }

    const contestsList = settled as DbContest[];
    const ids = contestsList.map((c) => c.id);
    const { data: lbData } = await supabase
      .from('contest_leaderboard')
      .select('*')
      .in('contest_id', ids)
      .order('current_rank', { ascending: true });

    const byContest = new Map<string, DbContestLeaderboardRow[]>();
    ((lbData ?? []) as DbContestLeaderboardRow[]).forEach((row) => {
      const list = byContest.get(row.contest_id) ?? [];
      list.push(row);
      byContest.set(row.contest_id, list);
    });

    const mapped: PastContestResult[] = contestsList.map((c) => {
      const rows = byContest.get(c.id) ?? [];
      const userRow = userId ? rows.find((r) => r.user_id === userId) : undefined;
      const topSlice = rows.slice(0, 5);
      const standingRows =
        userRow && !topSlice.some((r) => r.entry_id === userRow.entry_id)
          ? [...topSlice, userRow]
          : topSlice;

      return {
        id: c.id,
        dateLabel: c.slate_date,
        title: c.name,
        totalPlayers: rows.length,
        prizePool: 0,
        entryFeeCents: c.entry_fee_cents,
        userRank: userRow?.current_rank ?? 0,
        userFinalStack: userRow ? Number(userRow.total_stack) : 0,
        userPayout: 0,
        userRecord: userRow
          ? `${userRow.won_count}-${userRow.lost_count}${userRow.push_count > 0 ? `-${userRow.push_count}` : ''}`
          : '--',
        userBurnedChips: userRow?.burned_chips ?? 0,
        userWagered: userRow?.wagered_chips ?? 0,
        topStandings: standingRows.map((r) => ({
          rank: r.current_rank,
          handle: r.display_name,
          initials: r.display_name.slice(0, 2).toUpperCase(),
          accentColor: r.user_id === userId ? '#D4AF37' : '#38BDF8',
          isHuman: Boolean(userId && r.user_id === userId),
          finalStack: Number(r.total_stack),
          record: `${r.won_count}-${r.lost_count}${r.push_count > 0 ? `-${r.push_count}` : ''}`,
          payoutAmount: 0,
          burnedChips: r.burned_chips,
        })),
      };
    });

    setPastResults(mapped);
  }, []);

  const loadAll = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data: openContest } = await supabase
        .from('contests')
        .select('*')
        .eq('status', 'OPEN')
        .order('slate_date', { ascending: false })
        .limit(1)
        .maybeSingle();

      let activeContest = (openContest as DbContest | null) ?? null;

      if (!activeContest) {
        const { data: latestContest } = await supabase
          .from('contests')
          .select('*')
          .in('status', ['LOCKED', 'SETTLED', 'UPCOMING'])
          .order('slate_date', { ascending: false })
          .limit(1)
          .maybeSingle();
        activeContest = (latestContest as DbContest | null) ?? null;
      }

      setContest(activeContest);

      if (activeContest) {
        await Promise.all([
          fetchGamesBoard(activeContest),
          fetchFeed(activeContest.id),
          fetchLeaderboard(activeContest.id),
          fetchEntryAndWagers(activeContest.id, session?.user?.id ?? null),
          fetchPastContests(session?.user?.id ?? null),
        ]);

        // Preload revealed picks count for locked games
        const { data: allRev } = await supabase.rpc('get_revealed_picks', {
          p_contest_id: activeContest.id,
        });
        setAllLockedPicks(
          ((allRev ?? []) as DbRevealedPickRow[]).map(mapRevealedPickToPlacedPick)
        );
      }
    } catch (err) {
      showFeedback(
        err instanceof Error ? err.message : 'Failed to load tournament data.',
        'warning'
      );
    } finally {
      setLoading(false);
    }
  }, [
    fetchEntryAndWagers,
    fetchFeed,
    fetchGamesBoard,
    fetchLeaderboard,
    fetchPastContests,
    session?.user?.id,
    showFeedback,
  ]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // ── 4) Realtime Subscription: Anonymous Live Bet Feed ──
  useEffect(() => {
    if (!isSupabaseConfigured || !contest?.id) return;

    const feedChannel = supabase
      .channel(`bet-feed-${contest.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'bet_feed_events',
          filter: `contest_id=eq.${contest.id}`,
        },
        (payload) => {
          if (isFeedPausedRef.current) return;
          const next = mapFeedEventToLiveFeedEntry(payload.new as DbBetFeedEvent);
          setLiveFeed((prev) => {
            if (prev.some((e) => e.id === next.id)) return prev;
            return [next, ...prev].slice(0, 40);
          });
        }
      )
      .subscribe();

    const boardChannel = supabase
      .channel(`board-updates-${contest.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'odds_current_games' },
        () => {
          fetchGamesBoard(contest);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'game_scores' },
        () => {
          fetchGamesBoard(contest);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(feedChannel);
      supabase.removeChannel(boardChannel);
    };
  }, [contest, fetchGamesBoard]);

  // ── 5) Fetch Field Exposure & Revealed Picks when Opening a Locked Game ──
  useEffect(() => {
    if (!isSupabaseConfigured || !contest?.id || !exposureGameId) {
      setRevealedPicks([]);
      setRevealedExposureRows([]);
      return;
    }

    const game = games.find((g) => g.id === exposureGameId);
    if (!game || game.status === 'UPCOMING') {
      setRevealedPicks([]);
      setRevealedExposureRows([]);
      return;
    }

    let cancelled = false;
    setRevealedLoading(true);

    Promise.all([
      supabase.rpc('get_field_exposure', {
        p_contest_id: contest.id,
        p_event_id: exposureGameId,
      }),
      supabase.rpc('get_revealed_picks', {
        p_contest_id: contest.id,
        p_event_id: exposureGameId,
      }),
    ])
      .then(([expRes, pickRes]) => {
        if (cancelled) return;
        setRevealedExposureRows((expRes.data ?? []) as DbFieldExposureRow[]);
        const mappedPicks = ((pickRes.data ?? []) as DbRevealedPickRow[]).map(
          mapRevealedPickToPlacedPick
        );
        setRevealedPicks(mappedPicks);
      })
      .finally(() => {
        if (!cancelled) setRevealedLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [contest?.id, exposureGameId, games]);

  // ── Derived Data ──
  const gameById = useMemo(
    () => new Map(games.map((g) => [g.id, g])),
    [games]
  );

  const userPicks = useMemo<PlacedPick[]>(() => {
    const handle = username || 'You';
    const uid = entry?.id ?? session?.user?.id ?? 'USER';
    return userWagers.map((w) => mapDbWagerToPlacedPick(w, gameById, handle, uid));
  }, [userWagers, gameById, username, entry?.id, session?.user?.id]);

  // Merge DB entry_market_locks into SportsbookBoard anti-hedging lookup
  const boardLockedPicks = useMemo<PlacedPick[]>(() => {
    const existingKeys = new Set(userPicks.map((p) => getMarketKey(p.gameId, p.market)));
    const extra: PlacedPick[] = [];
    marketLocks.forEach((lock) => {
      const uiMarket: MarketType = lock.market_type === 'MONEY' ? 'MONEYLINE' : lock.market_type;
      const mKey = getMarketKey(lock.event_id, uiMarket);
      if (existingKeys.has(mKey)) return;
      const g = gameById.get(lock.event_id);
      extra.push({
        id: `lock-${lock.event_id}-${lock.market_type}`,
        playerId: entry?.id ?? 'USER',
        playerHandle: username || 'You',
        gameId: lock.event_id,
        league: g?.league ?? 'NBA',
        matchupLabel: g ? `${g.away.abbr} @ ${g.home.abbr}` : lock.event_id,
        market: uiMarket,
        side: lock.locked_side,
        odds: 0,
        selectionLabel: lock.locked_side,
        stake: lock.total_chips,
        impliedProb: 0.5,
        toWin: 0,
        totalPayout: 0,
        status: 'OPEN',
        netPnL: 0,
        placedAt: '',
        isGameLocked: Boolean(g?.isLocked),
      });
    });
    return [...userPicks, ...extra];
  }, [userPicks, marketLocks, gameById, entry?.id, username]);

  const userAvailableChips = entry ? Number(entry.available_chips) : contest?.starting_chips ?? STARTING_STACK;
  const userPendingChips = entry ? Number(entry.pending_chips) : 0;
  const userTotalWagered = entry ? Number(entry.wagered_chips) : 0;
  const userBurnedChips = entry ? Number(entry.burned_chips) : 0;
  const userTotalStack = userAvailableChips + userPendingChips;
  const minDeployment = contest?.min_deployment_chips ?? MIN_DEPLOYMENT;

  const userExposedPicks = useMemo(
    () => userPicks.filter((p) => p.isGameLocked),
    [userPicks]
  );

  const leaderboard = useMemo(
    () =>
      mapLeaderboardRows(
        leaderboardRows,
        contest,
        session?.user?.id ?? null,
        userExposedPicks
      ),
    [leaderboardRows, contest, session?.user?.id, userExposedPicks]
  );

  const fallbackRow = useMemo(
    () => makeFallbackUserRow(username, contest?.starting_chips ?? STARTING_STACK),
    [username, contest?.starting_chips]
  );

  const userRow = useMemo(
    () => leaderboard.find((r) => r.player.isHuman) ?? fallbackRow,
    [leaderboard, fallbackRow]
  );
  const leaderRow = leaderboard[0] ?? fallbackRow;
  const clearedCount = useMemo(
    () => leaderboard.filter((r) => r.clearedMin).length,
    [leaderboard]
  );

  const fieldEntryCountByGame = useMemo(() => {
    const counts: Record<string, number> = {};
    allLockedPicks.forEach((p) => {
      counts[p.gameId] = (counts[p.gameId] ?? 0) + 1;
    });
    return counts;
  }, [allLockedPicks]);

  const visibleGames = useMemo(
    () => games.filter((g) => activeLeagues.includes(g.league)),
    [games, activeLeagues]
  );

  const openGameHeat = useMemo(
    () => computeOpenGameHeat(visibleGames, liveFeed),
    [visibleGames, liveFeed]
  );

  const openGameHeatByGame = useMemo(() => {
    const map: Record<string, OpenGameHeatSummary> = {};
    openGameHeat.forEach((summary) => {
      map[summary.gameId] = summary;
    });
    return map;
  }, [openGameHeat]);

  const leagueTabs = useMemo(
    () => buildLeagueTabsForSlate(visibleGames),
    [visibleGames]
  );

  const exposureGame = useMemo(
    () => (exposureGameId ? gameById.get(exposureGameId) ?? null : null),
    [exposureGameId, gameById]
  );

  const revealedExposures = useMemo<MarketExposureSummary[]>(
    () =>
      exposureGame && revealedExposureRows.length > 0
        ? mapFieldExposureRows(revealedExposureRows, exposureGame)
        : [],
    [exposureGame, revealedExposureRows]
  );

  const isSettled = contest?.status === 'SETTLED';
  const canEnterContest = Boolean(
    session && contest?.status === 'OPEN' && !entry
  );

  const slipValidation = useMemo(
    () => validateBetSlip(betSlip, boardLockedPicks, games, userAvailableChips),
    [betSlip, boardLockedPicks, games, userAvailableChips]
  );

  // ── Actions ──
  const handleEnterContest = useCallback(async () => {
    if (!session) {
      setAuthModalMode('SIGN_IN');
      setAuthModalOpen(true);
      return;
    }
    if (!contest) return;
    setEnteringContest(true);
    try {
      const { data, error } = await supabase.rpc('enter_contest', {
        p_contest_id: contest.id,
      });
      if (error) {
        showFeedback(error.message, 'warning');
        return;
      }
      setEntry(data as DbEntry);
      showFeedback(
        `Entered ${contest.name} with ${formatChips(contest.starting_chips)} chips!`,
        'success'
      );
      await fetchLeaderboard(contest.id);
    } finally {
      setEnteringContest(false);
    }
  }, [session, contest, fetchLeaderboard, showFeedback]);

  const handleOpenSlipDrawer = useCallback(() => {
    cancelPendingClear();
    setSlipSubmitError(null);
    setMobileSlipOpen(true);
  }, [cancelPendingClear]);

  const handleDismissSlipDrawer = useCallback(() => {
    setMobileSlipOpen(false);
    setSlipSubmitError(null);
    cancelPendingClear();
    dismissClearTimerRef.current = window.setTimeout(() => {
      dismissClearTimerRef.current = null;
      setBetSlip([]);
    }, 300);
  }, [cancelPendingClear]);

  const navigateWithHistory = useCallback(
    (next: Partial<NavSnapshot>) => {
      const targetTab = next.tab ?? activeTab;
      const targetSubTab = next.picksSubTab ?? picksSubTab;
      const targetLeague = next.league ?? selectedLeague;

      if (
        targetTab === activeTab &&
        targetSubTab === picksSubTab &&
        targetLeague === selectedLeague
      ) {
        return;
      }

      setNavHistory((prev) => [
        ...prev.slice(-19),
        { tab: activeTab, picksSubTab, league: selectedLeague },
      ]);

      if (next.tab !== undefined) setActiveTab(next.tab);
      if (next.picksSubTab !== undefined) setPicksSubTab(next.picksSubTab);
      if (next.league !== undefined) setSelectedLeague(next.league);
    },
    [activeTab, picksSubTab, selectedLeague]
  );

  const canGoBack =
    navHistory.length > 0 ||
    activeTab !== 'HUB' ||
    mobileSlipOpen ||
    simSheetOpen ||
    Boolean(exposureGameId);

  const handleGoBack = useCallback(() => {
    if (exposureGameId) {
      setExposureGameId(null);
      return;
    }
    if (mobileSlipOpen) {
      handleDismissSlipDrawer();
      return;
    }
    if (simSheetOpen) {
      setSimSheetOpen(false);
      return;
    }
    if (navHistory.length > 0) {
      const prev = navHistory[navHistory.length - 1];
      setNavHistory((h) => h.slice(0, -1));
      setActiveTab(prev.tab);
      setPicksSubTab(prev.picksSubTab);
      setSelectedLeague(prev.league);
      return;
    }
    if (activeTab !== 'HUB') {
      setActiveTab('HUB');
    }
  }, [exposureGameId, mobileSlipOpen, handleDismissSlipDrawer, simSheetOpen, navHistory, activeTab]);

  const handleToggleSelection = useCallback(
    (game: Game, market: MarketType, side: SelectionSide) => {
      if (game.status !== 'UPCOMING') return;

      if (!session) {
        setAuthModalMode('SIGN_IN');
        setAuthModalOpen(true);
        return;
      }
      if (!entry) {
        showFeedback('Click "Enter Contest" on the Hub to join today’s slate first.', 'info');
        setActiveTab('HUB');
        return;
      }

      const mKey = getMarketKey(game.id, market);
      const alreadyPlaced = boardLockedPicks.some(
        (p) => getMarketKey(p.gameId, p.market) === mKey
      );
      if (alreadyPlaced) {
        showFeedback('Anti-hedging rule: this market is already locked.', 'warning');
        return;
      }

      cancelPendingClear();
      setSlipSubmitError(null);

      const sKey = getSelectionKey(game.id, market, side);
      const details = getSelectionDetails(game, market, side);
      const defaultStake =
        userAvailableChips >= DEFAULT_STAKE
          ? DEFAULT_STAKE
          : clampStake(userAvailableChips, userAvailableChips) || MIN_STAKE;

      const alreadyInSlip = betSlip.some((item) => item.key === sKey);
      if (alreadyInSlip) {
        setBetSlip((prev) => prev.filter((item) => item.key !== sKey));
        if (betSlip.length <= 1) {
          setMobileSlipOpen(false);
        }
        return;
      }

      const expectedProb =
        market === 'SPREAD'
          ? side === 'AWAY'
            ? game.odds.spread.awayProb
            : game.odds.spread.homeProb
          : market === 'MONEYLINE'
          ? side === 'AWAY'
            ? game.odds.moneyline.awayProb
            : game.odds.moneyline.homeProb
          : side === 'OVER'
          ? game.odds.total.overProb
          : game.odds.total.underProb;

      const expectedLine =
        market === 'SPREAD'
          ? game.odds.spread.homeLine
          : market === 'TOTAL'
          ? game.odds.total.line
          : null;

      const newItem: BetSlipItem = {
        key: sKey,
        gameId: game.id,
        league: game.league,
        matchupLabel: `${game.away.abbr} @ ${game.home.abbr}`,
        awayHomeLabel: `${game.away.name} v ${game.home.name}`,
        startTimeLabel: game.startTimeLabel,
        awayTeamName: game.away.fullName,
        awayTeamAbbr: game.away.abbr,
        homeTeamName: game.home.fullName,
        homeTeamAbbr: game.home.abbr,
        market,
        side,
        line: details.line,
        odds: details.odds,
        expectedProb,
        expectedLine,
        idempotencyKey: makeUuid(),
        oddsUpdated: false,
        selectionLabel: details.selectionLabel,
        selectionTitle: details.selectionTitle,
        stake: defaultStake,
      };

      setBetSlip((prev) => [
        ...prev.filter((item) => getMarketKey(item.gameId, item.market) !== mKey),
        newItem,
      ]);
      setMobileSlipOpen(true);
    },
    [session, entry, boardLockedPicks, betSlip, cancelPendingClear, showFeedback, userAvailableChips]
  );

  const handleUpdateStake = useCallback(
    (key: string, nextStake: number) => {
      setSlipSubmitError(null);
      const clamped = clampStake(nextStake, userAvailableChips);
      if (clamped <= 0) return;
      setBetSlip((prev) =>
        prev.map((item) => (item.key === key ? { ...item, stake: clamped } : item))
      );
    },
    [userAvailableChips]
  );

  const handleRemoveSlipItem = useCallback((key: string) => {
    setSlipSubmitError(null);
    setBetSlip((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const handlePlaceWagers = useCallback(async () => {
    if (!entry || !contest) {
      setSlipSubmitError('Sign in and enter today’s contest before placing wagers.');
      return;
    }

    setSlipSubmitError(null);
    const validation = validateBetSlip(betSlip, boardLockedPicks, games, userAvailableChips);
    if (!validation.valid) {
      setSlipSubmitError(validation.error ?? 'Unable to place wager.');
      return;
    }

    setSlipSubmitting(true);
    const remainingItems: BetSlipItem[] = [];
    const placedLabels: string[] = [];
    let firstError: string | null = null;
    let shouldRefreshBoard = false;

    try {
      for (const item of betSlip) {
        const { data, error } = await supabase.rpc('place_wager', {
          p_entry_id: entry.id,
          p_event_id: item.gameId,
          p_market_type: toDbMarketType(item.market),
          p_side: item.side,
          p_chip_amount: item.stake,
          p_expected_line: item.expectedLine ?? null,
          p_expected_prob: item.expectedProb ?? null,
          p_idempotency_key: item.idempotencyKey ?? makeUuid(),
        });

        if (error) {
          const code = extractRpcErrorCode(error.message);
          if (code === 'ODDS_CHANGED' || code === 'LINE_CHANGED') {
            shouldRefreshBoard = true;
            firstError =
              firstError ?? 'Odds or line moved — review the updated price and confirm again.';
            remainingItems.push({ ...item, oddsUpdated: true, idempotencyKey: makeUuid() });
          } else {
            firstError = firstError ?? error.message;
            remainingItems.push(item);
          }
          continue;
        }

        const result = data as {
          wager: DbWager;
          available_chips: number;
          pending_chips: number;
          wagered_chips: number;
          burned_chips: number;
        };

        if (result?.wager) {
          setUserWagers((prev) => [result.wager, ...prev]);
          setMarketLocks((prev) => [
            ...prev,
            {
              entry_id: entry.id,
              event_id: result.wager.event_id,
              market_type: result.wager.market_type,
              locked_side: result.wager.side,
              total_chips: result.wager.chip_amount,
              first_wager_at: result.wager.placed_at,
              updated_at: result.wager.placed_at,
            },
          ]);
          setEntry((prev) =>
            prev
              ? {
                  ...prev,
                  available_chips: result.available_chips,
                  pending_chips: result.pending_chips,
                  wagered_chips: result.wagered_chips,
                  burned_chips: result.burned_chips,
                }
              : prev
          );
          placedLabels.push(
            `${item.selectionLabel} (${formatAmericanOdds(result.wager.american_odds)})`
          );
        }
      }

      if (shouldRefreshBoard) {
        const freshGames = await fetchGamesBoard(contest);
        const freshMap = new Map(freshGames.map((g) => [g.id, g]));
        const syncedRemaining = remainingItems.map((item) => {
          const g = freshMap.get(item.gameId);
          if (!g || !item.oddsUpdated) return item;
          const details = getSelectionDetails(g, item.market, item.side);
          const freshProb =
            item.market === 'SPREAD'
              ? item.side === 'AWAY'
                ? g.odds.spread.awayProb
                : g.odds.spread.homeProb
              : item.market === 'MONEYLINE'
              ? item.side === 'AWAY'
                ? g.odds.moneyline.awayProb
                : g.odds.moneyline.homeProb
              : item.side === 'OVER'
              ? g.odds.total.overProb
              : g.odds.total.underProb;
          const freshLine =
            item.market === 'SPREAD'
              ? g.odds.spread.homeLine
              : item.market === 'TOTAL'
              ? g.odds.total.line
              : null;
          return {
            ...item,
            odds: details.odds,
            line: details.line,
            expectedProb: freshProb,
            expectedLine: freshLine,
            selectionLabel: details.selectionLabel,
            oddsUpdated: true,
          };
        });
        setBetSlip(syncedRemaining);
      } else {
        setBetSlip(remainingItems);
      }

      if (placedLabels.length > 0) {
        showFeedback(
          placedLabels.length === 1
            ? `Final: ${placedLabels[0]}`
            : `Placed ${placedLabels.length} wagers`,
          'success'
        );
        fetchLeaderboard(contest.id);
      }

      if (firstError) {
        setSlipSubmitError(firstError);
      } else if (remainingItems.length === 0) {
        setMobileSlipOpen(false);
      }
    } finally {
      setSlipSubmitting(false);
    }
  }, [
    entry,
    contest,
    betSlip,
    boardLockedPicks,
    games,
    userAvailableChips,
    fetchGamesBoard,
    fetchLeaderboard,
    showFeedback,
  ]);

  const handleToggleLeague = useCallback((league: League) => {
    setActiveLeagues((prev) => {
      const exists = prev.includes(league);
      const next = exists ? prev.filter((l) => l !== league) : [...prev, league];
      return next.length > 0
        ? ALL_LEAGUES.filter((l) => next.includes(l))
        : ALL_LEAGUES;
    });
  }, []);

  const handleToggleFeedPause = useCallback(() => {
    setIsFeedPaused((prev) => {
      const next = !prev;
      if (!next && contest?.id) {
        fetchFeed(contest.id);
      }
      return next;
    });
  }, [contest?.id, fetchFeed]);

  const handleSignOut = useCallback(async () => {
    await supabase.auth.signOut();
    showFeedback('Signed out.', 'info');
  }, [showFeedback]);

  const mainBottomPaddingClass =
    activeTab === 'BOARD'
      ? betSlip.length > 0
        ? 'pb-[calc(204px+env(safe-area-inset-bottom,0px))] lg:pb-12'
        : 'pb-[calc(152px+env(safe-area-inset-bottom,0px))] lg:pb-12'
      : betSlip.length > 0
      ? 'pb-[calc(140px+env(safe-area-inset-bottom,0px))] lg:pb-12'
      : 'pb-[calc(88px+env(safe-area-inset-bottom,0px))] lg:pb-12';

  const desktopDeploymentPct =
    minDeployment > 0 ? Math.min(100, Math.round((userTotalWagered / minDeployment) * 100)) : 100;
  const desktopClearedMin = userTotalWagered >= minDeployment;

  return (
    <div className="min-h-screen bg-[#070B14] text-[#F4F7FB] overflow-x-clip">
      {/* Mobile-First 430px Shell expanding to a 2-Column Trading Workspace on Desktop */}
      <div className="max-w-[430px] lg:max-w-none mx-auto min-h-screen bg-[#0C1322] lg:bg-transparent sm:border-x sm:border-[#1C2A44] lg:border-x-0 flex flex-col relative">
        <TopNavHeader
          totalStack={userTotalStack}
          availableChips={userAvailableChips}
          pendingChips={userPendingChips}
          totalWagered={userTotalWagered}
          burnedChips={userBurnedChips}
          minDeployment={minDeployment}
          isAuthenticated={Boolean(session)}
          activeTab={activeTab}
          betSlipCount={betSlip.length}
          onSelectTab={(tab) => navigateWithHistory({ tab })}
          onOpenSlip={handleOpenSlipDrawer}
          canGoBack={canGoBack}
          onGoBack={handleGoBack}
          onGoHome={() => navigateWithHistory({ tab: 'HUB' })}
          onOpenSimSheet={() => setSimSheetOpen(true)}
          onOpenAuth={() => {
            setAuthModalMode('SIGN_IN');
            setAuthModalOpen(true);
          }}
        />

        {!isSupabaseConfigured && (
          <div className="max-w-[1180px] w-full mx-auto px-3 lg:px-6 pt-3">
            <div className="px-3.5 py-2.5 rounded-xl border border-[#FBBF24]/40 bg-[#FBBF24]/10 text-[#FDE68A] text-[13px] flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#FBBF24]" aria-hidden="true" />
              <span className="leading-snug">
                Supabase environment variables are not set. Copy <code>.env.example</code> to <code>.env</code> with{' '}
                <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>.
              </span>
            </div>
          </div>
        )}

        {feedbackBanner && (
          <div className="max-w-[1180px] w-full mx-auto px-3 lg:px-6 pt-3">
            <div
              role={feedbackBanner.tone === 'warning' ? 'alert' : 'status'}
              className={`px-3.5 py-2.5 rounded-xl border text-[13px] flex items-start justify-between gap-2.5 ${
                feedbackBanner.tone === 'success'
                  ? 'bg-[#22C55E]/12 border-[#22C55E]/40 text-emerald-100'
                  : feedbackBanner.tone === 'warning'
                  ? 'bg-[#FBBF24]/12 border-[#FBBF24]/40 text-amber-100'
                  : 'bg-[#38BDF8]/12 border-[#38BDF8]/40 text-sky-100'
              }`}
            >
              <div className="flex items-start gap-2 min-w-0">
                {feedbackBanner.tone === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#22C55E]" aria-hidden="true" />
                ) : (
                  <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span className="leading-snug">{feedbackBanner.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackBanner(null)}
                aria-label="Dismiss notification"
                className="p-0.5 rounded text-current/70 hover:text-current shrink-0 transition-[color] duration-150"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 w-full max-w-[1180px] mx-auto px-3 lg:px-6 pt-3.5 lg:pt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-6 lg:items-start">
          <main className={`min-w-0 ${mainBottomPaddingClass}`}>
            {loading ? (
              <div className="py-16 text-center text-[13px] font-mono text-[#A7B6CC]">
                Loading live tournament slate...
              </div>
            ) : (
              <>
                {activeTab === 'HUB' && (
                  <RoyaleHubView
                    games={visibleGames}
                    nextUpcomingGame={visibleGames.find((g) => g.status === 'UPCOMING') ?? null}
                    liveFeed={liveFeed}
                    openGameHeatByGame={openGameHeatByGame}
                    allExposedPicks={allLockedPicks}
                    isFeedPaused={isFeedPaused}
                    onToggleFeedPause={handleToggleFeedPause}
                    userRow={userRow}
                    leaderRow={leaderRow}
                    totalPlayers={leaderboard.length}
                    clearedCount={clearedCount}
                    isSettled={isSettled}
                    entryFeeCents={contest?.entry_fee_cents ?? 0}
                    minDeployment={minDeployment}
                    canEnterContest={canEnterContest}
                    enteringContest={enteringContest}
                    onEnterContest={handleEnterContest}
                    fieldEntryCountByGame={fieldEntryCountByGame}
                    onGoToBoard={(league = 'ALL') =>
                      navigateWithHistory({ tab: 'BOARD', league })
                    }
                    onGoToFeed={() =>
                      navigateWithHistory({ tab: 'PICKS', picksSubTab: 'FEED' })
                    }
                    onGoToMySlip={() =>
                      navigateWithHistory({ tab: 'PICKS', picksSubTab: 'OPEN' })
                    }
                    onGoToStandings={() => navigateWithHistory({ tab: 'LEADERBOARD' })}
                    onOpenExposure={(game) => setExposureGameId(game.id)}
                  />
                )}

                {activeTab === 'BOARD' && (
                  <div className="space-y-3.5">
                    <div className="hidden lg:block">
                      <LeagueFilterBar
                        leagueTabs={leagueTabs}
                        selectedLeague={selectedLeague}
                        onSelectLeague={(league) => navigateWithHistory({ league })}
                        variant="inline"
                      />
                    </div>
                    <SportsbookBoard
                      games={visibleGames}
                      selectedLeague={selectedLeague}
                      setSelectedLeague={(league) => navigateWithHistory({ league })}
                      betSlip={betSlip}
                      userPicks={boardLockedPicks}
                      fieldEntryCountByGame={fieldEntryCountByGame}
                      openGameHeatByGame={openGameHeatByGame}
                      onToggleSelection={handleToggleSelection}
                      onOpenExposure={(game) => setExposureGameId(game.id)}
                    />
                  </div>
                )}

                {activeTab === 'PICKS' && (
                  <PicksAndFeedView
                    userPicks={userPicks}
                    liveFeed={liveFeed}
                    openGameHeat={openGameHeat}
                    isFeedPaused={isFeedPaused}
                    onToggleFeedPause={handleToggleFeedPause}
                    subTab={picksSubTab}
                    setSubTab={(sub) => navigateWithHistory({ picksSubTab: sub })}
                    onGoToBoard={() => navigateWithHistory({ tab: 'BOARD', league: 'ALL' })}
                  />
                )}

                {activeTab === 'LEADERBOARD' && (
                  leaderboard.length > 0 ? (
                    <LeaderboardView
                      leaderboard={leaderboard}
                      pastResults={pastResults}
                      isSettled={isSettled}
                      entryFeeCents={contest?.entry_fee_cents ?? 0}
                    />
                  ) : (
                    <div className="bg-[#111B2E] border border-[#1C2A44] rounded-2xl p-8 text-center space-y-2 surface-elevated">
                      <p className="text-[15px] font-semibold text-[#F4F7FB]">No entries yet</p>
                      <p className="text-[13px] text-[#A7B6CC]">
                        Enter today’s free-to-play slate to claim your 20,000-chip stack.
                      </p>
                    </div>
                  )
                )}
              </>
            )}
          </main>

          {/* Persistent Desktop Utility Rail: Queued Slip, Stack Telemetry & Live Order Flow */}
          <aside
            aria-label="Desk status and live order flow"
            className="hidden lg:flex flex-col gap-4 sticky top-[110px] pb-10"
          >
            {/* Active Bet Slip Quick Card */}
            {betSlip.length > 0 && (
              <div className="bg-[#111B2E] border border-[#DFB94E]/45 rounded-2xl p-4 space-y-3 surface-elevated">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-[#DFB94E]" aria-hidden="true" />
                    <h2 className="text-[14px] font-bold text-[#F4F7FB]">
                      Queued bet slip
                    </h2>
                  </div>
                  <span className="font-mono text-[12px] font-bold text-[#DFB94E] tabular-nums">
                    {betSlip.length} {betSlip.length === 1 ? 'pick' : 'picks'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[13px] font-mono tabular-nums text-[#A7B6CC]">
                  <span className="font-sans">Total stake</span>
                  <strong className="text-[#F4F7FB]">
                    {formatChips(slipValidation.totalSlipStake)} chips
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={handleOpenSlipDrawer}
                  className="w-full h-10 rounded-xl bg-[#DFB94E] hover:bg-[#EACA6B] text-[#070B14] font-bold text-[13px] transition-[background-color,transform] duration-150 ease-snappy active:scale-[0.98]"
                >
                  Review and place wager
                </button>
              </div>
            )}

            {/* Stack & Minimum Deployment Desk Card */}
            <div className="bg-[#111B2E] border border-[#1C2A44] rounded-2xl p-4 space-y-3 surface-elevated">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[14px] font-bold text-[#F4F7FB]">
                  Stack and deployment
                </h2>
                <span className="font-mono text-[12px] text-[#A7B6CC] tabular-nums">
                  {contest && contest.entry_fee_cents > 0 ? 'Paid' : 'Free-to-play'}
                </span>
              </div>

              <div className="grid grid-cols-3 divide-x divide-[#1C2A44] bg-[#09101E] border border-[#1C2A44] rounded-xl py-2.5 text-center font-mono tabular-nums">
                <div className="px-2">
                  <div className="font-sans text-[12px] text-[#8093B0]">Total</div>
                  <div className="text-[14px] font-bold text-[#F4F7FB] mt-0.5">
                    {formatShortChips(userTotalStack)}
                  </div>
                </div>
                <div className="px-2">
                  <div className="font-sans text-[12px] text-[#8093B0]">Avail</div>
                  <div className="text-[14px] font-bold text-[#22C55E] mt-0.5">
                    {formatShortChips(userAvailableChips)}
                  </div>
                </div>
                <div className="px-2">
                  <div className="font-sans text-[12px] text-[#8093B0]">Pending</div>
                  <div className="text-[14px] font-bold text-[#38BDF8] mt-0.5">
                    {formatShortChips(userPendingChips)}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[12px] font-mono tabular-nums">
                  <span className="font-sans text-[#A7B6CC]">12k minimum progress</span>
                  <span className={desktopClearedMin ? 'text-[#22C55E] font-semibold' : 'text-[#FBBF24] font-semibold'}>
                    {formatChips(userTotalWagered)} / {formatChips(minDeployment)}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#152238] border border-[#243658] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-[width,background-color] duration-[220ms] ease-snappy ${
                      desktopClearedMin ? 'bg-[#22C55E]' : 'bg-[#FBBF24]'
                    }`}
                    style={{ width: `${desktopDeploymentPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Live Anonymous Order Flow Rail (hidden when already viewing full Order Flow tab) */}
            {!(activeTab === 'PICKS' && picksSubTab === 'FEED') && (
              <div className="bg-[#111B2E] border border-[#1C2A44] rounded-2xl overflow-hidden surface-elevated">
              <div className="px-4 py-3 bg-[#0C1526] border-b border-[#1C2A44] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Radio
                    className={`w-4 h-4 shrink-0 ${isFeedPaused ? 'text-[#8093B0]' : 'text-[#22C55E]'}`}
                    aria-hidden="true"
                  />
                  <h2 className="text-[14px] font-bold text-[#F4F7FB] truncate">
                    Anonymous tape
                  </h2>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleToggleFeedPause}
                    aria-label={isFeedPaused ? 'Resume live tape' : 'Pause live tape'}
                    className="h-7 px-2.5 rounded-lg border border-[#2A3E63] bg-[#09101E] text-[12px] font-mono text-[#D8E2F0] hover:text-white hover:border-[#38BDF8]/60 inline-flex items-center gap-1 transition-[border-color,color] duration-150 ease-snappy"
                  >
                    {isFeedPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                    <span>{isFeedPaused ? 'Paused' : 'Live'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateWithHistory({ tab: 'PICKS', picksSubTab: 'FEED' })}
                    className="h-7 px-2 rounded-lg text-[12px] font-semibold text-[#38BDF8] hover:text-sky-200 transition-[color] duration-150"
                  >
                    Full
                  </button>
                </div>
              </div>

              <div className="divide-y divide-[#1C2A44]/80 max-h-[360px] overflow-y-auto">
                {liveFeed.length === 0 ? (
                  <div className="px-4 py-6 text-center text-[13px] text-[#8093B0]">
                    Order flow appears here as wagers are placed.
                  </div>
                ) : (
                  liveFeed.slice(0, 7).map((feedItem) => (
                    <div
                      key={feedItem.id}
                      className={`px-4 py-2.5 flex items-center justify-between gap-2 ${
                        feedItem.isUserJustPlaced ? 'bg-[#DFB94E]/10' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[#F4F7FB] truncate">
                          {feedItem.sideLabel}
                        </div>
                        <div className="text-[12px] font-mono text-[#8093B0] tabular-nums truncate">
                          <span className="text-[#38BDF8]">{feedItem.league}</span> · {feedItem.gameShort} · {feedItem.timestamp}
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums shrink-0">
                        <div
                          className={`text-[13px] font-bold ${
                            feedItem.isUserJustPlaced
                              ? 'text-[#DFB94E]'
                              : feedItem.chips >= 3000
                              ? 'text-[#22C55E]'
                              : 'text-[#F4F7FB]'
                          }`}
                        >
                          {formatChips(feedItem.chips)}
                        </div>
                        <div className="text-[12px] text-[#A7B6CC]">
                          {formatAmericanOdds(feedItem.odds)}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
            )}
          </aside>
        </div>

        <MobileBottomDock
          activeTab={activeTab}
          setActiveTab={(tab) => navigateWithHistory({ tab })}
          betSlipCount={betSlip.length}
          totalSlipStake={slipValidation.totalSlipStake}
          onOpenSlip={handleOpenSlipDrawer}
          leagueTabs={leagueTabs}
          selectedLeague={selectedLeague}
          onSelectLeague={(league) => navigateWithHistory({ league })}
          simSheetOpen={simSheetOpen}
          setSimSheetOpen={setSimSheetOpen}
          activeLeagues={activeLeagues}
          onToggleLeague={handleToggleLeague}
          contest={contest}
          isAuthenticated={Boolean(session)}
          username={username}
          onOpenAuth={() => {
            setAuthModalMode('SIGN_IN');
            setAuthModalOpen(true);
          }}
          onSignOut={handleSignOut}
          onRefreshData={loadAll}
        />

        <BetSlipPanel
          isOpen={mobileSlipOpen}
          betSlip={betSlip}
          validation={slipValidation}
          availableChips={userAvailableChips}
          totalWagered={userTotalWagered}
          submitError={slipSubmitError}
          submitting={slipSubmitting}
          onUpdateStake={handleUpdateStake}
          onRemoveItem={handleRemoveSlipItem}
          onPlacePicks={handlePlaceWagers}
          onClose={handleDismissSlipDrawer}
        />

        <FieldExposureSheet
          game={exposureGame}
          allExposedPicks={revealedPicks}
          revealedExposures={revealedExposures}
          revealedLoading={revealedLoading}
          userPicks={userPicks}
          openGameHeatByGame={openGameHeatByGame}
          onClose={() => setExposureGameId(null)}
        />

        <AuthModal
          isOpen={authModalOpen}
          mode={authModalMode}
          userId={session?.user?.id ?? null}
          onModeChange={setAuthModalMode}
          onClose={() => setAuthModalOpen(false)}
          onUsernameSaved={(saved) => setUsername(saved)}
          onAuthSuccess={(msg) => showFeedback(msg, 'success')}
        />
      </div>
    </div>
  );
}
