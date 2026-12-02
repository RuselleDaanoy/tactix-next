/**
 * Dama turn/session bookkeeping shared by every opponent mode.
 *
 * The arena, the bot and the online room all need the same "apply a resolved
 * turn, then re-score" step, so it lives here instead of inside a component.
 */

import {
  applyMove,
  boardKey,
  countPieces,
  createDamaBoard,
  getStatus,
  opponent,
  type Board,
  type DamaMove,
  type DamaStatus,
  type Player,
} from "@/utils/games/dama/engine";

/** Series tally that survives "New game" the way tic-tac-toe keeps score. */
export type DamaScores = { P1: number; P2: number; draws: number };

export const EMPTY_SCORES: DamaScores = { P1: 0, P2: 0, draws: 0 };

export type DamaSession = {
  board: Board;
  turn: Player;
  /** One position key per ply, including the starting position. */
  history: string[];
  idlePlies: number;
  status: DamaStatus;
  lastMove: DamaMove | null;
  /** Games won by each side plus draws, across the current series. */
  scores: DamaScores;
};

/**
 * A fresh board. Passing the previous scores starts a new game in the same
 * series, so a rematch does not wipe the tally.
 */
export function createSession(scores: DamaScores = EMPTY_SCORES): DamaSession {
  const board = createDamaBoard();
  return {
    board,
    turn: "P1",
    history: [boardKey(board, "P1")],
    idlePlies: 0,
    status: { kind: "playing" },
    lastMove: null,
    scores: { ...scores },
  };
}

/** Rescores a position that arrived from outside this tab (online play). */
export function resumeSession(
  board: Board,
  turn: Player,
  history: string[],
  idlePlies: number,
  lastMove: DamaMove | null,
  scores: DamaScores = EMPTY_SCORES,
): DamaSession {
  const safeHistory = history.length > 0 ? history : [boardKey(board, turn)];
  return {
    board,
    turn,
    history: safeHistory,
    idlePlies,
    status: getStatus(board, turn, safeHistory, idlePlies),
    lastMove,
    scores: { ...scores },
  };
}

/** Bumps the tally once, on the turn that ends the game. */
function scoreFinishedGame(
  status: DamaStatus,
  scores: DamaScores,
): DamaScores {
  if (status.kind === "win") {
    return { ...scores, [status.winner]: scores[status.winner] + 1 };
  }
  if (status.kind === "draw") {
    return { ...scores, draws: scores.draws + 1 };
  }
  return scores;
}

/** Applies one fully-resolved turn (including multi-jumps) and re-scores. */
export function playTurn(session: DamaSession, move: DamaMove): DamaSession {
  if (session.status.kind !== "playing") return session;

  const board = applyMove(session.board, move);
  const turn = opponent(session.turn);
  const idlePlies =
    move.captures.length > 0 || move.promoted ? 0 : session.idlePlies + 1;
  const history = [...session.history, boardKey(board, turn)];

  const status = getStatus(board, turn, history, idlePlies);

  return {
    board,
    turn,
    history,
    idlePlies,
    status,
    lastMove: move,
    // Only a turn that ends the game changes the tally, so a position that is
    // re-scored on reconnect never double-counts.
    scores: scoreFinishedGame(status, session.scores),
  };
}

/** How many enemy pieces `player` has taken so far. */
export function capturedCount(session: DamaSession, player: Player): number {
  return 12 - countPieces(session.board, opponent(player));
}

/* ------------------------------------------------------------------ */
/* Wire format for online rooms                                        */
/* ------------------------------------------------------------------ */

export type WireSession = {
  board: Board;
  turn: Player;
  history: string[];
  idlePlies: number;
  lastMove: DamaMove | null;
  scores: DamaScores;
};

export function toWire(session: DamaSession): WireSession {
  return {
    board: session.board,
    turn: session.turn,
    history: session.history,
    idlePlies: session.idlePlies,
    lastMove: session.lastMove,
    scores: session.scores,
  };
}

/** Reads a tally that came over the wire, refusing anything but counts. */
export function readScores(value: unknown): DamaScores {
  const raw = (value ?? {}) as Partial<Record<keyof DamaScores, unknown>>;
  const count = (entry: unknown): number =>
    typeof entry === "number" && Number.isFinite(entry) && entry > 0
      ? Math.floor(entry)
      : 0;
  return { P1: count(raw.P1), P2: count(raw.P2), draws: count(raw.draws) };
}

/** Validates a payload that came over the network before trusting it. */
export function fromWire(value: unknown): DamaSession | null {
  if (!value || typeof value !== "object") return null;
  const wire = value as Partial<WireSession>;
  if (!Array.isArray(wire.board) || wire.board.length !== 64) return null;
  if (wire.turn !== "P1" && wire.turn !== "P2") return null;
  if (!Array.isArray(wire.history)) return null;
  if (typeof wire.idlePlies !== "number") return null;

  const lastMove = wire.lastMove;
  if (lastMove && (typeof lastMove.from !== "number" || typeof lastMove.to !== "number")) {
    return null;
  }

  return resumeSession(
    wire.board,
    wire.turn,
    wire.history.filter((entry): entry is string => typeof entry === "string"),
    wire.idlePlies,
    lastMove ?? null,
    readScores(wire.scores),
  );
}
