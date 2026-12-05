# Wander — a new maze every day

**Wander** is a bite-sized daily puzzle built on [Reddit's Developer Platform](https://developers.reddit.com) with Devvit Web. Every day at midnight UTC a new 9×9 maze is generated from that day's seed. Light all three lanterns, then reach the gate, in as few steps as possible.

![Wander splash](docs/screenshots/splash.png)

- **Live demo post:** https://www.reddit.com/r/WanderDaily/comments/1ydt7v6/wander_a_new_maze_every_day/
- **App listing:** https://developers.reddit.com/apps/wander-daily-maze

## How to play

1. Open the daily post. The inline card shows today's maze number, a small preview, and how many players have already solved it.
2. Tap **Play today's maze** to open the expanded game.
3. Move with the arrow keys / WASD, swipe on touch, or tap a neighbouring tile.
4. Collect the three lanterns (✦). The gate (◈) opens once all three are lit.
5. Reach the gate to finish. Your result is scored against **par**, the shortest possible route for that maze.

| Result | Stars |
| --- | --- |
| Steps equal to par | ★★★ |
| Within 25% of par | ★★☆ |
| Anything else | ★☆☆ |

Finishing also updates your **daily streak** (stored locally, so it survives between posts) and posts your step count to today's community stats.

![Board](docs/screenshots/board.png)

## What makes it a daily game

- **One shared maze per day.** The maze is derived deterministically from the UTC day number, so every player sees the same puzzle, and nobody can peek at tomorrow's.
- **Par is computed, not guessed.** A breadth-first search evaluates all six lantern orders and takes the shortest complete route. The same number is shown to every player, and matching it is always possible.
- **Community stats.** Redis keeps a per-day hash of each logged-in player's best step count. The splash shows how many players solved today and the day's best run; the win screen shows where you landed.
- **Streaks.** Local storage tracks consecutive days solved, so the habit carries across posts.
- **Spoiler-free sharing.** "Share result" copies `Wander #12 · 97 steps (par 100) · ★★☆` — the puzzle number and score, nothing that gives the route away.

![Solved](docs/screenshots/solved.png)

## Tech

- **Devvit Web 0.15** — custom post entrypoints, inline splash, expanded gameplay view.
- **React 19 + Vite 8** for the client, **Hono** for the server.
- **Redis** for the daily solver hash and best-step counter.
- **Zero runtime dependencies** beyond React: the maze generator, BFS solver and date seeding are plain TypeScript in `src/client/lib/`.

### Maze generation

`buildMaze(seed)`:

1. Seeds a small `mulberry32` PRNG with the day number.
2. Carves a perfect maze with randomised depth-first search (every cell reachable, no loops).
3. Places three lanterns by maximising the minimum distance between them, the start and the goal.
4. Computes par by BFS from the start and from each lantern, then trying all six lantern orders.

## Project structure

```
devvit.json                 app config: entrypoints, permissions, menu, triggers
assets/icon.png             app icon
tsconfig.test.json          emit config for the unit-test run
src/client/
  splash.html               inline post entrypoint
  splash.tsx                cover art, daily stats, play button
  game.html                 expanded game entrypoint
  game.tsx                  game loop, input, stars, streak, share
  index.css                 theme, board walls, animations
  lib/maze.ts               seeded perfect-maze generator + BFS par
  lib/daily.ts              UTC day maths and puzzle numbering
  lib/maze.test.ts          unit tests for the generator
src/server/
  index.ts                  Hono app
  routes/api.ts             GET /api/stats, POST /api/result
  routes/menu.ts            "Create a new Wander post"
  routes/triggers.ts        post created on install
  core/post.ts              submitCustomPost
src/shared/api.ts           request/response types
docs/                       Devpost submission copy and screenshots
```

## Commands

```bash
npm install
npm run dev          # devvit playtest: build in watch mode + install to a test subreddit
npm run build        # vite build (dist/client + dist/server)
npm run test:types   # tsc --build
npm run lint         # eslint
npm run test:unit    # maze generator unit tests
npm run deploy       # typecheck + lint + devvit upload
npm run launch       # deploy + devvit publish
```

> `npm run test:unit` compiles the generator and its tests with `tsc -p tsconfig.test.json` and runs them through `node --test`. Besides determinism, reachability and lantern placement, one test solves the puzzle independently: a BFS over `(cell, lanterns collected)` states asserts that the advertised par is exactly the shortest possible route.

## Fairness and data

- The server never trusts the client's step count beyond basic bounds; it recomputes the day and rejects results for other days.
- The only data stored server-side is `reddit username → best steps for that day`, under `wander:<day>:*` keys. No personal data, no history beyond the day's hash.
- The game works offline: if `/api/stats` is unreachable, play, par, stars and streaks still work.

## License

Based on Reddit's `devvit-template-react` (BSD-3-Clause). See `LICENSE`.
