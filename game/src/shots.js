import { createRandom } from './random.js';
import { createPuzzle, setWedgeRotation } from './puzzle.js';
import { TRANSITION_MS } from './config.js';

export function stageShot(name, seed) {
  const random = createRandom(seed);
  const puzzle = createPuzzle(random);
  let screen = 'title';
  let breathStarted = 0;
  let transitionStarted = 0;
  if (name === 'play' || name === 'dim') {
    const settled = name === 'play' ? 4 : 7;
    for (let index = 0; index < puzzle.wedges.length; index += 1) {
      if (index < settled) setWedgeRotation(puzzle, index, puzzle.wedges[index].target);
      else {
        const wedge = puzzle.wedges[index];
        setWedgeRotation(puzzle, index, (wedge.target + 1 + index % 7) % 8);
      }
    }
    screen = 'play';
  }
  if (name === 'breath') {
    puzzle.wedges.forEach((wedge) => setWedgeRotation(puzzle, wedge.index, wedge.target));
    screen = 'breath';
    transitionStarted = -TRANSITION_MS;
    breathStarted = -2000;
  }
  return { puzzle, screen, breathStarted, transitionStarted };
}
