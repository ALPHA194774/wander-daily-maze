export type DailyStats = {
  type: 'stats';
  day: number;
  /** Number of logged-in players who solved today's maze. */
  solvers: number;
  /** Fewest steps anyone has finished today's maze in, if anyone has. */
  bestSteps: number | null;
  /** The requesting player's own best for today, if they have finished. */
  yourBest: number | null;
};

export type ResultResponse = {
  type: 'result';
  day: number;
  solvers: number;
  bestSteps: number | null;
  yourBest: number | null;
  /** True when this submission was the player's best for today. */
  improved: boolean;
};
