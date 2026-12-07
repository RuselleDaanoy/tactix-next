/**
 * Tic-tac-toe session bookkeeping and wire format for online rooms.
 */

import {
  createBoard,
  playMove,
  type Board,
  type Player,
  type WinResult,
  type WinningLine,
} from "@/utils/games/tic-tac-toe";

export type Scores = { X: number; O: number; draws: number };

export const EMPTY_SCORES: Scores = { X: 0, O: 0, draws: 0 };

export type TicTacToeState = {
  board: Board;
  moves: number[];
  xIsNext: boolean;
  winner: WinResult;
  draw: boolean;
  scores: Scores;
  round: number;
  lastMove: number | null;
  infinite: boolean;
};

export function createState(
  scores: Scores = EMPTY_SCORES,
  infinite = false,
): TicTacToeState {
  return {
    board: createBoard(),
    moves: [],
    xIsNext: true,
    winner: null,
    draw: false,
    scores: { ...scores },
    round: 1,
    lastMove: null,
    infinite,
  };
}

export function applyMoveState(
  state: TicTacToeState,
  index: number,
): TicTacToeState | null {
  if (state.winner || state.draw) return null;
  const currentPlayer: Player = state.xIsNext ? "X" : "O";
  const outcome = playMove(
    state.board,
    state.moves,
    index,
    currentPlayer,
    state.infinite,
  );
  if (!outcome) return null;

  const next: TicTacToeState = {
    ...state,
    board: outcome.board,
    moves: outcome.moves,
    lastMove: index,
    xIsNext: !state.xIsNext,
    winner: outcome.winner,
    draw: outcome.draw,
  };

  if (outcome.winner) {
    const wp = outcome.winner.player;
    next.scores = {
      ...state.scores,
      X: wp === "X" ? state.scores.X + 1 : state.scores.X,
      O: wp === "O" ? state.scores.O + 1 : state.scores.O,
    };
  } else if (outcome.draw) {
    next.scores = { ...state.scores, draws: state.scores.draws + 1 };
  }

  return next;
}

export type WireState = TicTacToeState;

export function toWire(state: TicTacToeState): WireState {
  return {
    ...state,
    board: [...state.board],
    moves: [...state.moves],
    scores: { ...state.scores },
    winner: state.winner
      ? { player: state.winner.player, line: [...state.winner.line] as unknown as WinningLine }
      : null,
  };
}

export function fromWire(value: unknown): TicTacToeState | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Partial<TicTacToeState>;
  if (!Array.isArray(raw.board) || raw.board.length !== 9) return null;
  if (!Array.isArray(raw.moves)) return null;
  if (typeof raw.xIsNext !== "boolean") return null;
  if (typeof raw.draw !== "boolean") return null;
  if (typeof raw.round !== "number") return null;
  if (typeof raw.infinite !== "boolean") return null;
  if (!raw.scores || typeof raw.scores !== "object") return null;

  const scores = raw.scores as Partial<Scores>;
  const X = typeof scores.X === "number" ? scores.X : 0;
  const O = typeof scores.O === "number" ? scores.O : 0;
  const draws = typeof scores.draws === "number" ? scores.draws : 0;

  let winner: WinResult = null;
  if (raw.winner && typeof raw.winner === "object") {
    const w = raw.winner as { player?: unknown; line?: unknown };
    if (w.player === "X" || w.player === "O") {
      const line = Array.isArray(w.line) ? w.line : null;
      if (line && line.length === 3) {
        winner = {
          player: w.player,
          line: [Number(line[0]), Number(line[1]), Number(line[2])] as unknown as WinningLine,
        };
      }
    }
  }

  return {
    board: raw.board as Board,
    moves: raw.moves.filter((n): n is number => typeof n === "number"),
    xIsNext: raw.xIsNext,
    winner,
    draw: raw.draw,
    scores: { X, O, draws },
    round:
      typeof raw.round === "number" && raw.round > 0 ? Math.floor(raw.round) : 1,
    lastMove:
      typeof raw.lastMove === "number" ? raw.lastMove : null,
    infinite: raw.infinite,
  };
}
