<div align="center">

![TACTIX — tic-tac-toe and Filipino Dama](./public/tactix-banner.png)

# TACTIX.

**Two games. One sharp arena.**

Tic-tac-toe with a live series score, and Filipino Dama with forced captures,
flying kings, an AI opponent, and private online rooms.

[![Play live](https://img.shields.io/badge/PLAY_LIVE-tactix--next.vercel.app-0f9d6e?style=flat-square&labelColor=101214)](https://tactix-next.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js_16-101214?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React_19-101214?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript_5-101214?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-101214?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Ably](https://img.shields.io/badge/Ably-101214?style=flat-square&logo=ably&logoColor=white)](https://ably.com)

[Play TACTIX →](https://tactix-next.vercel.app) · [Tic-tac-toe](#tic-tac-toe) · [Filipino Dama](#filipino-dama) · [Features](#features) · [Under the hood](#under-the-hood)

</div>

---

## Two games, one arena

TACTIX is a small, opinionated arcade. A top bar swaps between a 3×3 duel and a
full 8×8 Dama board, and each game owns its own state — switch games and you get
a clean slate on the other side.

- **Tic-tac-toe** — a local two-player duel with automatic round advance, an
  optional infinity mode, and a series scoreboard.
- **Filipino Dama** — checkers with teeth: 12 pieces a side, compulsory
  captures, longest-capture majority, flying kings, and three ways to play:
  local, versus the bot, or online by room code.

---

## Tic-tac-toe

![Tic-tac-toe with a live scoreboard and briefing panel](./public/tic-tac-toe.png)

_Desktop view: the 3×3 board and series scoreboard on the left, the in-app
briefing panel on the right._

### How it works

The board is a nine-cell array and players alternate turns starting with **X**.
After every placement the game checks all eight winning lines — three rows,
three columns and two diagonals.

- **Win** — the latest mark completes a line, that line turns emerald, and the
  winning player earns a point.
- **Draw** — all nine cells fill with no line; the round is recorded as a draw.
- **Round flow** — the winning line is held for 0.6 seconds, then a result card
  announces the outcome with a confetti burst for wins. After 3.6 seconds the
  board clears and the next round begins automatically; **Next round** skips the
  wait.
- **Series score** — X wins, O wins and draws accumulate in the scoreboard for
  the session, with the active or winning column highlighted.
- **Infinity mode** — after a player places their fourth mark, their oldest mark
  retires, so the board never fills and rounds always end with three in a row.

X always opens each round, regardless of who won the previous one.

### How to play

1. Player **X** places the first mark on any empty square.
2. Players alternate placing **X** and **O**.
3. First to line up three marks across, down or diagonally wins the round.
4. If the board fills with no line, the round is a draw.
5. The board clears automatically between rounds — no setup needed.
6. Use **Reset series** to clear the score and round count at any time.
7. Toggle **Infinity mode** for long, never-full rounds.

---

## Filipino Dama

![Filipino Dama mid-game with the series scoreboard and move hints](./public/dama.png)

_Desktop view: selected pawn, legal destination, series scoreboard and the
briefing panel._

Switch to **Dama** in the top bar for checkers with teeth: 12 pieces per side on
the dark squares of an 8×8 chessboard, compulsory captures, and a rule that
forces the longest jump.

### Rules as implemented

- **Board** — only the 32 dark squares are playable. Player 1 starts on rows
  5–7 (bottom), Player 2 on rows 0–2 (top), and Player 1 moves first.
- **Pieces** — eight pawns on the front two rows, with two rooks and two horses
  on the home rank (`rook, horse, horse, rook`). The chess identities are the
  board art; movement is pure Dama.
- **Regular pieces** — pawns, rooks and horses all step one square diagonally
  forward and capture in all four diagonal directions.
- **Captures** — jump an adjacent enemy piece onto the empty square behind it.
  Multi-jumps continue automatically, captured pieces leave the board only when
  the whole turn resolves, and no piece can be jumped twice in one turn.
- **Mandatory majority capture** — if any capture exists, only captures are
  legal, and only lines that take the maximum number of pieces are offered.
- **Promotion** — end a turn on the opponent's back rank to become a Dama, then
  choose **bishop, queen or king**. All three fly the diagonals identically;
  the choice sets the piece's identity and art. Reaching the far rank mid-chain
  does not promote until the chain ends there.
- **Flying Dama** — moves any distance along a diagonal and captures from range,
  landing on any empty square beyond the jumped piece, then chaining further
  captures if available.
- **Win / draw** — win by capturing every enemy piece or leaving the opponent
  with no legal move. Draw on threefold repetition or 40 moves without a capture
  or promotion.

### How to play

1. Pick **2 players**, **vs AI** or **Online** in the sidebar. In AI mode you
   control the cream pieces at the bottom.
2. Online: type your name, press **Create room**, copy the five-character code
   and send it to your opponent. They enter their own name and the code under
   **Join**. The board unlocks when both players are in.
3. Tap one of your pieces — movable pieces and any mandatory captures are
   outlined, and legal destinations appear as dots.
4. Tap a highlighted destination. Multi-jump chains resolve as one turn.
5. Reach the far rank, choose bishop, queen or king, and wipe out or immobilise
   the opponent.
6. **Play again** starts a rematch and keeps the series score; **Rules** opens
   the full rule sheet.

### Online rooms

![Dama online lobby with name entry, create and join](./public/dama-online.png)

Rooms are private, five-character codes. Both players enter a display name, and
the name travels with them through presence, so the scoreboard, turn line and
result card read **Alice to move** instead of "Opponent". The host plays the
cream pieces at the bottom and moves first; the guest sees the board flipped.

- **Live sync** — moves are sent as whole authoritative sessions, so a
  reconnecting player snaps back to the same position without replaying the
  game.
- **Turn gate** — only the player on move can touch the board.
- **Room lifecycle** — a room exists only while it is being played. When either
  player leaves, the room closes and the other player is returned to the lobby;
  a room nobody joins expires after 90 seconds. Ably drops the channel as soon
  as its last member detaches, so codes never pile up.
- **Scorekeeping** — wins per player and draws live in the session and travel
  over the wire, so both sides always show the same series tally.
- **Names and rejoin** — the current room and your name are kept in
  `sessionStorage`, so a refresh drops you back into the same game.

Rooms are powered by [Ably](https://ably.com). The API key stays on the server;
browsers only ever receive short-lived tokens scoped to Dama channels.

---

## Features

**Tic-tac-toe**

- Alternating local two-player turns with accurate win and draw detection.
- Emerald winning-line highlight and a short confetti celebration.
- Result badge card with automatic round advance and a skip button.
- Series scoreboard for X, O and draws, plus a round counter.
- Infinity mode with oldest-mark retirement.
- Reset-series control for a fresh scoreboard.

**Filipino Dama**

- Forced captures and the longest-capture majority rule.
- Multi-jumps, flying kings, and bishop/queen/king promotion picks.
- Chess-identity pieces — pawn, rook and horse on a `rook, horse, horse, rook`
  back rank — drawn as geometric SVG silhouettes, including a hand-drawn knight.
- Move hints: selected piece, legal destinations, mandatory-capture outlines and
  a last-move trace.
- Series scoreboard with per-player win badges, draws and captured-piece counts.
- Three opponents: local two-player, an alpha-beta bot at depth 3, or an online
  room joined by code.
- Player names in the lobby, scoreboard, turn line and result card.
- Automatic room cleanup when an opponent leaves or nobody joins.

**Across the arena**

- High-contrast geometric UI, mono micro-labels and a blueprint grid background.
- Mobile-first layout with desktop side panels for rules and controls.
- Screen-reader labels and polite live regions for turns and results.
- Reduced-motion support: confetti and entrance animations are skipped when
  requested.

---

## Under the hood

```
app/
  page.tsx                    game switcher shell
  layout.tsx                  metadata, fonts, base layout
  globals.css                 theme tokens, blueprint grid, animations
  api/ably-token/route.ts     short-lived Ably token endpoint
components/
  games/
    GameSwitcher.tsx          top game picker
    tic-tac-toe/              arena, board, square, scoreboard, controls,
                              info panel, result modal
    dama/                     arena, board, piece glyphs, scoreboard, lobby,
                              promotion/rules/result modals, room hook
utils/
  games/
    tic-tac-toe.ts            tic-tac-toe rules
    dama/
      engine.ts               Dama rules, move generation, piece identity
      session.ts              turn bookkeeping, series scores, wire format
      ai.ts                   alpha-beta Dama bot
  online/
    room.ts                   codes, presence payloads, session storage
public/
  tactix-banner.png
  tic-tac-toe.png
  dama.png
  dama-online.png
```

| Module | Responsibility |
| --- | --- |
| `utils/games/tic-tac-toe.ts` | Board creation, win detection and move application, including infinity retirement. |
| `utils/games/dama/engine.ts` | Pure Dama engine: board setup, maximum-capture move generation, flying kings, promotion and status. |
| `utils/games/dama/session.ts` | Applies a resolved turn, tracks history and idle moves, updates series scores, and handles the online wire format. |
| `utils/games/dama/ai.ts` | Alpha-beta search used by the bot opponent. |
| `utils/online/room.ts` | Room-code alphabet, presence payloads, channel names, and session storage. |
| `components/games/dama/useDamaRoom.ts` | Token auth, presence with names, whole-session sync, and room teardown. |

`app/page.tsx` is a thin shell: it owns which game is selected and swaps between
`TicTacToeArena` and `DamaArena`. Each arena owns its own state, so switching
games starts that game fresh.

---

<div align="center">

**TACTIX.** — tic-tac-toe & Filipino Dama

[Play live](https://tactix-next.vercel.app) · [Back to top](#tactix)

Built with Next.js, React, TypeScript, Tailwind CSS, lucide-react,
canvas-confetti and Ably.

</div>
