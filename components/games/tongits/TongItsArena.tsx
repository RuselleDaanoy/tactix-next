"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Bot,
  Home,
  Layers,
  RotateCcw,
  ScrollText,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import MeldGroup from "@/components/games/tongits/MeldGroup";
import PlayingCard from "@/components/games/tongits/PlayingCard";
import TongItsPrivacyCurtain from "@/components/games/tongits/TongItsPrivacyCurtain";
import TongItsResultModal from "@/components/games/tongits/TongItsResultModal";
import TongItsRulesModal from "@/components/games/tongits/TongItsRulesModal";
import TongItsScoreboard from "@/components/games/tongits/TongItsScoreboard";
import {
  chooseAiAction,
  type AiAction,
} from "@/utils/games/tong-its/aiPlayer";
import {
  cardLabel,
  opponent,
  sortByRank,
  sortBySuit,
  type Player,
} from "@/utils/games/tong-its/deck";
import {
  chow,
  chowOverlapTargets,
  createGame,
  discardCard,
  drawFromStock,
  EMPTY_SCORES,
  layBahay,
  laySapaw,
  sapawTargets,
  topDiscard,
  type TongItsGame,
} from "@/utils/games/tong-its/engine";
import {
  classifyMeld,
  type ExposedMeld,
} from "@/utils/games/tong-its/meldValidator";

type Mode = "ai" | "local";
type SortMode = "suit" | "rank";
type CalloutKind = "bahay" | "chow" | "tongits";

type Callout = {
  key: number;
  kind: CalloutKind;
  subtitle: string;
};

const MODES = [
  { id: "ai" as const, label: "vs Bot", icon: Bot },
  { id: "local" as const, label: "Pass & Play", icon: Users },
];

const CALLOUT_TEXT: Record<CalloutKind, string> = {
  bahay: "BAHAY!",
  chow: "CHOW!",
  tongits: "TONG-ITS!",
};

const CONFETTI_COLORS = ["#0f9d6e", "#101214", "#f4f2ec", "#7ce3bd"];

function runAiAction(game: TongItsGame, action: AiAction): TongItsGame {
  switch (action.type) {
    case "draw":
      return drawFromStock(game);
    case "chow":
      return chow(game, action.cardIds, action.targetMeldId);
    case "bahay":
      return layBahay(game, action.cardIds);
    case "sapaw":
      return laySapaw(game, action.cardIds, action.targetMeldId);
    case "discard":
      return discardCard(game, action.cardId);
  }
}

function ActionButton({
  label,
  sublabel,
  icon,
  enabled,
  onClick,
}: {
  label: string;
  sublabel?: string;
  icon: ReactNode;
  enabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!enabled}
      aria-label={sublabel ? `${label} / ${sublabel}` : label}
      className={[
        "flex h-[52px] flex-col items-center justify-center gap-0.5 border-2 px-0.5 font-mono text-[8px] font-bold uppercase leading-none tracking-[0.06em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-px sm:text-[9px]",
        enabled
          ? "border-accent bg-accent text-white hover:border-ink hover:bg-ink"
          : "cursor-not-allowed border-ink/15 bg-paper/30 text-ink/30",
      ].join(" ")}
    >
      {icon}
      <span>{label}</span>
      {sublabel && (
        <span className="text-[7px] font-normal opacity-70">{sublabel}</span>
      )}
    </button>
  );
}

