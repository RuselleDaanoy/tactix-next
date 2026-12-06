"use client";

import PlayingCard from "@/components/games/tongits/PlayingCard";
import type { ExposedMeld } from "@/utils/games/tong-its/meldValidator";

type MeldGroupProps = {
  meld: ExposedMeld;
  /** Table melds sit on dark felt; result cards sit on paper. */
  tone?: "table" | "paper";
  interactive?: boolean;
  selected?: boolean;
  highlight?: boolean;
  onSelect?: () => void;
};

/**
 * One exposed Bahay, grouped as a unit so overlapping or extending targets are
 * obvious. The whole group is the click target, not an individual card.
 */
export default function MeldGroup({
  meld,
  tone = "table",
  interactive = false,
  selected = false,
  highlight = false,
  onSelect,
}: MeldGroupProps) {
  const table = tone === "table";
  const clickable = interactive && Boolean(onSelect);

  const className = [
    "border px-1.5 py-1 text-left transition-colors select-none",
    table ? "border-paper/20" : "border-ink/15",
    selected
      ? "border-accent bg-accent/20"
      : highlight
        ? "border-accent/70 bg-accent/10"
        : "",
    clickable
      ? "cursor-pointer hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      : "",
  ].join(" ");

  const content = (
    <>
      <span
        className={[
          "block font-mono text-[8px] font-bold uppercase tracking-[0.14em]",
          table ? "text-paper/55" : "text-ink/50",
        ].join(" ")}
      >
        {meld.kind === "set" ? "Paired" : "Run"} · {meld.cards.length}
      </span>
      <span className="mt-1 flex">
        {meld.cards.map((card, index) => (
          <span
            key={card.id}
            className={index === 0 ? "" : "-ml-2.5"}
            style={{ zIndex: index }}
          >
            <PlayingCard card={card} size="xs" />
          </span>
        ))}
      </span>
    </>
  );

  if (clickable) {
    return (
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        aria-label={`${meld.kind === "set" ? "Paired set" : "Run"} of ${
          meld.cards.length
        } cards`}
        className={className}
      >
        {content}
      </button>
    );
  }

  return <div className={className}>{content}</div>;
}
