/**
 * Tong-its turn engine.
 *
 * Pure reducer-style functions only: every action takes a game and returns a
 * new game, or the same game when the action is illegal. The UI never mutates
 * state directly, so the phase machine cannot be bypassed.
 *
 * Turn shape:
 *   PHASE_DRAW_OR_CHOW → draw the stockpile or claim the top discard (Chow)
 *   PHASE_MELD_AND_DISCARD → optionally lay Bahay / Sapaw, then discard one
 */

import {
  createDeck,
  opponent,
  shuffle,
  sortByRank,
  SUIT_ORDER,
  type Card,
  type Player,
} from "@/utils/games/tong-its/deck";
import {
  canExtendMeld,
  classifyMeld,
  meldId,
  type ExposedMeld,
  type MeldKind,
} from "@/utils/games/tong-its/meldValidator";

/** Session tally: wins per side and completed rounds, kept across rematches. */
export type TongItsScores = { P1: number; P2: number; rounds: number };

export const EMPTY_SCORES: TongItsScores = { P1: 0, P2: 0, rounds: 0 };

export type Phase = "draw" | "act";

export type Deadwood = { cards: Card[]; total: number };

export type TongItsStatus =
  | { kind: "playing" }
  | {
      kind: "tongits";
      winner: Player;
      via: "bahay" | "sapaw" | "chow" | "discard";
    }
  | {
      kind: "deadwood";
      winner: Player;
      tie: boolean;
      deadwood: Record<Player, Deadwood>;
      drawnLastBy: Player;
    };

export type GameEventKind = "draw" | "chow" | "bahay" | "sapaw" | "discard" | "fight";

export type GameEvent = {
  seq: number;
  kind: GameEventKind;
  by: Player;
};

export type TongItsGame = {
  hands: Record<Player, Card[]>;
  /** Face-down draw deck; the last entry is the top card. */
  stock: Card[];
  /** Discard history; the last entry is the current top card. */
  discards: Card[];
  melds: ExposedMeld[];
  turn: Player;
  phase: Phase;
  status: TongItsStatus;
  /** The player who drew the stockpile's final card, used for tie-breaks. */
  lastStockDrawBy: Player | null;
  /** Players whose Bahay an opponent sapawed may not call Fight this round. */
  fightBlocked: Record<Player, boolean>;
  scores: TongItsScores;
  eventSeq: number;
  lastEvent: GameEvent | null;
};

const HAND_SIZE = 12;

/**
 * Shuffles a full deck, deals 12 each and leaves 28 in the stockpile. Player 1
 * opens in the draw phase, exactly as the table expects.
 */
export function createGame(
  scores: TongItsScores = EMPTY_SCORES,
  random: () => number = Math.random,
): TongItsGame {
  const deck = shuffle(createDeck(), random);
  return {
    hands: {
      P1: sortByRank(deck.slice(0, HAND_SIZE)),
      P2: sortByRank(deck.slice(HAND_SIZE, HAND_SIZE * 2)),
    },
    stock: deck.slice(HAND_SIZE * 2),
    discards: [],
    melds: [],
    turn: "P1",
    phase: "draw",
    status: { kind: "playing" },
    lastStockDrawBy: null,
    fightBlocked: { P1: false, P2: false },
    scores: { ...scores },
    eventSeq: 0,
    lastEvent: null,
  };
}

/**
 * Re-applies a player's hidden Bahay cards to an already-finished deadwood
 * round. Used by online clients to fold their own private hidden groups
 * into a deadwood result that another client computed without knowing them.
 * Idempotent: a player whose hidden cards are already excluded is unchanged.
 */
