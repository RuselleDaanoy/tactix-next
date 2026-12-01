/**
 * A small alpha-beta opponent for Filipino Dama.
 *
 * Move legality (forced captures, majority rule, flying pieces) all lives in
 * `engine.ts`, so the bot only has to search the moves it is handed.
 */

import {
  applyMove,
  generateMoves,
  isDama,
  opponent,
  rowOf,
  type Board,
  type DamaMove,
  type Player,
} from "@/utils/games/dama/engine";

const PAWN_VALUE = 100;
const HORSE_VALUE = 108;
const ROOK_VALUE = 116;
const DAMA_VALUE = 170;
const WIN_SCORE = 1_000_000;

const RANK_VALUE = {
  pawn: PAWN_VALUE,
  horse: HORSE_VALUE,
  rook: ROOK_VALUE,
} as const;

/** Static evaluation from `player`'s point of view. */
function evaluate(board: Board, player: Player): number {
  let score = 0;

  for (let index = 0; index < board.length; index += 1) {
    const piece = board[index];
    if (!piece) continue;

    let value = isDama(piece) ? DAMA_VALUE : RANK_VALUE[piece.rank];
    if (!isDama(piece)) {
      // Reward advancing toward the promotion rank, and holding the back rank.
      const advance =
        piece.player === "P1" ? 7 - rowOf(index) : rowOf(index);
      value += advance * 2;
      const homeRow = piece.player === "P1" ? 7 : 0;
      if (rowOf(index) === homeRow) value += 6;
    }

    score += piece.player === player ? value : -value;
  }

  return score;
}

function search(
  board: Board,
  player: Player,
  depth: number,
  alpha: number,
  beta: number,
): number {
  const moves = generateMoves(board, player);
  if (moves.length === 0) {
    // No moves are always legal => the opponent has won.
    return -WIN_SCORE - depth;
  }
  if (depth === 0) {
    return evaluate(board, player);
  }

  let best = -Infinity;
  let windowAlpha = alpha;

  for (const move of moves) {
    const next = applyMove(board, move);
    const score = -search(next, opponent(player), depth - 1, -beta, -windowAlpha);
    if (score > best) best = score;
    if (best > windowAlpha) windowAlpha = best;
    if (windowAlpha >= beta) break;
  }

  return best;
}

function shuffle<T>(items: T[]): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** The bot always crowns its new Dama as a queen. */
export function botPromotion(move: DamaMove): DamaMove {
  return move.promoted && !move.promotion
    ? { ...move, promotion: "queen" }
    : move;
}

/**
 * Picks a move for `player`. Ties are broken randomly so repeat games differ.
 * Returns null when the player has no legal move.
 */
export function chooseAiMove(
  board: Board,
  player: Player,
  depth = 3,
): DamaMove | null {
  const moves = shuffle(generateMoves(board, player));
  if (moves.length === 0) return null;

  let bestScore = -Infinity;
  let bestMoves: DamaMove[] = [];

  for (const move of moves) {
    const next = applyMove(board, move);
    const score = -search(next, opponent(player), depth - 1, -Infinity, Infinity);
    if (score > bestScore) {
      bestScore = score;
      bestMoves = [move];
    } else if (score === bestScore) {
      bestMoves.push(move);
    }
  }

  const chosen = bestMoves[Math.floor(Math.random() * bestMoves.length)] ?? moves[0];
  return botPromotion(chosen);
}
