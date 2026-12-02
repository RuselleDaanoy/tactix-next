"use client";

import type { Piece } from "@/utils/games/dama/engine";

type PieceGlyphProps = {
  piece: Piece;
  className?: string;
};

/**
 * Stylised chess silhouettes drawn in a 24×24 box so the pieces read as a
 * pawn, rook, horse, bishop, queen or king on a Dama board.
 */
export default function PieceGlyph({ piece, className }: PieceGlyphProps) {
  const kind = piece.dama ?? piece.rank;

  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
      focusable="false"
      className={className}
    >
      {kind === "pawn" && (
        <>
          <circle cx="12" cy="6.4" r="3" />
          <path d="M9.3 10.2h5.4l.9 3.2H8.4z" />
          <path d="M7.2 19.8c0-2.2 1.9-3.9 4.8-3.9s4.8 1.7 4.8 3.9z" />
        </>
      )}

      {kind === "rook" && (
        <path d="M6.3 4.6h2.4v1.9h2.1V4.6h2.4v1.9h2.1V4.6h2.4v4.2l-1.5 1.3v5.6l1.5 1.3v2.4H6.3V17l1.5-1.3V10L6.3 8.8z" />
      )}

      {kind === "horse" && (
        // A knight in profile: pricked ear, arched neck, a long muzzle that
        // drops away and a stepped plinth. The eye is punched out with
        // evenodd so the head still reads at board size.
        <path
          fillRule="evenodd"
          d="M5.6 21V18.9H7.1C7.7 17.2 7.9 14.6 8.5 12.2C9 10.2 9.5 8.6 9.9 7.1L9.8 4.6L11.9 6.5L12.5 6.8L13.9 6.8L15.8 7.1C17 7.3 17.9 8 18.3 9L18.4 10.4C18.4 11.1 18 11.7 17.4 11.9L16.2 12L16.6 12.7L15.6 13.6C15 14.3 14.8 15.2 14.9 16.2L15.2 18.4L16.7 18.9H18.4V21H5.6ZM15.3 8.9A0.7 0.7 0 1 1 13.9 8.9A0.7 0.7 0 1 1 15.3 8.9Z"
        />
      )}

      {kind === "bishop" && (
        <>
          <circle cx="12" cy="5.3" r="1.8" />
          <path d="M12 8.1c2.7 1.9 4.2 3.9 4.2 5.8 0 1.7-1.3 2.9-2.8 3.5h-2.8C9.1 16.8 7.8 15.6 7.8 13.9c0-1.9 1.5-3.9 4.2-5.8z" />
          <path d="M7.8 18.7h8.4v2.3H7.8z" />
        </>
      )}

      {kind === "queen" && (
        <>
          <path d="M5.6 8.1l2.1 2.5 2.2-3.6 2.1 3.6 2.1-3.6 2.2 3.6 2.1-2.5 1 8.1H4.6z" />
          <path d="M5.9 17.4h12.2v3.1H5.9z" />
        </>
      )}

      {kind === "king" && (
        <>
          <path d="M10.8 2.5h2.4v2.2h2.2v2.4h-2.2v2.2h-2.4V7.1H8.6V4.7h2.2z" />
          <path d="M6.2 12.2h11.6l-1.1 5.2H7.3z" />
          <path d="M6.6 18.4h10.8v2.4H6.6z" />
        </>
      )}
    </svg>
  );
}
