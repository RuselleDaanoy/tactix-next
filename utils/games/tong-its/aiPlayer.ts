/**
 * Tong-its bot.
 *
 * The bot never mutates the game; it only chooses one legal action at a time,
 * which the arena applies through the same engine actions a human uses.
 *
 * Priorities:
 *   1. Chow the top discard into a new Bahay, or overlap an opponent Bahay.
 *   2. Lay down every valid hand Bahay.
 *   3. Sapaw high cards onto any exposed Bahay.
 *   4. Discard the most isolated, highest-point deadwood card.
 */

import {
  chowOverlapTargets,
  deadwoodFor,
  topDiscard,
  type TongItsGame,
} from "@/utils/games/tong-its/engine";
import {
  bestChowOption,
  canExtendMeld,
  findBestMelds,
  type ExposedMeld,
} from "@/utils/games/tong-its/meldValidator";
import type { Card } from "@/utils/games/tong-its/deck";

export type AiAction =
  | { type: "draw" }
  | { type: "chow"; cardIds: string[]; targetMeldId?: string }
  | { type: "bahay"; cardIds: string[] }
  | { type: "sapaw"; cardIds: string[]; targetMeldId: string }
  | { type: "discard"; cardId: string }
  | { type: "fight" };

function cardPoints(cards: readonly Card[]): number {
  return cards.reduce((sum, card) => sum + card.rank, 0);
}

/**
 * How badly we want to get rid of a card. High points are deadwood; a card
 * with matching ranks or near suit neighbours still has meld potential, so it
 * gets a discount.
 */
function discardScore(card: Card, hand: readonly Card[]): number {
  const others = hand.filter((entry) => entry.id !== card.id);
  const sameRank = others.filter((entry) => entry.rank === card.rank).length;
  const suitNeighbours = others.filter(
    (entry) =>
      entry.suit === card.suit && Math.abs(entry.rank - card.rank) <= 2,
  ).length;

  return card.rank - sameRank * 6 - suitNeighbours * 3;
}

function bestSapaw(
  game: TongItsGame,
  hand: readonly Card[],
): { meld: ExposedMeld; card: Card } | null {
  let best: { meld: ExposedMeld; card: Card } | null = null;

  for (const meld of game.melds) {
    for (const card of hand) {
      if (!canExtendMeld(meld, [card])) continue;
      if (!best || card.rank > best.card.rank) best = { meld, card };
    }
  }

  return best;
}

/** One legal bot action, or null when the round cannot advance. */
export function chooseAiAction(game: TongItsGame): AiAction | null {
  if (game.status.kind !== "playing") return null;

  const hand = game.hands[game.turn];

  if (game.phase === "draw") {
    const top = topDiscard(game);

    if (top) {
      const chowCards = bestChowOption(hand, top);
      if (chowCards) {
        return {
          type: "chow",
          cardIds: chowCards.map((card) => card.id),
        };
      }

      const overlaps = chowOverlapTargets(game);
      if (overlaps.length > 0) {
        return {
          type: "chow",
          cardIds: [],
          targetMeldId: overlaps[0].id,
        };
      }
    }

    // Fight when the bot's deadwood is low enough to believe it beats the
    // opponent's hand. A blocked bot must draw instead.
    const hasBahay = game.melds.some((meld) => meld.owner === game.turn);
    const blocked = game.fightBlocked?.[game.turn] ?? false;
    if (hasBahay && !blocked) {
      const deadwoodTotal = deadwoodFor(game.hands[game.turn]).total;
      if (deadwoodTotal <= 20) {
        return { type: "fight" };
      }
    }

    return game.stock.length > 0 ? { type: "draw" } : null;
  }

  // Meld phase: lay the biggest meld first.
  const plan = [...findBestMelds(hand)].sort(
    (a, b) => b.length - a.length || cardPoints(b) - cardPoints(a),
  );
  if (plan.length > 0) {
    return { type: "bahay", cardIds: plan[0].map((card) => card.id) };
  }

  const sapaw = bestSapaw(game, hand);
  if (sapaw) {
    return {
      type: "sapaw",
      cardIds: [sapaw.card.id],
      targetMeldId: sapaw.meld.id,
    };
  }

  if (hand.length === 0) return null;

  const discard = [...hand].sort(
    (a, b) =>
      discardScore(b, hand) - discardScore(a, hand) || b.rank - a.rank,
  )[0];

  return { type: "discard", cardId: discard.id };
}
