"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PubSubClient, RealtimeChannel } from "@ably/pubsub-device";
import {
  fromWire,
  readScores,
  toWire,
  type DamaScores,
  type DamaSession,
} from "@/utils/games/dama/session";
import {
  defaultNameFor,
  readPresenceName,
  readPresenceRole,
  roomChannelName,
  type RoomRole,
} from "@/utils/online/room";

export type RoomPhase = "idle" | "connecting" | "waiting" | "ready" | "error";

/** Why a room went away: the other player quit, or nobody ever joined. */
export type RoomClosedReason = "opponent-left" | "expired";

/**
 * A host's empty room is torn down after this long with no opponent, so the
 * only rooms alive are the ones actually being played in.
 */
export const ROOM_WAIT_TIMEOUT_MS = 90_000;

export const ONLINE_NOT_CONFIGURED =
  "Online play is not configured yet. Create a free Ably app, add ABLY_API_KEY to .env.local, and restart the server.";

type UseDamaRoomOptions = {
  code: string | null;
  role: RoomRole | null;
  /** Display name this tab announced when it entered the room. */
  name: string;
  session: DamaSession;
  onRemoteGame: (session: DamaSession) => void;
  onRemoteNewGame: (scores?: DamaScores) => void;
  onRoomClosed: (reason: RoomClosedReason) => void;
  onTaunt?: (text: string, fromName: string) => void;
};

export type DamaRoom = {
  phase: RoomPhase;
  error: string | null;
  opponentPresent: boolean;
  opponentName: string | null;
  leave: () => void;
  sendGame: (session: DamaSession) => void;
  sendNewGame: (scores: DamaScores) => void;
  sendTaunt: (text: string) => void;
};

/**
 * Keeps one Dama room in sync over Ably.
 *
 * The room is a single public channel named after the code. Moves are sent as
 * whole authoritative sessions, so a reconnecting player always snaps back to
 * the same position without replaying the game. Presence carries both the role
 * and the display name, and its leave event is what retires a room: Ably drops
 * a channel as soon as its last member detaches.
 */
export function useDamaRoom({
  code,
  role,
  name,
  session,
  onRemoteGame,
  onRemoteNewGame,
  onRoomClosed,
  onTaunt,
}: UseDamaRoomOptions): DamaRoom {
  const [phase, setPhase] = useState<RoomPhase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [opponentPresent, setOpponentPresent] = useState(false);
  const [opponentName, setOpponentName] = useState<string | null>(null);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const sessionRef = useRef(session);
  const nameRef = useRef(name);
  const handlers = useRef({ onRemoteGame, onRemoteNewGame, onRoomClosed, onTaunt });

  // A different room (or no room) starts from a clean slate. Adjusting state
  // during render is React's pattern for resetting on a prop change.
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
    sessionRef.current = session;
  }, [session]);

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
      // Checking the token endpoint first lets us explain a missing API key
      // instead of surfacing a raw connection failure.
      try {
        const probe = await fetch("/api/ably-token", { cache: "no-store" });
        if (!probe.ok) {
          if (cancelled) return;
          const body = (await probe.json().catch(() => null)) as {
            message?: string;
          } | null;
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

      client = createClient({
        authUrl: "/api/ably-token",
        authMethod: "GET",
      });
      const room = client.channels.get(roomChannelName(code));
      channel = room;
      channelRef.current = room;

      const syncPresence = async () => {
        if (!channel) return;
        const members = await channel.presence.get();
        if (cancelled) return;
        const others = members.filter(
          (member) => readPresenceRole(member.data) !== role,
        );
        const other = others[0];
        if (other) {
          sawOpponent = true;
          setOpponentName(readPresenceName(other.data, defaultNameFor(role === "host" ? "guest" : "host")));
        }
        setOpponentPresent(others.length > 0);
        setPhase(others.length > 0 ? "ready" : "waiting");

        // The guest leaving folds the whole room: nobody keeps a dead code.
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
            await room.presence.enter({
              role,
              name: nameRef.current || defaultNameFor(role),
            });
            await syncPresence();
            if (role === "guest") {
              await room.publish("sync-request", {});
            } else {
              await room.publish("game", toWire(sessionRef.current));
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

      room.subscribe("new-game", (message) => {
        const data = (message.data ?? {}) as { scores?: unknown };
        handlers.current.onRemoteNewGame(readScores(data.scores));
      });

      room.subscribe("taunt", (message) => {
        const data = (message.data ?? {}) as { text?: unknown; name?: unknown };
        const text = typeof data.text === "string" ? data.text : "";
        const fromName = typeof data.name === "string" ? data.name : "Opponent";
        if (text) handlers.current.onTaunt?.(text, fromName);
      });

      room.subscribe("sync-request", () => {
        void room
          .publish("game", toWire(sessionRef.current))
          .catch(() => undefined);
      });

      room.presence.subscribe(["enter", "leave"], () => {
        void syncPresence();
      });

      // A room nobody joined — or a code that was never live — expires
      // instead of lingering as a room stuck waiting forever.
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

  // Between joining and attaching there is no phase yet; show it as linking.
  const visiblePhase: RoomPhase =
    phase === "idle" && code && role ? "connecting" : phase;

  const sendGame = useCallback((next: DamaSession) => {
    void channelRef.current
      ?.publish("game", toWire(next))
      .catch(() => undefined);
  }, []);

  const sendNewGame = useCallback((scores: DamaScores) => {
    void channelRef.current
      ?.publish("new-game", { scores })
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
