/**
 * Filipino Dama rules engine — pure, framework-free move generation and
 * validation on an 8×8 chessboard.
 *
 * Board indexing: row 0 is the top rank, row 7 the bottom rank. Only dark
 * squares are playable, where (row + col) % 2 === 1. Player 1 starts at the
 * bottom and moves up the board; Player 2 starts at the top and moves down.
 *
 * Pieces carry a chess identity — pawn, rook or horse — for the board art, and
 * every piece moves with the same Dama powers: one diagonal step forward, and
 * jumps in all four diagonal directions. A piece that ends its turn on the
 * opponent's back rank becomes a Dama, and the owner picks which Dama it is:
 * bishop, queen or king. All three fly the diagonals identically.
 *
 * Rule highlights implemented here:
 *  - captures are mandatory and the longest capture sequence must be played;
 *  - regular pieces capture forwards and backwards but only step forwards;
 *  - multi-jumps must be completed, and captured pieces stay on the board
 *    until the whole sequence is applied;
 *  - a piece promotes only when it *ends* its turn on the opponent's back rank;
 *  - a Dama flies along diagonals and lands anywhere beyond the jumped piece;
 *  - win when the opponent is wiped out or has no legal move, plus threefold
 *    repetition and forty-move no-progress draws.
 */

export const BOARD_SIZE = 8;
export const SQUARE_COUNT = BOARD_SIZE * BOARD_SIZE;
export const PIECES_PER_SIDE = 12;

export type Player = "P1" | "P2";
/** Chess identity of an unpromoted piece. */
export type PieceRank = "pawn" | "rook" | "horse";
/** Which Dama a promoted piece becomes. Purely cosmetic today. */
export type DamaKind = "bishop" | "queen" | "king";
export type Piece = {
  player: Player;
  rank: PieceRank;
  /** Set once the piece promotes; null while it is still a regular piece. */
  dama: DamaKind | null;
};
export type Cell = Piece | null;
export type Board = Cell[];

export type DamaMove = {
  from: number;
  /** Final landing square after the whole turn. */
  to: number;
  /** Squares of the opponent pieces captured, in jump order. */
  captures: number[];
  /** Each landing square in a capture chain (empty for simple moves). */
  path: number[];
  promoted: boolean;
  /** Chosen on promotion; defaults to a queen if the caller omits it. */
  promotion?: DamaKind;
};

export type DamaStatus =
  | { kind: "playing" }
  | { kind: "win"; winner: Player }
  | { kind: "draw"; reason: "repetition" | "no-progress" };

const DIAGONALS: ReadonlyArray<readonly [number, number]> = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

/** Back rank, left to right, on the dark squares: rook, horse, horse, rook. */
const BACK_RANK: ReadonlyArray<PieceRank> = ["rook", "horse", "horse", "rook"];

export const DAMA_KINDS: ReadonlyArray<DamaKind> = [
  "bishop",
  "queen",
  "king",
];

export function rowOf(index: number): number {
  return Math.floor(index / BOARD_SIZE);
}

export function colOf(index: number): number {
  return index % BOARD_SIZE;
}

export function squareName(index: number): string {
  return `${'abcdefgh'[colOf(index)]}${BOARD_SIZE - rowOf(index)}`;
}

/** Playable (dark) squares of the chessboard. */
export function isDarkSquare(index: number): boolean {
  return (rowOf(index) + colOf(index)) % 2 === 1;
}

export function opponent(player: Player): Player {
  return player === "P1" ? "P2" : "P1";
}

/** Back rank a player promotes on: P1 moves up, P2 moves down. */
export function promotionRow(player: Player): number {
  return player === "P1" ? 0 : BOARD_SIZE - 1;
}

/** A player's own back rank, where the rooks and horses start. */
export function homeRow(player: Player): number {
  return player === "P1" ? BOARD_SIZE - 1 : 0;
}

export function isDama(piece: Piece): boolean {
  return piece.dama !== null;
}

export function createPiece(
  player: Player,
  rank: PieceRank,
  dama: DamaKind | null = null,
): Piece {
  return { player, rank, dama };
}

export function createDamaBoard(): Board {
  const board = Array<Cell>(SQUARE_COUNT).fill(null);
  for (let index = 0; index < SQUARE_COUNT; index += 1) {
    if (!isDarkSquare(index)) continue;
    const row = rowOf(index);
    const player: Player | null =
      row <= 2 ? "P2" : row >= 5 ? "P1" : null;
    if (!player) continue;

    const rank: PieceRank =
      row === homeRow(player) ? BACK_RANK[Math.floor(colOf(index) / 2)] : "pawn";
    board[index] = createPiece(player, rank);
  }
  return board;
}

