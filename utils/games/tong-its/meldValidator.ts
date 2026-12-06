/**
 * Tong-its meld rules.
 *
 * A Bahay is either a paired set (3–4 cards of one rank, distinct suits) or a
 * same-suit run of 3+ consecutive cards with the ace strictly low. Every
 * chow, sapaw and AI decision funnels through `classifyMeld` /
 * `canExtendMeld`, so there is exactly one source of truth for legality.
 */

import type { Card, Player } from "@/utils/games/tong-its/deck";

export type MeldKind = "set" | "run";

export type ExposedMeld = {
  id: string;
  owner: Player;
  kind: MeldKind;
  cards: Card[];
};

export function meldId(cards: readonly Card[]): string {
  return `m-${cards
    .map((card) => card.id)
    .sort()
    .join("-")}`;
}

function hasDuplicateCards(cards: readonly Card[]): boolean {
  const ids = new Set(cards.map((card) => card.id));
  return ids.size !== cards.length;
}

/**
 * Returns the meld kind for a complete set of cards, or null when the cards do
 * not form a legal Bahay.
 */
export function classifyMeld(cards: readonly Card[]): MeldKind | null {
  if (cards.length < 3 || hasDuplicateCards(cards)) return null;

  const ranks = new Set(cards.map((card) => card.rank));
  if (ranks.size === 1) {
    // Paired set: 3 or 4 of a kind across distinct suits.
    const suits = new Set(cards.map((card) => card.suit));
    if (suits.size !== cards.length) return null;
    return cards.length <= 4 ? "set" : null;
  }

  const suit = cards[0].suit;
  if (!cards.every((card) => card.suit === suit)) return null;

  const sorted = [...cards].sort((a, b) => a.rank - b.rank);
  for (let i = 1; i < sorted.length; i += 1) {
    if (sorted[i].rank !== sorted[i - 1].rank + 1) return null;
  }

  // Sorting places the ace first; Q-K-A becomes 1-12-13 and is rejected.
  return "run";
}

/**
 * True when every `cards` entry can be laid onto `meld` and the union is still
 * a legal meld of the same kind. Runs validate at both ends; sets stop at four.
 */
export function canExtendMeld(
  meld: ExposedMeld,
  cards: readonly Card[],
): boolean {
  if (cards.length === 0) return false;
  const existing = new Set(meld.cards.map((card) => card.id));
  if (cards.some((card) => existing.has(card.id))) return false;

  const combined = [...meld.cards, ...cards];
  return classifyMeld(combined) === meld.kind;
}

/** Every legal run or set containing `top` plus at least two hand cards. */
export function chowCombinations(
  hand: readonly Card[],
  top: Card,
): Card[][] {
  const results: Card[][] = [];
  const seen = new Set<string>();

  const add = (extra: Card[]) => {
    if (extra.length < 2) return;
    if (!classifyMeld([top, ...extra])) return;
    const key = [top, ...extra]
      .map((card) => card.id)
      .sort()
      .join(",");
    if (seen.has(key)) return;
    seen.add(key);
    results.push(extra);
  };

  // Sets: the top rank plus two or three matching hand cards.
  const sameRank = hand.filter((card) => card.rank === top.rank);
  for (const combo of combinations(sameRank, 2)) add(combo);
  for (const combo of combinations(sameRank, 3)) add(combo);

  // Runs: every consecutive window that contains the top card's rank.
  const byRank = new Map<number, Card>();
  for (const card of hand) {
    if (card.suit === top.suit) byRank.set(card.rank, card);
  }
  byRank.set(top.rank, top);

  for (let length = 3; length <= 13; length += 1) {
    for (let start = 1; start + length - 1 <= 13; start += 1) {
      const end = start + length - 1;
      if (top.rank < start || top.rank > end) continue;

      const extra: Card[] = [];
      let complete = true;
      for (let rank = start; rank <= end; rank += 1) {
        const card = byRank.get(rank);
        if (!card) {
          complete = false;
          break;
        }
        if (rank !== top.rank) extra.push(card);
      }
      if (complete) add(extra);
    }
  }

  return results;
}

