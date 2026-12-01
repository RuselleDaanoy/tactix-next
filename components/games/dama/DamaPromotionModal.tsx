"use client";

import PieceGlyph from "@/components/games/dama/PieceGlyph";
import {
  createPiece,
  DAMA_KINDS,
  type DamaKind,
  type PieceRank,
  type Player,
} from "@/utils/games/dama/engine";

type DamaPromotionModalProps = {
  player: Player;
  label: string;
  rank: PieceRank;
  onChoose: (kind: DamaKind) => void;
};

const BLURB: Record<DamaKind, string> = {
  bishop: "Slim mitre, full diagonal reach.",
  queen: "The classic crown of the board.",
  king: "Tallest silhouette on the dark squares.",
};

export default function DamaPromotionModal({
  player,
  label,
  rank,
  onChoose,
}: DamaPromotionModalProps) {
  return (
    <div
      className="modal-overlay-in fixed inset-0 z-50 flex items-center justify-center bg-ink/60 px-5 py-8 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dama-promotion-title"
    >
      <div className="modal-card-in w-full max-w-[380px] border-2 border-ink bg-paper shadow-[8px_8px_0_0_#101214]">
        <div className="flex items-center justify-between border-b-2 border-ink px-3 py-2">
          <p className="font-mono text-[9px] uppercase tracking-[0.26em] text-ink/60">
            Filipino Dama · Promotion
          </p>
          <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink/40">
            {label}
          </span>
        </div>

        <div className="px-4 pb-5 pt-4">
          <h2
            id="dama-promotion-title"
            className="text-2xl font-black leading-none tracking-[-0.05em]"
          >
            Your {rank} reached the far rank.
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-ink/65">
            Every Dama flies the full diagonal. Choose which one this piece
            becomes.
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2">
            {DAMA_KINDS.map((kind) => {
              const preview = createPiece(player, "pawn", kind);
              return (
                <button
                  key={kind}
                  type="button"
                  onClick={() => onChoose(kind)}
                  className="group flex flex-col items-center gap-2 border-2 border-ink/20 px-1.5 py-3 text-ink transition-colors hover:border-accent hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-px"
                >
                  <span
                    className={[
                      "flex h-11 w-11 items-center justify-center rounded-full border-2 border-ink",
                      player === "P1"
                        ? "bg-paper text-ink"
                        : "bg-accent text-white",
                    ].join(" ")}
                  >
                    <PieceGlyph piece={preview} className="h-6 w-6" />
                  </span>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em]">
                    {kind}
                  </span>
                  <span className="text-center text-[10px] leading-snug text-ink/55">
                    {BLURB[kind]}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="mt-4 border-t border-ink/15 pt-3 font-mono text-[9px] uppercase leading-relaxed tracking-[0.14em] text-ink/40">
            All three move and capture identically
          </p>
        </div>
      </div>
    </div>
  );
}
