export const NORTH = 1;
export const EAST = 2;
export const SOUTH = 4;
export const WEST = 8;

export type Maze = {
  size: number;
  walls: Uint8Array;
  start: number;
  goal: number;
  lanterns: [number, number, number];
  par: number;
};

/** Small, fast, deterministic PRNG. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ALL_WALLS = NORTH | EAST | SOUTH | WEST;

/** Breadth-first distances from one cell. -1 means unreachable. */
function bfs(walls: Uint8Array, size: number, from: number): Int16Array {
  const total = size * size;
  const dist = new Int16Array(total).fill(-1);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  dist[from] = 0;
  queue[tail++] = from;

  while (head < tail) {
    const cell = queue[head++]!;
    const row = Math.floor(cell / size);
    const col = cell % size;
    const wall = walls[cell]!;
    const d = dist[cell]! + 1;

    if (!(wall & NORTH) && row > 0) {
      const next = cell - size;
      if (dist[next] === -1) {
        dist[next] = d;
        queue[tail++] = next;
      }
    }
    if (!(wall & EAST) && col < size - 1) {
      const next = cell + 1;
      if (dist[next] === -1) {
        dist[next] = d;
        queue[tail++] = next;
      }
    }
    if (!(wall & SOUTH) && row < size - 1) {
      const next = cell + size;
      if (dist[next] === -1) {
        dist[next] = d;
        queue[tail++] = next;
      }
    }
    if (!(wall & WEST) && col > 0) {
      const next = cell - 1;
      if (dist[next] === -1) {
        dist[next] = d;
        queue[tail++] = next;
      }
    }
  }

  return dist;
}

export function isOpen(walls: Uint8Array, cell: number, direction: number): boolean {
  return (walls[cell]! & direction) === 0;
}

/** Returns the neighbouring cell index, or -1 if out of bounds. */
export function neighbour(size: number, cell: number, direction: number): number {
  const row = Math.floor(cell / size);
  const col = cell % size;
  if (direction === NORTH) return row > 0 ? cell - size : -1;
  if (direction === EAST) return col < size - 1 ? cell + 1 : -1;
  if (direction === SOUTH) return row < size - 1 ? cell + size : -1;
  if (direction === WEST) return col > 0 ? cell - 1 : -1;
  return -1;
}

type Neighbour = { cell: number; out: number; back: number };

/** Carve a perfect maze with randomised depth-first search. */
function carve(size: number, rnd: () => number): Uint8Array {
  const total = size * size;
  const walls = new Uint8Array(total).fill(ALL_WALLS);
  const seen = new Uint8Array(total);
  const stack: number[] = [0];
  seen[0] = 1;

  while (stack.length > 0) {
    const cell = stack[stack.length - 1]!;
    const row = Math.floor(cell / size);
    const col = cell % size;
    const options: Neighbour[] = [];

    if (row > 0 && !seen[cell - size]) options.push({ cell: cell - size, out: NORTH, back: SOUTH });
    if (col < size - 1 && !seen[cell + 1]) options.push({ cell: cell + 1, out: EAST, back: WEST });
    if (row < size - 1 && !seen[cell + size]) options.push({ cell: cell + size, out: SOUTH, back: NORTH });
    if (col > 0 && !seen[cell - 1]) options.push({ cell: cell - 1, out: WEST, back: EAST });

    if (options.length === 0) {
      stack.pop();
      continue;
    }

    const pick = options[Math.floor(rnd() * options.length)] ?? options[0]!;
    walls[cell] = walls[cell]! & ~pick.out;
    walls[pick.cell] = walls[pick.cell]! & ~pick.back;
    seen[pick.cell] = 1;
    stack.push(pick.cell);
  }

  return walls;
}

/** Pick three lanterns spread across the maze, never on start or goal. */
function placeLanterns(
  walls: Uint8Array,
  size: number,
  start: number,
  goal: number
): [number, number, number] {
  const total = size * size;
  const fromStart = bfs(walls, size, start);

  const candidates: number[] = [];
  for (let cell = 0; cell < total; cell++) {
    if (cell !== start && cell !== goal) candidates.push(cell);
  }
  candidates.sort((a, b) => {
    const da = fromStart[a] ?? -1;
    const db = fromStart[b] ?? -1;
    return db - da || a - b;
  });

  const first = candidates[0] ?? 0;
  const dFirst = bfs(walls, size, first);

  let second = candidates[0] ?? 0;
  let secondScore = -1;
  for (const cell of candidates) {
    const score = Math.min(fromStart[cell] ?? 0, dFirst[cell] ?? 0);
    if (score > secondScore) {
      secondScore = score;
      second = cell;
    }
  }

  const dSecond = bfs(walls, size, second);

  let third = candidates[0] ?? 0;
  let thirdScore = -1;
  for (const cell of candidates) {
    const score = Math.min(
      fromStart[cell] ?? 0,
      dFirst[cell] ?? 0,
      dSecond[cell] ?? 0
    );
    if (score > thirdScore) {
      thirdScore = score;
      third = cell;
    }
  }

  return [first, second, third];
}

const ORDERS: ReadonlyArray<readonly [number, number, number]> = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];

/** Shortest possible route: start -> all lanterns in the best order -> goal. */
function bestRoute(
  walls: Uint8Array,
  size: number,
  start: number,
  goal: number,
  lanterns: readonly [number, number, number]
): number {
  const fromStart = bfs(walls, size, start);
  const fromLantern = [bfs(walls, size, lanterns[0]), bfs(walls, size, lanterns[1]), bfs(walls, size, lanterns[2])];

  let best = Number.POSITIVE_INFINITY;

  for (const order of ORDERS) {
    const [a, b, c] = order;
    const first = lanterns[a]!;
    const second = lanterns[b]!;
    const third = lanterns[c]!;

    const cost =
      (fromStart[first] ?? Infinity) +
      (fromLantern[a]![second] ?? Infinity) +
      (fromLantern[b]![third] ?? Infinity) +
      (fromLantern[c]![goal] ?? Infinity);

    if (cost < best) best = cost;
  }

  return Number.isFinite(best) ? best : 0;
}

export function buildMaze(seed: number, size = 9): Maze {
  const rnd = mulberry32(seed);
  const walls = carve(size, rnd);
  const start = 0;
  const goal = size * size - 1;
  const lanterns = placeLanterns(walls, size, start, goal);
  const par = bestRoute(walls, size, start, goal, lanterns);

  return { size, walls, start, goal, lanterns, par };
}