/** Best chow for the bot: uses the most hand cards, then the most points. */
export function bestChowOption(
  hand: readonly Card[],
  top: Card,
): Card[] | null {
  const options = chowCombinations(hand, top);
  if (options.length === 0) return null;

  return options.reduce((best, option) => {
    const bestPoints = best.reduce((sum, card) => sum + card.rank, 0);
    const optionPoints = option.reduce((sum, card) => sum + card.rank, 0);
    if (option.length !== best.length) {
      return option.length > best.length ? option : best;
    }
    return optionPoints > bestPoints ? option : best;
  });
}

/**
 * Maximal hand melds, used by the bot and by the "can lay a Bahay?" hint.
 * Each rank contributes one set candidate and each suit contributes its
 * maximal runs; laying every card of a segment is never worse than leaving
 * same-suit stragglers behind.
 */
export function candidateMelds(hand: readonly Card[]): Card[][] {
  const candidates: Card[][] = [];

  const byRank = new Map<number, Card[]>();
  for (const card of hand) {
    const group = byRank.get(card.rank);
    if (group) group.push(card);
    else byRank.set(card.rank, [card]);
  }
  for (const group of byRank.values()) {
    if (group.length >= 3) candidates.push(group.slice(0, 4));
  }

  for (const suit of ["S", "H", "D", "C"] as const) {
    const ranks = [...new Set(hand.filter((card) => card.suit === suit).map((card) => card.rank))]
      .sort((a, b) => a - b);
    const byRankInSuit = new Map<number, Card>();
    for (const card of hand) {
      if (card.suit === suit) byRankInSuit.set(card.rank, card);
    }

    let start = 0;
    for (let i = 1; i <= ranks.length; i += 1) {
      const broke =
        i === ranks.length || ranks[i] !== ranks[i - 1] + 1;
      if (!broke) continue;
      const segment = ranks.slice(start, i);
      if (segment.length >= 3) {
        candidates.push(
          segment.map((rank) => byRankInSuit.get(rank)).filter((card): card is Card => Boolean(card)),
        );
      }
      start = i;
    }
  }

  return candidates;
}

/**
 * The best collection of non-overlapping hand melds. Maximises cards removed
 * from the hand first, then the deadwood points those cards carry.
 */
export function findBestMelds(hand: readonly Card[]): Card[][] {
  const candidates = candidateMelds(hand);
  if (candidates.length === 0) return [];

  let best: Card[][] = [];
  let bestCards = 0;
  let bestPoints = 0;
  const used = new Set<string>();
  const chosen: Card[][] = [];

  const search = (
    from: number,
    cardCount: number,
    points: number,
  ) => {
    if (
      cardCount > bestCards ||
      (cardCount === bestCards && points > bestPoints)
    ) {
      best = chosen.map((meld) => [...meld]);
      bestCards = cardCount;
      bestPoints = points;
    }

    for (let i = from; i < candidates.length; i += 1) {
      const candidate = candidates[i];
      if (candidate.some((card) => used.has(card.id))) continue;

      const candidatePoints = candidate.reduce(
        (sum, card) => sum + card.rank,
        0,
      );
      for (const card of candidate) used.add(card.id);
      chosen.push(candidate);
      search(i + 1, cardCount + candidate.length, points + candidatePoints);
      chosen.pop();
      for (const card of candidate) used.delete(card.id);
    }
  };

  search(0, 0, 0);
  return best;
}

function combinations(cards: readonly Card[], size: number): Card[][] {
  if (size > cards.length) return [];
  if (size === 0) return [[]];

  const result: Card[][] = [];
  const pick: Card[] = [];

  const walk = (from: number) => {
    if (pick.length === size) {
      result.push([...pick]);
      return;
    }
    for (let i = from; i <= cards.length - (size - pick.length); i += 1) {
      pick.push(cards[i]);
      walk(i + 1);
      pick.pop();
    }
  };

  walk(0);
  return result;
}