export function adjustDeadwoodHidden(
  game: TongItsGame,
  player: Player,
  hiddenIds: readonly string[],
): TongItsGame {
  if (game.status.kind !== "deadwood") return game;

  const hiddenSet = new Set(hiddenIds);
  const newCards = game.hands[player].filter(
    (card) => !hiddenSet.has(card.id),
  );
  const newDw = deadwoodFor(newCards);
  const other = opponent(player);
  const otherTotal = game.status.deadwood[other].total;

  const originalWinner = game.status.winner;
  let winner = originalWinner;
  let tie = game.status.tie;
  if (newDw.total < otherTotal) {
    winner = player;
    tie = false;
  } else if (newDw.total > otherTotal) {
    winner = other;
    tie = false;
  } else {
    tie = true;
    winner =
      game.lastEvent?.kind === "fight"
        ? opponent(game.lastEvent.by)
        : game.status.drawnLastBy;
  }

  // Keep the series tally in sync when the hidden Bahay flips the round.
  let scores = game.scores;
  if (winner !== originalWinner) {
    scores = {
      ...game.scores,
      [originalWinner]: Math.max(0, game.scores[originalWinner] - 1),
      [winner]: game.scores[winner] + 1,
    };
  }

  return {
    ...game,
    scores,
    status: {
      ...game.status,
      deadwood: { ...game.status.deadwood, [player]: newDw },
      winner,
      tie,
    },
  };
}

export function topDiscard(game: TongItsGame): Card | null {
  return game.discards.length === 0
    ? null
    : game.discards[game.discards.length - 1];
}

export function deadwoodFor(cards: readonly Card[]): Deadwood {
  const sorted = sortByRank(cards);
  return {
    cards: sorted,
    total: sorted.reduce((sum, card) => sum + card.rank, 0),
  };
}

/** Melds that the current player's opponent can have the top discard chowed onto. */
export function chowOverlapTargets(
  game: TongItsGame,
  player: Player = game.turn,
): ExposedMeld[] {
  const top = topDiscard(game);
  if (!top) return [];
  return game.melds.filter(
    (meld) => meld.owner !== player && canExtendMeld(meld, [top]),
  );
}

/** Any exposed Bahay — either side — that these cards can extend. */
export function sapawTargets(
  game: TongItsGame,
  cards: readonly Card[],
): ExposedMeld[] {
  if (cards.length === 0) return [];
  return game.melds.filter((meld) => canExtendMeld(meld, cards));
}

function isPlaying(game: TongItsGame): boolean {
  return game.status.kind === "playing";
}

function withEvent(
  game: TongItsGame,
  kind: GameEventKind,
  by: Player,
): TongItsGame {
  const seq = game.eventSeq + 1;
  return {
    ...game,
    eventSeq: seq,
    lastEvent: { seq, kind, by },
  };
}

function sortMeldCards(kind: MeldKind, cards: readonly Card[]): Card[] {
  return kind === "run"
    ? [...cards].sort((a, b) => a.rank - b.rank)
    : [...cards].sort(
        (a, b) => SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit],
      );
}

type FinishedStatus = Exclude<TongItsStatus, { kind: "playing" }>;

/** Bumps the session tally exactly once, when a round ends. */
function finishRound(
  game: TongItsGame,
  status: FinishedStatus,
): TongItsGame {
  const scores: TongItsScores = {
    ...game.scores,
    rounds: game.scores.rounds + 1,
    [status.winner]: game.scores[status.winner] + 1,
  };
  return { ...game, status, scores };
}

function pickHandCards(
  hand: readonly Card[],
  cardIds: readonly string[],
): Card[] | null {
  if (new Set(cardIds).size !== cardIds.length) return null;
  const byId = new Map(hand.map((card) => [card.id, card]));
  const picked: Card[] = [];
  for (const id of cardIds) {
    const card = byId.get(id);
    if (!card) return null;
    picked.push(card);
  }
  return picked;
}

function withoutCards(hand: readonly Card[], cardIds: readonly string[]): Card[] {
  const remove = new Set(cardIds);
  return hand.filter((card) => !remove.has(card.id));
}

/* ------------------------------------------------------------------ */
/* PHASE_DRAW_OR_CHOW                                                  */
/* ------------------------------------------------------------------ */

/** Takes the top stock card. Mandatory on turn 1, when the discard is empty. */
export function drawFromStock(game: TongItsGame): TongItsGame {
  if (!isPlaying(game) || game.phase !== "draw") return game;
  if (game.stock.length === 0) return game;

  const card = game.stock[game.stock.length - 1];
  const stock = game.stock.slice(0, -1);
  const hand = [...game.hands[game.turn], card];

  const next: TongItsGame = {
    ...game,
    hands: { ...game.hands, [game.turn]: hand },
    stock,
    phase: "act",
    lastStockDrawBy:
      stock.length === 0 ? game.turn : game.lastStockDrawBy,
  };

  return withEvent(next, "draw", game.turn);
}

