"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PubSubClient, RealtimeChannel } from "@ably/pubsub-device";
import {
  fromWire,
  toWire,
  type TongItsGame,
} from "@/utils/games/tong-its/session";
import {
  defaultNameFor,
  readPresenceName,
  readPresenceRole,
  tongitsRoomChannelName,
  type RoomRole,
} from "@/utils/online/room";

export type RoomPhase = "idle" | "connecting" | "waiting" | "ready" | "error";

export type RoomClosedReason = "opponent-left" | "expired";

export const ROOM_WAIT_TIMEOUT_MS = 90_000;

export const ONLINE_NOT_CONFIGURED =
  "Online play is not configured yet. Create a free Ably app, add ABLY_API_KEY to .env.local, and restart the server.";

type UseTongItsRoomOptions = {
  code: string | null;
  role: RoomRole | null;
  name: string;
  game: TongItsGame;
  onRemoteGame: (game: TongItsGame) => void;
  onRemoteNewGame: (scores?: TongItsGame["scores"]) => void;
  onRoomClosed: (reason: RoomClosedReason) => void;
  onTaunt?: (text: string, fromName: string) => void;
};

export type TongItsRoom = {
  phase: RoomPhase;
  error: string | null;
  opponentPresent: boolean;
  opponentName: string | null;
  leave: () => void;
  sendGame: (game: TongItsGame) => void;
  sendNewGame: (game: TongItsGame) => void;
  sendTaunt: (text: string) => void;
};

