"use client";

import { useEffect, useRef, useState } from "react";
import { Send, Smile } from "lucide-react";

// Five expressive emotes for the radial wheel.
const EMOTES = ["😂", "😱", "😎", "👏", "🔥"] as const;

type TauntBarProps = {
  onSend: (text: string) => void;
  incoming: { text: string; name: string; at: number } | null;
  disabled?: boolean;
};

// Geometry helpers for the radial wheel.
const SLICE_COUNT = EMOTES.length;
const WHEEL_RADIUS = 84;
const SLICE_ANGLE = (2 * Math.PI) / SLICE_COUNT;

function polarToCartesian(angle: number, radius: number) {
  return {
    x: Math.cos(angle) * radius,
    y: Math.sin(angle) * radius,
  };
}

function angleForIndex(index: number) {
  // Start at the top (-90deg) and go clockwise.
  return -Math.PI / 2 + index * SLICE_ANGLE;
}

export default function TauntBar({ onSend, incoming, disabled }: TauntBarProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [activeSlice, setActiveSlice] = useState<number>(-1);
  const [sending, setSending] = useState(false);
  const lastSendRef = useRef(0);
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const holdingRef = useRef(false);
  const downPosRef = useRef<{ x: number; y: number } | null>(null);
  const justOpenedRef = useRef(false);

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || disabled || sending) return;
    const now = Date.now();
    if (now - lastSendRef.current < 1500) return; // client-side throttle
    lastSendRef.current = now;
    onSend(trimmed.slice(0, 40));
    setDraft("");
    setSending(true);
    window.setTimeout(() => setSending(false), 1500);
  };

  const closeWheel = () => {
    setOpen(false);
    setActiveSlice(-1);
    holdingRef.current = false;
  };

  const selectSlice = (index: number) => {
    if (index < 0 || index >= EMOTES.length) return;
    send(EMOTES[index]);
    closeWheel();
  };

  // Map a pointer position to a slice index based on angle from wheel center.
  const sliceFromPointer = (clientX: number, clientY: number) => {
    const el = wheelRef.current;
    if (!el) return -1;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    if (Math.hypot(dx, dy) < 18) return -1; // dead zone in center
    let angle = Math.atan2(dy, dx);
    // Normalize to [0, 2π)
    if (angle < -Math.PI / 2) angle += 2 * Math.PI;
    // Shift so index 0 starts at top.
    const shifted = (angle + Math.PI / 2 + 2 * Math.PI) % (2 * Math.PI);
    const index = Math.floor(shifted / SLICE_ANGLE);
    return Math.min(index, SLICE_COUNT - 1);
  };

  // Hold-to-select: open on pointer down, track, select on release when dragged.
  const handleTriggerPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    event.preventDefault();
    holdingRef.current = true;
    downPosRef.current = { x: event.clientX, y: event.clientY };
    justOpenedRef.current = !open;
    setOpen(true);
    setActiveSlice(sliceFromPointer(event.clientX, event.clientY));
  };

  useEffect(() => {
    if (!open) return;
    const onMove = (event: PointerEvent) => {
      if (!holdingRef.current) return;
      setActiveSlice(sliceFromPointer(event.clientX, event.clientY));
    };
    const onUp = (event: PointerEvent) => {
      if (!holdingRef.current) return;
      holdingRef.current = false;
      const start = downPosRef.current;
      const moved =
        start !== null &&
        Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8;
      const index = sliceFromPointer(event.clientX, event.clientY);
      if (moved && index >= 0) {
        selectSlice(index);
      } else {
        setActiveSlice(-1);
      }
    };
    const onClickOutside = (event: MouseEvent) => {
      if (wheelRef.current && !wheelRef.current.contains(event.target as Node)) {
        closeWheel();
      }
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    // Delay so the opening click doesn't immediately close.
    const t = window.setTimeout(() => {
      document.addEventListener("pointerdown", onClickOutside);
    }, 0);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.clearTimeout(t);
      document.removeEventListener("pointerdown", onClickOutside);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <>
      {/* Radial wheel overlay (click outside to close). */}
      {open && (
        <div
          ref={wheelRef}
          className="fixed left-1/2 top-1/2 z-40 -translate-x-1/2 -translate-y-1/2"
        >
            {/* Wheel ring */}
            <div className="relative h-48 w-48 rounded-full border-2 border-ink/20 bg-paper/90 shadow-[6px_6px_0_0_#101214] backdrop-blur-sm">
              {EMOTES.map((emoji, index) => {
                const angle = angleForIndex(index);
                const { x, y } = polarToCartesian(angle, WHEEL_RADIUS);
                const isActive = activeSlice === index;
                return (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => selectSlice(index)}
                    onMouseEnter={() => setActiveSlice(index)}
                    onMouseLeave={() => setActiveSlice((prev) => (prev === index ? -1 : prev))}
                    className={[
                      "absolute flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 text-2xl transition-transform duration-150",
                      isActive
                        ? "scale-125 border-accent bg-accent/15 shadow-[0_0_0_4px_rgba(15,157,110,0.15)]"
                        : "scale-100 border-ink/25 bg-paper hover:scale-110",
                    ].join(" ")}
                    style={{
                      left: `calc(50% + ${x}px)`,
                      top: `calc(50% + ${y}px)`,
                    }}
                    aria-label={`Send ${emoji}`}
                  >
                    {emoji}
                  </button>
                );
              })}
              {/* Center hub */}
              <div className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-ink bg-ink text-paper">
                <Smile className="h-4 w-4" aria-hidden />
              </div>
            </div>
        </div>
      )}

      {/* Compact trigger + input row. */}
      <div className="max-w-full">
        <div className="flex items-center gap-2 px-2">
          <button
            type="button"
            onPointerDown={handleTriggerPointerDown}
            onClick={() => {
              // A tap already opened the wheel on pointer down; don't toggle it closed.
              if (justOpenedRef.current) {
                justOpenedRef.current = false;
                return;
              }
              setOpen((value) => !value);
            }}
            disabled={disabled}
            aria-expanded={open}
            aria-label="Open emote wheel"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-paper text-accent transition-colors hover:bg-accent hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:border-ink/20 disabled:text-ink/30"
          >
            <Smile className="h-4 w-4" aria-hidden />
          </button>

          <form
            className="flex min-w-0 flex-1 gap-1.5"
            onSubmit={(event) => {
              event.preventDefault();
              send(draft);
            }}
          >
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Type a taunt…"
              maxLength={40}
              disabled={disabled}
              className="min-w-0 flex-1 border-2 border-ink/25 bg-paper px-2 py-1.5 font-mono text-[10px] text-ink outline-none placeholder:text-ink/30 focus:border-accent disabled:opacity-40"
              aria-label="Taunt message"
            />
            <button
              type="submit"
              disabled={disabled || sending || draft.trim().length === 0}
              aria-label="Send taunt"
              className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-ink bg-ink text-paper transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:border-ink/20 disabled:bg-ink/10 disabled:text-ink/30"
            >
              <Send className="h-3.5 w-3.5" aria-hidden />
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
