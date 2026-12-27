"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import PlayingCard from "@/components/games/tongits/PlayingCard";
import type { Card, Rank, Suit } from "@/utils/games/tong-its/deck";

type TongItsRulesModalProps = {
  onClose: () => void;
};

const card = (rank: Rank, suit: Suit): Card => ({
  id: `rules-${rank}${suit}`,
  rank,
  suit,
});

function ExampleRow({
  label,
  cards,
  highlightIndex,
  note,
}: {
  label: string;
  cards: Card[];
  highlightIndex?: number;
  note?: string;
}) {
  return (
    <div className="mt-2">
      <p className="font-mono text-[8px] uppercase tracking-[0.16em] text-ink/45">
        {label}
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-1">
        {cards.map((entry, index) => (
          <PlayingCard
            key={`${label}-${entry.id}-${index}`}
            card={{ ...entry, id: `${label}-${entry.id}` }}
            size="xs"
            selected={highlightIndex === index}
          />
        ))}
        {note && (
          <span className="font-mono text-[8px] uppercase tracking-[0.1em] text-ink/45">
            {note}
          </span>
        )}
      </div>
    </div>
  );
}

const POINTS = [
  { label: "Ace", value: "1 point" },
  { label: "2 – 10", value: "face value" },
  { label: "Jack", value: "11 points" },
  { label: "Queen", value: "12 points" },
  { label: "King", value: "13 points" },
];

export default function TongItsRulesModal({
  onClose,
}: TongItsRulesModalProps) {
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
      aria-labelledby="tongits-rules-title"
      onClick={onClose}
    >
      <div
        className="modal-card-in max-h-full w-full max-w-[470px] overflow-y-auto border-2 border-ink bg-paper shadow-[8px_8px_0_0_#101214]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b-2 border-ink bg-paper px-4 py-2.5">
          <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-ink/60">
            2-Player Tong-its · Rules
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
            id="tongits-rules-title"
            className="text-3xl font-black leading-none tracking-[-0.05em]"
          >
            Bahay, chow, sapaw.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink/70">
            Two players, twelve cards each and a 28-card stockpile. Lay down
            melds, steal the discard and empty your hand first.
          </p>

          <div className="mt-5 space-y-4">
            <section className="flex gap-3">
              <span className="mt-px flex h-5 w-5 shrink-0 items-center justify-center border border-ink font-mono text-[9px] font-bold tabular-nums">
                01
              </span>
              <div className="min-w-0">
                <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]">
                  Bahay — the exposed meld
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink/65">
                  Three or four cards of the same rank in different suits, or
                  three-plus consecutive cards of one suit. The ace is strictly
                  low: A-2-3 is legal, Q-K-A is not.
                </p>
                <ExampleRow
                  label="Paired set"
                  cards={[card(8, "S"), card(8, "H"), card(8, "D")]}
                />
                <ExampleRow
                  label="Straight flush"
                  cards={[card(5, "C"), card(6, "C"), card(7, "C")]}
                />
                <ExampleRow
                  label="Ace-low run"
                  cards={[card(1, "S"), card(2, "S"), card(3, "S")]}
                  note="valid"
                />
              </div>
            </section>

            <section className="flex gap-3">
              <span className="mt-px flex h-5 w-5 shrink-0 items-center justify-center border border-ink font-mono text-[9px] font-bold tabular-nums">
                02
              </span>
              <div className="min-w-0">
                <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]">
                  Chow! — take the top discard
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink/65">
                  Instead of drawing, claim the face-up discard if it completes
                  a new Bahay with two hand cards, or overlaps an opponent&rsquo;s
                  exposed Bahay. The highlighted card is the discard.
                </p>
                <ExampleRow
                  label="New Bahay"
                  cards={[
                    card(7, "C"),
                    card(7, "S"),
                    card(7, "H"),
                  ]}
                  highlightIndex={0}
                />
                <ExampleRow
                  label="Overlap a run"
                  cards={[
                    card(8, "H"),
                    card(5, "H"),
                    card(6, "H"),
                    card(7, "H"),
                  ]}
                  highlightIndex={0}
                />
              </div>
            </section>

            <section className="flex gap-3">
              <span className="mt-px flex h-5 w-5 shrink-0 items-center justify-center border border-ink font-mono text-[9px] font-bold tabular-nums">
                03
              </span>
              <div className="min-w-0">
                <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]">
                  Sapaw — lay off cards
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink/65">
                  During the meld phase, extend any exposed Bahay — yours or the
                  opponent&rsquo;s. Runs accept cards at either end; paired sets
                  stop at four cards.
                </p>
                <ExampleRow
                  label="Both ends of a run"
                  cards={[
                    card(4, "H"),
                    card(5, "H"),
                    card(6, "H"),
                    card(7, "H"),
                    card(8, "H"),
                  ]}
                />
              </div>
            </section>

            <section className="flex gap-3">
              <span className="mt-px flex h-5 w-5 shrink-0 items-center justify-center border border-ink font-mono text-[9px] font-bold tabular-nums">
                04
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]">
                  Deadwood points
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink/65">
                  Cards left in hand when the stockpile empties are counted.
                  Lowest total wins; a stockpile tie goes to whoever drew the final
                  card.
                </p>
                <dl className="mt-2 divide-y divide-ink/10 border-y border-ink/10">
                  {POINTS.map((entry) => (
                    <div
                      key={entry.label}
                      className="flex items-center justify-between py-1"
                    >
                      <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink/70">
                        {entry.label}
                      </dt>
                      <dd className="font-mono text-[10px] font-bold uppercase tracking-[0.12em]">
                        {entry.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>

            <section className="flex gap-3">
              <span className="mt-px flex h-5 w-5 shrink-0 items-center justify-center border border-ink font-mono text-[9px] font-bold tabular-nums">
                05
              </span>
              <div className="min-w-0">
                <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]">
                  TONG-ITS! — empty your hand
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink/65">
                  The instant your last card leaves your hand — through Bahay,
                  Sapaw, or the final discard — you call Tong-its and take the
                  round.
                </p>
              </div>
            </section>

            <section className="flex gap-3">
              <span className="mt-px flex h-5 w-5 shrink-0 items-center justify-center border border-ink font-mono text-[9px] font-bold tabular-nums">
                06
              </span>
              <div className="min-w-0">
                <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]">
                  Every turn, in order
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink/65">
                  Draw one card or Chow! the discard. Then lay any Bahay, Sapaw
                  onto a meld, and finish by discarding exactly one card. Player
                  1 opens with a mandatory draw.
                </p>
              </div>
            </section>

            <section className="flex gap-3">
              <span className="mt-px flex h-5 w-5 shrink-0 items-center justify-center border border-ink font-mono text-[9px] font-bold tabular-nums">
                07
              </span>
              <div className="min-w-0">
                <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]">
                  Fight — call a draw
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink/65">
                  At the start of your turn, before drawing, a player with an
                  exposed Bahay may call Fight. If an opponent sapaws that
                  Bahay, you cannot fight on your next turn only; the next
                  rotation clears it. Both hands&rsquo; deadwood are compared;
                  lowest total wins. Hand cards that form a hidden Bahay do not
                  count as deadwood. If the totals are the same, the player who
                  did not call Fight wins.
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
