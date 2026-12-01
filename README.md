# TACTIX.

A sharp two-game arena. Play classic tic-tac-toe on a 3×3 grid, or switch to Filipino Dama on an 8×8 chessboard with forced longest captures and flying kings. Dama games run locally, against the bot, or online in a private room you share with a five-character code. A top bar switches between games.

## Live game

**[Play TACTIX live →](https://tactix-next.vercel.app)**

`https://tactix-next.vercel.app`

## Screenshot

![TACTIX desktop layout with the board, series scoreboard, and briefing panel](./public/tactix-screenshot.png)

_Desktop view: the 3×3 board and scoreboard on the left, with the in-app briefing panel on the right._

## Tic-tac-toe — how it works

Tic-tac-toe in TACTIX is a local two-player game. The board is a nine-cell array, and players alternate turns starting with **X**. After every placement the game checks all eight winning lines — three rows, three columns, and two diagonals.

- **Win** — if the latest mark completes a line, the round ends, that line turns emerald, and the winning player earns a point.
- **Draw** — if all nine cells fill with no line, the round is recorded as a draw.
- **Round flow** — the winning line is held for 0.6 seconds, then a result card announces the outcome with a confetti burst for wins. After 3.6 seconds the board clears and the next round begins automatically. The **Next round** button on the card skips the wait.
- **Series score** — wins and draws accumulate in the scoreboard for the current session. **Reset series** wipes the score and starts again at round 01.
- **Infinity mode** — after a player places their fourth mark, their oldest mark retires, so the board can never fill and games always end with three in a row.

X always opens each round, regardless of who won the previous one.

## Tic-tac-toe — how to play

1. Player **X** places the first mark by clicking or tapping any empty square.
2. Players alternate placing **X** and **O**.
3. The first player to line up three marks horizontally, vertically, or diagonally wins the round.
4. If the board fills with no line, the round is a draw.
5. After each round the board clears automatically and the next round starts — no setup needed.
6. Use **Reset series** to clear the scoreboard and round count at any time.
7. Toggle **Infinity mode** for longer, never-full rounds where your oldest mark retires.

## Filipino Dama

Switch to **Dama** in the top bar for checkers with teeth: 12 pieces per side on the dark squares of an 8×8 chessboard, compulsory captures, and a rule that forces the longest jump.

### Rules as implemented

- **Board** — only the 32 dark squares are playable. Player 1 starts on rows 5–7 (bottom), Player 2 on rows 0–2 (top), and Player 1 moves first.
- **Pieces** — each side fields 12 pieces: eight pawns on the front two rows, with two rooks and two horses on the home rank (`rook, horse, horse, rook`).
- **Regular pieces** — pawns, rooks and horses all step one square diagonally forward and capture in all four diagonal directions. The chess identities are the board art; movement is pure Dama.
- **Captures** — jump an adjacent enemy piece onto the empty square directly behind it. Multi-jumps continue automatically, captured pieces leave the board only when the whole turn resolves, and a piece may never be jumped twice in one turn.
- **Mandatory majority capture** — if any capture exists, only captures are legal, and only the lines that take the maximum number of pieces are offered.
- **Promotion** — end a turn on the opponent's back rank to become a Dama, then pick your special piece: **bishop, queen or king**. All three fly the diagonals identically; the choice sets the piece's identity and art. Reaching the back rank mid-chain does not promote until the chain ends there.
- **Flying Dama** — moves any distance along a diagonal and captures from range, landing on any empty square beyond the jumped piece, then chaining further captures if available.
- **Win / draw** — win by capturing every enemy piece or leaving the opponent with no legal move. Draw on threefold repetition or 40 moves without a capture or promotion.
- **Opponents** — local two-player, the built-in bot (alpha-beta at depth 3, every forced-capture rule respected), or an online room joined by code.
- **Online** — the host creates a room, gets a five-character code, and plays the cream pieces at the bottom. The guest joins with that code from any browser and sees the board flipped. Only the player on move can touch the board, and a guest who refreshes rejoins the same room.

### How to play Dama

1. Pick **2 players**, **vs AI** or **Online** in the sidebar. In AI mode you control the cream pieces at the bottom.
2. Online: press **Create room**, copy the five-character code, and send it to your opponent. They type it into **Join**. The board unlocks when both players are in.
3. Click one of your pieces — movable pieces and any mandatory captures are outlined.
4. Click a highlighted destination. Multi-jump chains play out as one turn.
5. Reach the far rank, choose bishop, queen or king, and wipe out or immobilise the opponent.
6. Use **New game** to restart and **Rules** for the full rule sheet.

### Online play setup

Rooms are powered by [Ably](https://ably.com). The API key lives on the server and browsers only ever receive short-lived tokens.

1. Create a free Ably app at [ably.com/signup](https://ably.com/signup).
2. Copy the API key from the app's **API Keys** tab.
3. Create `.env.local` in the project root and add `ABLY_API_KEY=your-key-here` (see `.env.example`).
4. Restart the dev server — the Online tab will connect.

Without a key the lobby explains that online play is not configured; local and bot games keep working.

## Features

- Top-bar game switcher between tic-tac-toe and Filipino Dama.
- Alternating local two-player turns on a 3×3 board.
- Accurate horizontal, vertical, and diagonal win detection.
- Draw detection when the board is full.
- Live series scoreboard for X wins, O wins, and draws, with the active or winning column highlighted.
- Winning line highlighted in emerald, plus a short confetti celebration.
- Result badge card announcing the winner or draw, with automatic round advancement.
- Infinity mode with oldest-mark retirement.
- Reset series control for a fresh scoreboard.
- Sharp geometric UI with high-contrast marks, mono micro-labels, and a blueprint grid background.
- Mobile-first layout with a desktop side panel covering rules and controls.
- Screen-reader labels on cells and a polite live region for turn and result announcements.
- Filipino Dama on an 8×8 chessboard: forced captures, longest-capture majority rule, multi-jumps, and flying kings.
- Chess-identity pieces — pawn, rook and horse on a `rook, horse, horse, rook` back rank — drawn as geometric SVG glyphs.
- Promotion picker: a piece that reaches the far rank becomes a bishop, queen or king of its owner's choosing.
- Dama move hints: selected piece, legal destinations, mandatory-capture outlines, and last-move trace.
- Dama captured-piece counters, turn indicator, and win/draw result card.
- Dama opponent toggle for local two-player, an alpha-beta AI bot, or online rooms.
- Online rooms: create a code, join from another browser, live turn sync, presence, opponent-left handling, and automatic rejoin after a refresh.
- Reduced-motion support: confetti and entrance animations are skipped when requested.

## Functions

### Game logic — `utils/games/tic-tac-toe.ts`

| Function | What it does |
| --- | --- |
| `createBoard()` | Returns a fresh nine-cell board filled with `null`. |
| `getWinner(board)` | Checks the eight winning lines and returns the winning player, line, and index; otherwise `null`. |
| `playMove(board, moves, index, player, infinite)` | Rejects occupied squares, places the mark, and applies Infinity mode retirement. Returns the next board, move list, winner, and draw state. |

### Dama logic — `utils/games/dama/engine.ts`

| Function | What it does |
| --- | --- |
| `createDamaBoard()` | Fresh 8×8 board with 12 pieces per side: eight pawns plus `rook, horse, horse, rook` on the home rank. |
| `generateMoves(board, player)` | All legal moves; returns only maximum-length capture lines when a capture exists. |
| `applyMove(board, move)` | Removes captured pieces, moves the piece, and promotes on the back rank using `move.promotion` (bishop/queen/king, queen by default). |
| `getStatus(board, sideToMove, history, idlePlies)` | Resolves win (no pieces / no moves) and draw (threefold repetition / 40 quiet moves). |
| `boardKey(board, player)` | Serialises a position, including piece identity and Dama kind, for repetition tracking. |
| `chooseAiMove(board, player, depth)` | Alpha-beta search in `utils/games/dama/ai.ts`; returns the bot's chosen move and crowns queens. |

### Dama session — `utils/games/dama/session.ts`

| Function | What it does |
| --- | --- |
| `createSession()` | Starting board, side to move, repetition history, and idle counter. |
| `playTurn(session, move)` | Applies a resolved turn, flips the side to move, and rescores the position. |
| `resumeSession(...)` | Rebuilds and rescores a position that arrived from another browser. |
| `capturedCount(session, player)` | Enemy pieces `player` has taken so far. |
| `toWire(session)` / `fromWire(value)` | Serialise a session for the room, and validate a payload before trusting it. |

### Online rooms — `utils/online/room.ts`

| Function | What it does |
| --- | --- |
| `createRoomCode()` | Five characters from an unambiguous alphabet (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`). |
| `normalizeRoomCode(input)` / `isValidRoomCode(code)` | Clean up typed codes and reject incomplete ones. |
| `roomChannelName(code)` | Ably channel name for a room, `tactix-dama:CODE`. |
| `readStoredRoom()` / `storeRoom(room)` | Keep the current room in `sessionStorage` so a refresh rejoins it. |
| `useDamaRoom(...)` | `components/games/dama/useDamaRoom.ts` — token auth, presence, session publish/subscribe, and sync on join. |
| `GET /api/ably-token` | Mints a short-lived Ably token scoped to `tactix-dama:*` so the API key never reaches the browser. |

### Components

| Component | Responsibility |
| --- | --- |
| `GameSwitcher` | Top bar for choosing tic-tac-toe or Dama. |
| `TicTacToeArena` | Owns the tic-tac-toe round, series score, and result flow. |
| `DamaArena` | Owns the Dama game state, local/AI/online turns, room lifecycle, panels, and modals. |
| `DamaBoard` | Renders the 8×8 board, piece glyphs, legal targets, capture hints, and the guest's flipped view. |
| `PieceGlyph` | SVG pawn, rook, horse, bishop, queen and king silhouettes. |
| `DamaPromotionModal` | Lets the promoting player pick bishop, queen or king. |
| `DamaOnlineLobby` | Create-room, join-by-code, waiting, copy-code, and leave states. |
| `DamaRulesModal` | Scrollable rules sheet for Filipino Dama. |
| `DamaResultModal` | Win/draw card with new-game and review actions. |
| `Board` | Renders the 3×3 grid and passes play events up to the page. |
| `Square` | Renders a single cell, its mark, hover preview, winning state, and accessibility label. |
| `ScoreBoard` | Displays X wins, draws, and O wins, and highlights the relevant column. |
| `Controls` | Hosts **Reset series** and the **Infinity mode** switch. |
| `InfoPanel` | Side panel with the description, how-to-play steps, and control guide. |
| `ResultModal` | Round result badge, series score, confetti, and auto-advance countdown. |

### State — `app/page.tsx`

`app/page.tsx` is now a thin shell: it owns which game is selected and swaps between `TicTacToeArena` and `DamaArena`. Each arena owns its own state, so switching games starts that game fresh.

`TicTacToeArena` keeps the board, move history, current player, round number, winner/draw state, Infinity setting, and session scores. `DamaArena` keeps the session (board, side to move, repetition history, quiet-move counter), selection, mode, pending promotion, room code and role, and modals. Online moves are sent as whole authoritative sessions, so a reconnecting player snaps back to the same position without replaying the game.

## Project structure

```
app/
  page.tsx                      game-switcher shell
  api/ably-token/route.ts       short-lived Ably token endpoint
components/
  games/
    GameSwitcher.tsx            top game picker
    tic-tac-toe/                tic-tac-toe board, scoreboard, controls, modals
    dama/                       arena, board, piece glyphs, lobby, promotion,
                                rules, result, online room hook
utils/
  games/
    tic-tac-toe.ts              tic-tac-toe rules
    dama/
      engine.ts                 Dama rules + move validation + piece identity
      session.ts                turn bookkeeping + online wire format
      ai.ts                     Dama bot
  online/
    room.ts                     room codes, channel names, session storage
```

## Built with

Next.js (App Router) · React · TypeScript · Tailwind CSS · lucide-react · canvas-confetti · Ably
