import { BREATH_IN_MS, BREATH_OUT_MS, BREATHS, CENTER, HEIGHT, PALETTE, RING, STARS, TRANSITION_MS, WIDTH } from './config.js';
import { dimmingLevel } from './puzzle.js';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((channel, index) => Math.round(channel + (b[index] - channel) * t));
const color = (rgb, alpha = 1) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;

function drawBackground(ctx, now, level) {
  const darkness = Math.min(1, level * 0.88);
  const top = mix(PALETTE.skyTop, PALETTE.deepTop, darkness);
  const bottom = mix(PALETTE.skyBottom, PALETTE.deepBottom, darkness);
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, color(top));
  gradient.addColorStop(1, color(bottom));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const haze = ctx.createRadialGradient(CENTER.x, CENTER.y, 30, CENTER.x, CENTER.y, 430);
  haze.addColorStop(0, color([76, 91, 126], 0.14 * (1 - darkness)));
  haze.addColorStop(1, color([40, 54, 91], 0));
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  STARS.forEach(([x, y, radius], index) => {
    const twinkle = 0.62 + 0.3 * Math.sin(now / 1700 + index * 1.7);
    const alpha = (0.62 + twinkle * 0.28) * (1 - darkness * 0.48);
    ctx.beginPath();
    ctx.arc(x, y + Math.sin(now / 7400 + index) * 5, radius, 0, TAU);
    ctx.fillStyle = color([215, 224, 232], alpha);
    ctx.fill();
    if (index % 5 === 1) {
      ctx.beginPath();
      ctx.arc(x, y + Math.sin(now / 7400 + index) * 5, radius * 3.8, 0, TAU);
      ctx.fillStyle = color([207, 220, 234], alpha * 0.12);
      ctx.fill();
    }
  });

  const moonY = 156 + darkness * 36;
  ctx.save();
  ctx.shadowColor = color(PALETTE.moon, 0.25 * (1 - darkness * 0.65));
  ctx.shadowBlur = 28;
  ctx.fillStyle = color(mix(PALETTE.moon, [95, 107, 134], darkness * 0.58));
  ctx.beginPath();
  ctx.arc(1040, moonY, 42, 0, TAU);
  ctx.fill();
  const skyAtMoon = mix(
    mix(PALETTE.skyTop, PALETTE.deepTop, darkness),
    mix(PALETTE.skyBottom, PALETTE.deepBottom, darkness),
    moonY / HEIGHT,
  );
  ctx.shadowBlur = 0;
  ctx.fillStyle = color(skyAtMoon);
  ctx.beginPath();
  ctx.arc(1059, moonY - 17, 39, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = color([213, 220, 227], 0.3 * (1 - darkness * 0.5));
  ctx.font = '12px Georgia, serif';
  ctx.fillText('quiet water', 72, 664);
  ctx.fillStyle = color([213, 220, 227], 0.2 * (1 - darkness * 0.45));
  ctx.fillText('the long way home', 1054, 664);
}

