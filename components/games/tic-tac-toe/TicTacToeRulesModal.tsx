"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

type TicTacToeRulesModalProps = {
  onClose: () => void;
};

const SECTIONS = [
  {
    title: "The board",
    body: "A 3×3 grid. Player 1 plays X and moves first; Player 2 plays O. Turns alternate until someone wins or the board fills.",
  },
  {
    title: "Winning",
    body: "Place three of your marks in a row — horizontally, vertically, or diagonally — to win the round.",
  },
  {
    title: "Draw",
    body: "If all nine squares are filled with no three-in-a-row, the round is a draw.",
  },
  {
    title: "Series score",
    body: "Wins are tallied across rounds. Play again starts a new round while keeping the series score.",
  },
  {
    title: "Playing online",
    body: "Create a room to get a five-character code, or type a friend's code to join. The host plays X and moves first; the guest sees the same board. Moves sync instantly over the room.",
  },
];

export default function TicTacToeRulesModal({
  onClose,
}: TicTacToeRulesModalProps) {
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
      aria-labelledby="tictactoe-rules-title"
      onClick={onClose}
    >
      <div
        className="modal-card-in max-h-full w-full max-w-[440px] overflow-y-auto border-2 border-ink bg-paper shadow-[8px_8px_0_0_#101214]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sticky top-0 flex items-center justify-between border-b-2 border-ink bg-paper px-4 py-2.5">
          <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-ink/60">
            Tic-tac-toe · Rules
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
            id="tictactoe-rules-title"
            className="text-3xl font-black leading-none tracking-[-0.05em]"
          >
            Tic-tac-toe, decoded.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink/70">
            The classic duel: three in a row wins the round.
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