export function countPieces(board: Board, player: Player): number {
  let total = 0;
  for (const cell of board) {
    if (cell?.player === player) total += 1;
  }
  return total;
}

const PIECE_CODE: Record<PieceRank, string> = {
  pawn: "p",
  rook: "r",
  horse: "n",
};
const DAMA_CODE: Record<DamaKind, string> = {
  bishop: "b",
  queen: "q",
  king: "k",
};

/** Position key used for threefold-repetition detection. */
export function boardKey(board: Board, sideToMove: Player): string {
  let key = sideToMove;
  for (const cell of board) {
    if (!cell) {
      key += ".";
      continue;
    }
    const code = cell.dama ? DAMA_CODE[cell.dama] : PIECE_CODE[cell.rank];
    key += cell.player === "P1" ? code : code.toUpperCase();
  }
  return key;
}

/** Human-readable name of a piece, e.g. "Player 1 rook" or "Player 2 queen". */
export function pieceName(piece: Piece): string {
  const owner = piece.player === "P1" ? "Player 1" : "Player 2";
  const kind = piece.dama
    ? `dama ${piece.dama}`
    : piece.rank === "horse"
      ? "horse"
      : piece.rank;
  return `${owner} ${kind}`;
}

type CapturePath = { to: number; captures: number[]; path: number[] };

/**
 * Recursively explores every maximal capture sequence from `position`.
 *
 * A sequence is only recorded when no further jump is available, which
 * enforces "must keep jumping". Captured pieces are tracked in a set rather
 * than removed, so they still block the board (a piece can never be jumped
 * twice) while the turn is in progress.
 */
function collectCaptureSequences(
  board: Board,
  player: Player,
  position: number,
  flying: boolean,
  captured: Set<number>,
  capturedOrder: number[],
  path: number[],
  results: CapturePath[],
): void {
  const row = rowOf(position);
  const col = colOf(position);
  const options: Array<{ captured: number; landing: number }> = [];

  for (const [dr, dc] of DIAGONALS) {
    if (flying) {
      // Fly along the diagonal until the first occupied square.
      let scanRow = row + dr;
      let scanCol = col + dc;
      while (
        scanRow >= 0 &&
        scanRow < BOARD_SIZE &&
        scanCol >= 0 &&
        scanCol < BOARD_SIZE &&
        !board[scanRow * BOARD_SIZE + scanCol]
      ) {
        scanRow += dr;
        scanCol += dc;
      }
      if (
        scanRow < 0 ||
        scanRow >= BOARD_SIZE ||
        scanCol < 0 ||
        scanCol >= BOARD_SIZE
      ) {
        continue;
      }

      const midIndex = scanRow * BOARD_SIZE + scanCol;
      const midPiece = board[midIndex];
      // Own piece blocks; an already-captured piece also blocks the line.
      if (!midPiece || midPiece.player === player || captured.has(midIndex)) {
        continue;
      }

      // The Dama may land on any empty square beyond the jumped piece.
      let landRow = scanRow + dr;
      let landCol = scanCol + dc;
      while (
        landRow >= 0 &&
        landRow < BOARD_SIZE &&
        landCol >= 0 &&
        landCol < BOARD_SIZE &&
        !board[landRow * BOARD_SIZE + landCol]
      ) {
        options.push({
          captured: midIndex,
          landing: landRow * BOARD_SIZE + landCol,
        });
        landRow += dr;
        landCol += dc;
      }
    } else {
      const midRow = row + dr;
      const midCol = col + dc;
      const landRow = row + 2 * dr;
      const landCol = col + 2 * dc;
      if (
        landRow < 0 ||
        landRow >= BOARD_SIZE ||
        landCol < 0 ||
        landCol >= BOARD_SIZE
      ) {
        continue;
      }

      const midIndex = midRow * BOARD_SIZE + midCol;
      const midPiece = board[midIndex];
      if (!midPiece || midPiece.player === player || captured.has(midIndex)) {
        continue;
      }

      const landIndex = landRow * BOARD_SIZE + landCol;
      if (board[landIndex]) continue;
      options.push({ captured: midIndex, landing: landIndex });
    }
  }

  if (options.length === 0) {
    if (capturedOrder.length > 0) {
      results.push({
        to: position,
        captures: [...capturedOrder],
        path: [...path],
      });
    }
    return;
  }

  for (const option of options) {
    captured.add(option.captured);
    capturedOrder.push(option.captured);
    path.push(option.landing);

    collectCaptureSequences(
      board,
      player,
      option.landing,
      flying,
      captured,
      capturedOrder,
      path,
      results,
    );

    path.pop();
    capturedOrder.pop();
    captured.delete(option.captured);
  }
}