function drawLantern(ctx, now, level, complete = false) {
  const { x, y } = CENTER;
  const warmth = 1 - level * 0.65;
  const breathe = complete ? 0.08 * Math.sin(now / 900) : 0;
  const halo = ctx.createRadialGradient(x, y, 4, x, y, 230 * (1 - level * 0.32));
  halo.addColorStop(0, color(PALETTE.gold, 0.2 * warmth + breathe));
  halo.addColorStop(0.32, color([226, 173, 100], 0.09 * warmth));
  halo.addColorStop(1, color(PALETTE.gold, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(x - 250, y - 250, 500, 500);

  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = color(PALETTE.gold, 0.6 * warmth);
  ctx.shadowBlur = 35 * warmth;
  ctx.fillStyle = color([240, 197, 126], 0.94);
  ctx.beginPath();
  ctx.moveTo(-25, -36);
  ctx.quadraticCurveTo(-31, -8, -24, 22);
  ctx.quadraticCurveTo(0, 37, 24, 22);
  ctx.quadraticCurveTo(31, -8, 25, -36);
  ctx.quadraticCurveTo(0, -49, -25, -36);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = color([255, 232, 183], 0.72);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-18, -33);
  ctx.quadraticCurveTo(-11, -1, -18, 24);
  ctx.moveTo(18, -33);
  ctx.quadraticCurveTo(11, -1, 18, 24);
  ctx.stroke();
  ctx.strokeStyle = color([224, 179, 116], 0.76);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-27, -36);
  ctx.quadraticCurveTo(0, -46, 27, -36);
  ctx.moveTo(-25, 23);
  ctx.quadraticCurveTo(0, 35, 25, 23);
  ctx.stroke();
  ctx.fillStyle = color([255, 235, 192], 0.76);
  ctx.beginPath();
  ctx.ellipse(0, -3, 5, 15, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawBeamPath(ctx, level, complete, now) {
  const alpha = complete ? 0.53 + 0.08 * Math.sin(now / 800) : 0.15 * (1 - level * 0.45);
  ctx.save();
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, (RING.inner + RING.outer) / 2, 0, TAU);
  ctx.strokeStyle = color(PALETTE.beam, alpha);
  ctx.lineWidth = complete ? 5 : 2;
  ctx.shadowColor = color(PALETTE.beam, alpha);
  ctx.shadowBlur = complete ? 18 : 8;
  ctx.stroke();
  ctx.restore();
}

function drawWedge(ctx, wedge, puzzle, now, level) {
  const index = wedge.index;
  const angle = -Math.PI / 2 + index * RING.slice;
  const selected = puzzle.selected === index;
  const rotation = (wedge.visualRotation ?? wedge.rotation) * RING.slice;
  const centerAngle = angle + RING.slice / 2;
  const inner = RING.inner + 5;
  const outer = RING.outer - 5;

  ctx.save();
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, outer, angle + 0.025, angle + RING.slice - 0.025);
  ctx.arc(CENTER.x, CENTER.y, inner, angle + RING.slice - 0.025, angle + 0.025, true);
  ctx.closePath();
  ctx.fillStyle = wedge.settled
    ? color([153, 195, 205], 0.12 + wedge.glow * 0.13)
    : color([128, 150, 178], selected ? 0.13 : 0.065);
  ctx.fill();
  ctx.lineWidth = selected ? 2 : 1;
  ctx.strokeStyle = wedge.settled
    ? color(PALETTE.beam, 0.46 + wedge.glow * 0.28)
    : color([167, 191, 212], selected ? 0.48 : 0.22);
  ctx.stroke();
  if (selected) {
    ctx.shadowColor = color(PALETTE.beam, 0.24);
    ctx.shadowBlur = 16;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  const mid = (inner + outer) / 2;
  const markAngle = centerAngle + rotation;
  const tangent = markAngle + Math.PI / 2;
  const beamAlpha = wedge.settled ? 0.92 : 0.43 + selected * 0.22;
  ctx.lineCap = 'round';
  ctx.lineWidth = wedge.settled ? 3 : 2;
  ctx.strokeStyle = color(PALETTE.beam, beamAlpha);
  ctx.shadowColor = color(PALETTE.beam, wedge.settled ? 0.48 : 0.18);
  ctx.shadowBlur = wedge.settled ? 12 : 4;
  ctx.beginPath();
  ctx.moveTo(CENTER.x + Math.cos(markAngle) * (mid - 20), CENTER.y + Math.sin(markAngle) * (mid - 20));
  ctx.lineTo(CENTER.x + Math.cos(markAngle) * (mid + 20), CENTER.y + Math.sin(markAngle) * (mid + 20));
  ctx.stroke();
  ctx.shadowBlur = 0;
  for (const endpoint of [-1, 1]) {
    const distance = mid + endpoint * 20;
    ctx.beginPath();
    ctx.arc(CENTER.x + Math.cos(markAngle) * distance, CENTER.y + Math.sin(markAngle) * distance, 3.1, 0, TAU);
    ctx.fillStyle = color(wedge.settled ? PALETTE.gold : PALETTE.beam, beamAlpha);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(CENTER.x + Math.cos(centerAngle) * (outer + 17), CENTER.y + Math.sin(centerAngle) * (outer + 17));
  ctx.rotate(centerAngle + Math.PI / 2);
  ctx.font = '14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = wedge.settled ? color(PALETTE.beam, 0.77) : color(PALETTE.muted, 0.54 - level * 0.18);
  ctx.fillText(wedge.settled ? '✦' : '·', 0, 0);
  ctx.restore();
  ctx.restore();
}

export function drawLanternRing(ctx, puzzle, now, level = dimmingLevel(puzzle), complete = puzzle.complete) {
  drawBackground(ctx, now, level);
  drawBeamPath(ctx, level, complete, now);
  puzzle.wedges.forEach((wedge) => drawWedge(ctx, wedge, puzzle, now, level));
  drawLantern(ctx, now, level, complete);
  drawProgress(ctx, puzzle.settledCount, level);
}

function drawProgress(ctx, settled, level) {
  const x = WIDTH / 2 - 38;
  const y = 680;
  for (let index = 0; index < 8; index += 1) {
    ctx.beginPath();
    ctx.arc(x + index * 11, y, 2.4, 0, TAU);
    ctx.fillStyle = index < settled
      ? color(PALETTE.gold, 0.75 - level * 0.2)
      : color(PALETTE.muted, 0.25);
    ctx.fill();
  }
}

function drawBrand(ctx, subtitle, now, level = 0) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color(PALETTE.ink, 0.96);
  ctx.font = '44px Georgia, "Times New Roman", serif';
  ctx.fillText('Lullock', WIDTH / 2, 64);
  ctx.fillStyle = color(PALETTE.muted, 0.91);
  ctx.font = 'italic 17px Georgia, "Times New Roman", serif';
  ctx.fillText(subtitle, WIDTH / 2, 99);
  ctx.textAlign = 'left';
}

function drawButton(ctx, label, y) {
  const width = 228;
  const x = (WIDTH - width) / 2;
  ctx.beginPath();
  ctx.roundRect(x, y - 25, width, 50, 25);
  ctx.fillStyle = 'rgba(217,198,161,0.12)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(230,216,190,0.48)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = color(PALETTE.ink, 0.94);
  ctx.font = '16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, WIDTH / 2, y);
  ctx.textAlign = 'left';
}

export function drawTitle(ctx, puzzle, now) {
  drawLanternRing(ctx, puzzle, now, 0, false);
  ctx.fillStyle = 'rgba(12,17,34,0.25)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawBrand(ctx, 'A little light finds its way around the night.', now);
  ctx.fillStyle = color(PALETTE.ink, 0.92);
  ctx.font = '18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Turn the moonbeam pieces until they find one another.', WIDTH / 2, 574);
  ctx.fillStyle = color(PALETTE.muted, 0.82);
  ctx.font = '15px Georgia, serif';
  ctx.fillText('click or press Space to begin', WIDTH / 2, 612);
  ctx.textAlign = 'left';
}

