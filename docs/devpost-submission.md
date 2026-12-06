# Devpost submission — Wander

Submitted to Reddit's Game of the Day Hackathon on 2026-12-06 (status: SUBMITTED).
Project page: https://devpost.com/software/wander-az4b53

The copy below is what was entered, kept for edits before the deadline.

Feedback Awards opt-in ticked, and the Developer Feedback Survey submitted
(forms.gle/dW45UgK6SctevE756) — the opt-in is void without the survey.

Verified 2026-12-06: the demo post loads and the card renders for a logged-out
visitor on a phone (mobile data). Reddit's bot gate only triggers for headless
browsers from datacenter IPs, not for real devices.
App listing: https://developers.reddit.com/apps/wander-daily-maze
Demo post: https://www.reddit.com/r/WanderMaze/comments/1ye9wxh/wander_a_new_maze_every_day/
Public repo: https://github.com/ALPHA194774/wander-daily-maze
Demo video: https://youtu.be/xNonMsVWfjo (unlisted, 25 s).

## Project name

Wander

## Tagline

A new maze every day. Light three lanterns, reach the gate, beat par.

## Elevator pitch

Wander is a daily maze puzzle for Reddit. Every day at midnight UTC a new 9×9 maze
appears in the feed. Collect three lanterns, open the gate, and finish in as few
steps as possible. Par is computed exactly, streaks carry across days, and the
splash card shows how many players have solved today and the day's best run — so
the whole community is playing the same puzzle at the same time.

## Inspiration

Daily games work when everyone shares one puzzle and one number to compare. We
wanted something that fits in a Reddit post, takes under two minutes, and rewards
route planning rather than reflexes. A maze is the simplest object that does all
three: one correct answer, many ways to get there, and a score (steps over par)
that means something.

## What it does

- Installs one persistent custom post. The maze inside rotates at midnight UTC, so
  the same post is a new puzzle every day. The inline card shows the maze number,
  a preview, and live community stats; tapping **Play** opens the full game.
- Generates the day's maze deterministically from the UTC date, so every player
  gets the same board. No server round-trip to start playing.
- Three lanterns must be collected before the gate opens. The gate stays visibly
  closed until then.
- Scores against par, the true shortest route, computed by BFS over all six
  lantern orders. Three stars for matching par, two within 25%, one otherwise.
- Tracks a daily streak locally, so solving consecutive days builds a visible
  streak without an account.
- Publishes your step count to a per-day Redis hash and shows community stats:
  "N players solved today · best X steps" on the splash card, and where you
  landed on the win screen.
- Copies a spoiler-free result line for comments: `Wander #12 · 97 steps (par 100) · ★★☆`.
- Works with keyboard, swipe, or tap; respects `prefers-reduced-motion`.

## How we built it

- **Devvit Web 0.15** with two entrypoints: `splash.html` inline in the feed and
  `game.html` for expanded play.
- **React 19 + Vite 8** client, **Hono** server, **Redis** for daily stats.
- The maze is carved with randomised depth-first search over a `mulberry32` PRNG
  seeded by the day number, which produces a perfect maze — every cell reachable,
  exactly one path between any two cells.
- Lanterns are placed by maximising the minimum BFS distance between them, the
  start and the goal, so the route actually has to cross the board.
- Par is `min over 6 orders of (start→a→b→c→goal)` using BFS distance maps.
- The canvas is plain CSS grid, not an engine: walls are cell borders, the player
  is a CSS circle. The whole client bundle is a few KB plus React.
- Unit tests cover determinism, reachability, lantern placement and par sanity.

## Challenges

- **Fair par.** With three pickups, the shortest route is a tiny travelling
  salesman problem. BFS distance maps plus all six orders keeps it exact and
  instant (well under a millisecond per maze).
- **One maze for everyone, everywhere.** Day maths uses UTC and integer seeds, so
  timezones and DST never split the player base.
- **Reading well at any size.** The same board has to work inline in a feed card
  and expanded on desktop. The grid scales with the container; walls are borders,
  so they stay crisp at any width.