/**
 * Every legal move for a player.
 *
 * If any capture exists, only captures are returned, and only those that take
 * the maximum number of pieces (the Filipino majority rule).
 */
export function generateMoves(board: Board, player: Player): DamaMove[] {
  const captures: DamaMove[] = [];

  for (let index = 0; index < SQUARE_COUNT; index += 1) {
    const piece = board[index];
    if (!piece || piece.player !== player) continue;

    // Search as if the moving piece has already left its square, so a flying
    // king may legally land back on its origin during a chain.
    const searchBoard = board.slice();
    searchBoard[index] = null;

    const results: CapturePath[] = [];
    collectCaptureSequences(
      searchBoard,
      player,
      index,
      isDama(piece),
      new Set<number>(),
      [],
      [],
      results,
    );

    for (const result of results) {
      captures.push({
        from: index,
        to: result.to,
        captures: result.captures,
        path: result.path,
        promoted:
          !isDama(piece) && rowOf(result.to) === promotionRow(piece.player),
      });
    }
  }

  if (captures.length > 0) {
    let maxCaptures = 0;
    for (const move of captures) {
      if (move.captures.length > maxCaptures) {
        maxCaptures = move.captures.length;
      }
    }
    return captures.filter((move) => move.captures.length === maxCaptures);
  }

  const steps: DamaMove[] = [];
  for (let index = 0; index < SQUARE_COUNT; index += 1) {
    const piece = board[index];
    if (!piece || piece.player !== player) continue;
    const row = rowOf(index);
    const col = colOf(index);

    if (isDama(piece)) {
      for (const [dr, dc] of DIAGONALS) {
        let stepRow = row + dr;
        let stepCol = col + dc;
        while (
          stepRow >= 0 &&
          stepRow < BOARD_SIZE &&
          stepCol >= 0 &&
          stepCol < BOARD_SIZE
        ) {
          const stepIndex = stepRow * BOARD_SIZE + stepCol;
          if (board[stepIndex]) break;
          steps.push({
            from: index,
            to: stepIndex,
            captures: [],
            path: [stepIndex],
            promoted: false,
          });
          stepRow += dr;
          stepCol += dc;
        }
      }
    } else {
      const forward = piece.player === "P1" ? -1 : 1;
      for (const dc of [-1, 1]) {
        const stepRow = row + forward;
        const stepCol = col + dc;
        if (
          stepRow < 0 ||
          stepRow >= BOARD_SIZE ||
          stepCol < 0 ||
          stepCol >= BOARD_SIZE
        ) {
          continue;
        }
        const stepIndex = stepRow * BOARD_SIZE + stepCol;
        if (board[stepIndex]) continue;
        steps.push({
          from: index,
          to: stepIndex,
          captures: [],
          path: [stepIndex],
          promoted: stepRow === promotionRow(piece.player),
        });
      }
    }
  }

  return steps;
}

/**
 * Applies a move: removes captured pieces, moves the piece, and promotes it on
 * the back rank using the Dama the player picked (queen by default).
 */
export function applyMove(board: Board, move: DamaMove): Board {
  const next = board.slice();
  const piece = next[move.from];
  if (!piece) return next;

  next[move.from] = null;
  for (const captured of move.captures) next[captured] = null;

  const promotes =
    !isDama(piece) && rowOf(move.to) === promotionRow(piece.player);
  next[move.to] = promotes
    ? createPiece(piece.player, piece.rank, move.promotion ?? "queen")
    : piece;
  return next;
}

/**
 * Resolves the game state for the side that is about to move.
 * `history` holds one position key per ply, including the initial position.
 */
export function getStatus(
  board: Board,
  sideToMove: Player,
  history: readonly string[],
  idlePlies: number,
): DamaStatus {
  if (countPieces(board, sideToMove) === 0) {
    return { kind: "win", winner: opponent(sideToMove) };
  }
  if (generateMoves(board, sideToMove).length === 0) {
    return { kind: "win", winner: opponent(sideToMove) };
  }

  const key = boardKey(board, sideToMove);
  let occurrences = 0;
  for (const entry of history) {
    if (entry === key) occurrences += 1;
  }
  if (occurrences >= 3) {
    return { kind: "draw", reason: "repetition" };
  }
  if (idlePlies >= 40) {
    return { kind: "draw", reason: "no-progress" };
  }

  return { kind: "playing" };
}
