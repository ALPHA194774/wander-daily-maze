import { Hono } from 'hono';
import { reddit, redis } from '@devvit/web/server';
import type { DailyStats, ResultResponse } from '../../shared/api';

type ErrorResponse = {
  status: 'error';
  message: string;
};

const DAY_MS = 86_400_000;
const MAX_STEPS = 10_000;

const today = (): number => Math.floor(Date.now() / DAY_MS);

const usersKey = (day: number): string => `wander:${day}:users`;
const bestKey = (day: number): string => `wander:${day}:best`;

function parseSteps(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value)) return null;
  if (value < 1 || value > MAX_STEPS) return null;
  return value;
}

function toNumber(value: string | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

async function readStats(day: number, username: string | undefined): Promise<DailyStats> {
  const [solvers, best, mine] = await Promise.all([
    redis.hLen(usersKey(day)),
    redis.get(bestKey(day)),
    username ? redis.hGet(usersKey(day), username) : Promise.resolve(undefined),
  ]);

  return {
    type: 'stats',
    day,
    solvers,
    bestSteps: toNumber(best),
    yourBest: toNumber(mine),
  };
}

export const api = new Hono();

api.get('/stats', async (c) => {
  const day = today();

  try {
    const username = await reddit.getCurrentUsername();
    return c.json<DailyStats>(await readStats(day, username));
  } catch (error) {
    console.error(`Stats error for day ${day}:`, error);
    return c.json<ErrorResponse>(
      { status: 'error', message: 'Could not load today\u2019s stats' },
      500
    );
  }
});

api.post('/result', async (c) => {
  const day = today();
  const body = await c.req
    .json<{ day?: unknown; steps?: unknown }>()
    .catch(() => null);
  const steps = parseSteps(body?.steps);
  const claimedDay = typeof body?.day === 'number' ? body.day : day;

  if (steps === null) {
    return c.json<ErrorResponse>({ status: 'error', message: 'Invalid step count' }, 400);
  }
  if (claimedDay !== day) {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'That maze is no longer open' },
      400
    );
  }

  try {
    const username = await reddit.getCurrentUsername();
    const key = usersKey(day);

    let improved = false;
    if (username) {
      const previous = await redis.hGet(key, username);
      const previousSteps = toNumber(previous);
      if (previousSteps === null || steps < previousSteps) {
        await redis.hSet(key, { [username]: String(steps) });
        improved = true;
      }
    }

    const previousBest = await redis.get(bestKey(day));
    const previousBestSteps = toNumber(previousBest);
    if (previousBestSteps === null || steps < previousBestSteps) {
      await redis.set(bestKey(day), String(steps));
    }

    const stats = await readStats(day, username);
    return c.json<ResultResponse>({ ...stats, type: 'result', improved });
  } catch (error) {
    console.error(`Result error for day ${day}:`, error);
    return c.json<ErrorResponse>({ status: 'error', message: 'Could not save result' }, 500);
  }
});
