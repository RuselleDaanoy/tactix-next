import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TACTIX — Tic-Tac-Toe, Filipino Dama & Tong-its",
  description:
    "A sharp three-game arena: classic tic-tac-toe with a live scoreboard, Filipino Dama on an 8×8 board with forced longest captures and online rooms, and 2-player Tong-its with Bahay melds, Chow, Sapaw and deadwood scoring.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        {children}
        <footer className="border-t border-ink/15 px-5 py-4 text-center font-mono text-[9px] uppercase tracking-[0.18em] text-ink/45">
          <span>Developed by </span>
          <a
            href="https://instagram.com/ciar.ry"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-bold text-ink/70 hover:text-accent"
          >
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
            </svg>
            @ciar.ry
          </a>
          <span className="mx-2">·</span>
          <a
            href="https://github.com/RuselleDaanoy"
            target="_blank"
            rel="noreferrer"
            className="font-bold text-ink/70 hover:text-accent"
          >
            github.com/RuselleDaanoy
          </a>
        </footer>
      </body>
    </html>
  );
}
