"use client";

import { Crown } from "lucide-react";
import type { Player } from "@/utils/games/tong-its/deck";
import type { TongItsScores } from "@/utils/games/tong-its/engine";

type TongItsScoreboardProps = {
  scores: TongItsScores;
  turn: Player;
  playing: boolean;
  winner: Player | null;
  nameFor: (player: Player) => string;
};

function PlayerScore({
  player,
  name,
  wins,
  active,
  won,
}: {
  player: Player;
  name: string;
  wins: number;
  active: boolean;
  won: boolean;
}) {
  return (
    <div
      className={[
        "px-3 py-2.5 transition-colors duration-200",
        active ? "bg-ink text-paper" : "bg-paper text-ink",
      ].join(" ")}
    >
      <div className="flex items-center justify-between gap-1 font-mono text-[10px] uppercase tracking-[0.14em]">
        <span className="flex min-w-0 items-center gap-1.5">
          <span
            aria-hidden
            className={[
              "inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border-2 border-ink",
              player === "P1" ? "bg-paper" : "bg-accent",
            ].join(" ")}
          />
          <span className="truncate">{name}</span>
        </span>
        {wins > 0 && (
          <span
            className={[
              "flex shrink-0 items-center gap-0.5 px-1 py-px text-[8px] font-bold tabular-nums",
              won ? "bg-accent text-white" : "border border-current opacity-70",
            ].join(" ")}
            aria-label={`${wins} ${wins === 1 ? "win" : "wins"} this session`}
          >
            <Crown className="h-2.5 w-2.5" aria-hidden />
            {wins}
          </span>
        )}
      </div>
      <div className="mt-1 flex items-end justify-between gap-1">
        <p className="flex items-baseline gap-1">
          <span className="font-mono text-2xl font-bold leading-none tabular-nums">
            {wins}
          </span>
          <span className="font-mono text-[9px] uppercase tracking-[0.16em] opacity-60">
            wins
          </span>
        </p>
        <span className="shrink-0 font-mono text-[8px] uppercase tracking-[0.1em] opacity-55">
          session
        </span>
      </div>
    </div>
  );
}

/** The session tally shared by every round in the tab. */
export default function TongItsScoreboard({
  scores,
  turn,
  playing,
  winner,
  nameFor,
}: TongItsScoreboardProps) {
  return (
    <div className="grid grid-cols-[1fr_76px_1fr] border-x-2 border-t-2 border-ink">
      <PlayerScore
        player="P1"
        name={nameFor("P1")}
        wins={scores.P1}
        active={playing && turn === "P1"}
        won={winner === "P1"}
      />

      <div
        className={[
          "flex flex-col items-center justify-center border-x-2 border-ink px-2 py-2.5 text-center",
          !playing ? "bg-ink text-paper" : "bg-paper text-ink",
        ].join(" ")}
      >
        <span className="font-mono text-[8px] uppercase tracking-[0.18em] opacity-60">
          Session
        </span>
        <span className="mt-0.5 font-mono text-2xl font-bold leading-none tabular-nums">
          {scores.rounds}
        </span>
        <span className="mt-0.5 font-mono text-[8px] uppercase tracking-[0.14em] opacity-55">
          rounds
        </span>
      </div>

      <PlayerScore
        player="P2"
        name={nameFor("P2")}
        wins={scores.P2}
        active={playing && turn === "P2"}
        won={winner === "P2"}
      />
    </div>
  );
}
