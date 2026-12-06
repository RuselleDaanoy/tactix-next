"use client";

import { ChevronDown, EyeOff } from "lucide-react";

type TongItsPrivacyCurtainProps = {
  playerLabel: string;
  onReveal: () => void;
};

/** Full-screen shield between pass-and-play turns. */
export default function TongItsPrivacyCurtain({
  playerLabel,
  onReveal,
}: TongItsPrivacyCurtainProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tongits-curtain-title"
      className="curtain-in fixed inset-0 z-[70] flex flex-col items-center justify-center bg-ink px-6 text-center"
      style={{
        backgroundImage:
          "radial-gradient(circle at 50% 30%, rgba(15,157,110,0.22), transparent 55%), repeating-linear-gradient(135deg, rgba(244,242,236,0.03) 0 1px, transparent 1px 18px)",
      }}
    >
      <span className="flex h-14 w-14 items-center justify-center border-2 border-accent text-accent">
        <EyeOff className="h-6 w-6" aria-hidden />
      </span>
      <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.34em] text-accent">
        Pass &amp; play · hand hidden
      </p>
      <h2
        id="tongits-curtain-title"
        className="mt-2 text-4xl font-black leading-none tracking-[-0.05em] text-paper sm:text-5xl"
      >
        {playerLabel}&rsquo;s turn
      </h2>
      <p className="mt-4 max-w-[300px] font-mono text-[10px] uppercase tracking-[0.18em] text-paper/75">
        Pass device to {playerLabel} — Tap to reveal hand
      </p>
      <p className="mt-2 max-w-[290px] text-sm leading-relaxed text-paper/60">
        Hands stay hidden until the next player taps. Nobody else peeks.
      </p>
      <button
        type="button"
        autoFocus
        onClick={onReveal}
        className="mt-6 flex items-center justify-center gap-2 border-2 border-accent bg-accent px-5 py-3 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-white transition-colors hover:border-paper hover:bg-paper hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-px"
      >
        Tap to reveal hand
        <ChevronDown className="h-4 w-4" aria-hidden />
      </button>
      <p className="mt-8 font-mono text-[9px] uppercase tracking-[0.22em] text-paper/35">
        2-player Tong-its · no peeking
      </p>
    </div>
  );
}
