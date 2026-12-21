# Daily Tournament Rules Spec (v1.0)

## Objective
Finish the daily slate with the highest chip stack. Every player starts on equal footing and competes against the field—not the house—using live, market-fair odds from the NoVig API.

## Core Parameters
- **Starting Stack:** 20,000 chips
- **Bet Sizing:** 1,000 min / 3,000 max per wager (static; does not scale with stack size)
- **Minimum Deployment:** 12,000 chips wagered per slate
- **Eligible Markets:** Pregame main lines only (Spreads, Totals, Moneylines)
- **Odds Caps:** None (heavy favorites and longshots are both permitted)
- **Multi-Entry / Re-Buys:** Separate DFS-style entries; no topping up a single stack

## Bankroll & Wagering Mechanics
- **Rollover Winnings:** Settled profits from early games are immediately credited to the available balance and can be wagered on later games in the same slate.
- **Minimum Deployment Penalty:** At the tip-off of the final game of the slate, any unbet shortfall under 12,000 chips is automatically burned from the player's stack (e.g., 8,000 wagered = 4,000 forfeited).

## Integrity Rules
- **Pregame Only:** All wagers must be placed before scheduled tip-off. Live in-game betting is disabled.
- **Strict Anti-Hedging:** Players cannot bet both sides of the same market on the same game. Placing a wager on one side locks out the opposing side for that entry.
- **All Bets Final:** No cancellations or edits once submitted (prevents spoofing the live bet feed).

## Visibility & Live Data
- **Anonymous Pregame Feed:** Real-time public ticker displaying each wager's game, side, and chip size as it is placed, without revealing who placed it.
- **Tip-Off Reveal:** Once a game locks at tip-off, expose all player positions on that game on the live leaderboard along with Aggregate Field Exposure % (percentage of entries and total chips on each side). Unstarted late games remain hidden until their own tip-off.

## Settlement & Tie-Breakers
- **Pushes:** Chips are returned to the player's stack and still count toward the 12,000-chip minimum deployment.
- **Postponed / Voided Games:** Chips are returned to the player's stack and do NOT count toward the minimum deployment.
- **Tie-Breakers (in order):**
  1. Highest total chip volume deployed across the slate.
  2. Highest win percentage on settled wagers.
  3. Earliest timestamp of the final winning wager placed.
