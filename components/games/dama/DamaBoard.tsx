"use client";

import PieceGlyph from "@/components/games/dama/PieceGlyph";
import {
  isDarkSquare,
  pieceName,
  squareName,
  type Board,
  type DamaMove,
  type Piece,
} from "@/utils/games/dama/engine";

type DamaBoardProps = {
  board: Board;
  selected: number | null;
  /** Legal moves for the selected piece, keyed by destination square. */
  targets: Map<number, DamaMove>;
  /** Squares holding a piece that has at least one legal move. */
  movable: Set<number>;
  /** Squares holding a piece that must capture (mandatory capture rule). */
  forced: Set<number>;
  lastMove: DamaMove | null;
  onSquare: (index: number) => void;
  interactive: boolean;
  /** Turns the board around so the online guest sees their pieces at home. */
  flipped?: boolean;
};

const DARK_SQUARE = "bg-[#1d2427] hover:bg-[#263136]";
const LAST_MOVE = "bg-[#2b4a3e] hover:bg-[#2b4a3e]";
const SELECTED = "bg-[#35604f] hover:bg-[#35604f]";

function PieceDisc({
  piece,
  marked,
  lifted,
}: {
  piece: Piece;
  marked: boolean;
  lifted: boolean;
}) {
  const dama = piece.dama !== null;

  return (
    <span
      className={[
        "relative flex h-[82%] w-[82%] items-center justify-center rounded-full border-2 border-ink transition-transform duration-150",
        piece.player === "P1"
          ? "bg-paper text-ink shadow-[0_2px_0_0_rgba(0,0,0,0.45)]"
          : "bg-accent text-white shadow-[0_2px_0_0_rgba(0,0,0,0.45)]",
        dama ? "border-[3px]" : "",
        lifted ? "scale-105" : "",
        marked ? "ring-2 ring-[#8ff0c8] ring-offset-2 ring-offset-[#1d2427]" : "",
      ].join(" ")}
    >
      {dama && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-[10%] rounded-full border border-current opacity-50"
        />
      )}
      <PieceGlyph
        piece={piece}
        className={dama ? "h-[54%] w-[54%]" : "h-[62%] w-[62%]"}
      />
    </span>
  );
}

export default function DamaBoard({
  board,
  selected,
  targets,
  movable,
  forced,
  lastMove,
  onSquare,
  interactive,
  flipped = false,
}: DamaBoardProps) {
  const lastSquares = new Set<number>();
  if (lastMove) {
    lastSquares.add(lastMove.from);
    for (const square of lastMove.path) lastSquares.add(square);
  }

  return (
    <div
      role="group"
      aria-label="Filipino Dama board"
      className="mx-auto grid aspect-square w-full grid-cols-8 border-2 border-ink bg-ink shadow-[6px_6px_0_0_#101214]"
    >
      {Array.from({ length: 64 }, (_, slot) => {
        const index = flipped ? 63 - slot : slot;
        const isDark = isDarkSquare(index);
        if (!isDark) {
          return (
            <div
              key={index}
              aria-hidden
              className="aspect-square w-full bg-[#e9e4d7]"
            />
          );
        }

        const piece = board[index];
        const target = targets.get(index);
        const isSelected = selected === index;
        const isLast = lastSquares.has(index);
        const canClick =
          interactive && (!!target || (!!piece && movable.has(index)));

        const label = [
          `Square ${squareName(index)}`,
          piece ? pieceName(piece) : "empty",
          target ? "legal move" : "",
        ]
          .filter(Boolean)
          .join(", ");

        return (
          <button
            key={index}
            type="button"
            onClick={() => onSquare(index)}
            aria-label={label}
            aria-pressed={isSelected}
            className={[
              "relative flex aspect-square w-full items-center justify-center outline-none transition-colors duration-150",
              "focus-visible:ring-2 focus-visible:ring-[#8ff0c8] focus-visible:ring-inset",
              isSelected ? SELECTED : isLast ? LAST_MOVE : DARK_SQUARE,
              canClick ? "cursor-pointer" : "cursor-default",
            ].join(" ")}
          >
            {/* capture / move destination marker */}
            {target && (
              <span
                aria-hidden
                className={[
                  "absolute rounded-full",
                  target.captures.length > 0
                    ? "h-[26%] w-[26%] border-2 border-[#8ff0c8] bg-[#1d2427]"
                    : "h-[18%] w-[18%] bg-[#8ff0c8]",
                ].join(" ")}
              />
            )}

            {piece && (
              <PieceDisc
                piece={piece}
                marked={forced.has(index)}
                lifted={isSelected}
              />
            )}

            {isLast && (
              <span
                aria-hidden
                className="absolute left-1 top-1 h-1 w-1 bg-[#8ff0c8] opacity-70"
              />
            )}

            {!piece && !target && isLast && (
              <span
                aria-hidden
                className="absolute inset-[30%] border border-[#8ff0c8]/25"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
