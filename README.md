<div align="center">

![TACTIX — tic-tac-toe, Filipino Dama and Tong-its](./public/tactix-banner.png)

# TACTIX.

**Three games. One sharp arena.**

Tic-tac-toe with a live series score, Filipino Dama with forced captures,
flying kings and private online rooms, and 2-player Tong-its with Bahay melds,
Chow, Sapaw and deadwood scoring.

[![Play live](https://img.shields.io/badge/PLAY_LIVE-tactix--next.vercel.app-0f9d6e?style=flat-square&labelColor=101214)](https://tactix-next.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js_16-101214?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React_19-101214?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript_5-101214?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-101214?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Ably](https://img.shields.io/badge/Ably-101214?style=flat-square&logo=ably&logoColor=white)](https://ably.com)

[Play TACTIX →](https://tactix-next.vercel.app) · [Tic-tac-toe](#tic-tac-toe) · [Filipino Dama](#filipino-dama) · [Tong-its](#tong-its) · [Features](#features) · [Under the hood](#under-the-hood)

</div>

---

## Three games, one arena

TACTIX is a small, opinionated arcade. A top bar swaps between a 3×3 duel, a
full 8×8 Dama board and a 52-card Tong-its table, and each game owns its own
state — switch games and you get a clean slate on the other side.

- **Tic-tac-toe** — a local two-player duel with automatic round advance, an
  optional infinity mode, and a series scoreboard.
- **Filipino Dama** — checkers with teeth: 12 pieces a side, compulsory
  captures, longest-capture majority, flying kings, and three ways to play:
  local, versus the bot, or online by room code.
- **Tong-its** — the Filipino melding game: 12 cards each, 28 in the stockpile,
  Bahay melds, Chow the discard, Sapaw onto any exposed Bahay, and deadwood
  scoring. Play vs a smart bot, pass-and-play, or online by room code.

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

## Tong-its

_Desktop view: the dark tabletop, opponent fan, stockpile and discard in the
centre, your Bahay and hand below, with the briefing panel on the right._

Switch to **Tong-its** in the top bar for the Filipino melding game: twelve
cards each, a 28-card stockpile, and three ways to play — versus a smart bot,
pass-and-play with a privacy curtain, or online by room code.

### Rules as implemented

- **Deck & deal** — standard 52-card deck. Ace = 1, 2–10 face value, Jack = 11,
  Queen = 12, King = 13. Twelve cards to each player, 28 left in the stockpile.
  Player 1 draws first.
- **Bahay** — the exposed meld. Three or four cards of the same rank in
  distinct suits, or three-plus consecutive cards of one suit. The ace is
  strictly low: A-2-3 is legal, Q-K-A is not.
- **Chow!** — instead of drawing, claim the face-up discard if it completes a
  new Bahay with two hand cards, or overlaps an opponent's exposed Bahay.
- **Sapaw** — during the meld phase, lay off cards onto any exposed Bahay,
  yours or the opponent's. Runs accept cards at either end; paired sets stop at
  four cards. Overlapping an opponent's Bahay flashes a `SAPAW!` banner.
- **Every turn, in order** — draw one card or Chow! the discard, then lay any
  Bahay or Sapaw, and finish by discarding exactly one card.
- **TONG-ITS!** — the instant your last card leaves your hand, through Bahay,
  Sapaw or the final discard, you call Tong-its and take the round.
- **Fight** — at the start of your turn, before drawing, a player who has laid
  at least one Bahay may call Fight. Both hands' deadwood are compared; lowest
  total wins. If the totals are the same, the player who did not call Fight wins.
- **Deadwood** — when the stockpile empties with no Tong-its, the cards left in
  hand are counted. Lowest total wins; a tie goes to whoever drew the final card.
  Hidden Bahay cards (grouped in hand) are excluded from deadwood.
- **Hidden Bahay** — group matching cards in your hand to mark them as hidden
  melds. They stay in hand and travel with you, but are excluded from deadwood
  when Fight or an empty stockpile resolves.

### How to play

1. Pick **vs Bot**, **Pass & Play** or **Online** in the mode bar. In bot mode
   you control Player 1 (bottom); the bot thinks for a moment each turn.
2. Online: type your name, press **Create room**, copy the five-character code
   and send it to your opponent. They enter their own name and the code under
   **Join**. The table unlocks when both players are in.
3. Draw from the stockpile, or Chow! the top discard when it fits a meld.
4. Select three or more cards and press **Bahay!** to lay a meld, or drag a card
   onto an exposed Bahay to Sapaw. Group cards with **Hide** to form a hidden
   Bahay.
5. Finish every turn by discarding one card — drag it to the discard pile or
   play it out. Empty your hand for an instant Tong-its.
6. Press **Fight** at the start of your turn to force a deadwood showdown.
7. **Play again** starts a rematch and keeps the series score; **Rules** opens
   the full rule sheet.

### Online rooms

Rooms are private, five-character codes, powered by Ably. Both players enter a
display name, and the name travels through presence so the scoreboard, turn line
and result card read **Alice to move** instead of "Opponent". The host plays
Player 1 and moves first; the guest sees their own hand.

- **Live sync** — moves are sent as whole authoritative sessions, so a
  reconnecting player snaps back to the same position without replaying.
- **Turn gate** — only the player on move can touch the table.
- **Room lifecycle** — a room exists only while it is being played. When either
  player leaves, the room closes and the other player is returned to the lobby;
  a room nobody joins expires after 90 seconds.
- **Scorekeeping** — wins per player and draws live in the session and travel
  over the wire, so both sides always show the same series tally.
- **Names and rejoin** — the current room and your name are kept in
  `sessionStorage`, so a refresh drops you back into the same game.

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

**Tong-its**

- Strict meld validation: sets of 3–4 same rank in distinct suits, straight
  flushes with ace strictly low, Chow into new or opponent Bahay, Sapaw onto
  any exposed Bahay.
- Instant Tong-its win when your hand empties, plus a deadwood showdown with a
  stockpile tie-break.
- Fight call: compare deadwood at the start of a turn; ties go to the player
  who did not call Fight.
- Hidden Bahay groups stay in hand but are excluded from deadwood.
- Smart bot opponent with thinking delay and strategic meld/discard.
- Pass-and-play with a full-screen privacy curtain between turns.
- Online rooms by five-character code, live sync and turn gating.
- Drag-and-drop cards for reordering, discard and Sapaw, plus shuffling and
  draw motions.
- Callout banners for Bahay!, Chow!, Sapaw!, TONG-ITS! and FIGHT!.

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
    tongits/                  arena, playing card, meld group, scoreboard,
                              privacy curtain, rules/result modals, online
                              lobby, room hook
utils/
  games/
    tic-tac-toe.ts            tic-tac-toe rules
    dama/
      engine.ts               Dama rules, move generation, piece identity
      session.ts              turn bookkeeping, series scores, wire format
      ai.ts                   alpha-beta Dama bot
    tong-its/
      deck.ts                 deck, points, shuffle, sorting, player helpers
      meldValidator.ts        meld classification, extension, Chow combos
      engine.ts               turn machine, scoring, deadwood, Fight
      aiPlayer.ts             smart bot action planning
      session.ts              online wire validation, score reading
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
| `utils/games/tong-its/deck.ts` | Deck creation, point values, shuffle, sorting and player helpers. |
| `utils/games/tong-its/meldValidator.ts` | Meld classification, extension checks, Chow combinations and best-meld search. |
| `utils/games/tong-its/engine.ts` | Pure Tong-its engine: turn machine, scoring, deadwood, Fight and status. |
| `utils/games/tong-its/aiPlayer.ts` | Smart bot action planning and turn application. |
| `utils/games/tong-its/session.ts` | Online wire validation and score reading. |
| `utils/online/room.ts` | Room-code alphabet, presence payloads, channel names, and session storage. |
| `components/games/dama/useDamaRoom.ts` | Token auth, presence with names, whole-session sync, and room teardown. |
| `components/games/tongits/useTongItsRoom.ts` | Ably room hook for Tong-its: presence, whole-session sync and teardown. |

`app/page.tsx` is a thin shell: it owns which game is selected and swaps between
`TicTacToeArena`, `DamaArena` and `TongItsArena`. Each arena owns its own state,
so switching games starts that game fresh.

---

<div align="center">

**TACTIX.** — tic-tac-toe, Filipino Dama & Tong-its

[Play live](https://tactix-next.vercel.app) · [Back to top](#tactix)

Built with Next.js, React, TypeScript, Tailwind CSS, lucide-react,
canvas-confetti and Ably.

</div>
