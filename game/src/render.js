// render.js — draws one frame of the state on the canvas: the neon field,
// the HUD, the banners, and the title / game-over overlays. It never changes
// the state; it only reads it.
import { FIELD, PADDLE, PALETTE, POWERUP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const TITLE_FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawBackground(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, PALETTE.bgTop);
  grad.addColorStop(1, PALETTE.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Faint perspective grid on the floor of the arena.
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  for (let x = 0; x <= FIELD.width; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, FIELD.hudHeight);
    ctx.lineTo(x, FIELD.height);
    ctx.stroke();
  }
  for (let y = FIELD.hudHeight; y <= FIELD.height; y += 80) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.width, y);
    ctx.stroke();
  }

  // Stars, twinkling on their own slow clock.
  for (const star of state.stars) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(state.time * 0.8 + star.phase));
    ctx.globalAlpha = tw;
    ctx.fillStyle = PALETTE.star;
    ctx.fillRect(star.x, star.y, star.r, star.r);
  }
  ctx.globalAlpha = 1;
}

function drawBricks(ctx, state) {
  for (const brick of state.bricks) {
    ctx.save();
    ctx.shadowColor = brick.color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = brick.color;
    ctx.globalAlpha = 0.92;
    rr(ctx, brick.x, brick.y, brick.w, brick.h, 5);
    ctx.fill();
    ctx.shadowBlur = 0;
    // A lighter core stripe, brighter on tougher bricks.
    ctx.globalAlpha = brick.hp >= 2 ? 0.5 : 0.28;
    ctx.fillStyle = '#ffffff';
    rr(ctx, brick.x + 6, brick.y + 4, brick.w - 12, 6, 3);
    ctx.fill();
    if (brick.core) {
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(brick.x + brick.w / 2, brick.y + 8);
      ctx.lineTo(brick.x + brick.w / 2 + 5, brick.y + brick.h / 2);
      ctx.lineTo(brick.x + brick.w / 2, brick.y + brick.h - 8);
      ctx.lineTo(brick.x + brick.w / 2 - 5, brick.y + brick.h / 2);
      ctx.closePath();
      ctx.fill();
    }
    if (brick.flash > 0) {
      ctx.globalAlpha = Math.min(1, brick.flash * 8);
      ctx.fillStyle = '#ffffff';
      rr(ctx, brick.x, brick.y, brick.w, brick.h, 5);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawDrones(ctx, state) {
  for (const drone of state.drones) {
    ctx.save();
    ctx.translate(drone.x + drone.w / 2, drone.y + drone.h / 2);
    ctx.shadowColor = '#fb7185';
    ctx.shadowBlur = 16;
    ctx.fillStyle = drone.flash > 0 ? '#ffffff' : '#e11d48';
    ctx.beginPath();
    ctx.moveTo(-drone.w / 2, -drone.h / 2);
    ctx.lineTo(drone.w / 2, -drone.h / 2);
    ctx.lineTo(drone.w / 2 - 8, drone.h / 2);
    ctx.lineTo(-drone.w / 2 + 8, drone.h / 2);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    // The eye: it tracks the paddle.
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, 1, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.arc(0, 1, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPaddle(ctx, state) {
  const paddle = state.paddle;
  const blink = paddle.invuln > 0 && Math.floor(state.time * 12) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.35;
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 18;
  const grad = ctx.createLinearGradient(paddle.x, 0, paddle.x + paddle.w, 0);
  grad.addColorStop(0, '#0ea5e9');
  grad.addColorStop(0.5, '#e0f2fe');
  grad.addColorStop(1, '#0ea5e9');
  ctx.fillStyle = grad;
  rr(ctx, paddle.x, FIELD.paddleY, paddle.w, PADDLE.height, PADDLE.corner);
  ctx.fill();
  ctx.shadowBlur = 0;
  // Laser cannons when the laser power-up is live.
  if (paddle.laserTimer > 0) {
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(paddle.x + 6, FIELD.paddleY - 8, 8, 10);
    ctx.fillRect(paddle.x + paddle.w - 14, FIELD.paddleY - 8, 8, 10);
  }
  ctx.restore();

  // The shield: a crackling net across the bottom of the field.
  if (paddle.shield) {
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.25 * Math.sin(state.time * 6);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#34d399';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.height - 6);
    ctx.lineTo(FIELD.width, FIELD.height - 6);
    ctx.stroke();
    ctx.restore();
  }
}

function drawBalls(ctx, state) {
  for (const ball of state.balls) {
    // A short motion trail, drawn from the velocity.
    ctx.save();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.5)';
    ctx.lineWidth = ball.r;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ball.x - ball.vx * 0.03, ball.y - ball.vy * 0.03);
    ctx.lineTo(ball.x, ball.y);
    ctx.stroke();
    ctx.shadowColor = '#67e8f9';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#f0fdff';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBolts(ctx, state) {
  for (const bolt of state.bolts) {
    ctx.save();
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#a5f3fc';
    rr(ctx, bolt.x, bolt.y, 6, 18, 3);
    ctx.fill();
    ctx.restore();
  }
  for (const bolt of state.ebolts) {
    ctx.save();
    ctx.shadowColor = '#ff2d78';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#ff2d78';
    ctx.beginPath();
    ctx.arc(bolt.x + bolt.w / 2, bolt.y + bolt.h / 2, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe4e6';
    ctx.beginPath();
    ctx.arc(bolt.x + bolt.w / 2, bolt.y + bolt.h / 2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPowerups(ctx, state) {
  for (const p of state.powerups) {
    const bobX = Math.sin(p.bob) * 3;
    ctx.save();
    ctx.translate(bobX, 0);
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = p.color;
    rr(ctx, p.x, p.y, p.w, p.h, 10);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0b1020';
    ctx.font = `bold 13px ${TITLE_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.label, p.x + p.w / 2, p.y + p.h / 2 + 0.5);
    ctx.restore();
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function drawFloats(ctx, state) {
  ctx.save();
  ctx.font = `bold 16px ${TITLE_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}

function drawHearts(ctx, x, y, lives) {
  ctx.save();
  ctx.font = '20px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < lives; i += 1) {
    ctx.fillStyle = '#ff2d78';
    ctx.shadowColor = '#ff2d78';
    ctx.shadowBlur = 8;
    ctx.fillText('♥', x + i * 26, y);
  }
  ctx.restore();
}

function drawHud(ctx, state) {
  // Top strip.
  ctx.save();
  ctx.fillStyle = 'rgba(5, 8, 24, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.hudHeight);
  ctx.fillStyle = 'rgba(125, 211, 252, 0.25)';
  ctx.fillRect(0, FIELD.hudHeight - 1, FIELD.width, 1);

  ctx.textBaseline = 'middle';
  // Lives, top-left.
  drawHearts(ctx, 24, 26, state.lives);
  ctx.font = `600 13px ${TITLE_FONT}`;
  ctx.fillStyle = PALETTE.hudDim;
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', 24, 50);
  if (state.paddle.shield) {
    ctx.fillStyle = '#34d399';
    ctx.fillText('SHIELD', 96, 50);
  }

  // Score, top-centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = `600 13px ${TITLE_FONT}`;
  ctx.fillText('SCORE', FIELD.width / 2, 16);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 30px ${TITLE_FONT}`;
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 42);
  if (state.combo > 1 && state.comboTimer > 0) {
    ctx.fillStyle = '#fbbf24';
    ctx.font = `bold 14px ${TITLE_FONT}`;
    ctx.fillText(`COMBO x${state.combo}`, FIELD.width / 2, 58);
  }

  // Wave and best, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = `600 13px ${TITLE_FONT}`;
  ctx.fillText('WAVE', FIELD.width - 24, 16);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = `bold 26px ${TITLE_FONT}`;
  ctx.fillText(String(state.wave), FIELD.width - 24, 40);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = `600 12px ${TITLE_FONT}`;
  ctx.fillText(`HI ${String(Math.max(state.hi, state.score)).padStart(6, '0')}`, FIELD.width - 24, 58);
  ctx.restore();

  // Live power-up timers, as chips under the strip.
  const chips = [];
  if (state.paddle.wideTimer > 0) chips.push(['WIDE', state.paddle.wideTimer, PADDLE.wideSeconds, '#22d3ee']);
  if (state.paddle.laserTimer > 0) chips.push(['LASER', state.paddle.laserTimer, PADDLE.laserSeconds, '#fbbf24']);
  if (state.slowTimer > 0) chips.push(['SLOW', state.slowTimer, 6, '#a78bfa']);
  chips.forEach(([label, left, total, color], i) => {
    const x = 24 + i * 110;
    const y = FIELD.hudHeight + 12;
    ctx.save();
    ctx.fillStyle = 'rgba(5, 8, 24, 0.6)';
    rr(ctx, x, y, 96, 20, 10);
    ctx.fill();
    ctx.fillStyle = color;
    rr(ctx, x + 4, y + 14, 88 * Math.max(0, left / total), 3, 1.5);
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.font = `bold 11px ${TITLE_FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${label} ${Math.ceil(left)}s`, x + 8, y + 8);
    ctx.restore();
  });
}

function drawBanner(ctx, state) {
  if (!state.banner) return;
  const alpha = Math.min(1, state.banner.timer * 2);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#e0f2fe';
  ctx.font = `bold 54px ${TITLE_FONT}`;
  ctx.fillText(state.banner.text, FIELD.width / 2, FIELD.height / 2 - 20);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#7dd3fc';
  ctx.font = `600 20px ${TITLE_FONT}`;
  ctx.fillText(state.banner.sub, FIELD.width / 2, FIELD.height / 2 + 28);
  ctx.restore();
}

function drawTitle(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 4, 18, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.shadowColor = PALETTE.titleA;
  ctx.shadowBlur = 32;
  ctx.fillStyle = '#e0f2fe';
  ctx.font = `bold 92px ${TITLE_FONT}`;
  ctx.fillText('NEON', FIELD.width / 2, 250);
  ctx.shadowColor = PALETTE.titleB;
  ctx.fillStyle = '#ffe4e6';
  ctx.fillText('BREAKER', FIELD.width / 2, 348);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#7dd3fc';
  ctx.font = `600 22px ${TITLE_FONT}`;
  ctx.fillText('BREAKOUT  ×  ARENA SHOOTER', FIELD.width / 2, 402);

  ctx.font = `16px ${TITLE_FONT}`;
  ctx.fillStyle = '#cbd5e1';
  const lines = [
    'MOUSE or ← → / A D — move the paddle      SPACE / CLICK — launch & fire',
    'Break every brick. Blast the hunter drones. Catch the falling capsules:',
    'W wide paddle · M multiball · L laser · S shield · T slow ball · + extra life',
    'Drones shoot back — a plasma hit costs a life. Clear the wall to reach the next wave.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, 462 + i * 28));

  ctx.fillStyle = '#fbbf24';
  ctx.font = `bold 24px ${TITLE_FONT}`;
  const blink = 0.65 + 0.35 * Math.sin(state.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillText('CLICK  OR  PRESS  ENTER  TO  START', FIELD.width / 2, 620);
  ctx.globalAlpha = 1;
  if (state.hi > 0) {
    ctx.fillStyle = '#7dd3fc';
    ctx.font = `600 18px ${TITLE_FONT}`;
    ctx.fillText(`BEST  ${state.hi}`, FIELD.width / 2, 664);
  }
  ctx.fillStyle = '#64748b';
  ctx.font = `13px ${TITLE_FONT}`;
  ctx.fillText('P pause · M mute · fully offline, no downloads, no accounts', FIELD.width / 2, 740);
  ctx.restore();
}

function drawGameOver(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 4, 18, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.shadowColor = '#ff2d78';
  ctx.shadowBlur = 28;
  ctx.fillStyle = '#ffe4e6';
  ctx.font = `bold 72px ${TITLE_FONT}`;
  ctx.fillText('GAME OVER', FIELD.width / 2, 260);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#7dd3fc';
  ctx.font = `600 20px ${TITLE_FONT}`;
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 330);
  ctx.fillStyle = '#e0f2fe';
  ctx.font = `bold 64px ${TITLE_FONT}`;
  ctx.fillText(String(state.score), FIELD.width / 2, 400);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = `20px ${TITLE_FONT}`;
  ctx.fillText(`Wave reached: ${state.wave}    ·    Bricks broken: ${state.stats.bricks}    ·    Drones down: ${state.stats.drones}`, FIELD.width / 2, 470);
  if (state.score >= state.hi && state.score > 0) {
    ctx.fillStyle = '#fbbf24';
    ctx.font = `bold 22px ${TITLE_FONT}`;
    ctx.fillText('★ NEW BEST ★', FIELD.width / 2, 516);
  }
  const blink = 0.65 + 0.35 * Math.sin(state.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#fbbf24';
  ctx.font = `bold 24px ${TITLE_FONT}`;
  ctx.fillText('PRESS  ENTER  OR  CLICK  TO  PLAY  AGAIN', FIELD.width / 2, 580);
  ctx.restore();
}

function drawServeHint(ctx, state) {
  if (!state.serving || state.screen !== SCREEN_PLAY) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(state.time * 4);
  ctx.fillStyle = '#e0f2fe';
  ctx.font = `bold 18px ${TITLE_FONT}`;
  ctx.fillText('SPACE / CLICK TO LAUNCH', FIELD.width / 2, FIELD.paddleY - 56);
  ctx.restore();
}

/** Draw the whole frame. */
export function render(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() * 2 - 1) * state.shake, (Math.random() * 2 - 1) * state.shake);
  }
  drawBackground(ctx, state);
  drawBricks(ctx, state);
  drawDrones(ctx, state);
  drawPowerups(ctx, state);
  drawBolts(ctx, state);
  drawPaddle(ctx, state);
  drawBalls(ctx, state);
  drawParticles(ctx, state);
  drawFloats(ctx, state);
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(52, 211, 153, ${state.flash})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  ctx.restore();

  drawHud(ctx, state);
  drawBanner(ctx, state);
  drawServeHint(ctx, state);
  if (state.screen === SCREEN_TITLE) drawTitle(ctx, state);
  if (state.screen === SCREEN_OVER) drawGameOver(ctx, state);
  if (state.paused && state.screen === SCREEN_PLAY) {
    ctx.save();
    ctx.fillStyle = 'rgba(4, 4, 18, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e0f2fe';
    ctx.font = `bold 48px ${TITLE_FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2);
    ctx.font = `20px ${TITLE_FONT}`;
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText('P TO RESUME', FIELD.width / 2, FIELD.height / 2 + 44);
    ctx.restore();
  }
}
