"use client";

import { ArrowRight, Crown, Layers } from "lucide-react";
import MeldGroup from "@/components/games/tongits/MeldGroup";
import PlayingCard from "@/components/games/tongits/PlayingCard";
import type { Player } from "@/utils/games/tong-its/deck";
import type {
  Deadwood,
  TongItsGame,
  TongItsScores,
  TongItsStatus,
} from "@/utils/games/tong-its/engine";

type FinishedStatus = Exclude<TongItsStatus, { kind: "playing" }>;

type TongItsResultModalProps = {
  status: FinishedStatus;
  game: TongItsGame;
  scores: TongItsScores;
  labelFor: (player: Player) => string;
  onNewGame: () => void;
  onDismiss: () => void;
};

const VIA_TEXT: Record<
  Extract<FinishedStatus, { kind: "tongits" }>["via"],
  string
> = {
  bahay: "Emptied their hand with a Bahay",
  sapaw: "Emptied their hand with a Sapaw",
  chow: "Emptied their hand on a Chow",
  discard: "Emptied their hand on the final discard",
  hidden: "No deadwood left — every hand card is hidden Bahay",
};

function DeadwoodColumn({
  name,
  deadwood,
  winner,
}: {
  name: string;
  deadwood: Deadwood;
  winner: boolean;
}) {
  return (
    <div
      className={[
        "border-2 p-2 text-left",
        winner ? "border-accent bg-accent/5" : "border-ink/20",
      ].join(" ")}
    >
      <div className="flex items-baseline justify-between gap-1">
        <span
          className="truncate font-mono text-[9px] font-bold uppercase tracking-[0.12em]"
          title={name}
        >
          {name}
        </span>
        <span className="font-mono text-lg font-bold leading-none tabular-nums">
          {deadwood.total}
        </span>
      </div>
      <p className="mt-0.5 font-mono text-[8px] uppercase tracking-[0.12em] text-ink/45">
        deadwood pts
      </p>
      <div className="mt-2 flex flex-wrap gap-1">
        {deadwood.cards.length === 0 ? (
          <span className="font-mono text-[8px] uppercase tracking-[0.1em] text-ink/40">
            No cards
          </span>
        ) : (
          deadwood.cards.map((card) => (
            <span key={card.id} className="text-center">
              <PlayingCard card={card} size="xs" />
              <span className="mt-0.5 block font-mono text-[8px] tabular-nums text-ink/45">
                {card.rank}
              </span>
            </span>
          ))
        )}
      </div>
    </div>
  );
}

export default function TongItsResultModal({
  status,
  game,
  scores,
  labelFor,
  onNewGame,
  onDismiss,
}: TongItsResultModalProps) {
  const tongits = status.kind === "tongits";
  const winner = status.winner;
  const winnerMelds = game.melds.filter((meld) => meld.owner === winner);
  const loser: Player = winner === "P1" ? "P2" : "P1";

  return (
    <div
      className="modal-overlay-in fixed inset-0 z-50 flex items-center justify-center bg-ink/60 px-5 py-8 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tongits-result-title"
    >
      <div className="modal-card-in max-h-full w-full max-w-[360px] overflow-y-auto border-2 border-ink bg-paper shadow-[8px_8px_0_0_#101214]">
        <div className="flex items-center justify-between border-b-2 border-ink px-3 py-2">
          <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-ink/60">
            2-Player Tong-its · Complete
          </p>
          {tongits ? (
            <Crown className="h-3.5 w-3.5 text-accent" aria-hidden />
          ) : (
            <Layers className="h-3.5 w-3.5 text-accent" aria-hidden />
          )}
        </div>

        <div className="flex flex-col items-center px-5 pb-5 pt-6 text-center">
          <div
            className={[
              "flex h-20 w-20 items-center justify-center border-2",
              tongits
                ? "border-accent bg-accent text-white shadow-[4px_4px_0_0_#101214]"
                : "border-ink bg-ink text-paper shadow-[4px_4px_0_0_#0f9d6e]",
            ].join(" ")}
          >
            {tongits ? (
              <Crown className="h-10 w-10" strokeWidth={2.2} aria-hidden />
            ) : (
              <Layers className="h-9 w-9" strokeWidth={2.2} aria-hidden />
            )}
          </div>

          <p className="mt-5 font-mono text-[9px] uppercase tracking-[0.3em] text-ink/50">
            {tongits ? "Winner" : "Stockpile empty"}
          </p>
          <h2
            id="tongits-result-title"
            className={[
              "mt-1 font-black leading-none tracking-[-0.05em]",
              tongits ? "text-4xl" : "text-3xl",
            ].join(" ")}
          >
            {tongits ? "TONG-ITS!" : `${labelFor(winner)} wins`}
          </h2>
          <p className="mt-2 font-mono text-[10px] uppercase leading-relaxed tracking-[0.12em] text-ink/55">
            {tongits
              ? `${labelFor(winner)} · ${VIA_TEXT[status.via]}`
              : status.tie
                ? `Level on ${status.deadwood.P1.total} — last card drawn decides`
                : "Lowest deadwood takes the round"}
          </p>

          {tongits ? (
            <div className="mt-4 w-full border-y border-ink/15 py-3 text-left">
              <p className="font-mono text-[8px] uppercase tracking-[0.2em] text-ink/45">
                Winning hand summary
              </p>
              {winnerMelds.length === 0 ? (
                <p className="mt-1.5 text-xs leading-relaxed text-ink/60">
                  No exposed Bahay — the last card went out on a discard.
                </p>
              ) : (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {winnerMelds.map((meld) => (
                    <MeldGroup key={meld.id} meld={meld} tone="paper" />
                  ))}
                </div>
              )}
              <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.1em] text-ink/45">
                {labelFor(loser)} left holding {game.hands[loser].length}{" "}
                {game.hands[loser].length === 1 ? "card" : "cards"}
              </p>
            </div>
          ) : (
            <div className="mt-4 grid w-full grid-cols-2 gap-2">
              <DeadwoodColumn
                name={labelFor("P1")}
                deadwood={status.deadwood.P1}
                winner={winner === "P1"}
              />
              <DeadwoodColumn
                name={labelFor("P2")}
                deadwood={status.deadwood.P2}
                winner={winner === "P2"}
              />
            </div>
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
            <span className="shrink-0">{scores.rounds} rounds</span>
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
            Review table
          </button>
        </div>
      </div>
    </div>
  );
}
