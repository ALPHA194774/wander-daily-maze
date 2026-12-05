import { buildMaze } from '../src/client/lib/maze.ts';

const pars: number[] = [];
for (let seed = 0; seed < 400; seed++) {
  pars.push(buildMaze(seed).par);
}
pars.sort((a, b) => a - b);
const sum = pars.reduce((a, b) => a + b, 0);
console.log({
  min: pars[0],
  p25: pars[100],
  median: pars[200],
  p75: pars[300],
  max: pars.at(-1),
  mean: (sum / pars.length).toFixed(1),
});
