"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Board from "@/components/games/tic-tac-toe/Board";
import Controls from "@/components/games/tic-tac-toe/Controls";
import InfoPanel from "@/components/games/tic-tac-toe/InfoPanel";
import ResultModal from "@/components/games/tic-tac-toe/ResultModal";
import ScoreBoard, { type Scores as ScoreBoardScores } from "@/components/games/tic-tac-toe/ScoreBoard";
import TicTacToeOnlineLobby from "@/components/games/tic-tac-toe/TicTacToeOnlineLobby";
import TauntBar from "@/components/games/TauntBar";
import TicTacToeRulesModal from "@/components/games/tic-tac-toe/TicTacToeRulesModal";
import { useTicTacToeRoom } from "@/components/games/tic-tac-toe/useTicTacToeRoom";
import {
  Check,
  Copy,
  ScrollText,
  Users,
  Wifi,
} from "lucide-react";
import {
  applyMoveState,
  createState,
  EMPTY_SCORES,
  toWire,
  type TicTacToeState,
} from "@/utils/games/tic-tac-toe/session";
import {
  createRoomCode,
  defaultNameFor,
  readStoredTicTacToeRoom,
  sanitizeName,
  storeTicTacToeRoom,
  type RoomRole,
} from "@/utils/online/room";
import type { Player } from "@/utils/games/tic-tac-toe";

type Mode = "local" | "online";

const AUTO_ADVANCE_MS = 3600;
const CONFETTI_COLORS = ["#0f9d6e", "#101214", "#f4f2ec", "#7ce3bd"];

