"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import GameSwitcher, { type GameId } from "@/components/games/GameSwitcher";
import TicTacToeArena from "@/components/games/tic-tac-toe/TicTacToeArena";

const DamaArena = dynamic(() => import("@/components/games/dama/DamaArena"));
const TongItsArena = dynamic(() => import("@/components/games/tongits/TongItsArena"));

const GAME_COPY: Record<
  GameId,
  { kicker: string; footerLeft: string; footerRight: string }
> = {
  "tic-tac-toe": {
    kicker: "Tic · Tac · Toe Arena",
    footerLeft: "Three in a row wins",
    footerRight: "Two players · One board",
  },
  dama: {
    kicker: "Filipino Dama · 8×8",
    footerLeft: "Longest capture is law",
    footerRight: "Local · vs AI · Online",
  },
  tongits: {
    kicker: "2-Player Tong-its · 52",
    footerLeft: "Bahay · Chow · Sapaw",
    footerRight: "Bot · Pass & Play",
  },
};

export default function Home() {
  const [game, setGame] = useState<GameId>("tic-tac-toe");
  // Tabs mount on first visit and then stay mounted but hidden, so a live
  // match survives every switch instead of resetting with the component.
  const [mountedGames, setMountedGames] = useState<GameId[]>([
    "tic-tac-toe",
  ]);

  const copy = GAME_COPY[game];
  const widthClass =
    game === "dama"
      ? "lg:max-w-[890px]"
      : game === "tongits"
        ? "lg:max-w-[1000px]"
        : "lg:max-w-[680px]";

  const handleGameChange = (next: GameId) => {
    setMountedGames((current) =>
      current.includes(next) ? current : [...current, next],
    );
    setGame(next);
  };

  return (
    <main className="flex flex-1 flex-col items-center px-5 py-8 sm:py-12">
      <div className={["w-full max-w-[360px]", widthClass].join(" ")}>
        <header className="flex items-end justify-between border-b-2 border-ink pb-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.32em] text-ink/60">
              {copy.kicker}
            </p>
            <h1 className="mt-1 text-[2.6rem] font-black leading-none tracking-[-0.06em]">
              TACTIX<span className="text-accent">.</span>
            </h1>
          </div>
          <div className="text-right">
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-ink/60">
              Games
            </p>
            <p className="font-mono text-xl font-bold leading-none tabular-nums">
              03
            </p>
          </div>
        </header>

        <GameSwitcher game={game} onChange={handleGameChange} />

        {mountedGames.includes("tic-tac-toe") && (
          <div className={game === "tic-tac-toe" ? "mt-6" : "hidden"}>
            <TicTacToeArena />
          </div>
        )}

        {mountedGames.includes("dama") && (
          <div className={game === "dama" ? "mt-6" : "hidden"}>
            <DamaArena />
          </div>
        )}

        {mountedGames.includes("tongits") && (
          <div className={game === "tongits" ? "mt-6" : "hidden"}>
            <TongItsArena />
          </div>
        )}

        <footer className="mt-8 flex items-center justify-between gap-4 border-t-2 border-ink pt-3 font-mono text-[9px] uppercase tracking-[0.2em] text-ink/45">
          <span>{copy.footerLeft}</span>
          <span className="text-right">{copy.footerRight}</span>
        </footer>
      </div>
    </main>
  );
}
