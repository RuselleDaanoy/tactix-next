"use client";

import { Circle, Crown, X } from "lucide-react";

export type GameId = "tic-tac-toe" | "dama";

const GAMES: ReadonlyArray<{
  id: GameId;
  label: string;
  detail: string;
}> = [
  { id: "tic-tac-toe", label: "Tic-Tac-Toe", detail: "3 × 3 · quick duel" },
  { id: "dama", label: "Dama", detail: "8 × 8 · capture chess" },
];

type GameSwitcherProps = {
  game: GameId;
  onChange: (game: GameId) => void;
};

export default function GameSwitcher({ game, onChange }: GameSwitcherProps) {
  return (
    <nav
      aria-label="Choose a game"
      className="mt-5 grid grid-cols-2 border-2 border-ink"
    >
      {GAMES.map((item, index) => {
        const active = item.id === game;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            aria-current={active ? "page" : undefined}
            className={[
              "flex items-center gap-2.5 px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-accent",
              index === 0 ? "border-r-2 border-ink" : "",
              active ? "bg-ink text-paper" : "bg-paper text-ink hover:bg-ink/5",
            ].join(" ")}
          >
            <span
              aria-hidden
              className={[
                "flex h-7 w-7 shrink-0 items-center justify-center border-2",
                active ? "border-accent text-accent" : "border-ink/30 text-ink",
              ].join(" ")}
            >
              {item.id === "tic-tac-toe" ? (
                <span className="flex items-center">
                  <X className="h-3.5 w-3.5" strokeWidth={2.6} />
                  <Circle className="h-3 w-3" strokeWidth={2.6} />
                </span>
              ) : (
                <Crown className="h-3.5 w-3.5" strokeWidth={2.4} />
              )}
            </span>
            <span className="min-w-0">
              <span className="block font-mono text-[10px] font-bold uppercase tracking-[0.14em]">
                {item.label}
              </span>
              <span
                className={[
                  "mt-0.5 block truncate font-mono text-[9px] uppercase tracking-[0.1em]",
                  active ? "text-paper/55" : "text-ink/45",
                ].join(" ")}
              >
                {item.detail}
              </span>
            </span>
          </button>
        );
      })}
    </nav>
  );
}
