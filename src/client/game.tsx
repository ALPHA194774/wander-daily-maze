import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StrictMode } from 'react';
import type { TouchEvent as ReactTouchEvent } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { buildMaze, isOpen, neighbour, EAST, NORTH, SOUTH, WEST } from './lib/maze';
import { currentDay, daySeed, formatDay, puzzleNumber } from './lib/daily';

type Best = { day: number; steps: number };
type Streak = { count: number; lastDay: number };
type Community = { solvers: number; bestSteps: number | null; yourBest: number | null };

type Game = {
  pos: number;
  steps: number;
  trail: number[];
  got: boolean[];
  done: boolean;
};

const BEST_KEY = 'wander.best.v1';
const STREAK_KEY = 'wander.streak.v1';

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage can be unavailable inside some embeds */
  }
}

function starsFor(steps: number, par: number): number {
  if (steps <= par) return 3;
  if (steps <= par + Math.max(2, Math.ceil(par * 0.25))) return 2;
  return 1;
}

const STAR_TEXT = ['★☆☆', '★★☆', '★★★'];

export const App = () => {
  const day = useMemo(() => currentDay(), []);
  const number = puzzleNumber(day);
  const maze = useMemo(() => buildMaze(daySeed(day)), [day]);
  const size = maze.size;

  const [best, setBest] = useState<Best | null>(() => readJson<Best>(BEST_KEY));
  const [streak, setStreak] = useState<Streak | null>(() => readJson<Streak>(STREAK_KEY));
  const [game, setGame] = useState<Game>(() => ({
    pos: maze.start,
    steps: 0,
    trail: [maze.start],
    got: [false, false, false],
    done: false,
  }));
  const [help, setHelp] = useState(false);
  const [copied, setCopied] = useState(false);
  const [stats, setStats] = useState<Community | null>(null);

  const savedRef = useRef(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const move = useCallback(
    (direction: number) => {
      setGame((current) => {
        if (current.done) return current;
        if (!isOpen(maze.walls, current.pos, direction)) return current;

        const next = neighbour(size, current.pos, direction);
        if (next < 0) return current;

        const got = current.got.slice();
        const lantern = maze.lanterns.indexOf(next);
        if (lantern >= 0) got[lantern] = true;

        const steps = current.steps + 1;
        const done = next === maze.goal && got.every(Boolean);

        return {
          pos: next,
          steps,
          trail: [...current.trail, next],
          got,
          done,
        };
      });
    },
    [maze, size]
  );

  const reset = useCallback(() => {
    setGame({
      pos: maze.start,
      steps: 0,
      trail: [maze.start],
      got: [false, false, false],
      done: false,
    });
    setCopied(false);
  }, [maze.start]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const map: Record<string, number | undefined> = {
        ArrowUp: NORTH,
        ArrowRight: EAST,
        ArrowDown: SOUTH,
        ArrowLeft: WEST,
        w: NORTH,
        d: EAST,
        s: SOUTH,
        a: WEST,
      };
      const direction = map[event.key];
      if (direction === undefined) return;
      event.preventDefault();
      move(direction);
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/stats')
      .then((response) => (response.ok ? response.json() : null))
      .then((data: Community | null) => {
        if (!cancelled && data && typeof data.solvers === 'number') setStats(data);
      })
      .catch(() => {
        /* the game works offline; community numbers are a bonus */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!game.done || savedRef.current) return;
    savedRef.current = true;

    const previous = readJson<Best>(BEST_KEY);
    if (!previous || previous.day !== day || game.steps < previous.steps) {
      const nextBest: Best = { day, steps: game.steps };
      writeJson(BEST_KEY, nextBest);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot bookkeeping when the maze is solved
      setBest(nextBest);
    }

    const current = readJson<Streak>(STREAK_KEY);
    if (!current || current.lastDay !== day) {
      const count = current && current.lastDay === day - 1 ? current.count + 1 : 1;
      const nextStreak: Streak = { count, lastDay: day };
      writeJson(STREAK_KEY, nextStreak);
      setStreak(nextStreak);
    }

    fetch('/api/result', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ day, steps: game.steps }),
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: Community | null) => {
        if (data && typeof data.solvers === 'number') setStats(data);
      })
      .catch(() => {
        /* keep the local result even when the server is unreachable */
      });
  }, [game.done, game.steps, day]);

  const stars = starsFor(game.steps, maze.par);
  const lanternsFound = game.got.filter(Boolean).length;
  const bestToday = best && best.day === day ? best.steps : null;

  const share = async () => {
    const text = `Wander #${number} · ${game.steps} steps (par ${maze.par}) · ${STAR_TEXT[stars - 1]}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const onTouchStart = (event: ReactTouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    if (!touch) return;
    touchStart.current = { x: touch.clientX, y: touch.clientY };
  };

  const onTouchEnd = (event: ReactTouchEvent<HTMLDivElement>) => {
    const start = touchStart.current;
    const touch = event.changedTouches[0];
    touchStart.current = null;
    if (!start || !touch) return;

    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return;

    if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? EAST : WEST);
    else move(dy > 0 ? SOUTH : NORTH);
  };

  const cellFromTap = (index: number) => {
    if (index === game.pos) return;
    const row = Math.floor(index / size);
    const col = index % size;
    const currentRow = Math.floor(game.pos / size);
    const currentCol = game.pos % size;

    if (row === currentRow && col === currentCol + 1) move(EAST);
    else if (row === currentRow && col === currentCol - 1) move(WEST);
    else if (col === currentCol && row === currentRow + 1) move(SOUTH);
    else if (col === currentCol && row === currentRow - 1) move(NORTH);
  };

  const cells = [];
  for (let index = 0; index < size * size; index++) {
    const row = Math.floor(index / size);
    const col = index % size;
    const wall = maze.walls[index]!;
    const classes = ['cell'];

    if (col === 0 || (wall & WEST) !== 0) classes.push('wall-l');
    if (row === 0 || (wall & NORTH) !== 0) classes.push('wall-t');
    if (col === size - 1 && (wall & EAST) !== 0) classes.push('wall-r');
    if (row === size - 1 && (wall & SOUTH) !== 0) classes.push('wall-b');

    const lantern = maze.lanterns.indexOf(index);
    const isGoal = index === maze.goal;
    const isPlayer = index === game.pos;
    const inTrail = game.trail.includes(index);

    cells.push(
      <button
        key={index}
        type="button"
        onClick={() => cellFromTap(index)}
        className={`${classes.join(' ')} ${inTrail ? 'cell--trail' : ''}`}
        aria-label={`Cell ${row + 1}, ${col + 1}`}
      >
        {lantern >= 0 && (
          <span className={`lantern ${game.got[lantern] ? 'lantern--taken' : ''}`} aria-hidden="true">
            ✦
          </span>
        )}
        {isGoal && (
          <span className={`gate ${lanternsFound === 3 ? 'gate--open' : ''}`} aria-hidden="true">
            ◈
          </span>
        )}
        {isPlayer && <span className="player" aria-hidden="true" />}
      </button>
    );
  }

  return (
    <div className="game-shell">
      <div className="game-col">
        <header className="flex items-end justify-between">
          <div>
            <h1 className="text-[0.72rem] font-semibold uppercase tracking-[0.42em] text-[var(--amber)]">
              Wander
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Maze #{number} · {formatDay(day)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {streak && streak.lastDay >= day - 1 && (
              <span className="streak" title="Daily streak">
                🔥 {streak.count}
              </span>
            )}
            <button
              type="button"
              onClick={() => setHelp((value) => !value)}
              className="h-8 w-8 rounded-full border border-[var(--line)] text-sm text-[var(--muted)] transition-colors hover:text-[var(--paper)]"
              aria-label="How to play"
            >
              ?
            </button>
          </div>
        </header>

        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <Stat label="Steps" value={game.steps} />
          <Stat label="Par" value={maze.par} />
          <Stat label="Lanterns" value={`${lanternsFound}/3`} />
        </div>

        {help && (
          <div className="mt-2 rounded-xl border border-[var(--line)] bg-[var(--panel)] p-3 text-[0.78rem] leading-relaxed text-[var(--muted)]">
            Collect the <span className="text-[var(--amber)]">three lanterns</span>, then reach the{' '}
            <span className="text-[var(--paper)]">gate</span>. Every step counts — can you match par?
            Move with the arrows, swipe, or tap a neighbouring tile.
          </div>
        )}

        <div className="board-slot">
          <div
            className="board"
            style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            {cells}
          </div>
        </div>

        <div className="game-meta">
          <p className="text-center text-[0.72rem] text-[var(--muted)]">
            {bestToday !== null && !game.done
              ? `Your best today: ${bestToday} steps`
              : '\u00a0'}
          </p>
          <p className="text-center text-[0.7rem] text-[var(--muted)]">
            {stats && stats.solvers > 0
              ? `${stats.solvers} solved today${stats.bestSteps !== null ? ` · best ${stats.bestSteps} steps` : ''}`
              : 'No one has solved today yet. Set the pace.'}
          </p>
        </div>

        <div className="flex items-center justify-center gap-4">
          <div className="grid grid-cols-3 gap-1.5">
            <span />
            <Pad direction={NORTH} label="Up" onMove={move} />
            <span />
            <Pad direction={WEST} label="Left" onMove={move} />
            <button
              type="button"
              onClick={reset}
              className="pad h-11 w-11 rounded-xl border border-[var(--line)] text-[0.65rem] uppercase tracking-wider text-[var(--muted)] transition-colors hover:text-[var(--paper)]"
            >
              Reset
            </button>
            <Pad direction={EAST} label="Right" onMove={move} />
            <span />
            <Pad direction={SOUTH} label="Down" onMove={move} />
            <span />
          </div>
        </div>

        <p className="game-footer text-center text-[0.66rem] text-[var(--muted)]">
          A new maze at midnight UTC · arrows, swipe, or tap
        </p>

        {game.done && (
          <div className="won fixed inset-0 z-20 flex items-center justify-center bg-black/60 px-4">
            <div className="w-full max-w-[340px] rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 text-center shadow-2xl">
              <p className="text-[0.7rem] uppercase tracking-[0.3em] text-[var(--amber)]">Maze solved</p>
              <div className="mt-2 text-3xl tracking-[0.2em] text-[var(--amber)]">{STAR_TEXT[stars - 1]}</div>
              <p className="mt-2 text-lg font-semibold">
                {game.steps} steps
                <span className="text-[var(--muted)]"> / par {maze.par}</span>
              </p>
              <p className="mt-1 text-[0.8rem] text-[var(--muted)]">
                {stars === 3
                  ? 'Perfect route. You matched par.'
                  : stars === 2
                    ? 'Close! Par is within reach.'
                    : 'Solved. Try a tighter route tomorrow.'}
              </p>
              {streak && (
                <p className="mt-2 text-[0.8rem] text-[var(--amber)]">🔥 {streak.count} day streak</p>
              )}
              {stats && stats.solvers > 0 && (
                <p className="mt-1 text-[0.75rem] text-[var(--muted)]">
                  {stats.solvers === 1 ? 'You are first today.' : `${stats.solvers} solved today`}
                  {stats.bestSteps !== null ? ` · best ${stats.bestSteps} steps` : ''}
                </p>
              )}
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={share}
                  className="flex-1 rounded-xl bg-[var(--amber)] px-3 py-2.5 text-sm font-semibold text-[#20160c] transition-opacity hover:opacity-90"
                >
                  {copied ? 'Copied!' : 'Share result'}
                </button>
                <button
                  type="button"
                  onClick={reset}
                  className="rounded-xl border border-[var(--line)] px-3 py-2.5 text-sm text-[var(--muted)] transition-colors hover:text-[var(--paper)]"
                >
                  Again
                </button>
              </div>
              <p className="mt-3 text-[0.7rem] text-[var(--muted)]">Wander #{number} · see you tomorrow</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--panel)] px-2 py-2">
      <div className="text-[0.62rem] uppercase tracking-[0.18em] text-[var(--muted)]">{label}</div>
      <div className="text-base font-semibold tabular-nums">{value}</div>
    </div>
  );
}

function Pad({
  direction,
  label,
  onMove,
}: {
  direction: number;
  label: string;
  onMove: (direction: number) => void;
}) {
  const glyph =
    direction === NORTH ? '▲' : direction === SOUTH ? '▼' : direction === EAST ? '▶' : '◀';
  return (
    <button
      type="button"
      onClick={() => onMove(direction)}
      aria-label={label}
      className="pad h-11 w-11 rounded-xl border border-[var(--line)] text-sm text-[var(--paper)] transition-colors hover:border-[var(--amber)]"
    >
      {glyph}
    </button>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
