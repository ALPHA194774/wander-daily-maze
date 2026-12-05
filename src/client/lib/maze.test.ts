import assert from 'node:assert/strict';
import test from 'node:test';
import { buildMaze, EAST, NORTH, SOUTH, WEST } from './maze.ts';

const SIZE = 9;

function reachable(maze: ReturnType<typeof buildMaze>): number {
  const { walls, size, start } = maze;
  const seen = new Uint8Array(size * size);
  const queue = [start];
  seen[start] = 1;
  let count = 0;

  while (queue.length > 0) {
    const cell = queue.pop()!;
    count++;
    const row = Math.floor(cell / size);
    const col = cell % size;
    const wall = walls[cell]!;

    const steps: Array<[number, number, number]> = [
      [NORTH, cell - size, row > 0 ? 1 : 0],
      [EAST, cell + 1, col < size - 1 ? 1 : 0],
      [SOUTH, cell + size, row < size - 1 ? 1 : 0],
      [WEST, cell - 1, col > 0 ? 1 : 0],
    ];

    for (const [direction, next, inBounds] of steps) {
      if (inBounds && (wall & direction) === 0 && !seen[next]) {
        seen[next] = 1;
        queue.push(next);
      }
    }
  }

  return count;
}

test('maze is deterministic for a seed', () => {
  const a = buildMaze(12345);
  const b = buildMaze(12345);
  assert.deepEqual(Array.from(a.walls), Array.from(b.walls));
  assert.deepEqual(a.lanterns, b.lanterns);
  assert.equal(a.par, b.par);
});

test('every cell is reachable from the start', () => {
  for (let seed = 0; seed < 50; seed++) {
    const maze = buildMaze(seed);
    assert.equal(reachable(maze), SIZE * SIZE, `seed ${seed}`);
  }
});

test('lanterns are distinct and never overlap start or goal', () => {
  for (let seed = 0; seed < 50; seed++) {
    const maze = buildMaze(seed);
    const set = new Set(maze.lanterns);
    assert.equal(set.size, 3, `seed ${seed}`);
    assert.ok(!set.has(maze.start), `seed ${seed} start`);
    assert.ok(!set.has(maze.goal), `seed ${seed} goal`);
  }
});

test('par is a sane, positive step count', () => {
  for (let seed = 0; seed < 50; seed++) {
    const maze = buildMaze(seed);
    assert.ok(maze.par >= 3, `seed ${seed} par ${maze.par}`);
    assert.ok(maze.par < SIZE * SIZE * 3, `seed ${seed} par ${maze.par}`);
  }
});
