"use client";

import {
  isRedSuit,
  rankLabel,
  SUIT_SYMBOL,
  type Card,
} from "@/utils/games/tong-its/deck";

export type CardSize = "xs" | "sm" | "md" | "lg";

const SIZE_CLASS: Record<CardSize, string> = {
  xs: "w-7 h-10 text-[8px]",
  sm: "w-9 h-[3.15rem] text-[9px]",
  md: "w-8 h-12 text-[9px] sm:w-12 sm:h-[4.4rem] sm:text-[11px]",
  lg: "w-11 h-16 text-[11px] sm:w-14 sm:h-20 sm:text-sm",
};

const CENTER_CLASS: Record<CardSize, string> = {
  xs: "text-sm",
  sm: "text-lg",
  md: "text-lg sm:text-2xl",
  lg: "text-2xl sm:text-3xl",
};

type PlayingCardProps = {
  card?: Card;
  faceDown?: boolean;
  size?: CardSize;
  selected?: boolean;
  className?: string;
};

/**
 * One physical card. The parent owns interaction (a hand button, a meld
 * target), so this stays a purely visual piece.
 */
export default function PlayingCard({
  card,
  faceDown = false,
  size = "md",
  selected = false,
  className = "",
}: PlayingCardProps) {
  if (faceDown || !card) {
    return (
      <div
        aria-hidden
        draggable={false}
        className={[
          "relative shrink-0 overflow-hidden border-2 border-paper/35 bg-[#16211c] select-none",
          SIZE_CLASS[size],
          className,
        ].join(" ")}
        style={{
          WebkitUserSelect: "none",
          userSelect: "none",
          WebkitTouchCallout: "none",
          touchAction: "manipulation",
          backgroundImage:
            "repeating-linear-gradient(135deg, rgba(15,157,110,0.32) 0 2px, transparent 2px 7px)",
        }}
      >
        <span className="absolute inset-[3px] border border-accent/35" />
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="h-2 w-2 rotate-45 border border-accent/70 bg-accent/40" />
        </span>
      </div>
    );
  }

  const red = isRedSuit(card.suit);
  const colour = red ? "text-[#b23a2d]" : "text-ink";
  const label = rankLabel(card.rank);
  const symbol = SUIT_SYMBOL[card.suit];

  return (
    <div
      aria-hidden
      draggable={false}
      className={[
        "relative shrink-0 overflow-hidden border-2 bg-paper font-mono leading-none shadow-[2px_2px_0_0_rgba(16,18,20,0.28)] select-none",
        selected ? "border-accent" : "border-ink",
        colour,
        SIZE_CLASS[size],
        className,
      ].join(" ")}
      style={{
        WebkitUserSelect: "none",
        userSelect: "none",
        WebkitTouchCallout: "none",
        touchAction: "manipulation",
      }}
    >
      <div className="flex h-full flex-col justify-between p-[3px]">
        <span className="flex items-center gap-0.5 font-bold">
          <span>{label}</span>
          <span className="text-[0.85em]">{symbol}</span>
        </span>
        <span
          className={[
            "self-center leading-none",
            CENTER_CLASS[size],
            red ? "opacity-80" : "opacity-70",
          ].join(" ")}
        >
          {symbol}
        </span>
        <span className="flex rotate-180 items-center gap-0.5 self-end font-bold">
          <span>{label}</span>
          <span className="text-[0.85em]">{symbol}</span>
        </span>
      </div>
    </div>
  );
}
