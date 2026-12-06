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
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
