import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createPuzzle, dimmingLevel, updatePuzzle } from './puzzle.js';
import { drawFrame, breathDuration } from './render.js';
import { createRandom } from './random.js';
import { stageShot } from './shots.js';

const canvas = document.querySelector('#game');
const status = document.querySelector('#status');
const context = canvas.getContext('2d', { alpha: false });
if (!context) throw new Error('Canvas 2D is not available.');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const isShot = ['start', 'play', 'dim', 'breath'].includes(shot);
const seeded = createRandom(params.get('seed') ?? 1);
const audio = createAudio();
const staged = isShot ? stageShot(shot, params.get('seed') ?? 1) : null;

const game = {
  screen: staged?.screen ?? 'title',
  puzzle: staged?.puzzle ?? createPuzzle(seeded),
  breathStarted: staged?.breathStarted ?? 0,
  transitionStarted: staged?.transitionStarted ?? 0,
  audioStarted: false,
  muted: false,
  status,
  begin() {
    this.puzzle = createPuzzle(seeded);
    this.screen = 'play';
    this.breathStarted = 0;
    this.transitionStarted = 0;
    this.status.textContent = 'The moonlit ring is ready. Turn a beam gently toward its path.';
  },
};

function resize() {
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * pixelRatio);
  canvas.height = Math.round(window.innerHeight * pixelRatio);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
}

function announceSettled(index) {
  game.status.textContent = 'A moonbeam settles. More of the ring has found its place.';
  audio.setVolume(game.puzzle.settledCount / 8);
  audio.settle(index);
}

let lastAnnouncement = 0;
function frame(now) {
  if (game.screen === 'play') {
    const settled = updatePuzzle(game.puzzle, now);
    settled.forEach(announceSettled);
    if (game.puzzle.complete) {
      game.screen = 'breath';
      game.transitionStarted = now;
      game.breathStarted = now;
      game.status.textContent = 'The lantern ring is complete. Breathe in slowly, then breathe out.';
    }
  } else if (game.screen === 'breath' && !isShot && now - game.breathStarted >= breathDuration()) {
    game.screen = 'goodnight';
    game.status.textContent = 'Good night. Press R or click to begin again.';
  }

  if (game.screen === 'play' && now - lastAnnouncement > 10000) {
    lastAnnouncement = now;
    game.status.textContent = 'The lantern is resting in the dusk. The moonbeams can wait.';
  }
  drawFrame(canvas, context, game, now);
  if (isShot && !window.__shotPaintedOnce) {
    window.__shotPaintedOnce = true;
    requestAnimationFrame(() => {
      drawFrame(canvas, context, game, performance.now());
      window.__shotReady = true;
    });
  }
  requestAnimationFrame(frame);
}

resize();
window.addEventListener('resize', resize);
createInput(canvas, game, audio);
if (game.screen === 'play') audio.setVolume(dimmingLevel(game.puzzle));
requestAnimationFrame(frame);
