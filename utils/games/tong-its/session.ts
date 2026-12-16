import {
  type TongItsGame,
  type TongItsScores,
} from "@/utils/games/tong-its/engine";

export type { TongItsGame };

/** Reads a tally that came over the wire, refusing anything but counts. */
export function readTongItsScores(value: unknown): TongItsScores {
  const raw = (value ?? {}) as Partial<Record<keyof TongItsScores, unknown>>;
  const count = (entry: unknown): number =>
    typeof entry === "number" && Number.isFinite(entry) && entry >= 0
      ? Math.floor(entry)
      : 0;
  return {
    P1: count(raw.P1),
    P2: count(raw.P2),
    rounds: count(raw.rounds),
  };
}

export function toWire(game: TongItsGame): TongItsGame {
  return game;
}

/** Validates a payload that came over the network before trusting it. */
export function fromWire(value: unknown): TongItsGame | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Partial<TongItsGame>;
  if (!raw.hands || typeof raw.hands !== "object") return null;
  const p1 = (raw.hands as { P1?: unknown }).P1;
  const p2 = (raw.hands as { P2?: unknown }).P2;
  if (!Array.isArray(p1) || !Array.isArray(p2)) return null;
  if (!Array.isArray(raw.stock) || !Array.isArray(raw.discards) || !Array.isArray(raw.melds)) return null;
  if (raw.turn !== "P1" && raw.turn !== "P2") return null;
  if (raw.phase !== "draw" && raw.phase !== "act") return null;
  if (!raw.status || typeof (raw.status as { kind?: unknown }).kind !== "string") return null;
  if (typeof raw.eventSeq !== "number") return null;

  return {
    hands: { P1: p1 as TongItsGame["hands"]["P1"], P2: p2 as TongItsGame["hands"]["P2"] },
    stock: raw.stock as TongItsGame["stock"],
    discards: raw.discards as TongItsGame["discards"],
    melds: raw.melds as TongItsGame["melds"],
    turn: raw.turn,
    phase: raw.phase,
    status: raw.status as TongItsGame["status"],
    lastStockDrawBy: raw.lastStockDrawBy ?? null,
    fightBlocked:
      (raw.fightBlocked as TongItsGame["fightBlocked"]) ?? {
        P1: false,
        P2: false,
      },
    scores: readTongItsScores(raw.scores),
    eventSeq: raw.eventSeq,
    lastEvent: (raw.lastEvent ?? null) as TongItsGame["lastEvent"],
  };
}
