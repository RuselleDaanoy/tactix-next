<div align="center">

![TACTIX — tic-tac-toe, Filipino Dama and Tong-its](./public/tactix%20github%20banner.png)

# TACTIX.

**Three games. One arena.**

Tic-tac-toe, Filipino Dama and Tong-its in one arcade. Tong-its online play
supports 2 players. Switch games from the top bar; each game keeps its own
state.

[![Play live](https://img.shields.io/badge/PLAY_LIVE-tactix--next.vercel.app-0f9d6e?style=flat-square&labelColor=101214)](https://tactix-next.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js_16-101214?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React_19-101214?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript_5-101214?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-101214?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Ably](https://img.shields.io/badge/Ably-101214?style=flat-square&logo=ably&logoColor=white)](https://ably.com)

[Play TACTIX →](https://tactix-next.vercel.app) · [Tic-tac-toe](#tic-tac-toe) · [Dama](#filipino-dama) · [Tong-its](#tong-its) · [Code](#under-the-hood)

</div>

---

## The three games

- **Tic-tac-toe** — local 2-player duel, automatic rounds, series score and an
  optional infinity mode.
- **Filipino Dama** — 12 pieces each, forced captures, longest-capture rule,
  flying kings, and local, bot or online play.
- **Tong-its** — 12 cards each, Bahay melds, Chow, Sapaw, Fight and deadwood
  scoring. Play a bot, pass-and-play, or online with 2 players.

---

## Tic-tac-toe

![Tic-tac-toe board and scoreboard](./public/tic-tac-toe.png)

### Rules

- The board has nine cells. **X** always starts.
- Place a mark. Three in a row, column or diagonal wins.
- A full board with no line is a draw.
- A win or draw adds to the series scoreboard.
- **Infinity mode:** after a fourth mark, the oldest mark leaves the board.

### How to play

1. **X** places the first mark.
2. Players alternate **X** and **O**.
3. Line up three marks to win.
4. The board clears for the next round automatically. **Next round** skips the
   wait.
5. **Reset series** clears the score and round count.
6. Toggle **Infinity mode** for long rounds.

---

## Filipino Dama

![Filipino Dama board and move hints](./public/dama.png)

### Rules

- Play only on the 32 dark squares of an 8×8 board. Player 1 starts at the
  bottom and moves first.
- Each side has 8 pawns, 2 rooks and 2 horses on a `rook, horse, horse, rook`
  back rank. All pieces move like Dama.
- Pieces step one square diagonally forward and capture in all four diagonal
  directions.
- Multi-jumps continue automatically. No piece can be jumped twice in one turn.
- If a capture exists, only captures are legal. Only the longest capture line is
  offered.
- End a turn on the far rank to promote. Choose **bishop, queen or king**; all
  three fly the diagonals.
- A flying Dama moves any distance diagonally and captures from range.
- Win by taking every enemy piece or leaving the opponent with no move. Draw on
  threefold repetition or 40 moves without a capture or promotion.

### How to play

1. Pick **2 players**, **vs AI** or **Online**.
2. Tap a piece. Legal moves and forced captures show as dots and outlines.
3. Tap a destination. Multi-jumps resolve as one turn.
4. Promote on the far rank, then take or block the opponent.
5. **Play again** keeps the series score. **Rules** opens the rule sheet.

### Online rooms

Rooms use private five-character codes. Names travel with presence, so the
scoreboard and result card show the player's name.

- The host plays the bottom side and moves first. The guest sees a flipped board.
- Moves sync as whole authoritative sessions, so a reconnect restores the same
  position.
- Only the player on move can touch the board.
- A room closes when either player leaves. An unjoined room expires after 90
  seconds.
- Series scores travel with the session.
- The room and name stay in `sessionStorage`, so a refresh rejoins the game.

Rooms use [Ably](https://ably.com). The API key stays on the server; browsers get
short-lived tokens.

---

## Tong-its

### Rules

- **Deck:** 52 cards. Ace = 1, 2–10 face value, Jack = 11, Queen = 12, King =
  13. Twelve cards each. A 2-player table leaves 28 in the stock. Turns rotate
  in seat order.
- **Bahay:** 3–4 cards of one rank in different suits, or 3+ consecutive cards
  of one suit. Ace is low only: A-2-3 is legal, Q-K-A is not.
- **Chow!:** instead of drawing, take the top discard if it makes a new Bahay
  with two hand cards, or extends an opponent's Bahay.
- **Sapaw:** lay cards onto any exposed Bahay, yours or the opponent's. Runs
  accept cards at either end; sets stop at four. You can select and Sapaw
  multiple cards at once.
- **Sapaw effect:** if you Sapaw on the opponent's Bahay, that opponent cannot
  call Fight on their next turn only. The next rotation clears the block.
- **Turn order:** draw or Chow, then lay Bahay or Sapaw, then discard exactly one
  card.
- **TONG-ITS!:** empty your hand through Bahay, Sapaw or the final discard to
  win the round. If every card left in hand forms a hidden Bahay at showdown,
  that is also an automatic Tong-its. Leftover cards that do not form a Bahay
  count as deadwood.
- **Fight:** at the start of your turn, before drawing, you may call Fight if you
  have an exposed Bahay and it was not sapawed this rotation. All active hands' deadwood are compared; lowest total wins.
  If the totals are equal, the player who called Fight loses. A **FIGHT!** banner
  shows before the deadwood counts.
- **Deadwood:** if the stock empties with no Tong-its, count the cards left in
  hand. Lowest total wins; a tie goes to the player who drew the last stock card.
- **Hidden Bahay:** hand cards that form a legal Bahay stay in hand but are
  excluded from deadwood automatically.

### How to play

1. Pick **vs Bot**, **Pass & Play** or **Online**.
2. Draw from the stock, or Chow! the top discard when it fits.
3. Select three or more cards and press **Bahay!**, or select cards and click an
   exposed Bahay to Sapaw. Drag also works.
4. Press **Hide** to group cards as a hidden Bahay.
5. Discard one card to end your turn.
6. Press **Fight** at the start of your turn to compare deadwood.
7. **Play again** keeps the series score. **Rules** opens the rule sheet.

### Online rooms

- Private room codes via Ably.
- Names travel through presence.
- The host plays Player 1 and moves first. The guest plays Player 2.
- The full game state syncs on every move and on every new round. Hands stay
  fixed; a new round no longer reshuffles only one side.
- Only the player on move can act.
- A room closes when a player leaves. An unjoined room expires after 90
  seconds.
- Series scores sync with the session.
- The room and name stay in `sessionStorage`, so a refresh rejoins.

---

## Features

- Win, draw and round detection for tic-tac-toe.
- Series scoreboards for all three games.
- Forced captures, multi-jumps, flying kings and promotion picks in Dama.
- Three Dama modes: local, alpha-beta bot at depth 3, and online.
- Strict Tong-its meld checks: sets, runs, Chow and Sapaw.
- Multi-card Sapaw, Sapaw effect, Fight banner and challenger-loses tie rule.
- Online Tong-its for 2 players, with 12 cards each.
- Instant Tong-its win and deadwood tie-break.
- Hidden Bahay groups excluded from deadwood.
- Smart Tong-its bot with a thinking delay.
- Pass-and-play with a privacy curtain.
- Online rooms with live sync and turn gating.
- Drag-and-drop cards for reorder, discard and Sapaw.
- Callout banners: Bahay!, Chow!, Sapaw!, TONG-ITS! and FIGHT!.
- Mobile-first layout, desktop side panels, screen-reader labels and
  reduced-motion support.
- High-contrast geometric UI with a blueprint grid background.

---

## Under the hood

```
app/
  page.tsx                    game switcher shell
  layout.tsx                  metadata, fonts, base layout
  globals.css                 theme tokens, grid, animations
  api/ably-token/route.ts     short-lived Ably token endpoint
components/games/
  GameSwitcher.tsx            top game picker
  tic-tac-toe/                arena, board, controls, scoreboard, modals
  dama/                       arena, board, pieces, lobby, modals, room hook
  tongits/                    arena, cards, melds, lobby, modals, room hook
utils/games/
  tic-tac-toe.ts              tic-tac-toe rules
  dama/                       engine, session, alpha-beta AI
  tong-its/                   deck, meld checks, engine, bot, wire format
utils/online/room.ts          room codes, presence, session storage
public/
  tactix github banner.png
  tic-tac-toe.png
  dama.png
  dama-online.png
```

| Module | Role |
| --- | --- |
| `utils/games/tic-tac-toe.ts` | Board, win detection, infinity retirement. |
| `utils/games/dama/engine.ts` | Board setup, max-capture moves, flying kings, promotion. |
| `utils/games/dama/session.ts` | Turn results, history, scores, wire format. |
| `utils/games/dama/ai.ts` | Alpha-beta Dama bot. |
| `utils/games/tong-its/deck.ts` | Deck, points, shuffle, sorting. |
| `utils/games/tong-its/meldValidator.ts` | Meld checks, extension, Chow combinations. |
| `utils/games/tong-its/engine.ts` | Turn machine, scoring, deadwood, Fight, Sapaw effect. |
| `utils/games/tong-its/aiPlayer.ts` | Tong-its bot planning and turns. |
| `utils/games/tong-its/session.ts` | Online wire validation and score reading. |
| `utils/online/room.ts` | Room codes, presence payloads, channel names. |
| `components/games/dama/useDamaRoom.ts` | Dama token auth, presence, sync, teardown. |
| `components/games/tongits/useTongItsRoom.ts` | Tong-its Ably room, full-game sync, teardown. |

`app/page.tsx` is a thin shell. It swaps between `TicTacToeArena`, `DamaArena`
and `TongItsArena`. Each arena owns its own state, so switching games starts
that game fresh.

---

<div align="center">

**TACTIX.** — tic-tac-toe, Filipino Dama & Tong-its

[Play live](https://tactix-next.vercel.app) · [Back to top](#tactix)

Next.js, React, TypeScript, Tailwind CSS, lucide-react, canvas-confetti and
Ably.

</div>
