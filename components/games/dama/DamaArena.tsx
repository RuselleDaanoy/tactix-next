"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bot,
  Check,
  Copy,
  Crown,
  RotateCcw,
  ScrollText,
  Users,
  Wifi,
} from "lucide-react";
import DamaBoard from "@/components/games/dama/DamaBoard";
import DamaOnlineLobby from "@/components/games/dama/DamaOnlineLobby";
import DamaPromotionModal from "@/components/games/dama/DamaPromotionModal";
import DamaResultModal from "@/components/games/dama/DamaResultModal";
import DamaRulesModal from "@/components/games/dama/DamaRulesModal";
import DamaScoreboard from "@/components/games/dama/DamaScoreboard";
import TauntBar from "@/components/games/TauntBar";
import {
  useDamaRoom,
  type RoomClosedReason,
} from "@/components/games/dama/useDamaRoom";
import { chooseAiMove } from "@/utils/games/dama/ai";
import {
  generateMoves,
  PIECES_PER_SIDE,
  type DamaKind,
  type DamaMove,
  type Player,
} from "@/utils/games/dama/engine";
import {
  capturedCount,
  createSession,
  EMPTY_SCORES,
  playTurn,
  type DamaScores,
  type DamaSession,
} from "@/utils/games/dama/session";
import {
  createRoomCode,
  defaultNameFor,
  readStoredRoom,
  sanitizeName,
  storeRoom,
  type RoomRole,
} from "@/utils/online/room";

type Mode = "local" | "ai" | "online";

const MODES: ReadonlyArray<{ id: Mode; label: string; icon: typeof Users }> = [
  { id: "local", label: "2 players", icon: Users },
  { id: "ai", label: "vs AI", icon: Bot },
  { id: "online", label: "Online", icon: Wifi },
];