/**
 * Claims the top discard either by completing a brand-new Bahay with the
 * selected hand cards, or by overlapping an opponent's exposed Bahay.
 */
export function chow(
  game: TongItsGame,
  cardIds: readonly string[] = [],
  targetMeldId?: string,
): TongItsGame {
  if (!isPlaying(game) || game.phase !== "draw") return game;

  const top = topDiscard(game);
  if (!top) return game;

  const hand = game.hands[game.turn];

  // Chow into a new Bahay: top discard + at least two chosen hand cards.
  if (cardIds.length >= 2) {
    const picked = pickHandCards(hand, cardIds);
    if (!picked) return game;

    const kind = classifyMeld([...picked, top]);
    if (!kind) return game;

    const nextHand = withoutCards(hand, cardIds);
    const meld: ExposedMeld = {
      id: meldId([...picked, top]),
      owner: game.turn,
      kind,
      cards: sortMeldCards(kind, [...picked, top]),
    };

    const next: TongItsGame = {
      ...game,
      hands: { ...game.hands, [game.turn]: nextHand },
      discards: game.discards.slice(0, -1),
      melds: [...game.melds, meld],
      phase: "act",
    };

    const finished: TongItsGame =
      nextHand.length === 0
        ? finishRound(next, {
            kind: "tongits",
            winner: game.turn,
            via: "chow",
          })
        : next;

    return withEvent(finished, "chow", game.turn);
  }

  // Chow by overlapping an opponent's exposed Bahay.
  const eligible = chowOverlapTargets(game);
  const target = targetMeldId
    ? eligible.find((meld) => meld.id === targetMeldId)
    : eligible[0];
  if (!target) return game;

  const cards = sortMeldCards(target.kind, [...target.cards, top]);
  const melds = game.melds.map((meld) =>
    meld.id === target.id ? { ...meld, cards } : meld,
  );

  const next: TongItsGame = {
    ...game,
    discards: game.discards.slice(0, -1),
    melds,
    phase: "act",
  };

  return withEvent(next, "chow", game.turn);
}

/* ------------------------------------------------------------------ */
/* PHASE_MELD_AND_DISCARD                                              */
/* ------------------------------------------------------------------ */

/** Lays a 3–4 card Paired set or same-suit run face-up on the table. */
export function layBahay(
  game: TongItsGame,
  cardIds: readonly string[],
): TongItsGame {
  if (!isPlaying(game) || game.phase !== "act") return game;

  const hand = game.hands[game.turn];
  const picked = pickHandCards(hand, cardIds);
  if (!picked || picked.length < 3) return game;

  const kind = classifyMeld(picked);
  if (!kind) return game;

  const meld: ExposedMeld = {
    id: meldId(picked),
    owner: game.turn,
    kind,
    cards: sortMeldCards(kind, picked),
  };
  const nextHand = withoutCards(hand, cardIds);

  const next: TongItsGame = {
    ...game,
    hands: { ...game.hands, [game.turn]: nextHand },
    melds: [...game.melds, meld],
    phase: "act",
  };

  const finished: TongItsGame =
    nextHand.length === 0
      ? finishRound(next, {
          kind: "tongits",
          winner: game.turn,
          via: "bahay",
        })
      : next;

  return withEvent(finished, "bahay", game.turn);
}

/** Sapaw: extend any exposed Bahay, yours or the opponent's. */
export function laySapaw(
  game: TongItsGame,
  cardIds: readonly string[],
  targetMeldId: string,
): TongItsGame {
  if (!isPlaying(game) || game.phase !== "act") return game;

  const hand = game.hands[game.turn];
  const picked = pickHandCards(hand, cardIds);
  if (!picked || picked.length === 0) return game;

  const target = game.melds.find((meld) => meld.id === targetMeldId);
  if (!target || !canExtendMeld(target, picked)) return game;

  const cards = sortMeldCards(target.kind, [...target.cards, ...picked]);
  const melds = game.melds.map((meld) =>
    meld.id === target.id ? { ...meld, cards } : meld,
  );
  const nextHand = withoutCards(hand, cardIds);

  // Sapaw on the opponent's Bahay blocks that owner from calling Fight.
  const fightBlocked =
    target.owner !== game.turn
      ? { ...game.fightBlocked, [target.owner]: true }
      : game.fightBlocked;

  const next: TongItsGame = {
    ...game,
    hands: { ...game.hands, [game.turn]: nextHand },
    melds,
    phase: "act",
    fightBlocked,
  };

  const finished: TongItsGame =
    nextHand.length === 0
      ? finishRound(next, {
          kind: "tongits",
          winner: game.turn,
          via: "sapaw",
        })
      : next;

  return withEvent(finished, "sapaw", game.turn);
}

