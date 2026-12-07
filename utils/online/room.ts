/**
 * Room-code helpers and the small contract shared by the online lobby, the
 * Ably client and the token endpoint.
 *
 * Codes are five characters from an unambiguous alphabet, so they survive
 * being read out loud or typed with one hand.
 */

export const ROOM_CODE_LENGTH = 5;
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const CHANNEL_PREFIX = "tactix-dama";

/** Tong-its keeps its own prefix so its rooms never collide with Dama's. */
export const TONGITS_CHANNEL_PREFIX = "tactix-tongits";

/** Tic-tac-toe keeps its own prefix so its rooms never collide. */
export const TICTACTOE_CHANNEL_PREFIX = "tactix-tictactoe";

/** The host always plays Player 1 and creates the room. */
export type RoomRole = "host" | "guest";

export const MAX_NAME_LENGTH = 16;

export type StoredRoom = { code: string; role: RoomRole; name: string };

const STORAGE_KEY = "tactix:dama-room";
const TONGITS_STORAGE_KEY = "tactix:tongits-room";
const TICTACTOE_STORAGE_KEY = "tactix:tictactoe-room";

/** Falls back to the role when a player never typed a name. */
export function defaultNameFor(role: RoomRole): string {
  return role === "host" ? "Host" : "Guest";
}

/** Collapses whitespace and caps the length so names fit the scoreboard. */
export function sanitizeName(input: string): string {
  return input.replace(/\s+/g, " ").trim().slice(0, MAX_NAME_LENGTH);
}

export function createRoomCode(): string {
  const bytes = new Uint8Array(ROOM_CODE_LENGTH);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(
    bytes,
    (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length],
  ).join("");
}

export function normalizeRoomCode(input: string): string {
  return input
    .toUpperCase()
    .split("")
    .filter((char) => CODE_ALPHABET.includes(char))
    .join("")
    .slice(0, ROOM_CODE_LENGTH);
}

export function isValidRoomCode(code: string): boolean {
  return (
    code.length === ROOM_CODE_LENGTH &&
    code.split("").every((char) => CODE_ALPHABET.includes(char))
  );
}

export function roomChannelName(code: string): string {
  return `${CHANNEL_PREFIX}:${code}`;
}

/** Presence payload each player announces when they enter a room. */
export type RoomPresence = { role: RoomRole; name: string };

export function readPresenceRole(data: unknown): RoomRole | null {
  if (!data || typeof data !== "object") return null;
  const role = (data as Partial<RoomPresence>).role;
  return role === "host" || role === "guest" ? role : null;
}

/** Reads the display name a player announced, or a role-based fallback. */
export function readPresenceName(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object") return fallback;
  const raw = (data as Partial<RoomPresence>).name;
  if (typeof raw !== "string") return fallback;
  return sanitizeName(raw) || fallback;
}

/* ------------------------------------------------------------------ */
/* Session persistence, so a refresh does not drop an online game      */
/* ------------------------------------------------------------------ */

export function readStoredRoom(): StoredRoom | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredRoom>;
    if (
      typeof parsed.code !== "string" ||
      !isValidRoomCode(parsed.code) ||
      (parsed.role !== "host" && parsed.role !== "guest")
    ) {
      return null;
    }
    const name = sanitizeName(typeof parsed.name === "string" ? parsed.name : "");
    return {
      code: parsed.code,
      role: parsed.role,
      name: name || defaultNameFor(parsed.role),
    };
  } catch {
    return null;
  }
}

export function storeRoom(room: StoredRoom | null): void {
  if (typeof window === "undefined") return;
  try {
    if (room) window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(room));
    else window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Private-mode storage failures are not worth interrupting a game for.
  }
}

/* ------------------------------------------------------------------ */
/* Tong-its room helpers                                              */
/* ------------------------------------------------------------------ */

export function tongitsRoomChannelName(code: string): string {
  return `${TONGITS_CHANNEL_PREFIX}:${code}`;
}

export function ticTacToeRoomChannelName(code: string): string {
  return `${TICTACTOE_CHANNEL_PREFIX}:${code}`;
}

export function readStoredTongItsRoom(): StoredRoom | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(TONGITS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredRoom>;
    if (
      typeof parsed.code !== "string" ||
      !isValidRoomCode(parsed.code) ||
      (parsed.role !== "host" && parsed.role !== "guest")
    ) {
      return null;
    }
    const name = sanitizeName(typeof parsed.name === "string" ? parsed.name : "");
    return {
      code: parsed.code,
      role: parsed.role,
      name: name || defaultNameFor(parsed.role),
    };
  } catch {
    return null;
  }
}

export function storeTongItsRoom(room: StoredRoom | null): void {
  if (typeof window === "undefined") return;
  try {
    if (room) window.sessionStorage.setItem(TONGITS_STORAGE_KEY, JSON.stringify(room));
    else window.sessionStorage.removeItem(TONGITS_STORAGE_KEY);
  } catch {
    // Private-mode storage failures are not worth interrupting a game for.
  }
}

/* ------------------------------------------------------------------ */
/* Tic-tac-toe room helpers                                           */
/* ------------------------------------------------------------------ */

export function readStoredTicTacToeRoom(): StoredRoom | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(TICTACTOE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredRoom>;
    if (
      typeof parsed.code !== "string" ||
      !isValidRoomCode(parsed.code) ||
      (parsed.role !== "host" && parsed.role !== "guest")
    ) {
      return null;
    }
    const name = sanitizeName(typeof parsed.name === "string" ? parsed.name : "");
    return {
      code: parsed.code,
      role: parsed.role,
      name: name || defaultNameFor(parsed.role),
    };
  } catch {
    return null;
  }
}

export function storeTicTacToeRoom(room: StoredRoom | null): void {
  if (typeof window === "undefined") return;
  try {
    if (room) window.sessionStorage.setItem(TICTACTOE_STORAGE_KEY, JSON.stringify(room));
    else window.sessionStorage.removeItem(TICTACTOE_STORAGE_KEY);
  } catch {
    // Private-mode storage failures are not worth interrupting a game for.
  }
}
