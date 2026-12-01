"use client";

import { useState } from "react";
import DamaArena from "@/components/games/dama/DamaArena";
import GameSwitcher, { type GameId } from "@/components/games/GameSwitcher";
import TicTacToeArena from "@/components/games/tic-tac-toe/TicTacToeArena";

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
};

export default function Home() {
  const [game, setGame] = useState<GameId>("tic-tac-toe");
  const copy = GAME_COPY[game];

  return (
    <main className="flex flex-1 flex-col items-center px-5 py-8 sm:py-12">
      <div
        className={[
          "w-full max-w-[360px]",
          game === "dama" ? "lg:max-w-[890px]" : "lg:max-w-[680px]",
        ].join(" ")}
      >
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
              02
            </p>
          </div>
        </header>

        <GameSwitcher game={game} onChange={setGame} />

        <div className="mt-6">
          {game === "tic-tac-toe" ? <TicTacToeArena /> : <DamaArena />}
        </div>

        <footer className="mt-8 flex items-center justify-between gap-4 border-t-2 border-ink pt-3 font-mono text-[9px] uppercase tracking-[0.2em] text-ink/45">
          <span>{copy.footerLeft}</span>
          <span className="text-right">{copy.footerRight}</span>
        </footer>
      </div>
    </main>
  );
}