## Accomplishments we're proud of

- A real computed par that a player can hit exactly — verified by an independent
  route planner in the test harness.
- A daily loop that feels communal without needing accounts or comments: one
  puzzle, one leaderboard-free number, live solver count.
- A polished inline-to-expanded flow that feels native to Reddit.

## What we learned

- Devvit Web's entrypoint model makes a two-view game (feed card → full game) very
  cheap; the hard part is making the first view compelling enough to tap.
- Deterministic generation is a feature, not just a testing convenience: it is
  what makes "everyone plays the same puzzle" possible with no backend.

## What's next

- Weekly "gauntlet" mazes with a twist rule (dark maze, one-way doors).
- Optional comment result posting with a single tap.
- Flair rewards for streaks, and a per-subreddit all-time board.

## Built with

`devvit`, `devvit-web`, `react`, `react-dom`, `vite`, `hono`, `typescript`,
`redis`, `tailwindcss`.

## Try it

- App listing: https://developers.reddit.com/apps/wander-daily-maze
- Demo post: https://www.reddit.com/r/WanderMaze/comments/1ye9wxh/wander_a_new_maze_every_day/
- Test subreddit: r/WanderMaze (https://www.reddit.com/r/WanderMaze/)
- Public repo: https://github.com/ALPHA194774/wander-daily-maze

How to test in 30 seconds: open the demo post, tap **Play today's maze**, use the
arrow keys or swipe to collect the three ✦ lanterns, then reach the ◈ gate. The
win screen shows your steps, par, stars and streak.

## Demo video (≤ 60 seconds)

Two finished cuts are in `docs/`, both 25 s, H.264, 30 fps, silent. The 16:9 cut is
already uploaded as unlisted: **https://youtu.be/xNonMsVWfjo**

- **`docs/wander-demo-16x9.mp4`** (1920x1080) — use this on Devpost/YouTube.
  Brand copy on the left, the game on the right: title card, post card, full
  78-step perfect solve, solved screen, end card.
- **`docs/wander-demo.mp4`** (1080x1920) — the same cut, vertical, for phone,
  Shorts or a Reddit post.

The YouTube upload is the 16:9 file, unlisted. The footage is a frame-accurate 2x
capture of the exact build that runs inside Reddit: the post, the expanded board
and the win screen, with real key presses driving the solve.

The video is optional but it is the only way judges see the game without clicking
through. If you prefer the Reddit chrome on screen, record the live post yourself
(OBS, SimpleScreenRecorder or a phone) following the script below; it can be cut
the same way.

## Demo video script (≤ 60 seconds)

| Time | Shot |
| --- | --- |
| 0:00–0:08 | Reddit feed, scroll to the Wander post. "A new maze every day, right in the feed." |
| 0:08–0:15 | Tap Play, expanded board appears. "One shared puzzle. Three lanterns, one gate." |
| 0:15–0:35 | Play with arrow keys, collect lanterns, gate lights up, reach it. "Par is the shortest possible route — can you match it?" |
| 0:35–0:45 | Win screen: your steps / par, ★★★, streak. "Streaks, stars, and a spoiler-free result to share." |
| 0:45–0:55 | Back to feed card with "N players solved today · best X steps". "Everyone plays the same maze, every day." |
| 0:55–1:00 | Logo + "Wander — a new maze every day." |

## Submission checklist (rules §4)

- [ ] Registered on Devpost and joined the hackathon
- [ ] `devvit upload` done; app listing URL copied
- [ ] Public test subreddit with < 200 members, app installed
- [ ] Demo post created with the "Create a new Wander post" menu item
- [ ] Post is public and still reachable during judging (Dec 9–16)
- [ ] README.md at repo root (done)
- [ ] Text description pasted (above)
- [ ] 1-minute video uploaded to YouTube/Vimeo and linked
- [ ] Optional public repository URL added
- [ ] Optional: developer feedback survey submitted for the $200 feedback prize
