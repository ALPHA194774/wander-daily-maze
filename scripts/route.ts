import { buildMaze, neighbour, NORTH, EAST, SOUTH, WEST } from '../src/client/lib/maze.ts';
import { currentDay, daySeed } from '../src/client/lib/daily.ts';

const KEYS: Record<number, string> = {
  [NORTH]: 'ArrowUp',
  [EAST]: 'ArrowRight',
  [SOUTH]: 'ArrowDown',
  [WEST]: 'ArrowLeft',
};

const DIRECTIONS = [NORTH, EAST, SOUTH, WEST];

function bfsPath(walls: Uint8Array, size: number, from: number, to: number): number[] {
  const prev = new Int32Array(size * size).fill(-2);
  prev[from] = -1;
  const queue = [from];

  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head]!;
    if (cell === to) break;
    for (const direction of DIRECTIONS) {
      if ((walls[cell]! & direction) !== 0) continue;
      const next = neighbour(size, cell, direction);
      if (next < 0 || prev[next] !== -2) continue;
      prev[next] = cell;
      queue.push(next);
    }
  }

  const path: number[] = [];
  let cell = to;
  while (cell !== from) {
    const before = prev[cell]!;
    if (before < 0) throw new Error('unreachable');
    path.push(cell);
    cell = before;
  }
  return path.reverse();
}

function keysFor(path: number[], size: number, walls: Uint8Array): string[] {
  const keys: string[] = [];
  let at = path[0]!;
  for (const next of path.slice(1)) {
    for (const direction of DIRECTIONS) {
      if ((walls[at]! & direction) === 0 && neighbour(size, at, direction) === next) {
        keys.push(KEYS[direction]!);
        break;
      }
    }
    at = next;
  }
  return keys;
}

const day = currentDay();
const maze = buildMaze(daySeed(day));
const size = maze.size;

const orders = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];

let bestKeys: string[] | null = null;
for (const order of orders) {
  const stops = [...order.map((index) => maze.lanterns[index]!), maze.goal];
  const keys: string[] = [];
  let at = maze.start;
  for (const stop of stops) {
    const path = bfsPath(maze.walls, size, at, stop);
    keys.push(...keysFor([at, ...path], size, maze.walls));
    at = stop;
  }
  if (!bestKeys || keys.length < bestKeys.length) bestKeys = keys;
}

const seq = (bestKeys ?? [])
  .map((key) => ({ ArrowUp: 'w', ArrowDown: 's', ArrowLeft: 'a', ArrowRight: 'd' })[key])
  .join('');

console.log(JSON.stringify({ day, par: maze.par, steps: bestKeys?.length, seq }));