/**
 * Fight (Challenge/Draw): ends the round immediately by deadwood comparison.
 * Only a player who has opened at least one Bahay may call it, and only at
 * the start of their turn, before drawing.
 */
export function fight(
  game: TongItsGame,
  player: Player = game.turn,
  hiddenByPlayer?: Partial<Record<Player, readonly string[]>>,
): TongItsGame {
  if (!isPlaying(game) || game.phase !== "draw") return game;
  if (game.fightBlocked?.[player]) return game;

  const hasBahay = (entry: Player): boolean =>
    game.melds.some((meld) => meld.owner === entry) ||
    (hiddenByPlayer?.[entry]?.length ?? 0) > 0;
  if (!hasBahay(player)) return game;

  const hiddenIds = (entry: Player): Set<string> =>
    new Set(hiddenByPlayer?.[entry] ?? []);
  const deadwood: Record<Player, Deadwood> = {
    P1: deadwoodFor(game.hands.P1.filter((card) => !hiddenIds("P1").has(card.id))),
    P2: deadwoodFor(game.hands.P2.filter((card) => !hiddenIds("P2").has(card.id))),
  };

  // Compare both hands. On a tie, the player who called Fight loses.
  const tied = deadwood.P1.total === deadwood.P2.total;
  const winner: Player = tied
    ? opponent(player)
    : deadwood.P1.total < deadwood.P2.total
      ? "P1"
      : "P2";

  const drawnLastBy = game.lastStockDrawBy ?? player;
  const status: Extract<TongItsStatus, { kind: "deadwood" }> = {
    kind: "deadwood",
    winner,
    tie: tied,
    deadwood,
    drawnLastBy,
  };
  const finished = finishRound(game, status);
  return withEvent(finished, "fight", player);
}

/** Ends the meld phase. An empty hand is an instant Tong-its; an empty stock
 *  triggers the deadwood comparison once the discard lands. */
export function discardCard(
  game: TongItsGame,
  cardId: string,
  hiddenByPlayer?: Partial<Record<Player, readonly string[]>>,
): TongItsGame {
  if (!isPlaying(game) || game.phase !== "act") return game;

  const hand = game.hands[game.turn];
  const card = hand.find((entry) => entry.id === cardId);
  if (!card) return game;

  const nextHand = withoutCards(hand, [cardId]);
  const base: TongItsGame = {
    ...game,
    hands: { ...game.hands, [game.turn]: nextHand },
    discards: [...game.discards, card],
  };

  // Instant win: emptying the hand on the final discard beats everything.
  if (nextHand.length === 0) {
    const finished = finishRound(base, {
      kind: "tongits",
      winner: game.turn,
      via: "discard",
    });
    return withEvent(finished, "discard", game.turn);
  }

  // Stockpile exhausted and no Tong-its: lowest deadwood wins the round.
  if (game.stock.length === 0) {
    const hiddenIds = (entry: Player): Set<string> =>
      new Set(hiddenByPlayer?.[entry] ?? []);
    const deadwood: Record<Player, Deadwood> = {
      P1: deadwoodFor(
        base.hands.P1.filter((card) => !hiddenIds("P1").has(card.id)),
      ),
      P2: deadwoodFor(
        base.hands.P2.filter((card) => !hiddenIds("P2").has(card.id)),
      ),
    };
    const drawnLastBy = game.lastStockDrawBy ?? game.turn;
    const tie = deadwood.P1.total === deadwood.P2.total;
    const winner: Player = tie
      ? drawnLastBy
      : deadwood.P1.total < deadwood.P2.total
        ? "P1"
        : "P2";

    const finished = finishRound(base, {
      kind: "deadwood",
      winner,
      tie,
      deadwood,
      drawnLastBy,
    });
    return withEvent(finished, "discard", game.turn);
  }

  const next: TongItsGame = {
    ...base,
    turn: opponent(game.turn),
    phase: "draw",
  };

  return withEvent(next, "discard", game.turn);
}
