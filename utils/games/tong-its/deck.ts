/**
 * Tong-its deck primitives.
 *
 * Pure data only: 52 French cards, no jokers, plus the point values used when
 * the stockpile runs dry. Nothing in here touches React or the DOM.
 */

export const SUITS = ["S", "H", "D", "C"] as const;
export type Suit = (typeof SUITS)[number];

export const RANKS = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13,
] as const;
export type Rank = (typeof RANKS)[number];

export type Player = "P1" | "P2";

export type Card = {
  /** Stable identity, e.g. "12H" for the queen of hearts. */
  id: string;
  suit: Suit;
  rank: Rank;
};

export const SUIT_ORDER: Record<Suit, number> = {
  S: 0,
  H: 1,
  D: 2,
  C: 3,
};

export const SUIT_SYMBOL: Record<Suit, string> = {
  S: "♠",
  H: "♥",
  D: "♦",
  C: "♣",
};

export const SUIT_NAME: Record<Suit, string> = {
  S: "spades",
  H: "hearts",
  D: "diamonds",
  C: "clubs",
};

const RANK_LABEL: Record<Rank, string> = {
  1: "A",
  2: "2",
  3: "3",
  4: "4",
  5: "5",
  6: "6",
  7: "7",
  8: "8",
  9: "9",
  10: "10",
  11: "J",
  12: "Q",
  13: "K",
};

export function rankLabel(rank: Rank): string {
  return RANK_LABEL[rank];
}

export function cardLabel(card: Card): string {
  return `${rankLabel(card.rank)}${SUIT_SYMBOL[card.suit]}`;
}

/** A=1, 2–10 face value, J=11, Q=12, K=13. */
export function cardPoints(card: Card): number {
  return card.rank;
}

export function isRedSuit(suit: Suit): boolean {
  return suit === "H" || suit === "D";
}

export function opponent(player: Player): Player {
  return player === "P1" ? "P2" : "P1";
}

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ id: `${rank}${suit}`, suit, rank });
    }
  }
  return deck;
}

/** Fisher–Yates on a copy; the random source is injectable for tests. */
export function shuffle<T>(
  items: readonly T[],
  random: () => number = Math.random,
): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Ascending rank, then spades → hearts → diamonds → clubs. */
export function sortByRank(cards: readonly Card[]): Card[] {
  return [...cards].sort(
    (a, b) => a.rank - b.rank || SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit],
  );
}

/** Spades → hearts → diamonds → clubs, then ascending rank. */
export function sortBySuit(cards: readonly Card[]): Card[] {
  return [...cards].sort(
    (a, b) => SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit] || a.rank - b.rank,
  );
}