export default function DamaArena() {
  // DamaArena only mounts on the client, so reading the stored room here is
  // safe: a refresh drops straight back into the room the tab was playing.
  const [storedRoom] = useState(readStoredRoom);
  const [game, setGame] = useState<DamaSession>(createSession);
  const [mode, setMode] = useState<Mode>(() =>
    storedRoom ? "online" : "local",
  );
  const [selected, setSelected] = useState<number | null>(null);
  const [pendingMove, setPendingMove] = useState<DamaMove | null>(null);
  const [showRules, setShowRules] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [roomCode, setRoomCode] = useState<string | null>(
    storedRoom?.code ?? null,
  );
  const [roomRole, setRoomRole] = useState<RoomRole | null>(
    storedRoom?.role ?? null,
  );
  const [myName, setMyName] = useState<string>(storedRoom?.name ?? "");
  const [lobbyNotice, setLobbyNotice] = useState<string | null>(null);
  const [codeCopied, setCodeCopied] = useState(false);
  const [incomingTaunt, setIncomingTaunt] = useState<{
    text: string;
    name: string;
    at: number;
    self?: boolean;
  } | null>(null);

  const online = mode === "online";
  const myPlayer: Player = online && roomRole === "guest" ? "P2" : "P1";

  const handleRemoteGame = useCallback((next: DamaSession) => {
    setGame(next);
    setSelected(null);
    setPendingMove(null);
    setShowResult(false);
  }, []);

  const handleRemoteNewGame = useCallback((scores?: DamaScores) => {
    setGame((current) => createSession(scores ?? current.scores));
    setSelected(null);
    setPendingMove(null);
    setShowResult(false);
  }, []);

  // A room that lost its opponent (or never got one) is closed on the spot,
  // so the only live rooms are the ones actually being played.
  const handleTaunt = useCallback((text: string, fromName: string) => {
    setIncomingTaunt({ text, name: fromName, at: Date.now(), self: false });
  }, []);

  useEffect(() => {
    if (!incomingTaunt) return;
    const timer = window.setTimeout(() => setIncomingTaunt(null), 2500);
    return () => window.clearTimeout(timer);
  }, [incomingTaunt]);

  const handleRoomClosed = useCallback((reason: RoomClosedReason) => {
    setRoomCode(null);
    setRoomRole(null);
    storeRoom(null);
    setGame(createSession());
    setSelected(null);
    setPendingMove(null);
    setShowResult(false);
    setLobbyNotice(
      reason === "opponent-left"
        ? "Your opponent left, so that room was closed."
        : "Nobody joined that room, so it was closed. Create a fresh one.",
    );
  }, []);

  const room = useDamaRoom({
    code: roomCode,
    role: roomRole,
    name: myName,
    session: game,
    onRemoteGame: handleRemoteGame,
    onRemoteNewGame: handleRemoteNewGame,
    onRoomClosed: handleRoomClosed,
    onTaunt: handleTaunt,
  });
  const { sendGame, sendNewGame, sendTaunt, leave: closeConnection } = room;

  const gameOver = game.status.kind !== "playing";
  const { board, turn, status } = game;

  const moves = useMemo(
    () => (gameOver || pendingMove ? [] : generateMoves(board, turn)),
    [board, gameOver, pendingMove, turn],
  );

  const movesBySquare = useMemo(() => {
    const map = new Map<number, DamaMove[]>();
    for (const move of moves) {
      const list = map.get(move.from);
      if (list) list.push(move);
      else map.set(move.from, [move]);
    }
    return map;
  }, [moves]);

  const movable = useMemo(() => new Set(movesBySquare.keys()), [movesBySquare]);

  const forced = useMemo(() => {
    const set = new Set<number>();
    for (const [square, list] of movesBySquare) {
      if (list.some((move) => move.captures.length > 0)) set.add(square);
    }
    return set;
  }, [movesBySquare]);

  const selectedMoves = useMemo(
    () => (selected === null ? [] : movesBySquare.get(selected) ?? []),
    [movesBySquare, selected],
  );

  const targets = useMemo(() => {
    const map = new Map<number, DamaMove>();
    for (const move of selectedMoves) {
      if (!map.has(move.to)) map.set(move.to, move);
    }
    return map;
  }, [selectedMoves]);

  const roomReady = online && room.phase === "ready" && room.opponentPresent;
  const botThinking = mode === "ai" && !gameOver && turn === "P2";

  const interactive = useMemo(() => {
    if (gameOver || pendingMove) return false;
    if (mode === "ai") return turn === "P1";
    if (online) return roomReady && turn === myPlayer;
    return true;
  }, [gameOver, mode, myPlayer, online, pendingMove, roomReady, turn]);

  const myLabel = myName || (roomRole ? defaultNameFor(roomRole) : "You");
  const opponentLabel =
    room.opponentName ?? (roomRole === "guest" ? "Host" : "Guest");

  const labelFor = useCallback(
    (player: Player) => {
      if (mode === "ai") return player === "P1" ? "You" : "Dama Bot";
      if (mode === "online") return player === myPlayer ? myLabel : opponentLabel;
      return player === "P1" ? "Player 1" : "Player 2";
    },
    [mode, myLabel, myPlayer, opponentLabel],
  );

  const commitMove = useCallback(
    (move: DamaMove) => {
      setSelected(null);
      setPendingMove(null);
      const next = playTurn(game, move);
      setGame(next);
      if (online) sendGame(next);
    },
    [game, online, sendGame],
  );

  const handleSquare = useCallback(
    (index: number) => {
      if (!interactive) return;

      const target = targets.get(index);
      if (target) {
        // Promotion waits for the owner to pick which Dama they want.
        if (target.promoted) {
          setPendingMove(target);
          return;
        }
        commitMove(target);
        return;
      }

      const piece = board[index];
      if (piece && piece.player === turn && movable.has(index)) {
        setSelected(index);
        return;
      }

      setSelected(null);
    },
    [board, commitMove, interactive, movable, targets, turn],
  );

  const choosePromotion = useCallback(
    (kind: DamaKind) => {
      if (!pendingMove) return;
      commitMove({ ...pendingMove, promotion: kind });
    },
    [commitMove, pendingMove],
  );

  const resetBoard = useCallback((scores: DamaScores = EMPTY_SCORES) => {
    setGame(createSession(scores));
    setSelected(null);
    setPendingMove(null);
    setShowResult(false);
  }, []);

  const newGame = useCallback(() => {
    // A rematch keeps the series tally, exactly like the tic-tac-toe board.
    resetBoard(game.scores);
    if (online && roomCode) sendNewGame(game.scores);
  }, [game.scores, online, resetBoard, roomCode, sendNewGame]);

  const leaveRoom = useCallback(() => {
    setRoomCode(null);
    setRoomRole(null);
    setMyName("");
    storeRoom(null);
    closeConnection();
    resetBoard();
    setLobbyNotice(null);
  }, [closeConnection, resetBoard]);

  const createRoom = useCallback(
    (name: string) => {
      const code = createRoomCode();
      const clean = sanitizeName(name) || defaultNameFor("host");
      closeConnection();
      setMyName(clean);
      setRoomRole("host");
      setRoomCode(code);
      storeRoom({ code, role: "host", name: clean });
      setLobbyNotice(null);
      resetBoard();
    },
    [closeConnection, resetBoard],
  );

  const joinRoom = useCallback(
    (code: string, name: string) => {
      const clean = sanitizeName(name) || defaultNameFor("guest");
      closeConnection();
      setMyName(clean);
      setRoomRole("guest");
      setRoomCode(code);
      storeRoom({ code, role: "guest", name: clean });
      setLobbyNotice(null);
      resetBoard();
    },
    [closeConnection, resetBoard],
  );

  const copyCode = useCallback(async () => {
    if (!roomCode) return;
    try {
      await navigator.clipboard.writeText(roomCode);
      setCodeCopied(true);
      window.setTimeout(() => setCodeCopied(false), 1600);
    } catch {
      // Clipboard access can be blocked; the code is on screen anyway.
    }
  }, [roomCode]);

  const changeMode = useCallback(
    (next: Mode) => {
      if (next === mode) return;
      if (mode === "online") leaveRoom();
      setMode(next);
      resetBoard();
    },
    [leaveRoom, mode, resetBoard],
  );

  // Summon the result card shortly after the last move lands.
  useEffect(() => {
    if (status.kind === "playing") return;
    const timer = window.setTimeout(() => setShowResult(true), 450);
    return () => window.clearTimeout(timer);
  }, [status]);

  // Bot turn: search for a move, then play it through the same pipeline.
  useEffect(() => {
    if (mode !== "ai" || status.kind !== "playing" || turn !== "P2") return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      const move = chooseAiMove(board, "P2");
      if (cancelled || !move) return;
      setGame((current) => playTurn(current, move));
    }, 500);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [board, mode, status.kind, turn]);

  const mustCapture = moves.length > 0 && moves[0].captures.length > 0;
  const maxCaptures = mustCapture ? moves[0].captures.length : 0;

  const round = game.scores.P1 + game.scores.P2 + game.scores.draws + 1;

  let statusText: string;
  if (status.kind === "win") {
    statusText = `${labelFor(status.winner)} wins`;
  } else if (status.kind === "draw") {
    statusText =
      status.reason === "repetition"
        ? "Draw · position repeated three times"
        : "Draw · 40 moves without a capture";
  } else if (pendingMove) {
    statusText = "Pick your Dama to finish the turn";
  } else if (botThinking) {
    statusText = "Dama Bot is thinking…";
  } else if (online && room.phase !== "ready") {
    statusText =
      room.phase === "error"
        ? "Online room is offline"
        : `Room ${roomCode ?? ""} · waiting for ${opponentLabel}`;
  } else if (online && turn !== myPlayer) {
    statusText = "Opponent to move…";
  } else if (mustCapture) {
    statusText = `${labelFor(turn)} must capture ${maxCaptures} — longest jump`;
  } else {
    statusText = `${labelFor(turn)} to move`;
  }

  const handleSendTaunt = useCallback(
    (text: string) => {
      setIncomingTaunt({ text, name: "You", at: Date.now(), self: true });
      if (online) {
        sendTaunt(text);
      }
    },
    [online, sendTaunt],
  );

  const showLobby = online && !roomCode;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_290px] lg:items-start lg:gap-10">
      <section aria-label="Dama game" className="mx-auto w-full max-w-[560px]">
        {showLobby ? (
          <DamaOnlineLobby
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
                    onClick={() => void copyCode()}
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

            {/* Series tally: wins per player, draws, and the turn highlight. */}
            <DamaScoreboard
              scores={game.scores}
              turn={turn}
              winner={status.kind === "win" ? status.winner : null}
              draw={status.kind === "draw"}
              gameOver={gameOver}
              nameFor={labelFor}
              capturedFor={(player) => capturedCount(game, player)}
            />

            <div
              aria-live="polite"
              className="flex items-center justify-between gap-3 border-x-2 border-b-2 border-ink px-3 py-2.5"
            >
              <div className="flex items-center gap-2">
                <span
                  aria-hidden
                  className={[
                    "h-2 w-2",
                    gameOver ? "bg-ink" : "bg-accent",
                  ].join(" ")}
                />
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] sm:text-[11px]">
                  {statusText}
                </p>
              </div>
              <span className="shrink-0 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-ink/50">
                Round {String(round).padStart(2, "0")}
              </span>
            </div>

            <div className="relative mt-5 overflow-hidden">
              <DamaBoard
                board={board}
                selected={selected}
                targets={targets}
                movable={movable}
                forced={forced}
                lastMove={game.lastMove}
                onSquare={handleSquare}
                interactive={interactive}
                flipped={online && myPlayer === "P2"}
              />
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
            </div>

            <p className="mt-3 font-mono text-[9px] uppercase leading-relaxed tracking-[0.16em] text-ink/45">
              {mustCapture
                ? `Forced capture · take ${maxCaptures} in the longest chain`
                : online && !roomReady
                  ? "Share the code — the board unlocks when both players are in"
                  : "Tap a piece, then a highlighted square"}
            </p>
          </>
        )}
      </section>

      <aside
        aria-labelledby="dama-briefing-title"
        className="border-t-2 border-ink pt-4 lg:border-l-2 lg:border-t-0 lg:pl-8 lg:pt-1"
      >
        <p className="font-mono text-[10px] uppercase tracking-[0.32em] text-ink/60">
          Dama
        </p>
        <h2
          id="dama-briefing-title"
          className="mt-1 text-2xl font-black leading-none tracking-[-0.04em]"
        >
          Capture. Or be captured.
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-ink/70">
          Rooks and horses hold the back rank behind a wall of pawns. If you can
          take, you must — and you must take the most.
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
              ? "You play the cream pieces at the bottom. The bot answers as Player 2."
              : mode === "online"
                ? roomCode
                  ? "Moves sync instantly over the room. The guest sees the board flipped."
                  : "Create a room, then send the five-character code to a friend."
                : "Pass the device — Player 1 (bottom) opens, then turns alternate."}
          </p>
        </section>

        <div className="mt-5 space-y-2">
          <button
            type="button"
            onClick={newGame}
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
            Rules
          </button>
        </div>

        <div className="mt-5">
          <TauntBar
            onSend={handleSendTaunt}
            incoming={incomingTaunt}
            disabled={online && !(room.phase === "ready" && room.opponentPresent)}
          />
        </div>

        <div className="mt-5 border-t-2 border-ink pt-4">
          <h3 className="border-b border-ink/20 pb-1 font-mono text-[10px] uppercase tracking-[0.22em] text-ink/60">
            Remember
          </h3>
          <ul className="mt-3 space-y-2.5">
            {[
              {
                icon: Crown,
                title: "Reach the far rank",
                body: "Choose your Dama: bishop, queen or king. All three fly the diagonals.",
              },
              {
                icon: RotateCcw,
                title: "Backward jumps allowed",
                body: "Pawns, rooks and horses capture both ways, but only step forward.",
              },
              {
                icon: Bot,
                title: "Win by shutout",
                body: "Take every piece — or leave no legal move.",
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
        </div>

        <p className="mt-6 border-t border-ink/15 pt-3 font-mono text-[9px] uppercase leading-relaxed tracking-[0.18em] text-ink/40">
          Filipino Dama · 8×8 · {PIECES_PER_SIDE} pieces · forced longest capture
        </p>
      </aside>

      {showRules && <DamaRulesModal onClose={() => setShowRules(false)} />}

      {pendingMove && (
        <DamaPromotionModal
          player={turn}
          label={labelFor(turn)}
          rank={board[pendingMove.from]?.rank ?? "pawn"}
          onChoose={choosePromotion}
        />
      )}

      {showResult && (
        <DamaResultModal
          winner={status.kind === "win" ? status.winner : null}
          reason={status.kind === "draw" ? status.reason : null}
          scores={game.scores}
          labelFor={labelFor}
          onNewGame={newGame}
          onDismiss={() => setShowResult(false)}
        />
      )}
    </div>
  );
}
