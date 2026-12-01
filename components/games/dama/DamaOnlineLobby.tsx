"use client";

import { useState } from "react";
import { Loader2, Radio, Users } from "lucide-react";
import type { RoomPhase } from "@/components/games/dama/useDamaRoom";
import { normalizeRoomCode, ROOM_CODE_LENGTH } from "@/utils/online/room";

type DamaOnlineLobbyProps = {
  phase: RoomPhase;
  error: string | null;
  onCreate: () => void;
  onJoin: (code: string) => void;
};

export default function DamaOnlineLobby({
  phase,
  error,
  onCreate,
  onJoin,
}: DamaOnlineLobbyProps) {
  const [draft, setDraft] = useState("");
  const complete = normalizeRoomCode(draft).length === ROOM_CODE_LENGTH;

  return (
    <div className="border-2 border-ink bg-paper shadow-[6px_6px_0_0_#101214]">
      <div className="flex items-center justify-between border-b-2 border-ink px-3 py-2">
        <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-ink/60">
          Filipino Dama · Online
        </p>
        <span className="flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.16em] text-ink/45">
          <Radio className="h-3 w-3" aria-hidden />
          {phase === "connecting" ? "linking" : "offline"}
        </span>
      </div>

      <div className="px-4 pb-5 pt-4">
        <h2 className="text-2xl font-black leading-none tracking-[-0.05em]">
          Share a code, split the board.
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-ink/65">
          One player creates a room and reads out five characters. The other
          joins from any browser. The host takes the cream pieces and moves
          first.
        </p>

        <button
          type="button"
          onClick={onCreate}
          className="mt-4 flex w-full items-center justify-center gap-2 border-2 border-ink bg-ink px-3 py-3 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-paper transition-colors hover:border-accent hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-px"
        >
          <Users className="h-4 w-4" aria-hidden />
          Create room
        </button>

        <div className="mt-4 flex items-center gap-2">
          <span className="h-px flex-1 bg-ink/15" />
          <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-ink/40">
            or join
          </span>
          <span className="h-px flex-1 bg-ink/15" />
        </div>

        <form
          className="mt-3 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (complete) onJoin(normalizeRoomCode(draft));
          }}
        >
          <input
            value={draft}
            onChange={(event) => setDraft(normalizeRoomCode(event.target.value))}
            placeholder="CODE"
            aria-label="Room code"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={ROOM_CODE_LENGTH}
            className="min-w-0 flex-1 border-2 border-ink/25 bg-paper px-3 py-2.5 font-mono text-sm font-bold uppercase tracking-[0.3em] text-ink outline-none placeholder:text-ink/25 focus:border-accent"
          />
          <button
            type="submit"
            disabled={!complete}
            className="border-2 border-ink px-3 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink transition-colors hover:bg-ink hover:text-paper disabled:cursor-not-allowed disabled:border-ink/20 disabled:text-ink/25 disabled:hover:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Join
          </button>
        </form>

        {phase === "connecting" ? (
          <p className="mt-3 inline-flex items-center gap-1.5 font-mono text-[9px] uppercase leading-relaxed tracking-[0.12em] text-ink/55">
            <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
            Linking to the room…
          </p>
        ) : error ? (
          <p className="mt-3 font-mono text-[9px] uppercase leading-relaxed tracking-[0.12em] text-ink/55">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