export function useTongItsRoom({
  code,
  role,
  name,
  game,
  onRemoteGame,
  onRemoteNewGame,
  onRoomClosed,
  onTaunt,
}: UseTongItsRoomOptions): TongItsRoom {
  const [phase, setPhase] = useState<RoomPhase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [opponentPresent, setOpponentPresent] = useState(false);
  const [opponentName, setOpponentName] = useState<string | null>(null);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const gameRef = useRef(game);
  const nameRef = useRef(name);
  const handlers = useRef({ onRemoteGame, onRemoteNewGame, onRoomClosed, onTaunt });

  const roomKey = code && role ? `${role}:${code}` : null;
  const [activeRoomKey, setActiveRoomKey] = useState<string | null>(roomKey);
  if (roomKey !== activeRoomKey) {
    setActiveRoomKey(roomKey);
    setPhase("idle");
    setError(null);
    setOpponentPresent(false);
    setOpponentName(null);
  }

  useEffect(() => {
    gameRef.current = game;
  }, [game]);

  useEffect(() => {
    nameRef.current = name;
  }, [name]);

  useEffect(() => {
    handlers.current = { onRemoteGame, onRemoteNewGame, onRoomClosed, onTaunt };
  }, [onRemoteGame, onRemoteNewGame, onRoomClosed, onTaunt]);

  useEffect(() => {
    if (!code || !role) return;

    let cancelled = false;
    let client: PubSubClient | null = null;
    let channel: RealtimeChannel | null = null;
    let expiryTimer: number | null = null;
    let sawOpponent = false;
    let closed = false;

    const closeOnce = (reason: RoomClosedReason) => {
      if (cancelled || closed) return;
      closed = true;
      handlers.current.onRoomClosed(reason);
    };

    const start = async () => {
      try {
        const probe = await fetch("/api/ably-token", { cache: "no-store" });
        if (!probe.ok) {
          if (cancelled) return;
          const body = (await probe.json().catch(() => null)) as { message?: string } | null;
          setError(body?.message ?? ONLINE_NOT_CONFIGURED);
          setPhase("error");
          return;
        }
      } catch {
        if (cancelled) return;
        setError("Could not reach the online service.");
        setPhase("error");
        return;
      }

      const { createClient } = await import("@ably/pubsub-device");
      if (cancelled) return;

      client = createClient({ authUrl: "/api/ably-token", authMethod: "GET" });
      const room = client.channels.get(tongitsRoomChannelName(code));
      channel = room;
      channelRef.current = room;

      const syncPresence = async () => {
        if (!channel) return;
        const members = await channel.presence.get();
        if (cancelled) return;
        const others = members.filter((member) => readPresenceRole(member.data) !== role);
        const other = others[0];
        if (other) {
          sawOpponent = true;
          setOpponentName(readPresenceName(other.data, defaultNameFor(role === "host" ? "guest" : "host")));
        }
        setOpponentPresent(others.length > 0);
        setPhase(others.length > 0 ? "ready" : "waiting");

        if (others.length === 0 && sawOpponent) closeOnce("opponent-left");
      };

      client.connection.on("failed", (change) => {
        if (cancelled) return;
        setError(
          change.reason?.message
            ? `${ONLINE_NOT_CONFIGURED} (${change.reason.message})`
            : ONLINE_NOT_CONFIGURED,
        );
        setPhase("error");
      });

      room.on("attached", () => {
        void (async () => {
          try {
            await room.presence.enter({ role, name: nameRef.current || defaultNameFor(role) });
            await syncPresence();
            if (role === "guest") {
              await room.publish("sync-request", {});
            } else {
              await room.publish("game", toWire(gameRef.current));
            }
          } catch {
            // A dropped publish just means the next move re-syncs the room.
          }
        })();
      });

      room.on("failed", () => {
        if (cancelled) return;
        setError("Lost the connection to the room.");
        setPhase("error");
      });

      room.subscribe("game", (message) => {
        const next = fromWire(message.data);
        if (next) handlers.current.onRemoteGame(next);
      });

      room.subscribe("taunt", (message) => {
        const data = (message.data ?? {}) as { text?: unknown; name?: unknown };
        const text = typeof data.text === "string" ? data.text : "";
        const fromName = typeof data.name === "string" ? data.name : "Opponent";
        if (text) handlers.current.onTaunt?.(text, fromName);
      });

      room.subscribe("new-game", (message) => {
        const data = (message.data ?? {}) as { scores?: unknown; game?: unknown };
        const raw = data.scores;
        const scores =
          raw && typeof raw === "object"
            ? (raw as TongItsGame["scores"])
            : undefined;
        const next = fromWire(data.game);
        handlers.current.onRemoteNewGame(scores);
        if (next) handlers.current.onRemoteGame(next);
      });

      room.subscribe("sync-request", () => {
        void room.publish("game", toWire(gameRef.current)).catch(() => undefined);
      });

      room.presence.subscribe(["enter", "leave"], () => {
        void syncPresence();
      });

      expiryTimer = window.setTimeout(() => {
        if (!sawOpponent) closeOnce("expired");
      }, ROOM_WAIT_TIMEOUT_MS);
    };

    void start();

    return () => {
      cancelled = true;
      if (expiryTimer !== null) window.clearTimeout(expiryTimer);
      channelRef.current = null;
      if (channel) {
        channel.unsubscribe();
        void channel.presence.leave().catch(() => undefined);
      }
      if (client) client.close();
    };
  }, [code, role]);

  const visiblePhase: RoomPhase =
    phase === "idle" && code && role ? "connecting" : phase;

  const sendGame = useCallback((next: TongItsGame) => {
    void channelRef.current?.publish("game", toWire(next)).catch(() => undefined);
  }, []);

  const sendNewGame = useCallback((next: TongItsGame) => {
    void channelRef.current
      ?.publish("new-game", { scores: next.scores, game: toWire(next) })
      .catch(() => undefined);
  }, []);

  const sendTaunt = useCallback((text: string) => {
    void channelRef.current
      ?.publish("taunt", { text, name: nameRef.current || defaultNameFor(role ?? "host") })
      .catch(() => undefined);
  }, [role]);

  const leave = useCallback(() => {
    channelRef.current = null;
    setPhase("idle");
    setError(null);
    setOpponentPresent(false);
    setOpponentName(null);
  }, []);

  return {
    phase: visiblePhase,
    error,
    opponentPresent,
    opponentName,
    leave,
    sendGame,
    sendNewGame,
    sendTaunt,
  };
}
