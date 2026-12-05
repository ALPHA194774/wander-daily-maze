import './index.css';

/* eslint-disable react-refresh/only-export-components -- this is a page entry, not a component module */

import { context, requestExpandedMode } from '@devvit/web/client';
import { useEffect, useMemo, useState } from 'react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { buildMaze, EAST, NORTH, SOUTH, WEST } from './lib/maze';
import { currentDay, daySeed, formatDay, puzzleNumber } from './lib/daily';

type Streak = { count: number; lastDay: number };
type Stats = { solvers: number; bestSteps: number | null };

const STREAK_KEY = 'wander.streak.v1';

function readStreak(day: number): Streak | null {
  try {
    const raw = localStorage.getItem(STREAK_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Streak;
    if (typeof value?.count !== 'number' || typeof value?.lastDay !== 'number') return null;
    return value.lastDay >= day - 1 ? value : null;
  } catch {
    return null;
  }
}

/** Decorative 5x5 preview of the real generator, purely for the cover art. */
function Preview({ seed }: { seed: number }) {
  const maze = useMemo(() => buildMaze(seed, 5), [seed]);
  const size = maze.size;
  const cells = [];

  for (let index = 0; index < size * size; index++) {
    const row = Math.floor(index / size);
    const col = index % size;
    const wall = maze.walls[index]!;
    const classes = ['preview-cell'];
    if (col === 0 || (wall & WEST) !== 0) classes.push('wall-l');
    if (row === 0 || (wall & NORTH) !== 0) classes.push('wall-t');
    if (col === size - 1 && (wall & EAST) !== 0) classes.push('wall-r');
    if (row === size - 1 && (wall & SOUTH) !== 0) classes.push('wall-b');
    if (maze.lanterns.includes(index)) classes.push('preview-lantern');
    if (index === maze.goal) classes.push('preview-gate');
    cells.push(<div key={index} className={classes.join(' ')} />);
  }

  return (
    <div
      className="preview"
      style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
      aria-hidden="true"
    >
      {cells}
    </div>
  );
}

const Splash = () => {
  const day = useMemo(() => currentDay(), []);
  const number = puzzleNumber(day);
  const [streak] = useState<Streak | null>(() => readStreak(day));
  const [stats, setStats] = useState<Stats | null>(null);
  // `context` is undefined when the page is opened outside Reddit (local dev).
  const username = context?.username;
  const embedded = Boolean(context);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/stats')
      .then((response) => (response.ok ? response.json() : null))
      .then((data: Stats | null) => {
        if (!cancelled && data && typeof data.solvers === 'number') setStats(data);
      })
      .catch(() => {
        /* stats are decorative; ignore offline failures */
      });

    return () => {
      cancelled = true;
    };
  }, [day]);

  return (
    <div className="relative flex min-h-full w-full justify-center bg-[var(--bg)] px-4 py-5 text-[var(--paper)]">
      <div className="flex w-full max-w-[420px] flex-col items-center text-center">
        <p className="text-[0.68rem] font-semibold uppercase tracking-[0.42em] text-[var(--amber)]">
          Wander
        </p>

        <h1 className="mt-2 text-[1.55rem] font-semibold leading-snug">
          Three lanterns.
          <br />
          One gate.
          <br />
          <span className="text-[var(--amber)]">A new maze every day.</span>
        </h1>

        <Preview seed={daySeed(day)} />

        <p className="mt-1 text-[0.8rem] text-[var(--muted)]">
          Maze #{number} · {formatDay(day)}
        </p>

        <button
          type="button"
          onClick={(event) => {
            if (!embedded) {
              window.location.href = 'game.html';
              return;
            }
            requestExpandedMode(event.nativeEvent, 'game');
          }}
          className="mt-4 w-full rounded-2xl bg-[var(--amber)] px-6 py-3 text-base font-semibold text-[#20160c] shadow-[0_10px_30px_rgba(240,166,60,0.28)] transition-transform hover:-translate-y-0.5 active:translate-y-0"
        >
          Play today&apos;s maze
        </button>

        <div className="mt-3 flex w-full flex-wrap items-center justify-center gap-2 text-[0.72rem] text-[var(--muted)]">
          <span className="chip">Arrows · swipe · tap</span>
          <span className="chip">Par-based score</span>
          {streak && <span className="chip chip--hot">🔥 {streak.count}-day streak</span>}
        </div>

        <p className="mt-4 text-[0.78rem] leading-relaxed text-[var(--muted)]">
          {stats && stats.solvers > 0 ? (
            <>
              <span className="text-[var(--paper)]">{stats.solvers}</span>{' '}
              {stats.solvers === 1 ? 'player has' : 'players have'} solved today
              {stats.bestSteps !== null && (
                <>
                  {' '}
                  · best <span className="text-[var(--paper)]">{stats.bestSteps}</span> steps
                </>
              )}
            </>
          ) : (
            <>Be the first to light all three lanterns today.</>
          )}
        </p>

        {username && (
          <p className="mt-2 text-[0.72rem] text-[var(--muted)]">
            Playing as u/{username}
          </p>
        )}

        <p className="mt-5 pt-2 text-[0.62rem] uppercase tracking-[0.22em] text-[var(--muted)]">
          Resets at midnight UTC
        </p>
      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