export default function TicTacToeArena() {
  const [storedRoom] = useState(readStoredTicTacToeRoom);
  const [mode, setMode] = useState<Mode>(() => (storedRoom ? "online" : "local"));
  const [game, setGame] = useState<TicTacToeState>(() => createState());
  const [round, setRound] = useState(1);
  const [showResult, setShowResult] = useState(false);
  const [showRules, setShowRules] = useState(false);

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

  const online = mode === "online";
  const myMark: Player = online && roomRole === "guest" ? "O" : "X";

  const handleRemoteGame = useCallback((next: TicTacToeState) => {
    setGame(next);
    setShowResult(false);
  }, []);

  const handleTaunt = useCallback((text: string, fromName: string) => {
    setIncomingTaunt({ text, name: fromName, at: Date.now(), self: false });
  }, []);

  useEffect(() => {
    if (!incomingTaunt) return;
    const timer = window.setTimeout(() => setIncomingTaunt(null), 2500);
    return () => window.clearTimeout(timer);
  }, [incomingTaunt]);

  const handleRoomClosed = useCallback((reason: "opponent-left" | "expired") => {
    setRoomCode(null);
    setRoomRole(null);
    storeTicTacToeRoom(null);
    setGame(createState());
    setShowResult(false);
    setLobbyNotice(
      reason === "opponent-left"
        ? "Your opponent left, so that room was closed."
        : "Nobody joined that room, so it was closed. Create a fresh one.",
    );
  }, []);

  const room = useTicTacToeRoom({
    code: roomCode,
    role: roomRole,
    name: myName,
    game,
    onRemoteGame: handleRemoteGame,
    onRoomClosed: handleRoomClosed,
    onTaunt: handleTaunt,
  });
  const { sendGame, sendTaunt, leave: closeConnection } = room;

  const { board, moves, xIsNext, winner, draw, scores, lastMove, infinite } = game;
  const currentPlayer: Player = xIsNext ? "X" : "O";
  const roundOver = winner !== null || draw;

  const interactive = useMemo(() => {
    if (roundOver) return false;
    if (mode === "local") return true;
    return online && room.phase === "ready" && room.opponentPresent && currentPlayer === myMark;
  }, [currentPlayer, mode, myMark, online, room.opponentPresent, room.phase, roundOver]);

  const handlePlay = useCallback(
    (index: number) => {
      if (winner || draw) return;
      if (!interactive) return;
      const next = applyMoveState(game, index);
      if (!next) return;
      setGame(next);
      if (online) sendGame(next);
    },
    [draw, game, interactive, online, sendGame, winner],
  );

  const startRound = useCallback(
    (nextRound: boolean) => {
      const next = createState(game.scores, game.infinite);
      if (nextRound) next.round = game.round + 1;
      else next.round = 1;
      setGame(next);
      setShowResult(false);
      if (online) sendGame(next);
    },
    [game, online, sendGame],
  );

  const handleNextRound = useCallback(() => startRound(true), [startRound]);

  useEffect(() => {
    if (!roundOver) return;
    const timer = window.setTimeout(() => setShowResult(true), 600);
    return () => window.clearTimeout(timer);
  }, [roundOver]);

  useEffect(() => {
    if (!roundOver) return;
    const timer = window.setTimeout(() => startRound(true), AUTO_ADVANCE_MS);
    return () => window.clearTimeout(timer);
  }, [roundOver, startRound]);

  const handleResetSeries = useCallback(() => {
    const next = createState(EMPTY_SCORES, game.infinite);
    next.round = 1;
    setGame(next);
    setShowResult(false);
    if (online) sendGame(next);
  }, [game.infinite, online, sendGame]);

  const handleSendTaunt = useCallback(
    (text: string) => {
      setIncomingTaunt({ text, name: "You", at: Date.now(), self: true });
      if (online) {
        sendTaunt(text);
      }
    },
    [online, sendTaunt],
  );

  const handleToggleInfinite = useCallback(() => {
    const next = createState(game.scores, !game.infinite);
    next.round = game.round + 1;
    setGame(next);
    setShowResult(false);
    if (online) sendGame(next);
  }, [game, online, sendGame]);

  useEffect(() => {
    if (!winner) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    void import("canvas-confetti").then(({ default: confetti }) => {
      if (cancelled) return;
      confetti({
        particleCount: 120,
        spread: 80,
        startVelocity: 42,
        scalar: 0.9,
        origin: { y: 0.62 },
        colors: CONFETTI_COLORS,
      });
      window.setTimeout(() => {
        if (cancelled) return;
        confetti({
          particleCount: 60,
          angle: 60,
          spread: 60,
          origin: { x: 0, y: 0.72 },
          colors: CONFETTI_COLORS,
        });
        confetti({
          particleCount: 60,
          angle: 120,
          spread: 60,
          origin: { x: 1, y: 0.72 },
          colors: CONFETTI_COLORS,
        });
      }, 180);
    });
    return () => {
      cancelled = true;
    };
  }, [winner]);

  const statusText = useMemo(() => {
    if (winner) return `${winner.player} takes the round`;
    if (draw) return "Round drawn — nobody blinked";
    return infinite
      ? `${currentPlayer} to move · infinity`
      : `${currentPlayer} to move`;
  }, [currentPlayer, draw, infinite, winner]);

  const seriesStarted =
    scores.X + scores.O + scores.draws > 0 || game.round > 1;

  const myLabel = myName || (roomRole ? defaultNameFor(roomRole) : "You");
  const opponentLabel =
    room.opponentName ?? (roomRole === "guest" ? "Host" : "Guest");

  const labelForPlayer = useCallback(
    (player: Player) => {
      if (mode === "online") return player === myMark ? myLabel : opponentLabel;
      return player === "X" ? "Player X" : "Player O";
    },
    [mode, myLabel, myMark, opponentLabel],
  );

  const leaveRoom = useCallback(() => {
    setRoomCode(null);
    setRoomRole(null);
    setMyName("");
    storeTicTacToeRoom(null);
    closeConnection();
    setGame(createState());
    setShowResult(false);
    setLobbyNotice(null);
  }, [closeConnection]);

  const createRoom = useCallback(
    (name: string) => {
      const code = createRoomCode();
      const clean = sanitizeName(name) || defaultNameFor("host");
      closeConnection();
      setMyName(clean);
      setRoomRole("host");
      setRoomCode(code);
      storeTicTacToeRoom({ code, role: "host", name: clean });
      setLobbyNotice(null);
      setGame(createState());
      setShowResult(false);
    },
    [closeConnection],
  );

  const joinRoom = useCallback(
    (code: string, name: string) => {
      const clean = sanitizeName(name) || defaultNameFor("guest");
      closeConnection();
      setMyName(clean);
      setRoomRole("guest");
      setRoomCode(code);
      storeTicTacToeRoom({ code, role: "guest", name: clean });
      setLobbyNotice(null);
      setGame(createState());
      setShowResult(false);
    },
    [closeConnection],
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
      setGame(createState(game.scores, game.infinite));
      setShowResult(false);
    },
    [game.infinite, game.scores, leaveRoom, mode],
  );

  const copyCode = useCallback(async () => {
    if (!roomCode) return;
    try {
      await navigator.clipboard.writeText(roomCode);
      setCodeCopied(true);
      window.setTimeout(() => setCodeCopied(false), 1600);
    } catch {
      // ignore
    }
  }, [roomCode]);

  const showLobby = online && !roomCode;

  return (
    <div className="grid gap-8 lg:grid-cols-[360px_280px] lg:items-start lg:gap-10">
      <section aria-label="Tic-tac-toe game">
        {showLobby ? (
          <TicTacToeOnlineLobby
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

            <div className="flex items-center justify-between pb-2 font-mono text-[10px] uppercase tracking-[0.24em] text-ink/55">
              <span>Tic · Tac · Toe</span>
              <span>
                Round{" "}
                <span className="font-bold tabular-nums text-ink">
                  {String(game.round).padStart(2, "0")}
                </span>
              </span>
            </div>

            <ScoreBoard
              scores={scores as ScoreBoardScores}
              currentPlayer={currentPlayer}
              winner={winner?.player ?? null}
              draw={draw}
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
                    winner || draw ? "bg-ink" : "bg-accent",
                  ].join(" ")}
                />
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] sm:text-[11px]">
                  {statusText}
                </p>
              </div>
              {infinite && (
                <span className="border border-accent px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-accent">
                  ∞ mode
                </span>
              )}
            </div>

            <div className="relative mt-5 overflow-hidden">
              <Board
                board={board}
                onPlay={handlePlay}
                winningLine={winner?.line ?? null}
                lastMove={lastMove}
                currentPlayer={currentPlayer}
                locked={roundOver || !interactive}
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

            <div className="mt-5">
              <Controls
                onResetSeries={handleResetSeries}
                infinite={infinite}
                onToggleInfinite={handleToggleInfinite}
                seriesStarted={seriesStarted}
              />
            </div>
          </>
        )}
      </section>

      <aside className="space-y-4">
        <div className="border-t-2 border-ink pt-4 lg:border-l-2 lg:border-t-0 lg:pl-8 lg:pt-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.32em] text-ink/60">
            Tic-tac-toe
          </p>
          <h2 className="mt-1 text-2xl font-black leading-none tracking-[-0.04em]">
            Three in a row.
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-ink/70">
            {online
              ? roomCode
                ? "Moves sync instantly over the room."
                : "Create a room, then send the five-character code to a friend."
              : "Pass the device — X opens, then turns alternate."}
          </p>

          <section className="mt-5">
            <h3 className="border-b border-ink/20 pb-1 font-mono text-[10px] uppercase tracking-[0.22em] text-ink/60">
              Opponent
            </h3>
            <div className="mt-2 grid grid-cols-2 border-2 border-ink">
              {[
                { id: "local" as Mode, label: "2 players", icon: Users },
                { id: "online" as Mode, label: "Online", icon: Wifi },
              ].map(({ id, label, icon: Icon }, index) => {
                const active = mode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => changeMode(id)}
                    aria-pressed={active}
                    className={[
                      "flex flex-col items-center justify-center gap-1 px-1 py-2.5 font-mono text-[9px] font-bold uppercase tracking-[0.1em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-accent",
                      index < 1 ? "border-r-2 border-ink" : "",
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
          </section>
          <div className="mt-5">
            <button
              type="button"
              onClick={() => setShowRules(true)}
              className="flex w-full items-center justify-center gap-2 border-2 border-ink/20 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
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
        </div>
        <div className="mt-5">
          <InfoPanel />
        </div>
      </aside>

      {showRules && (
        <TicTacToeRulesModal onClose={() => setShowRules(false)} />
      )}

      {roundOver && showResult && (
        <ResultModal
          key={game.round}
          winner={winner?.player ?? null}
          scores={scores as ScoreBoardScores}
          round={game.round}
          autoAdvanceMs={AUTO_ADVANCE_MS}
          onNextRound={handleNextRound}
        />
      )}
    </div>
  );
}
