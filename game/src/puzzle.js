import { BEAM_TARGET_ROTATION, DIM_MS, RING, TURN_MS } from './config.js';

const mod = (value, size) => ((value % size) + size) % size;

export function createPuzzle(random = Math.random) {
  const wedges = Array.from({ length: RING.count }, (_, index) => {
    const rotation = (BEAM_TARGET_ROTATION + 1 + Math.floor(random() * 7)) % 8;
    return { index, rotation, target: BEAM_TARGET_ROTATION, settled: false, turn: null, glow: 0 };
  });
  return {
    wedges,
    selected: 0,
    settledCount: 0,
    complete: false,
    dimming: 0,
    dimFrom: 0,
    dimTarget: 0,
    dimStarted: 0,
  };
}

export function turnWedge(puzzle, index, now) {
  const wedge = puzzle.wedges[mod(index, RING.count)];
  if (!wedge || wedge.settled || wedge.turn || puzzle.complete) return false;
  wedge.turn = { from: wedge.rotation, to: mod(wedge.rotation + 1, 8), started: now };
  return true;
}

export function settleWedge(puzzle, wedge) {
  if (wedge.settled || wedge.rotation !== wedge.target || wedge.turn) return false;
  wedge.settled = true;
  puzzle.settledCount += 1;
  puzzle.complete = puzzle.settledCount === RING.count;
  return true;
}

export function updatePuzzle(puzzle, now) {
  const newlySettled = [];
  const dimAmount = Math.min(1, Math.max(0, (now - puzzle.dimStarted) / DIM_MS));
  const dimEase = dimAmount * dimAmount * (3 - 2 * dimAmount);
  puzzle.dimming = puzzle.dimFrom + (puzzle.dimTarget - puzzle.dimFrom) * dimEase;
  for (const wedge of puzzle.wedges) {
    wedge.glow = Math.max(0, wedge.glow - 0.0015);
    if (!wedge.turn) continue;
    const amount = Math.min(1, (now - wedge.turn.started) / TURN_MS);
    const eased = 1 - Math.pow(1 - amount, 3);
    wedge.visualRotation = wedge.turn.from + (wedge.turn.to - wedge.turn.from) * eased;
    if (amount >= 1) {
      wedge.rotation = wedge.turn.to;
      wedge.visualRotation = wedge.rotation;
      wedge.turn = null;
      if (settleWedge(puzzle, wedge)) {
        wedge.glow = 1;
        puzzle.dimFrom = puzzle.dimming;
        puzzle.dimTarget = puzzle.settledCount / RING.count;
        puzzle.dimStarted = now;
        newlySettled.push(wedge.index);
      }
    }
  }
  return newlySettled;
}

export function dimmingLevel(puzzle) {
  return puzzle.dimming ?? puzzle.settledCount / RING.count;
}

export function setWedgeRotation(puzzle, index, rotation) {
  const wedge = puzzle.wedges[mod(index, RING.count)];
  wedge.rotation = mod(rotation, 8);
  wedge.visualRotation = wedge.rotation;
  wedge.turn = null;
  wedge.settled = wedge.rotation === wedge.target;
  puzzle.settledCount = puzzle.wedges.filter((item) => item.settled).length;
  puzzle.complete = puzzle.settledCount === RING.count;
  puzzle.dimming = puzzle.settledCount / RING.count;
  puzzle.dimFrom = puzzle.dimming;
  puzzle.dimTarget = puzzle.dimming;
}
