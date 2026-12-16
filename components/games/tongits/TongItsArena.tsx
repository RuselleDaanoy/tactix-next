"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Bot,
  Home,
  Layers,
  Check,
  Copy,
  EyeOff,
  RotateCcw,
  ScrollText,
  Swords,
  Users,
  UtensilsCrossed,
  Wifi,
} from "lucide-react";
import MeldGroup from "@/components/games/tongits/MeldGroup";
import PlayingCard from "@/components/games/tongits/PlayingCard";
import TongItsOnlineLobby from "@/components/games/tongits/TongItsOnlineLobby";
import TongItsPrivacyCurtain from "@/components/games/tongits/TongItsPrivacyCurtain";
import {
  useTongItsRoom,
  type RoomClosedReason,
} from "@/components/games/tongits/useTongItsRoom";
import TongItsResultModal from "@/components/games/tongits/TongItsResultModal";
import TongItsRulesModal from "@/components/games/tongits/TongItsRulesModal";
import TongItsScoreboard from "@/components/games/tongits/TongItsScoreboard";
import TauntBar from "@/components/games/TauntBar";
import {
  chooseAiAction,
  type AiAction,
} from "@/utils/games/tong-its/aiPlayer";
import {
   cardLabel,
   opponent,
   sortByRank,
   sortBySuit,
   type Card,
  type Player,
} from "@/utils/games/tong-its/deck";
import {
  adjustDeadwoodHidden,
  chow,
  chowOverlapTargets,
  createGame,
  fight,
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
  createRoomCode,
  defaultNameFor,
  readStoredTongItsRoom,
  sanitizeName,
  storeTongItsRoom,
  type RoomRole,
} from "@/utils/online/room";
import {
  canExtendMeld,
  classifyMeld,
  type ExposedMeld,
} from "@/utils/games/tong-its/meldValidator";

type Mode = "ai" | "local" | "online";
type SortMode = "suit" | "rank";
type CalloutKind = "bahay" | "chow" | "sapaw" | "tongits" | "fight";

type Callout = {
  key: number;
  kind: CalloutKind;
  subtitle: string;
};

const MODES = [
  { id: "ai" as const, label: "vs Bot", icon: Bot },
  { id: "local" as const, label: "Pass & Play", icon: Users },
  { id: "online" as const, label: "Online", icon: Wifi },
];

const CALLOUT_TEXT: Record<CalloutKind, string> = {
  bahay: "BAHAY!",
  chow: "CHOW!",
  sapaw: "SAPAW!",
  tongits: "TONG-ITS!",
  fight: "FIGHT!",
};

const CONFETTI_COLORS = ["#0f9d6e", "#101214", "#f4f2ec", "#7ce3bd"];