export default function TongItsArena() {
  const [mode, setMode] = useState<Mode>("ai");
  const [game, setGame] = useState<TongItsGame>(createGame);
  const [selected, setSelected] = useState<string[]>([]);
  const [targetMeld, setTargetMeld] = useState<string | null>(null);
  const [sortMode, setSortMode] = useState<SortMode>("suit");
  const [showRules, setShowRules] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [curtain, setCurtain] = useState(false);
  const [dismissedCallout, setDismissedCallout] = useState(0);

  const playing = game.status.kind === "playing";
  const isDrawPhase = playing && game.phase === "draw";
  const isActPhase = playing && game.phase === "act";
  const botThinking = mode === "ai" && playing && game.turn === "P2";
  const interactive =
    playing &&
    !curtain &&
    (mode === "local" || game.turn === "P1");

  const viewPlayer: Player = mode === "ai" ? "P1" : game.turn;
  const viewOpponent = opponent(viewPlayer);
  const hand = game.hands[viewPlayer];
  const opponentHand = game.hands[viewOpponent];

  const labelFor = useCallback(
    (player: Player) => {
      if (mode === "ai") return player === "P1" ? "You" : "Tong-its Bot";
      return player === "P1" ? "Player 1" : "Player 2";
    },
    [mode],
  );

  const top = topDiscard(game);
  const selectedCards = useMemo(
    () => hand.filter((card) => selected.includes(card.id)),
    [hand, selected],
  );
  const displayHand = useMemo(
    () => (sortMode === "suit" ? sortBySuit(hand) : sortByRank(hand)),
    [hand, sortMode],
  );

  const meldKind =
    selectedCards.length >= 3 ? classifyMeld(selectedCards) : null;
  const chowKind =
    top && selectedCards.length >= 2
      ? classifyMeld([top, ...selectedCards])
      : null;

  const overlapTargets = useMemo(
    () => (isDrawPhase ? chowOverlapTargets(game) : []),
    [game, isDrawPhase],
  );
  const validSapawTargets = useMemo(
    () =>
      isActPhase && interactive ? sapawTargets(game, selectedCards) : [],
    [game, interactive, isActPhase, selectedCards],
  );
  const activeSapawTarget =
    validSapawTargets.find((meld) => meld.id === targetMeld) ??
    validSapawTargets[0] ??
    null;

  const canDraw = interactive && isDrawPhase && game.stock.length > 0;
  const canChow =
    interactive &&
    isDrawPhase &&
    Boolean(top) &&
    (Boolean(chowKind) ||
      (selectedCards.length === 0 && overlapTargets.length > 0));
  const canBahay =
    interactive &&
    isActPhase &&
    selectedCards.length >= 3 &&
    Boolean(meldKind);
  const canSapaw =
    interactive && isActPhase && validSapawTargets.length > 0;
  const canDiscard =
    interactive && isActPhase && selectedCards.length === 1;

  const resetInteraction = useCallback(() => {
    setSelected([]);
    setTargetMeld(null);
  }, []);

  const newRound = useCallback(
    (scores = game.scores) => {
      setGame(createGame(scores));
      resetInteraction();
      setShowResult(false);
      setDismissedCallout(0);
      setCurtain(false);
    },
    [game.scores, resetInteraction],
  );

  const changeMode = useCallback(
    (next: Mode) => {
      if (next === mode) return;
      setMode(next);
      setGame(createGame(game.scores));
      resetInteraction();
      setShowResult(false);
      setDismissedCallout(0);
      setCurtain(false);
    },
    [game.scores, mode, resetInteraction],
  );

  const toggleCard = useCallback(
    (cardId: string) => {
      if (!interactive) return;
      setSelected((current) =>
        current.includes(cardId)
          ? current.filter((id) => id !== cardId)
          : [...current, cardId],
      );
    },
    [interactive],
  );

  const handleDraw = useCallback(() => {
    if (!canDraw) return;
    const next = drawFromStock(game);
    if (next === game) return;
    setGame(next);
    resetInteraction();
  }, [canDraw, game, resetInteraction]);

  const handleChow = useCallback(() => {
    if (!canChow) return;

    const next = chowKind
      ? chow(game, selected)
      : chow(
          game,
          [],
          targetMeld &&
            overlapTargets.some((meld) => meld.id === targetMeld)
            ? targetMeld
            : overlapTargets[0]?.id,
        );
    if (next === game) return;
    setGame(next);
    resetInteraction();
  }, [
    canChow,
    chowKind,
    game,
    overlapTargets,
    resetInteraction,
    selected,
    targetMeld,
  ]);

  const handleBahay = useCallback(() => {
    if (!canBahay) return;
    const next = layBahay(game, selected);
    if (next === game) return;
    setGame(next);
    resetInteraction();
  }, [canBahay, game, resetInteraction, selected]);

  const handleSapaw = useCallback(() => {
    if (!canSapaw || !activeSapawTarget) return;
    const next = laySapaw(game, selected, activeSapawTarget.id);
    if (next === game) return;
    setGame(next);
    resetInteraction();
  }, [activeSapawTarget, canSapaw, game, resetInteraction, selected]);

  const handleDiscard = useCallback(() => {
    if (!canDiscard || selected.length !== 1) return;
    const next = discardCard(game, selected[0]);
    if (next === game) return;

    setGame(next);
    resetInteraction();
    if (
      mode === "local" &&
      next.status.kind === "playing" &&
      next.turn !== game.turn
    ) {
      setCurtain(true);
    }
  }, [
    canDiscard,
    game,
    mode,
    resetInteraction,
    selected,
  ]);

  const handleMeldClick = useCallback(
    (meld: ExposedMeld) => {
      if (!interactive) return;
      if (isDrawPhase) {
        if (overlapTargets.some((entry) => entry.id === meld.id)) {
          setTargetMeld(meld.id);
        }
        return;
      }
      if (validSapawTargets.some((entry) => entry.id === meld.id)) {
        setTargetMeld(meld.id);
      }
    },
    [
      interactive,
      isDrawPhase,
      overlapTargets,
      validSapawTargets,
    ],
  );

  // Bot: choose one legal action, pause like a thinking player, then apply it.
  useEffect(() => {
    if (mode !== "ai" || game.status.kind !== "playing") return;
    if (game.turn !== "P2") return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      const action = chooseAiAction(game);
      if (cancelled || !action) return;
      setGame(runAiAction(game, action));
    }, 720 + Math.random() * 480);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [game, mode]);

  // Arcade callouts are derived from the last action, so no effect has to
  // synchronously flip state. A timer only marks the banner as dismissed.
  const callout = useMemo<Callout | null>(() => {
    const event = game.lastEvent;
    if (!event) return null;

    if (game.status.kind === "tongits") {
      if (event.seq <= dismissedCallout) return null;
      return {
        key: event.seq + 1_000_000,
        kind: "tongits",
        subtitle: `${labelFor(game.status.winner)} empties their hand`,
      };
    }

    if (game.status.kind !== "playing") return null;
    if (event.kind !== "bahay" && event.kind !== "chow") return null;
    if (event.seq <= dismissedCallout) return null;

    return {
      key: event.seq,
      kind: event.kind,
      subtitle:
        event.kind === "bahay"
          ? `${labelFor(event.by)} lays a Bahay`
          : `${labelFor(event.by)} chows the discard`,
    };
  }, [dismissedCallout, game.lastEvent, game.status, labelFor]);

  useEffect(() => {
    if (!callout) return;
    const key = callout.key;
    const timer = window.setTimeout(() => setDismissedCallout(key), 1500);
    return () => window.clearTimeout(timer);
  }, [callout]);

  // Let the TONG-ITS! banner land before the result card takes over.
  useEffect(() => {
    if (game.status.kind === "playing") return;
    const delay = game.status.kind === "tongits" ? 1200 : 750;
    const timer = window.setTimeout(() => setShowResult(true), delay);
    return () => window.clearTimeout(timer);
  }, [game.status]);

  useEffect(() => {
    if (game.status.kind !== "tongits") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    void import("canvas-confetti").then(({ default: confetti }) => {
      if (cancelled) return;
      confetti({
        particleCount: 130,
        spread: 85,
        startVelocity: 44,
        scalar: 0.9,
        origin: { y: 0.65 },
        colors: CONFETTI_COLORS,
      });
      window.setTimeout(() => {
        if (cancelled) return;
        confetti({
          particleCount: 70,
          angle: 60,
          spread: 60,
          origin: { x: 0, y: 0.75 },
          colors: CONFETTI_COLORS,
        });
        confetti({
          particleCount: 70,
          angle: 120,
          spread: 60,
          origin: { x: 1, y: 0.75 },
          colors: CONFETTI_COLORS,
        });
      }, 160);
    });

    return () => {
      cancelled = true;
    };
  }, [game.status]);

  const roundWinner =
    game.status.kind === "playing" ? null : game.status.winner;
  const round = Math.max(
    1,
    game.scores.rounds + (playing ? 1 : 0),
  );

  let statusText: string;
  if (game.status.kind === "tongits") {
    statusText = `${labelFor(game.status.winner)} calls TONG-ITS!`;
  } else if (game.status.kind === "deadwood") {
    statusText = `${labelFor(game.status.winner)} wins on deadwood`;
  } else if (botThinking) {
    statusText = "Tong-its Bot is thinking…";
  } else if (isDrawPhase) {
    statusText = top
      ? `${labelFor(game.turn)} · draw or chow`
      : `${labelFor(game.turn)} · draw to open`;
  } else {
    statusText = `${labelFor(game.turn)} · meld, sapaw, discard`;
  }

  const phaseLabel = isActPhase
    ? "Meld + discard"
    : isDrawPhase
      ? "Draw or chow"
      : "Round over";

  const opponentBadge = !playing
    ? "Round over"
    : game.turn === viewOpponent
      ? mode === "ai"
        ? "Thinking…"
        : "To move"
      : "Waiting";

  const handHint = !playing
    ? "Round complete — play again to reshuffle."
    : !interactive
      ? botThinking
        ? "The bot is choosing its move."
        : "Reveal your hand to continue."
      : isDrawPhase
        ? top
          ? "Draw from the stockpile, or Chow! the top discard if it fits."
          : "Turn 1: draw from the stockpile to open the round."
        : "Select 3+ for Bahay, or cards plus a meld target for Sapaw.";

  const renderMeld = (meld: ExposedMeld) => {
    const targetable =
      overlapTargets.some((entry) => entry.id === meld.id) ||
      validSapawTargets.some((entry) => entry.id === meld.id);

    return (
      <MeldGroup
        key={meld.id}
        meld={meld}
        interactive={targetable}
        highlight={targetable}
        selected={targetable && targetMeld === meld.id}
        onSelect={targetable ? () => handleMeldClick(meld) : undefined}
      />
    );
  };

  const opponentMelds = game.melds.filter(
    (meld) => meld.owner === viewOpponent,
  );
  const playerMelds = game.melds.filter((meld) => meld.owner === viewPlayer);
  const discardHistory = game.discards.slice(-4, -1).reverse();
  const fanSize = Math.min(opponentHand.length, 13);

  return (
    <>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_275px] lg:items-start lg:gap-10">
        <section
          aria-label="2-player Tong-its game"
          className="mx-auto w-full max-w-[620px]"
        >
          <TongItsScoreboard
            scores={game.scores}
            turn={game.turn}
            playing={playing}
            winner={roundWinner}
            nameFor={labelFor}
          />

          <div
            aria-live="polite"
            className="flex items-center justify-between gap-3 border-x-2 border-b-2 border-ink px-3 py-2.5"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden
                className={[
                  "h-2 w-2 shrink-0",
                  !playing
                    ? "bg-ink"
                    : botThinking
                      ? "animate-pulse bg-accent"
                      : "bg-accent",
                ].join(" ")}
              />
              <p className="truncate font-mono text-[10px] uppercase tracking-[0.14em] sm:text-[11px]">
                {statusText}
              </p>
            </div>
            <span className="shrink-0 border border-ink/20 px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase tracking-[0.12em] text-ink/55">
              {phaseLabel}
            </span>
          </div>

          <div className="flex items-center justify-between px-1 pb-2 pt-2 font-mono text-[9px] uppercase tracking-[0.2em] text-ink/45">
            <span>Table 01</span>
            <span>
              Round{" "}
              <span className="font-bold tabular-nums text-ink/70">
                {String(round).padStart(2, "0")}
              </span>
            </span>
          </div>

          {/* Tabletop */}
          <div
            className="relative overflow-hidden border-2 border-ink bg-[#12201b] p-2.5 shadow-[6px_6px_0_0_#101214] sm:p-4"
            style={{
              backgroundImage:
                "radial-gradient(circle at 50% 0%, rgba(15,157,110,0.2), transparent 58%)",
            }}
          >
            {callout && (
              <div
                key={callout.key}
                className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center px-4"
                aria-live="assertive"
              >
                <div
                  className={[
                    "callout-pop border-2 px-4 py-3 text-center shadow-[5px_5px_0_0_#101214] sm:px-7 sm:py-4",
                    callout.kind === "chow"
                      ? "border-accent bg-paper text-ink"
                      : "border-paper bg-accent text-white",
                  ].join(" ")}
                >
                  <p className="text-4xl font-black leading-none tracking-[-0.05em] sm:text-6xl">
                    {CALLOUT_TEXT[callout.kind]}
                  </p>
                  <p className="mt-1.5 font-mono text-[8px] uppercase tracking-[0.16em] opacity-70 sm:text-[9px]">
                    {callout.subtitle}
                  </p>
                </div>
              </div>
            )}

            {/* Top zone — opponent */}
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-mono text-[8px] uppercase tracking-[0.24em] text-paper/45">
                  Opponent · {labelFor(viewOpponent)}
                </p>
                <p className="mt-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-paper">
                  {opponentHand.length}{" "}
                  {opponentHand.length === 1 ? "card" : "cards"} in hand
                </p>
              </div>
              <span
                className={[
                  "shrink-0 border px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase tracking-[0.12em]",
                  opponentBadge === "Thinking…"
                    ? "border-accent bg-accent/15 text-accent"
                    : "border-paper/20 text-paper/50",
                ].join(" ")}
              >
                {opponentBadge}
              </span>
            </div>

            <div className="mt-2 flex items-end justify-between gap-2">
              <div
                className="flex origin-bottom items-end overflow-hidden py-1"
                aria-label={`${opponentHand.length} face-down cards`}
              >
                {Array.from({ length: fanSize }, (_, index) => (
                  <span
                    key={index}
                    className={index === 0 ? "" : "-ml-[18px]"}
                    style={{
                      zIndex: index,
                      transform: `rotate(${(index - (fanSize - 1) / 2) * 1.8}deg)`,
                      transformOrigin: "50% 100%",
                    }}
                  >
                    <PlayingCard faceDown size="xs" />
                  </span>
                ))}
                {fanSize === 0 && (
                  <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-paper/35">
                    Hand empty
                  </span>
                )}
              </div>
              <span className="pb-1 font-mono text-[8px] uppercase tracking-[0.12em] text-paper/35">
                Face down
              </span>
            </div>

            <div className="mt-2.5 border-t border-paper/10 pt-2">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[8px] uppercase tracking-[0.2em] text-paper/45">
                  Exposed Bahay
                </p>
                <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-paper/30">
                  {opponentMelds.length}{" "}
                  {opponentMelds.length === 1 ? "meld" : "melds"}
                </span>
              </div>
              <div className="mt-1.5 flex min-h-[3rem] flex-wrap gap-1.5">
                {opponentMelds.length === 0 ? (
                  <p className="self-center font-mono text-[8px] uppercase tracking-[0.1em] text-paper/30">
                    No exposed melds yet
                  </p>
                ) : (
                  opponentMelds.map(renderMeld)
                )}
              </div>
            </div>

            {/* Center zone — stockpile & discard */}
            <div className="my-3 grid grid-cols-2 gap-3 border-y border-paper/15 py-3">
              <div>
                <p className="font-mono text-[8px] uppercase tracking-[0.2em] text-paper/45">
                  Stockpile
                </p>
                <div className="mt-1.5 flex items-center gap-2.5">
                  {game.stock.length === 0 ? (
                    <div className="flex h-12 w-8 items-center justify-center border border-dashed border-paper/25 sm:h-[4.4rem] sm:w-12">
                      <span className="font-mono text-[7px] uppercase tracking-[0.1em] text-paper/30">
                        Empty
                      </span>
                    </div>
                  ) : (
                    <div className="relative h-12 w-8 sm:h-[4.4rem] sm:w-12">
                      <span className="absolute inset-0 translate-x-1 translate-y-1">
                        <PlayingCard faceDown size="md" />
                      </span>
                      <span className="absolute inset-0 translate-x-0.5 translate-y-0.5">
                        <PlayingCard faceDown size="md" />
                      </span>
                      <span className="absolute inset-0">
                        <PlayingCard faceDown size="md" />
                      </span>
                    </div>
                  )}
                  <div>
                    <p className="font-mono text-2xl font-black leading-none tabular-nums text-paper">
                      {String(game.stock.length).padStart(2, "0")}
                    </p>
                    <p className="mt-0.5 font-mono text-[8px] uppercase tracking-[0.12em] text-paper/40">
                      cards left
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <p className="font-mono text-[8px] uppercase tracking-[0.2em] text-paper/45">
                  Discard
                </p>
                <div className="mt-1.5 flex items-end gap-2">
                  {top ? (
                    <PlayingCard card={top} size="lg" />
                  ) : (
                    <div className="flex h-16 w-11 items-center justify-center border border-dashed border-paper/25 px-1 text-center sm:h-20 sm:w-14">
                      <span className="font-mono text-[7px] uppercase leading-relaxed tracking-[0.1em] text-paper/30">
                        Draw to open
                      </span>
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-mono text-[7px] uppercase tracking-[0.12em] text-paper/35">
                      Last 3
                    </p>
                    <div className="mt-1 flex gap-1">
                      {discardHistory.length === 0 ? (
                        <span className="font-mono text-[8px] text-paper/30">
                          —
                        </span>
                      ) : (
                        discardHistory.map((card) => (
                          <PlayingCard key={card.id} card={card} size="xs" />
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom zone — active player */}
            <div>
              <div className="flex items-center justify-between">
                <p className="font-mono text-[8px] uppercase tracking-[0.2em] text-paper/45">
                  Your Bahay
                </p>
                <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-paper/30">
                  {playerMelds.length}{" "}
                  {playerMelds.length === 1 ? "meld" : "melds"}
                </span>
              </div>
              <div className="mt-1.5 flex min-h-[3rem] flex-wrap gap-1.5">
                {playerMelds.length === 0 ? (
                  <p className="self-center font-mono text-[8px] uppercase tracking-[0.1em] text-paper/30">
                    Select 3+ matching cards, then Bahay!
                  </p>
                ) : (
                  playerMelds.map(renderMeld)
                )}
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <p className="font-mono text-[8px] uppercase tracking-[0.2em] text-paper/45">
                  Hand · {hand.length}
                </p>
                <div
                  className="flex border border-paper/25"
                  role="group"
                  aria-label="Sort hand"
                >
                  <button
                    type="button"
                    onClick={() => setSortMode("suit")}
                    aria-pressed={sortMode === "suit"}
                    aria-label="Sort by suit"
                    className={[
                      "px-2 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.1em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                      sortMode === "suit"
                        ? "bg-paper text-ink"
                        : "text-paper/50 hover:text-paper",
                    ].join(" ")}
                  >
                    Suit
                  </button>
                  <button
                    type="button"
                    onClick={() => setSortMode("rank")}
                    aria-pressed={sortMode === "rank"}
                    aria-label="Sort by rank"
                    className={[
                      "border-l border-paper/25 px-2 py-1 font-mono text-[8px] font-bold uppercase tracking-[0.1em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                      sortMode === "rank"
                        ? "bg-paper text-ink"
                        : "text-paper/50 hover:text-paper",
                    ].join(" ")}
                  >
                    Rank
                  </button>
                </div>
              </div>

              <div className="mt-2 flex min-h-[4.5rem] items-end justify-center pb-1 pt-3">
                {displayHand.length === 0 ? (
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
                    Hand empty — TONG-ITS!
                  </p>
                ) : (
                  displayHand.map((card, index) => {
                    const isSelected = selected.includes(card.id);
                    return (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => toggleCard(card.id)}
                        disabled={!interactive}
                        aria-pressed={isSelected}
                        aria-label={`${cardLabel(card)}${
                          isSelected ? ", selected" : ""
                        }`}
                        className={[
                          "relative transition-transform duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                          index === 0 ? "" : "-ml-3.5 sm:-ml-2",
                          interactive ? "cursor-pointer" : "cursor-default",
                          isSelected
                            ? "-translate-y-3 sm:-translate-y-4"
                            : interactive
                              ? "hover:-translate-y-1.5"
                              : "",
                        ].join(" ")}
                        style={{ zIndex: isSelected ? 50 : index }}
                      >
                        <PlayingCard
                          card={card}
                          size="md"
                          selected={isSelected}
                        />
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Action control bar */}
            <div className="mt-3 border-t-2 border-paper/15 pt-3">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[8px] uppercase tracking-[0.2em] text-paper/45">
                  Actions
                </p>
                <p className="font-mono text-[8px] uppercase tracking-[0.1em] text-paper/35">
                  {selectedCards.length} selected
                </p>
              </div>
              <div className="mt-2 grid grid-cols-5 gap-1">
                <ActionButton
                  label="Draw"
                  icon={
                    <ArrowDownToLine className="h-3.5 w-3.5" aria-hidden />
                  }
                  enabled={canDraw}
                  onClick={handleDraw}
                />
                <ActionButton
                  label="Chow!"
                  icon={
                    <UtensilsCrossed
                      className="h-3.5 w-3.5"
                      aria-hidden
                    />
                  }
                  enabled={canChow}
                  onClick={handleChow}
                />
                <ActionButton
                  label="Bahay!"
                  icon={<Home className="h-3.5 w-3.5" aria-hidden />}
                  enabled={canBahay}
                  onClick={handleBahay}
                />
                <ActionButton
                  label="Overlap"
                  sublabel="Sapaw"
                  icon={<Layers className="h-3.5 w-3.5" aria-hidden />}
                  enabled={canSapaw}
                  onClick={handleSapaw}
                />
                <ActionButton
                  label="Discard"
                  icon={
                    <ArrowUpFromLine
                      className="h-3.5 w-3.5"
                      aria-hidden
                    />
                  }
                  enabled={canDiscard}
                  onClick={handleDiscard}
                />
              </div>
              <p className="mt-2 font-mono text-[8px] uppercase leading-relaxed tracking-[0.1em] text-paper/40">
                {handHint}
              </p>
            </div>
          </div>
        </section>

        <aside
          aria-labelledby="tongits-briefing-title"
          className="border-t-2 border-ink pt-4 lg:border-l-2 lg:border-t-0 lg:pl-8 lg:pt-1"
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.32em] text-ink/60">
            2-Player Tong-its
          </p>
          <h2
            id="tongits-briefing-title"
            className="mt-1 text-2xl font-black leading-none tracking-[-0.04em]"
          >
            Meld. Sapaw. Empty.
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-ink/70">
            Deal twelve, draw or chow, then lay down Bahay until your hand is
            gone. The first player out calls Tong-its; empty the stock and the
            lowest deadwood takes it.
          </p>

          <section className="mt-5">
            <h3 className="border-b border-ink/20 pb-1 font-mono text-[10px] uppercase tracking-[0.22em] text-ink/60">
              Opponent
            </h3>
            <div className="mt-2 grid grid-cols-2 border-2 border-ink">
              {MODES.map(({ id, label, icon: Icon }, index) => {
                const active = mode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => changeMode(id)}
                    aria-pressed={active}
                    className={[
                      "flex flex-col items-center justify-center gap-1 px-1 py-2.5 font-mono text-[9px] font-bold uppercase tracking-[0.1em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-accent",
                      index === 0 ? "border-r-2 border-ink" : "",
                      active
                        ? "bg-ink text-paper"
                        : "bg-paper text-ink hover:bg-ink/5",
                    ].join(" ")}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden />
                    {label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 font-mono text-[9px] leading-relaxed text-ink/45">
              {mode === "ai"
                ? "The bot plays Player 2, thinks before every move and chases high-point deadwood."
                : "Hands swap behind a privacy curtain each turn. Pass the device, tap to reveal."}
            </p>
          </section>

          <div className="mt-5 space-y-2">
            <button
              type="button"
              onClick={() => newRound()}
              className="flex w-full items-center justify-center gap-2 border-2 border-ink bg-paper px-3 py-3 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-ink transition-colors hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-px"
            >
              <RotateCcw className="h-4 w-4" aria-hidden />
              New game
            </button>
            <button
              type="button"
              onClick={() => setShowRules(true)}
              className="flex w-full items-center justify-center gap-2 border-2 border-ink/20 px-3 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <ScrollText className="h-4 w-4 text-accent" aria-hidden />
              Rules &amp; callouts
            </button>
            <button
              type="button"
              onClick={() => newRound(EMPTY_SCORES)}
              disabled={game.scores.P1 + game.scores.P2 + game.scores.rounds === 0}
              className="w-full border border-ink/15 px-3 py-1.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-ink/50 transition-colors hover:border-ink hover:text-ink disabled:cursor-not-allowed disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Reset session
            </button>
          </div>

          <section className="mt-6">
            <h3 className="border-b border-ink/20 pb-1 font-mono text-[10px] uppercase tracking-[0.22em] text-ink/60">
              Remember
            </h3>
            <ul className="mt-3 space-y-2.5">
              {[
                {
                  icon: Home,
                  title: "Bahay",
                  body: "3–4 of a rank, or 3+ suited and consecutive. Ace is low only.",
                },
                {
                  icon: UtensilsCrossed,
                  title: "Chow!",
                  body: "Take the top discard to make a new Bahay or overlap the opponent's.",
                },
                {
                  icon: Layers,
                  title: "Sapaw",
                  body: "Extend any exposed meld at either end. Paired sets stop at four.",
                },
                {
                  icon: Bot,
                  title: "Deadwood",
                  body: "A=1, 2–10 face, J=11, Q=12, K=13. Lowest total wins.",
                },
              ].map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex gap-2.5">
                  <Icon
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent"
                    aria-hidden
                  />
                  <div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em]">
                      {title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink/60">
                      {body}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <p className="mt-6 border-t border-ink/15 pt-3 font-mono text-[9px] uppercase leading-relaxed tracking-[0.18em] text-ink/40">
            52 cards · no jokers · 12 each · 28 in the stock
          </p>
        </aside>
      </div>

      {curtain && mode === "local" && game.status.kind === "playing" && (
        <TongItsPrivacyCurtain
          playerLabel={labelFor(game.turn)}
          onReveal={() => setCurtain(false)}
        />
      )}

      {showRules && <TongItsRulesModal onClose={() => setShowRules(false)} />}

      {showResult && game.status.kind !== "playing" && (
        <TongItsResultModal
          status={game.status}
          game={game}
          scores={game.scores}
          labelFor={labelFor}
          onNewGame={() => newRound()}
          onDismiss={() => setShowResult(false)}
        />
      )}
    </>
  );
}
