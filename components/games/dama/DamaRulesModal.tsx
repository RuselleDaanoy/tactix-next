"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

type DamaRulesModalProps = {
  onClose: () => void;
};

const SECTIONS = [
  {
    title: "The board",
    body: "An 8×8 chessboard, but only the 32 dark squares are in play. Each side starts with 12 pieces: eight pawns on the front two rows, backed by two rooks and two horses on the home rank. Player 1 (bottom) moves first.",
  },
  {
    title: "Moving",
    body: "Pawns, rooks and horses share one movement: step one square diagonally forward. They cannot step backward — but they can capture backward. A Dama flies any distance along a diagonal, like a chess bishop.",
  },
  {
    title: "Capturing",
    body: "Jump an adjacent enemy piece on a diagonal and land on the empty square directly behind it. Chain jumps must be completed in the same turn, and a piece may never be jumped twice in one turn.",
  },
  {
    title: "Mandatory majority capture",
    body: "If any capture is available you must capture, and you must take the longest capture sequence. Moves that take fewer pieces are illegal, so only the best-capturing pieces and paths are shown.",
  },
  {
    title: "Becoming a Dama",
    body: "End your turn on the opponent's back rank to promote, then choose your Dama: bishop, queen or king. All three fly the full diagonal, so the crown is your call. Reaching the back rank mid-chain still waits for the chain to end.",
  },
  {
    title: "Playing online",
    body: "Create a room to get a five-character code, or type a friend's code to join. The host plays the cream pieces and moves first; the guest sees the board turned around. Skipped turns are impossible — only the player on move can touch the board.",
  },
  {
    title: "Winning & draws",
    body: "Win by capturing every enemy piece, or by leaving your opponent with no legal move. The game is drawn after the same position occurs three times, or after 40 moves in a row without a capture or promotion.",
  },
];

export default function DamaRulesModal({ onClose }: DamaRulesModalProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="modal-overlay-in fixed inset-0 z-50 flex items-center justify-center bg-ink/60 px-5 py-8 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dama-rules-title"
      onClick={onClose}
    >
      <div
        className="modal-card-in max-h-full w-full max-w-[440px] overflow-y-auto border-2 border-ink bg-paper shadow-[8px_8px_0_0_#101214]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sticky top-0 flex items-center justify-between border-b-2 border-ink bg-paper px-4 py-2.5">
          <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-ink/60">
            Filipino Dama · Rules
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rules"
            className="flex h-6 w-6 items-center justify-center border border-ink/30 text-ink transition-colors hover:border-ink hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <X className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>

        <div className="px-5 pb-6 pt-5">
          <h2
            id="dama-rules-title"
            className="text-3xl font-black leading-none tracking-[-0.05em]"
          >
            Dama, decoded.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink/70">
            Filipino Dama is checkers with teeth: captures are compulsory, the
            longest jump wins, and a promoted Dama rules the diagonals.
          </p>

          <dl className="mt-5 space-y-4">
            {SECTIONS.map((section, index) => (
              <div key={section.title} className="flex gap-3">
                <span className="mt-px flex h-5 w-5 shrink-0 items-center justify-center border border-ink font-mono text-[9px] font-bold tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div>
                  <dt className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]">
                    {section.title}
                  </dt>
                  <dd className="mt-1 text-xs leading-relaxed text-ink/65">
                    {section.body}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}