function runAiAction(
  game: TongItsGame,
  action: AiAction,
  hiddenByPlayer?: Partial<Record<Player, readonly string[]>>,
): TongItsGame {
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
      return discardCard(game, action.cardId, hiddenByPlayer);
    case "fight":
      return fight(game, game.turn, hiddenByPlayer);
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
  const [storedRoom] = useState(readStoredTongItsRoom);
  const [mode, setMode] = useState<Mode>(() => (storedRoom ? "online" : "ai"));
  const [game, setGame] = useState<TongItsGame>(createGame);
  const [selected, setSelected] = useState<string[]>([]);
  const [sortMode, setSortMode] = useState<SortMode>("suit");
  const [showRules, setShowRules] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [curtain, setCurtain] = useState(false);
  const [dismissedCallout, setDismissedCallout] = useState(0);
  const [freshCards, setFreshCards] = useState<Set<string>>(new Set());
  const [hiddenGroupsByPlayer, setHiddenGroupsByPlayer] = useState<
    Record<Player, string[][]>
  >({ P1: [], P2: [] });
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null);
  const [handOrder, setHandOrder] = useState<string[] | null>(null);
  const [dealing, setDealing] = useState(true);
  const [drawing, setDrawing] = useState(false);
  const [sortAnimationKey, setSortAnimationKey] = useState(0);
  const resetInteraction = useCallback(() => {
    setSelected([]);
    setHandOrder(null);
    setDraggedCardId(null);
  }, []);
  const [roomCode, setRoomCode] = useState<string | null>(storedRoom?.code ?? null);
  const [roomRole, setRoomRole] = useState<RoomRole | null>(storedRoom?.role ?? null);
  const [myName, setMyName] = useState<string>(storedRoom?.name ?? "");
  const [lobbyNotice, setLobbyNotice] = useState<string | null>(null);
  const [codeCopied, setCodeCopied] = useState(false);
  const [incomingTaunt, setIncomingTaunt] = useState<{
    text: string;
    name: string;
    at: number;
    self?: boolean;
  } | null>(null);
  const prevHandRef = useRef<string[]>([]);

  // Auto-clear the floating taunt bubble after 2.5s.
  useEffect(() => {
    if (!incomingTaunt) return;
    const timer = window.setTimeout(() => setIncomingTaunt(null), 2500);
    return () => window.clearTimeout(timer);
  }, [incomingTaunt]);

  useEffect(() => {
    if (!dealing) return;
    const timer = window.setTimeout(() => setDealing(false), 760);
    return () => window.clearTimeout(timer);
  }, [dealing]);

  useEffect(() => {
    if (!drawing) return;
    const timer = window.setTimeout(() => setDrawing(false), 420);
    return () => window.clearTimeout(timer);
  }, [drawing]);

  const playing = game.status.kind === "playing";
  const isDrawPhase = playing && game.phase === "draw";
  const isActPhase = playing && game.phase === "act";
  const botThinking = mode === "ai" && playing && game.turn === "P2";
  const online = mode === "online";
  const myPlayer: Player = online && roomRole === "guest" ? "P2" : "P1";
  const interactive =
    playing &&
    !curtain &&
    (mode === "local" ||
      (mode === "ai" && game.turn === "P1") ||
      (online && game.turn === myPlayer));

  const viewPlayer: Player =
    mode === "ai" ? "P1" : online ? myPlayer : game.turn;
  const viewOpponent = opponent(viewPlayer);
  const hand = game.hands[viewPlayer];
  const opponentHand = game.hands[viewOpponent];

  const sendGameRef = useRef<((game: TongItsGame) => void) | null>(null);

  const handleRemoteGame = useCallback(
    (next: TongItsGame) => {
      let adjusted = next;
      if (online && next.status.kind === "deadwood") {
        const hiddenIds = (hiddenGroupsByPlayer[myPlayer] ?? [])
          .flat()
          .filter((id) => next.hands[myPlayer].some((card) => card.id === id));
        adjusted = adjustDeadwoodHidden(next, myPlayer, hiddenIds);
      }
      setGame(adjusted);
      resetInteraction();
      setShowResult(false);
      // Fold our own private hidden Bahay into a deadwood result computed by
      // the other client, then publish the corrected state back once.
      if (adjusted !== next && sendGameRef.current) {
        sendGameRef.current(adjusted);
      }
    },
    [hiddenGroupsByPlayer, myPlayer, online, resetInteraction],
  );

  const handleRemoteNewGame = useCallback((scores?: TongItsGame["scores"]) => {
    setGame((current) => createGame(scores ?? current.scores));
    resetInteraction();
    setShowResult(false);
    setDismissedCallout(0);
    setCurtain(false);
    setHiddenGroupsByPlayer({ P1: [], P2: [] });
    setDealing(true);
    setDealing(true);
  }, [resetInteraction]);

  const handleTaunt = useCallback((text: string, fromName: string) => {
    setIncomingTaunt({ text, name: fromName, at: Date.now(), self: false });
  }, []);

  const handleRoomClosed = useCallback((reason: RoomClosedReason) => {
        setRoomCode(null);
    setRoomRole(null);
    storeTongItsRoom(null);
    setGame(createGame());
    resetInteraction();
    setShowResult(false);
    setHiddenGroupsByPlayer({ P1: [], P2: [] });
    setDealing(true);
    setLobbyNotice(
      reason === "opponent-left"
        ? "Your opponent left, so that room was closed."
        : "Nobody joined that room, so it was closed. Create a fresh one.",
     );
  }, [resetInteraction]);

  const room = useTongItsRoom({
    code: roomCode,
    role: roomRole,
    name: myName,
    game,
    onRemoteGame: handleRemoteGame,
    onRemoteNewGame: handleRemoteNewGame,
    onRoomClosed: handleRoomClosed,
    onTaunt: handleTaunt,
  });
  const { sendGame, sendNewGame, sendTaunt, leave: closeConnection } = room;
  useEffect(() => {
    sendGameRef.current = sendGame;
  }, [sendGame]);
  const showLobby = online && !roomCode;

  const myLabel = myName || (roomRole ? defaultNameFor(roomRole) : "You");
  const opponentLabel =
    room.opponentName ?? (roomRole === "guest" ? "Host" : "Guest");

  const labelFor = useCallback(
    (player: Player) => {
      if (mode === "ai") return player === "P1" ? "You" : "Tong-its Bot";
            if (online) return player === myPlayer ? myLabel : opponentLabel;
      return player === "P1" ? "Player 1" : "Player 2";
     },
    [mode, myLabel, myPlayer, online, opponentLabel],
  );

  const top = topDiscard(game);
  const selectedCards = useMemo(
    () => hand.filter((card) => selected.includes(card.id)),
    [hand, selected],
  );
  const sortedHand = useMemo(
    () => (sortMode === "suit" ? sortBySuit(hand) : sortByRank(hand)),
    [hand, sortMode],
  );
  const displayHand = useMemo(() => {
    if (!handOrder) return sortedHand;
    const byId = new Map(sortedHand.map((card) => [card.id, card]));
    const ordered: Card[] = [];
    for (const id of handOrder) {
      const card = byId.get(id);
      if (card) ordered.push(card);
    }
    for (const card of sortedHand) {
      if (!ordered.some((entry) => entry.id === card.id)) ordered.push(card);
    }
    return ordered;
  }, [handOrder, sortedHand]);

  const hiddenGroups = hiddenGroupsByPlayer[viewPlayer] ?? [];
  const hiddenCardIds = useMemo(
    () =>
      new Set(
        (hiddenGroupsByPlayer[viewPlayer] ?? [])
          .flat()
          .filter((id) => hand.some((card) => card.id === id)),
      ),
    [hiddenGroupsByPlayer, viewPlayer, hand],
  );

  const hiddenByPlayer = useMemo(() => {
    const map: Partial<Record<Player, string[]>> = {};
    const players: Player[] = online ? [myPlayer] : ["P1", "P2"];
    for (const p of players) {
      const ids = (hiddenGroupsByPlayer[p] ?? [])
        .flat()
        .filter((id) => game.hands[p].some((card) => card.id === id));
      if (ids.length > 0) map[p] = ids;
    }
    return map;
  }, [hiddenGroupsByPlayer, game.hands, myPlayer, online]);
  const hiddenHandCards = displayHand.filter((card) => hiddenCardIds.has(card.id));
  const normalHandCards = displayHand.filter(
    (card) => !hiddenCardIds.has(card.id),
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
  const canFight =
    interactive &&
    isDrawPhase &&
    !game.fightBlocked?.[game.turn] &&
    (game.melds.some((meld) => meld.owner === game.turn) ||
      (hiddenByPlayer[game.turn]?.length ?? 0) > 0);

  const newRound = useCallback(
    (scores = game.scores) => {
      const nextGame = createGame(scores);
      setGame(nextGame);
      resetInteraction();
      setShowResult(false);
      setDismissedCallout(0);
      setCurtain(false);
      setHiddenGroupsByPlayer({ P1: [], P2: [] });
      setDealing(true);
      if (online && roomCode) sendNewGame(nextGame);
    },
    [game.scores, online, resetInteraction, roomCode, sendNewGame],
  );

  const leaveRoom = useCallback(() => {
    setRoomCode(null);
    setRoomRole(null);
    setMyName("");
    storeTongItsRoom(null);
    closeConnection();
    setGame(createGame());
    resetInteraction();
    setShowResult(false);
    setHiddenGroupsByPlayer({ P1: [], P2: [] });
    setDealing(true);
    setLobbyNotice(null);
  }, [closeConnection, resetInteraction]);

  const createRoom = useCallback(
    (name: string) => {
      const code = createRoomCode();
      const clean = sanitizeName(name) || defaultNameFor("host");
      closeConnection();
      setMyName(clean);
      setRoomRole("host");
      setRoomCode(code);
      storeTongItsRoom({ code, role: "host", name: clean });
      setLobbyNotice(null);
      setGame(createGame());
      resetInteraction();
      setShowResult(false);
      setHiddenGroupsByPlayer({ P1: [], P2: [] });
      setDealing(true);
    },
    [closeConnection, resetInteraction],
  );

  const joinRoom = useCallback(
    (code: string, name: string) => {
      const clean = sanitizeName(name) || defaultNameFor("guest");
      closeConnection();
      setMyName(clean);
      setRoomRole("guest");
      setRoomCode(code);
      storeTongItsRoom({ code, role: "guest", name: clean });
      setLobbyNotice(null);
      setGame(createGame());
      resetInteraction();
      setShowResult(false);
      setHiddenGroupsByPlayer({ P1: [], P2: [] });
      setDealing(true);
    },
    [closeConnection, resetInteraction],
  );

  const handleSendTaunt = useCallback(
    (text: string) => {
      setIncomingTaunt({ text, name: "You", at: Date.now(), self: true });
      if (online) {
        sendTaunt(text);
      }
    },
    [online, sendTaunt],
  );

  const changeMode = useCallback(
    (next: Mode) => {
      if (next === mode) return;
      if (mode === "online") leaveRoom();
      setMode(next);
      if (next !== "online") {
        setRoomCode(null);
        setRoomRole(null);
        setMyName("");
      }
      setGame(createGame(game.scores));
      resetInteraction();
      setShowResult(false);
      setDismissedCallout(0);
      setCurtain(false);
      setHiddenGroupsByPlayer({ P1: [], P2: [] });
    setDealing(true);
    },
    [game.scores, leaveRoom, mode, resetInteraction],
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

  const reorderHand = useCallback((fromId: string, toId: string) => {
    if (fromId === toId) return;
    setHandOrder((current) => {
      const base = current ?? displayHand.map((card) => card.id);
      const fromIndex = base.indexOf(fromId);
      const toIndex = base.indexOf(toId);
      if (fromIndex < 0 || toIndex < 0) return current;
      const next = [...base];
      next.splice(fromIndex, 1);
      next.splice(toIndex, 0, fromId);
      return next;
    });
  }, [displayHand]);

  const renderHandCard = useCallback(
    (card: Card, index: number) => {
      const isSelected = selected.includes(card.id);
      const isHidden = hiddenCardIds.has(card.id);
      return (
        <button
          key={card.id}
          type="button"
          draggable={interactive}
          onClick={() => toggleCard(card.id)}
          disabled={!interactive}
          aria-pressed={isSelected}
          aria-label={`${cardLabel(card)}${isSelected ? ", selected" : ""}`}
          onDragStart={(event) => {
            setDraggedCardId(card.id);
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", card.id);
          }}
          onDragEnd={() => setDraggedCardId(null)}
          onDragOver={(event) => {
            if (draggedCardId && draggedCardId !== card.id) {
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
            }
          }}
          onDrop={(event) => {
            event.preventDefault();
            event.stopPropagation();
            if (draggedCardId && draggedCardId !== card.id) {
              reorderHand(draggedCardId, card.id);
            }
            setDraggedCardId(null);
          }}
          className={[
            "relative select-none transition-transform duration-150 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
            dealing ? "card-deal" : "",
            interactive ? "cursor-grab active:cursor-grabbing" : "cursor-default",
            draggedCardId === card.id ? "opacity-40" : "",
            isSelected
              ? "-translate-y-3 sm:-translate-y-4"
              : interactive
                ? "hover:-translate-y-1.5"
                : "",
            isHidden ? "ring-1 ring-paper/40" : "",
          ].join(" ")}
          style={{
            zIndex: isSelected ? 50 : index,
            animationDelay: dealing ? `${index * 35}ms` : undefined,
            WebkitTouchCallout: "none",
            WebkitUserSelect: "none",
            userSelect: "none",
          }}
        >
          <PlayingCard
            card={card}
            size="md"
            selected={isSelected}
            className={
              freshCards.has(card.id)
                ? "ring-2 ring-accent animate-pulse"
                : ""
            }
          />
        </button>
      );
    },
    [dealing, draggedCardId, freshCards, hiddenCardIds, interactive, reorderHand, selected, toggleCard],
  );


  const handleDraw = useCallback(() => {
    if (!canDraw) return;
    const next = drawFromStock(game);
    if (next === game) return;
    setGame(next);
    resetInteraction();
    setDrawing(true);
    if (online) sendGame(next);
  }, [canDraw, game, online, resetInteraction, sendGame]);

  const handleChow = useCallback(() => {
    if (!canChow || !chowKind) return;
    const next = chow(game, selected);
    if (next === game) return;
    setGame(next);
    resetInteraction();
    if (online) sendGame(next);
  }, [canChow, chowKind, game, online, resetInteraction, selected, sendGame]);

  const handleBahay = useCallback(() => {
    if (!canBahay) return;
    const next = layBahay(game, selected);
    if (next === game) return;
    setGame(next);
    resetInteraction();
    if (online) sendGame(next);
  }, [canBahay, game, online, resetInteraction, selected, sendGame]);

  const handleHideGroup = useCallback(() => {
    if (!canBahay || selected.length === 0) return;
    const selectedSet = new Set(selected);
    setHiddenGroupsByPlayer((prev) => {
      const existing = prev[viewPlayer] ?? [];
      // Drop any previously hidden group that overlaps the new selection so
      // extending a hidden Bahay (e.g. 4-5-6 -> 4-5-6-7) replaces the old
      // group instead of leaving two overlapping combinations behind.
      const kept = existing.filter((group) =>
        !group.some((id) => selectedSet.has(id)),
      );
      return {
        ...prev,
        [viewPlayer]: [...kept, selected],
      };
    });
    resetInteraction();
  }, [canBahay, resetInteraction, selected, viewPlayer]);

  const ungroupHiddenGroup = useCallback(
    (groupIndex: number) => {
      setHiddenGroupsByPlayer((prev) => ({
        ...prev,
        [viewPlayer]: (prev[viewPlayer] ?? []).filter(
          (_, index) => index !== groupIndex,
        ),
      }));
    },
    [viewPlayer],
  );

  const handleDiscardCard = useCallback(
    (cardId: string) => {
      if (!interactive || !isActPhase) return;
      const card = hand.find((entry) => entry.id === cardId);
      if (!card) return;
      const next = discardCard(game, cardId, hiddenByPlayer);
      if (next === game) return;
      setGame(next);
      resetInteraction();
      if (online) sendGame(next);
      if (
        mode === "local" &&
        next.status.kind === "playing" &&
        next.turn !== game.turn
      ) {
        setCurtain(true);
      }
    },
    [game, hand, hiddenByPlayer, interactive, isActPhase, mode, online, resetInteraction, sendGame],
  );

  const handleSapawCard = useCallback(
    (cardId: string, meldId: string) => {
      if (!interactive || !isActPhase) return;
      const target = game.melds.find((meld) => meld.id === meldId);
      if (!target) return;
      const ids =
        selected.includes(cardId) && selected.length > 0
          ? selected
          : [cardId];
      const picked = ids
        .map((id) => hand.find((entry) => entry.id === id))
        .filter((card): card is Card => Boolean(card));
      if (picked.length !== ids.length) return;
      if (!canExtendMeld(target, picked)) return;
      const next = laySapaw(game, ids, meldId);
      if (next === game) return;
      setGame(next);
      resetInteraction();
      if (online) sendGame(next);
    },
    [game, hand, interactive, isActPhase, online, resetInteraction, selected, sendGame],
  );

  const handleFight = useCallback(() => {
    if (!canFight) return;
    const next = fight(game, game.turn, hiddenByPlayer);
    if (next === game) return;
    setGame(next);
    resetInteraction();
    if (online) sendGame(next);
  }, [canFight, game, online, resetInteraction, sendGame, hiddenByPlayer]);

  const handleMeldClick = useCallback(
    (meld: ExposedMeld) => {
      if (!interactive) return;
      if (isDrawPhase) {
        if (!overlapTargets.some((entry) => entry.id === meld.id)) return;
        if (selectedCards.length !== 0) return;
        const next = chow(game, [], meld.id);
        if (next === game) return;
        setGame(next);
        resetInteraction();
        if (online) sendGame(next);
        return;
      }
      if (!validSapawTargets.some((entry) => entry.id === meld.id)) return;
      if (selectedCards.length === 0) return;
      const next = laySapaw(game, selected, meld.id);
      if (next === game) return;
      setGame(next);
      resetInteraction();
      if (online) sendGame(next);
    },
    [
      game,
      interactive,
      isDrawPhase,
      online,
      overlapTargets,
      resetInteraction,
      selected,
      selectedCards.length,
      sendGame,
      validSapawTargets,
    ],
  );

  // Highlight cards that just landed in the hand so the player can spot them.
  useEffect(() => {
    const ids = hand.map((card) => card.id);
    const prev = prevHandRef.current;
    if (prev.length > 0 && ids.length > prev.length) {
      const prevSet = new Set(prev);
      const fresh = ids.filter((id) => !prevSet.has(id));
      if (fresh.length > 0) {
        setFreshCards(new Set(fresh));
        const timer = window.setTimeout(() => setFreshCards(new Set()), 1400);
        prevHandRef.current = ids;
        return () => window.clearTimeout(timer);
      }
    }
    prevHandRef.current = ids;
  }, [hand]);

  // Bot: choose one legal action, pause like a thinking player, then apply it.
  useEffect(() => {
    if (mode !== "ai" || game.status.kind !== "playing") return;
    if (game.turn !== "P2") return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      // Auto Tong-its: if the bot's hand has no deadwood (all cards are in
      // hidden Bahay groups), lay them down automatically.
      const hiddenIds = (hiddenGroupsByPlayer.P2 ?? []).flat();
      const botHand = game.hands.P2;
      const nonHidden = botHand.filter((card) => !hiddenIds.includes(card.id));
      const groups = hiddenGroupsByPlayer.P2 ?? [];
      if (
        game.turn === "P2" &&
        botHand.length > 0 &&
        nonHidden.length === 0 &&
        groups.length > 0
      ) {
        let current = game;
        for (const group of groups) {
          if (current.status.kind !== "playing" || current.turn !== "P2") break;
          const ids = group.filter((id) =>
            current.hands.P2.some((card) => card.id === id),
          );
          if (ids.length < 3) continue;
          const next = layBahay(current, ids);
          if (next === current) continue;
          current = next;
        }
        if (current !== game) {
          if (cancelled) return;
          setGame(current);
          setHiddenGroupsByPlayer((prev) => ({ ...prev, P2: [] }));
          return;
        }
      }

      const action = chooseAiAction(game);
      if (cancelled) return;
      if (action) {
        const next = runAiAction(game, action, hiddenByPlayer);
        if (next !== game) {
          setGame(next);
          return;
        }
      }

      // Safety net: if no action advances the game, draw or discard so the bot
      // never freezes in a thinking state.
      if (game.phase === "draw" && game.stock.length > 0) {
        setGame(drawFromStock(game));
        return;
      }
      if (game.phase === "act" && game.hands[game.turn].length > 0) {
        setGame(
          discardCard(game, game.hands[game.turn][0].id, hiddenByPlayer),
        );
      }
    }, 720 + Math.random() * 480);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [game, mode, hiddenByPlayer, hiddenGroupsByPlayer]);

  // Auto Tong-its for the human player: if every remaining card is part of a
  // hidden Bahay, lay them all down automatically.
  useEffect(() => {
    if (!playing || !interactive) return;
    const hiddenIds = (hiddenGroupsByPlayer[game.turn] ?? []).flat();
    const hand = game.hands[game.turn];
    const nonHidden = hand.filter((card) => !hiddenIds.includes(card.id));
    const groups = hiddenGroupsByPlayer[game.turn] ?? [];
    if (hand.length === 0 || nonHidden.length > 0 || groups.length === 0) return;

    let current = game;
    for (const group of groups) {
      if (current.status.kind !== "playing") break;
      const ids = group.filter((id) =>
        current.hands[game.turn].some((card) => card.id === id),
      );
      if (ids.length < 3) continue;
      const next = layBahay(current, ids);
      if (next === current) continue;
      current = next;
    }
    if (current === game) return;

    const turn = game.turn;
    const timer = window.setTimeout(() => {
      setGame(current);
      resetInteraction();
      if (online) sendGame(current);
      setHiddenGroupsByPlayer((prev) => ({ ...prev, [turn]: [] }));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [game, hiddenGroupsByPlayer, interactive, online, playing, resetInteraction, sendGame]);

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

    if (game.status.kind === "deadwood" && event.kind === "fight") {
      if (event.seq <= dismissedCallout) return null;
      return {
        key: event.seq,
        kind: "fight",
        subtitle: `${labelFor(event.by)} calls FIGHT!`,
      };
    }

    if (game.status.kind !== "playing") return null;
    if (
      event.kind !== "bahay" &&
      event.kind !== "chow" &&
      event.kind !== "sapaw" &&
      event.kind !== "fight"
    )
      return null;
    if (event.seq <= dismissedCallout) return null;

    return {
      key: event.seq,
      kind: event.kind as CalloutKind,
      subtitle:
        event.kind === "bahay"
          ? `${labelFor(event.by)} lays a Bahay`
          :         event.kind === "chow"
            ? `${labelFor(event.by)} chows the discard`
            : event.kind === "sapaw"
              ? `${labelFor(event.by)} sapaws the Bahay`
              : `${labelFor(event.by)} calls FIGHT!`,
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
    const isFight =
      game.status.kind === "deadwood" && game.lastEvent?.kind === "fight";
    const delay = game.status.kind === "tongits" ? 1200 : isFight ? 1800 : 750;
    const timer = window.setTimeout(() => setShowResult(true), delay);
    return () => window.clearTimeout(timer);
  }, [game.status, game.lastEvent]);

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
        : "Select 3+ for Bahay, or select cards then click an exposed Bahay to Sapaw.";

  const renderMeld = (meld: ExposedMeld) => {
    const targetable =
      overlapTargets.some((entry) => entry.id === meld.id) ||
      validSapawTargets.some((entry) => entry.id === meld.id);

    const canDropSapaw =
      interactive &&
      isActPhase &&
      draggedCardId !== null &&
      (() => {
        const ids =
          selected.includes(draggedCardId) && selected.length > 0
            ? selected
            : [draggedCardId];
        const picked = ids
          .map((id) => hand.find((entry) => entry.id === id))
          .filter((card): card is Card => Boolean(card));
        return picked.length === ids.length && canExtendMeld(meld, picked);
      })();

    return (
      <div
        key={meld.id}
        onDragOver={(event) => {
          if (canDropSapaw) {
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
          }
        }}
        onDrop={(event) => {
          event.preventDefault();
          const id = draggedCardId || event.dataTransfer.getData("text/plain");
          if (!id || !canDropSapaw) return;
          handleSapawCard(id, meld.id);
          setDraggedCardId(null);
        }}
        className={canDropSapaw ? "ring-2 ring-accent/60 rounded-sm" : ""}
      >
        <MeldGroup
          meld={meld}
          interactive={targetable}
          highlight={targetable || canDropSapaw}
          selected={false}
          onSelect={targetable ? () => handleMeldClick(meld) : undefined}
        />
      </div>
    );
  };

  const playerMelds = game.melds.filter((meld) => meld.owner === viewPlayer);
  const opponentMelds = game.melds.filter((meld) => meld.owner === viewOpponent);
  const fanSize = Math.min(opponentHand.length, 13);
  const opponentBadge = !playing
    ? "Round over"
    : game.turn === viewOpponent
      ? mode === "ai"
        ? "Thinking…"
        : "To move"
      : "Waiting";
  const discardHistory = game.discards.slice(-4, -1).reverse();

  return (
    <>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_275px] lg:items-start lg:gap-10">
        <section
          aria-label="2-player Tong-its game"
          className="mx-auto w-full max-w-[620px]"
        >
          {showLobby ? (
            <TongItsOnlineLobby
              phase={room.phase}
              error={room.error}
              notice={lobbyNotice}
              defaultName={myName}
              onCreate={createRoom}
              onJoin={joinRoom}
            />
          ) : (
            <>
          {online && (
            <div className="mb-3 flex items-center justify-between gap-3 border-2 border-ink px-3 py-2">
              <div className="flex items-center gap-2">
                <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink/60">
                  Room{" "}
                  <span className="font-bold tracking-[0.28em] text-ink">
                    {roomCode}
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() => void (async () => {
                    if (!roomCode) return;
                    try {
                      await navigator.clipboard.writeText(roomCode);
                      setCodeCopied(true);
                      window.setTimeout(() => setCodeCopied(false), 1600);
                    } catch {
                      // ignore
                    }
                  })()}
                  aria-label="Copy room code"
                  className="flex h-6 w-6 items-center justify-center border border-ink/25 text-ink transition-colors hover:border-ink hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {codeCopied ? (
                    <Check className="h-3 w-3 text-accent" aria-hidden />
                  ) : (
                    <Copy className="h-3 w-3" aria-hidden />
                  )}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span
                  aria-hidden
                  className={[
                    "h-2 w-2",
                    room.phase === "ready"
                      ? "bg-accent"
                      : room.phase === "error"
                        ? "bg-ink"
                        : "animate-pulse bg-ink/40",
                  ].join(" ")}
                />
                <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink/55">
                  {room.phase === "ready"
                    ? "live"
                    : room.phase === "error"
                      ? "offline"
                      : "waiting"}
                </span>
                <button
                  type="button"
                  onClick={leaveRoom}
                  className="border border-ink/25 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-ink/60 transition-colors hover:border-ink hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  Leave
                </button>
              </div>
            </div>
          )}
          {online && room.phase === "error" && room.error && (
            <p className="mb-3 border-2 border-ink bg-ink px-3 py-2 font-mono text-[9px] uppercase leading-relaxed tracking-[0.12em] text-paper">
              {room.error}
            </p>
          )}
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
            className="relative overflow-hidden border-2 border-ink bg-[#1b1f23] p-2.5 shadow-[6px_6px_0_0_#101214] sm:p-4"
            style={{
              backgroundImage:
                "radial-gradient(circle at 50% 0%, rgba(244,242,236,0.06), transparent 62%)",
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

            {/* Floating taunt bubble inside the board */}
            {incomingTaunt && (
              <div
                className="pointer-events-none absolute z-40"
                style={
                  incomingTaunt.self
                    ? { right: 16, bottom: 200 }
                    : { right: 16, top: 64 }
                }
              >
                <div className="taunt-float max-w-[180px] rounded-lg border-2 border-accent bg-paper/95 px-3 py-2 text-right shadow-[4px_4px_0_0_#101214] backdrop-blur-sm">
                  <p className="font-mono text-[8px] uppercase tracking-[0.2em] text-accent">
                    {incomingTaunt.name}
                  </p>
                  <p
                    className={
                      /^\p{Extended_Pictographic}+$/u.test(incomingTaunt.text.trim())
                        ? "mt-0.5 text-5xl leading-none"
                        : "mt-0.5 text-sm font-bold leading-tight tracking-[-0.02em] text-ink"
                    }
                  >
                    {incomingTaunt.text}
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
                  <button
                    type="button"
                    onClick={handleDraw}
                    disabled={!canDraw}
                    aria-label="Draw from stockpile"
                    className={[
                      "relative block transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                      canDraw
                        ? "cursor-pointer ring-2 ring-accent ring-offset-2 ring-offset-[#1b1f23] animate-pulse"
                        : "cursor-default",
                      dealing ? "stock-shuffle" : "",
                      drawing ? "stock-draw" : "",
                    ].join(" ")}
                  >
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
                  </button>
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
                <div
                  className={[
                    "mt-1.5 flex items-end gap-2 rounded-sm p-1 transition-colors",
                    draggedCardId && interactive && isActPhase
                      ? "ring-2 ring-accent/60"
                      : "",
                  ].join(" ")}
                  onDragOver={(event) => {
                    if (draggedCardId && interactive && (isActPhase || (isDrawPhase && Boolean(top)))) {
                      event.preventDefault();
                      event.dataTransfer.dropEffect = "move";
                    }
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    const id = draggedCardId || event.dataTransfer.getData("text/plain");
                    if (!id || !interactive) return;
                    if (isActPhase) {
                      handleDiscardCard(id);
                    } else if (isDrawPhase && top) {
                      const ids = Array.from(new Set([...selected, id]));
                      if (ids.length >= 2) {
                        const next = chow(game, ids);
                        if (next !== game) {
                          setGame(next);
                          resetInteraction();
                          if (online) sendGame(next);
                        }
                      }
                    }
                    setDraggedCardId(null);
                  }}
                >
                  {top ? (
                    canChow && chowKind ? (
                      <button
                        type="button"
                        onClick={handleChow}
                        aria-label="Chow the top discard into a new Bahay"
                        className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        <PlayingCard
                          card={top}
                          size="lg"
                          className="ring-2 ring-accent ring-offset-2 ring-offset-[#1b1f23] animate-pulse"
                        />
                      </button>
                    ) : (
                      <PlayingCard card={top} size="lg" />
                    )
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
                    onClick={() => {
                      setSortMode("suit");
                      setSortAnimationKey((value) => value + 1);
                    }}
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
                    onClick={() => {
                      setSortMode("rank");
                      setSortAnimationKey((value) => value + 1);
                    }}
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

              <div
                key={`hand-${sortAnimationKey}`}
                className="mt-2 flex min-h-[4.5rem] items-end justify-center gap-3 pb-1 pt-3 hand-switch"
              >
                {displayHand.length === 0 ? (
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
                    Hand empty — TONG-ITS!
                  </p>
                ) : hiddenHandCards.length > 0 ? (
                  <div className="flex items-end justify-center gap-2 sm:gap-3">
                    {hiddenGroups.map((group, groupIndex) => (
                      <div
                        key={`hidden-group-${groupIndex}`}
                        className="relative flex items-end -space-x-2.5 rounded-sm border border-paper/25 bg-paper/5 px-1.5 pb-1 pt-1"
                      >
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            ungroupHiddenGroup(groupIndex);
                          }}
                          aria-label={`Ungroup hidden Bahay ${groupIndex + 1}`}
                          className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full border border-paper/40 bg-paper/90 font-mono text-[9px] font-bold text-ink/70 transition-colors hover:border-accent hover:bg-accent hover:text-white"
                        >
                          ×
                        </button>
                        {group
                          .map((id) => hand.find((card) => card.id === id))
                          .filter((card): card is Card => Boolean(card))
                          .map((card, index) =>
                            renderHandCard(card, index),
                          )}
                      </div>
                    ))}
                    {normalHandCards.length > 0 && (
                      <div className="flex items-end -space-x-3.5 sm:-space-x-2">
                        {normalHandCards.map((card, index) =>
                          renderHandCard(card, index),
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-end -space-x-3.5 sm:-space-x-2">
                    {displayHand.map((card, index) => renderHandCard(card, index))}
                  </div>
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
              <div className="mt-2 grid grid-cols-3 gap-1">
                <ActionButton
                  label="Bahay!"
                  icon={<Home className="h-3.5 w-3.5" aria-hidden />}
                  enabled={canBahay}
                  onClick={handleBahay}
                />
                <ActionButton
                  label="Hide"
                  icon={<EyeOff className="h-3.5 w-3.5" aria-hidden />}
                  enabled={canBahay}
                  onClick={handleHideGroup}
                />
                <ActionButton
                  label="Fight"
                  icon={<Swords className="h-3.5 w-3.5" aria-hidden />}
                  enabled={canFight}
                  onClick={handleFight}
                />
              </div>
              <p className="mt-2 font-mono text-[8px] uppercase leading-relaxed tracking-[0.1em] text-paper/40">
                {handHint}
              </p>
            </div>
          </div>
            </>
          )}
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
                         <div className="mt-2 grid grid-cols-3 border-2 border-ink">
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
                      index < MODES.length - 1 ? "border-r-2 border-ink" : "",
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

          <div className="mt-5">
            <TauntBar
              onSend={handleSendTaunt}
              incoming={incomingTaunt}
              disabled={online && !(room.phase === "ready" && room.opponentPresent)}
            />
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
