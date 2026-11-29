import { CENTER, RING } from './config.js';
import { turnWedge } from './puzzle.js';

export function createInput(canvas, game, audio) {
  const pointToWedge = (event) => {
    const bounds = canvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left) * (1280 / bounds.width) - CENTER.x;
    const y = (event.clientY - bounds.top) * (720 / bounds.height) - CENTER.y;
    const distance = Math.hypot(x, y);
    if (distance < RING.inner - 24 || distance > RING.outer + 22) return -1;
    const angle = Math.atan2(y, x) + Math.PI / 2;
    return ((Math.floor((angle + Math.PI * 2) / RING.slice) % RING.count) + RING.count) % RING.count;
  };

  const activate = async () => {
    if (!game.audioStarted) {
      game.audioStarted = true;
      try {
        await audio.start();
      } catch (error) {
        game.status.textContent = `Sound could not start: ${error.message}`;
      }
    }
  };

  const onKey = (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowleft', 'arrowright', 'enter'].includes(key)) event.preventDefault();
    if (key === 'm') {
      audio.toggleMute();
      game.muted = audio.muted;
      return;
    }
    if (game.screen === 'title' && (key === ' ' || key === 'enter')) {
      void activate();
      game.begin();
      return;
    }
    if (game.screen === 'goodnight' && (key === 'r' || key === ' ' || key === 'enter')) {
      void activate();
      game.begin();
      return;
    }
    if (game.screen !== 'play') return;
    if (key === 'arrowleft' || key === 'a') game.puzzle.selected = (game.puzzle.selected + 7) % 8;
    if (key === 'arrowright' || key === 'd') game.puzzle.selected = (game.puzzle.selected + 1) % 8;
    if (key === ' ' || key === 'enter') {
      void activate();
      if (turnWedge(game.puzzle, game.puzzle.selected, performance.now())) audio.turn();
    }
  };

  const onClick = (event) => {
    if (game.screen === 'title' || game.screen === 'goodnight') {
      void activate();
      game.begin();
      return;
    }
    if (game.screen !== 'play') return;
    void activate();
    const index = pointToWedge(event);
    if (index < 0) return;
    game.puzzle.selected = index;
    if (turnWedge(game.puzzle, index, performance.now())) audio.turn();
  };

  window.addEventListener('keydown', onKey);
  canvas.addEventListener('click', onClick);
  return () => {
    window.removeEventListener('keydown', onKey);
    canvas.removeEventListener('click', onClick);
  };
}