export function drawPlay(ctx, puzzle, now, muted) {
  const level = dimmingLevel(puzzle);
  drawLanternRing(ctx, puzzle, now, level);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color(PALETTE.ink, 0.86);
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Click a wedge, or arrows + Space, to turn it. No hurry.', WIDTH / 2, 46);
  ctx.textAlign = 'right';
  ctx.fillStyle = color(PALETTE.muted, 0.62);
  ctx.font = '12px Georgia, serif';
  ctx.fillText(muted ? 'M · sound off' : 'M · sound on', WIDTH - 48, 42);
  ctx.textAlign = 'left';
}

export function drawBreathing(ctx, puzzle, now, breathStarted, transitionStarted) {
  const level = dimmingLevel(puzzle);
  drawLanternRing(ctx, puzzle, now, level, true);
  const elapsed = Math.max(0, now - breathStarted);
  const transition = Math.min(1, Math.max(0, (now - transitionStarted) / TRANSITION_MS));
  ctx.fillStyle = `rgba(6,10,23,${0.9 * transition})`;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const cycleMs = BREATH_IN_MS + BREATH_OUT_MS;
  const cycle = Math.min(BREATHS - 1, Math.floor(elapsed / cycleMs));
  const phase = elapsed - cycle * cycleMs;
  const growing = phase < BREATH_IN_MS;
  const fraction = growing ? phase / BREATH_IN_MS : (phase - BREATH_IN_MS) / BREATH_OUT_MS;
  const eased = growing
    ? (1 - Math.cos(Math.PI * fraction)) / 2
    : (1 + Math.cos(Math.PI * fraction)) / 2;
  const radius = 70 + eased * 55;
  const glow = ctx.createRadialGradient(WIDTH / 2, 340, radius * 0.25, WIDTH / 2, 340, radius * 1.7);
  glow.addColorStop(0, `rgba(235,202,145,${0.22 * transition})`);
  glow.addColorStop(1, 'rgba(235,202,145,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(WIDTH / 2 - 210, 130, 420, 420);
  ctx.beginPath();
  ctx.arc(WIDTH / 2, 340, radius, 0, TAU);
  ctx.fillStyle = `rgba(225,206,171,${0.09 * transition})`;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = `rgba(233,214,177,${0.65 * transition})`;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color(PALETTE.ink, 0.96 * transition);
  ctx.font = '34px Georgia, serif';
  ctx.fillText(growing ? 'breathe in...' : 'breathe out...', WIDTH / 2, 517);
  ctx.fillStyle = color(PALETTE.muted, 0.72 * transition);
  ctx.font = '15px Georgia, serif';
  ctx.fillText('let the night grow quiet', WIDTH / 2, 554);
  ctx.textAlign = 'left';
}

export function drawGoodnight(ctx, puzzle, now) {
  const level = dimmingLevel(puzzle);
  drawBackground(ctx, now, level);
  drawLantern(ctx, now, level, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color(PALETTE.ink, 0.96);
  ctx.font = '38px Georgia, serif';
  ctx.fillText('good night', WIDTH / 2, 483);
  ctx.fillStyle = color(PALETTE.muted, 0.84);
  ctx.font = '16px Georgia, serif';
  ctx.fillText('may the small light stay with you', WIDTH / 2, 523);
  drawButton(ctx, 'begin again', 586);
  ctx.fillStyle = color(PALETTE.muted, 0.62);
  ctx.font = '13px Georgia, serif';
  ctx.fillText('press R or click to return', WIDTH / 2, 633);
  ctx.textAlign = 'left';
}

export function drawFrame(canvas, ctx, game, now) {
  const scale = Math.min(canvas.width / WIDTH, canvas.height / HEIGHT);
  const x = (canvas.width - WIDTH * scale) / 2;
  const y = (canvas.height - HEIGHT * scale) / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#090d1c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, x, y);
  if (game.screen === 'title') drawTitle(ctx, game.puzzle, now);
  else if (game.screen === 'play') drawPlay(ctx, game.puzzle, now, game.muted);
  else if (game.screen === 'breath') drawBreathing(ctx, game.puzzle, now, game.breathStarted, game.transitionStarted);
  else drawGoodnight(ctx, game.puzzle, now);
}

export function breathDuration() {
  return (BREATH_IN_MS + BREATH_OUT_MS) * BREATHS;
}
