"use client";

import { ArrowRight, Crown, Handshake } from "lucide-react";
import type { Player } from "@/utils/games/dama/engine";
import type { DamaScores } from "@/utils/games/dama/session";

type DamaResultModalProps = {
  winner: Player | null;
  reason: "repetition" | "no-progress" | null;
  scores: DamaScores;
  labelFor: (player: Player) => string;
  onNewGame: () => void;
  onDismiss: () => void;
};

export default function DamaResultModal({
  winner,
  reason,
  scores,
  labelFor,
  onNewGame,
  onDismiss,
}: DamaResultModalProps) {
  const isWin = winner !== null;
  const drawnBy =
    reason === "repetition"
      ? "Same position three times"
      : "Forty moves without a capture";

  return (
    <div
      className="modal-overlay-in fixed inset-0 z-50 flex items-center justify-center bg-ink/60 px-5 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dama-result-title"
    >
      <div className="modal-card-in w-full max-w-[320px] border-2 border-ink bg-paper shadow-[8px_8px_0_0_#101214]">
        <div className="flex items-center justify-between border-b-2 border-ink px-3 py-2">
          <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-ink/60">
            Filipino Dama · Complete
          </p>
          {isWin ? (
            <Crown className="h-3.5 w-3.5 text-accent" aria-hidden />
          ) : (
            <Handshake className="h-3.5 w-3.5 text-accent" aria-hidden />
          )}
        </div>

        <div className="flex flex-col items-center px-5 pb-5 pt-6 text-center">
          <div
            className={[
              "flex h-20 w-20 items-center justify-center border-2",
              isWin
                ? "border-accent bg-accent text-white shadow-[4px_4px_0_0_#101214]"
                : "border-ink bg-ink text-paper shadow-[4px_4px_0_0_#0f9d6e]",
            ].join(" ")}
          >
            {isWin ? (
              <Crown className="h-10 w-10" strokeWidth={2.2} aria-hidden />
            ) : (
              <Handshake className="h-9 w-9" strokeWidth={2.2} aria-hidden />
            )}
          </div>

          <p className="mt-5 font-mono text-[9px] uppercase tracking-[0.3em] text-ink/50">
            {isWin ? "Winner" : "Drawn"}
          </p>
          <h2
            id="dama-result-title"
            className="mt-1 text-3xl font-black leading-none tracking-[-0.05em]"
          >
            {isWin ? `${labelFor(winner)} wins` : "Stalemate"}
          </h2>
          {!isWin && (
            <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink/50">
              {drawnBy}
            </p>
          )}

          <div className="mt-4 flex w-full items-center justify-center gap-2 border-y border-ink/15 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink/65">
            <span
              className={[
                "max-w-[6.5rem] truncate",
                winner === "P1" ? "font-bold text-ink" : "",
              ].join(" ")}
              title={labelFor("P1")}
            >
              {labelFor("P1")} {scores.P1}
            </span>
            <span aria-hidden>·</span>
            <span className="shrink-0">{scores.draws} draws</span>
            <span aria-hidden>·</span>
            <span
              className={[
                "max-w-[6.5rem] truncate",
                winner === "P2" ? "font-bold text-ink" : "",
              ].join(" ")}
              title={labelFor("P2")}
            >
              {scores.P2} {labelFor("P2")}
            </span>
          </div>

          <button
            type="button"
            onClick={onNewGame}
            autoFocus
            className="mt-4 flex w-full items-center justify-center gap-2 border-2 border-ink bg-ink px-3 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-paper transition-colors hover:border-accent hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-px"
          >
            Play again
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </button>

          <button
            type="button"
            onClick={onDismiss}
            className="mt-2 w-full border border-ink/25 px-3 py-2 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-ink/60 transition-colors hover:border-ink hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Review board
          </button>
        </div>
      </div>
    </div>
  );
}
