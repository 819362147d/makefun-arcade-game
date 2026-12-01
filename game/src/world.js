// world.js — the whole simulation: the paddle, the balls, the brick wall,
// the hunter drones, the power-ups, the scoring and the lives. It knows
// nothing about the canvas or the keyboard; main.js feeds it input and
// render.js draws the state it produces. A fixed step and a seeded RNG make
// a staged scene reproducible.
import { BALL, BOLT, BRICKS, DRONE, FIELD, FX, PADDLE, POWERUP, RULES, SCORE } from './config.js';
import { makeRng, rangeFloat } from './random.js';
import { buildBricks, burst, floatText, maybeDrop, spawnDrone } from './entities.js';
import { sfx } from './audio.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'playing';
export const SCREEN_OVER = 'over';

const STEP = 1 / 120;

/** A fresh state: title screen, attract-mode field behind it. */
export function createState(seed = 1) {
  const rng = makeRng(seed);
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({ x: rng() * FIELD.width, y: rng() * FIELD.height, r: 0.6 + rng() * 1.6, phase: rng() * Math.PI * 2 });
  }
  const state = {
    seed,
    rng,
    screen: SCREEN_TITLE,
    paused: false,
    time: 0,
    score: 0,
    hi: 0,
    lives: RULES.startLives,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    paddle: {
      x: FIELD.width / 2 - PADDLE.width / 2,
      w: PADDLE.width,
      laserTimer: 0,
      wideTimer: 0,
      shield: false,
      invuln: 0,
    },
    balls: [],
    bricks: [],
    drones: [],
    bolts: [],
    ebolts: [],
    powerups: [],
    particles: [],
    floats: [],
    stars,
    shake: 0,
    flash: 0,
    banner: null,
    serving: true,
    fireCooldown: 0,
    droneTimer: 6,
    waveClearTimer: 0,
    slowTimer: 0,
    stats: { bricks: 0, drones: 0, shots: 0 },
  };
  startWave(state, 1);
  serveBall(state);
  return state;
}

/** Put one ball on the paddle, waiting for launch. */
export function serveBall(state) {
  const paddle = state.paddle;
  state.balls = [{
    x: paddle.x + paddle.w / 2,
    y: FIELD.paddleY - BALL.radius - 1,
    vx: 0,
    vy: 0,
    r: BALL.radius,
    stuck: true,
  }];
  state.serving = true;
}

export function ballSpeed(state) {
  const base = Math.min(BALL.baseSpeed + (state.wave - 1) * BALL.speedPerWave, BALL.maxSpeed);
  return state.slowTimer > 0 ? base * BALL.slowScale : base;
}

function setBallSpeed(state, ball, angle) {
  const speed = ballSpeed(state);
  ball.vx = Math.sin(angle) * speed;
  ball.vy = -Math.cos(angle) * speed;
}

function launchBall(state, ball) {
  const offset = (ball.x - (state.paddle.x + state.paddle.w / 2)) / (state.paddle.w / 2);
  setBallSpeed(state, ball, offset * 0.5);
  ball.stuck = false;
  state.serving = false;
  sfx.launch();
}

/** Build wave `n` and show its banner. */
export function startWave(state, n) {
  state.wave = n;
  state.bricks = buildBricks(n, state.rng);
  state.drones = [];
  state.ebolts = [];
  state.bolts = [];
  state.powerups = [];
  state.droneTimer = 5 + state.rng() * 3;
  state.waveClearTimer = 0;
  state.banner = { text: `WAVE ${n}`, sub: n === 1 ? 'BREAK THEM ALL' : 'FASTER. MEANER.', timer: 1.6 };
}

/** Start a brand-new run from the title screen. */
export function resetRun(state) {
  state.score = 0;
  state.lives = RULES.startLives;
  state.combo = 0;
  state.comboTimer = 0;
  state.stats = { bricks: 0, drones: 0, shots: 0 };
  state.paddle.laserTimer = 0;
  state.paddle.wideTimer = 0;
  state.paddle.shield = false;
  state.paddle.invuln = 0;
  state.slowTimer = 0;
  state.particles = [];
  state.floats = [];
  state.screen = SCREEN_PLAY;
  state.paused = false;
  startWave(state, 1);
  serveBall(state);
}

function addScore(state, points, x, y, color) {
  state.score += points;
  if (x !== undefined) floatText(state.floats, x, y, `+${points}`, color ?? '#e0f2fe');
}

function breakBrick(state, brick) {
  brick.hp -= 1;
  brick.flash = 0.12;
  if (brick.hp > 0) {
    sfx.core();
    burst(state.particles, brick.x + brick.w / 2, brick.y + brick.h / 2, brick.color, 6, 160);
    return false;
  }
  // The attract mode behind the title breaks bricks for show, but only a
  // real run scores, builds a combo, or counts the break.
  if (state.screen === SCREEN_PLAY) {
    state.combo = state.comboTimer > 0 ? state.combo + 1 : 1;
    state.comboTimer = SCORE.comboWindow;
    const points = SCORE.brick + SCORE.comboStep * state.combo;
    addScore(state, points, brick.x + brick.w / 2, brick.y, brick.color);
    state.stats.bricks += 1;
  }
  burst(state.particles, brick.x + brick.w / 2, brick.y + brick.h / 2, brick.color, 16, 260);
  state.shake = Math.max(state.shake, FX.shakeBrick);
  if (brick.maxHp >= 3) sfx.core();
  else sfx.brick(state.combo);
  const drop = maybeDrop(state.rng, brick.x + brick.w / 2, brick.y + brick.h);
  if (drop) state.powerups.push(drop);
  return true;
}

function destroyDrone(state, drone) {
  if (state.screen === SCREEN_PLAY) {
    addScore(state, SCORE.drone, drone.x + drone.w / 2, drone.y, '#fbbf24');
    state.stats.drones += 1;
  }
  burst(state.particles, drone.x + drone.w / 2, drone.y + drone.h / 2, '#fb7185', 26, 320);
  burst(state.particles, drone.x + drone.w / 2, drone.y + drone.h / 2, '#fbbf24', 14, 200);
  state.shake = Math.max(state.shake, FX.shakeDrone);
  sfx.droneDown();
}

function applyPowerup(state, kind) {
  const paddle = state.paddle;
  if (kind === 'wide') {
    paddle.wideTimer = PADDLE.wideSeconds;
    paddle.w = PADDLE.width * PADDLE.wideScale;
  } else if (kind === 'laser') {
    paddle.laserTimer = PADDLE.laserSeconds;
  } else if (kind === 'shield') {
    paddle.shield = true;
  } else if (kind === 'slow') {
    state.slowTimer = BALL.slowSeconds;
  } else if (kind === 'life') {
    state.lives = Math.min(state.lives + 1, RULES.maxLives);
    sfx.life();
    return;
  } else if (kind === 'multi') {
    const src = state.balls.find((b) => !b.stuck) ?? state.balls[0];
    if (src && state.balls.length < BALL.maxBalls) {
      for (const angle of [-0.5, 0.5]) {
        const speed = ballSpeed(state);
        const baseAngle = Math.atan2(src.vx, -src.vy);
        state.balls.push({
          x: src.x,
          y: src.y,
          vx: Math.sin(baseAngle + angle) * speed,
          vy: -Math.cos(baseAngle + angle) * speed,
          r: BALL.radius,
          stuck: false,
        });
      }
    }
  }
  sfx.power();
}

function loseLife(state, cause) {
  state.lives -= 1;
  state.combo = 0;
  state.comboTimer = 0;
  state.paddle.invuln = RULES.hurtInvulnerable;
  state.shake = Math.max(state.shake, FX.shakeLose);
  burst(state.particles, state.paddle.x + state.paddle.w / 2, FIELD.paddleY, '#fb7185', 30, 340);
  if (state.lives <= 0) {
    state.screen = SCREEN_OVER;
    state.hi = Math.max(state.hi, state.score);
    sfx.gameOver();
    return;
  }
  sfx.lose();
  state.balls = [];
  state.ebolts = [];
  state.powerups = [];
  state.paddle.laserTimer = 0;
  state.paddle.wideTimer = 0;
  state.paddle.w = PADDLE.width;
  serveBall(state);
}

/** Which side a moving circle hit a rectangle on, from its previous spot. */
function hitSide(prevX, prevY, r, rect) {
  if (prevY + r <= rect.y) return 'top';
  if (prevY - r >= rect.y + rect.h) return 'bottom';
  if (prevX + r <= rect.x) return 'left';
  if (prevX - r >= rect.x + rect.w) return 'right';
  return 'top';
}

function circleHitsRect(x, y, r, rect) {
  const cx = Math.max(rect.x, Math.min(x, rect.x + rect.w));
  const cy = Math.max(rect.y, Math.min(y, rect.y + rect.h));
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy < r * r;
}

function bounceBallOffRect(ball, prevX, prevY, rect) {
  const side = hitSide(prevX, prevY, ball.r, rect);
  if (side === 'top') {
    ball.y = rect.y - ball.r;
    ball.vy = -Math.abs(ball.vy);
  } else if (side === 'bottom') {
    ball.y = rect.y + rect.h + ball.r;
    ball.vy = Math.abs(ball.vy);
  } else if (side === 'left') {
    ball.x = rect.x - ball.r;
    ball.vx = -Math.abs(ball.vx);
  } else {
    ball.x = rect.x + rect.w + ball.r;
    ball.vx = Math.abs(ball.vx);
  }
}

function stepBall(state, ball, dt) {
  const prevX = ball.x;
  const prevY = ball.y;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  if (ball.x - ball.r < 0) {
    ball.x = ball.r;
    ball.vx = Math.abs(ball.vx);
    sfx.wall();
  } else if (ball.x + ball.r > FIELD.width) {
    ball.x = FIELD.width - ball.r;
    ball.vx = -Math.abs(ball.vx);
    sfx.wall();
  }
  if (ball.y - ball.r < FIELD.hudHeight) {
    ball.y = FIELD.hudHeight + ball.r;
    ball.vy = Math.abs(ball.vy);
    sfx.wall();
  }

  // Paddle: bounce with an angle set by where it lands on the paddle.
  const paddle = state.paddle;
  if (ball.vy > 0 && ball.y + ball.r >= FIELD.paddleY && ball.y - ball.r < FIELD.paddleY + PADDLE.height
    && ball.x > paddle.x - ball.r && ball.x < paddle.x + paddle.w + ball.r) {
    const offset = Math.max(-1, Math.min(1, (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2)));
    const speed = Math.hypot(ball.vx, ball.vy);
    const angle = offset * 1.05;
    ball.vx = Math.sin(angle) * speed;
    ball.vy = -Math.cos(angle) * speed;
    ball.y = FIELD.paddleY - ball.r - 0.5;
    sfx.paddle();
    burst(state.particles, ball.x, FIELD.paddleY, '#22d3ee', 5, 120);
  }

  // Bricks.
  for (let i = state.bricks.length - 1; i >= 0; i -= 1) {
    const brick = state.bricks[i];
    if (!circleHitsRect(ball.x, ball.y, ball.r, brick)) continue;
    bounceBallOffRect(ball, prevX, prevY, brick);
    if (breakBrick(state, brick)) state.bricks.splice(i, 1);
    break;
  }

  // Drones.
  for (let i = state.drones.length - 1; i >= 0; i -= 1) {
    const drone = state.drones[i];
    if (!circleHitsRect(ball.x, ball.y, ball.r, drone)) continue;
    bounceBallOffRect(ball, prevX, prevY, drone);
    drone.hp -= 1;
    drone.flash = 0.12;
    if (drone.hp <= 0) {
      destroyDrone(state, drone);
      state.drones.splice(i, 1);
    } else {
      sfx.core();
    }
    break;
  }

  // Below the field: shield saves it once, else the ball is gone.
  if (ball.y - ball.r > FIELD.height) {
    if (state.paddle.shield) {
      state.paddle.shield = false;
      ball.y = FIELD.height - ball.r - 1;
      ball.vy = -Math.abs(ball.vy);
      state.flash = FX.flashShield;
      state.shake = Math.max(state.shake, FX.shakeShield);
      sfx.shieldSave();
      return true;
    }
    return false;
  }
  return true;
}

function stepBolt(state, bolt, dt) {
  bolt.y -= BOLT.speed * dt;
  for (let i = state.bricks.length - 1; i >= 0; i -= 1) {
    const brick = state.bricks[i];
    if (bolt.x > brick.x && bolt.x < brick.x + brick.w && bolt.y > brick.y && bolt.y < brick.y + brick.h) {
      if (breakBrick(state, brick)) state.bricks.splice(i, 1);
      return false;
    }
  }
  for (let i = state.drones.length - 1; i >= 0; i -= 1) {
    const drone = state.drones[i];
    if (bolt.x > drone.x && bolt.x < drone.x + drone.w && bolt.y > drone.y && bolt.y < drone.y + drone.h) {
      drone.hp -= 1;
      if (drone.hp <= 0) {
        destroyDrone(state, drone);
        state.drones.splice(i, 1);
      }
      return false;
    }
  }
  return bolt.y + BOLT.height > FIELD.hudHeight;
}

/** The demo autopilot: chase the lowest ball, launch and fire when able. */
export function autopilot(state) {
  const ball = state.balls.find((b) => !b.stuck) ?? state.balls[0];
  if (!ball) return { move: 0, launch: true, fire: true, mouseX: null };
  const target = ball.x;
  const centre = state.paddle.x + state.paddle.w / 2;
  const move = target > centre + 6 ? 1 : target < centre - 6 ? -1 : 0;
  return { move, launch: true, fire: true, mouseX: null };
}

/** One fixed simulation step. `input` is { move, mouseX, launch, fire }. */
export function stepWorld(state, input, dt) {
  state.time += dt;
  state.shake *= Math.pow(0.02, dt);
  if (state.shake < 0.1) state.shake = 0;
  if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
  if (state.banner) {
    state.banner.timer -= dt;
    if (state.banner.timer <= 0) state.banner = null;
  }
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 0;
  }
  for (const brick of state.bricks) if (brick.flash > 0) brick.flash -= dt;
  for (const drone of state.drones) if (drone.flash > 0) drone.flash -= dt;

  // Particles and floating texts always age, on every screen.
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.floats.length - 1; i >= 0; i -= 1) {
    const f = state.floats[i];
    f.y -= 34 * dt;
    f.life -= dt;
    if (f.life <= 0) state.floats.splice(i, 1);
  }

  if (state.screen === SCREEN_OVER) return;

  // Paddle movement: mouse chases the pointer, keys drive at fixed speed.
  const paddle = state.paddle;
  if (input.mouseX !== null && input.mouseX !== undefined) {
    const want = input.mouseX - paddle.w / 2;
    const maxStep = PADDLE.speed * 1.6 * dt;
    paddle.x += Math.max(-maxStep, Math.min(maxStep, want - paddle.x));
  } else if (input.move !== 0) {
    paddle.x += input.move * PADDLE.speed * dt;
  }
  paddle.x = Math.max(0, Math.min(FIELD.width - paddle.w, paddle.x));
  if (paddle.invuln > 0) paddle.invuln -= dt;
  if (paddle.wideTimer > 0) {
    paddle.wideTimer -= dt;
    if (paddle.wideTimer <= 0) paddle.w = PADDLE.width;
  }
  if (paddle.laserTimer > 0) paddle.laserTimer -= dt;
  if (state.slowTimer > 0) state.slowTimer -= dt;
  if (state.fireCooldown > 0) state.fireCooldown -= dt;

  // A stuck ball rides the paddle.
  for (const ball of state.balls) {
    if (ball.stuck) {
      ball.x = paddle.x + paddle.w / 2;
      ball.y = FIELD.paddleY - BALL.radius - 1;
    }
  }
  if (state.serving && input.launch) {
    for (const ball of state.balls) if (ball.stuck) launchBall(state, ball);
  }

  // Laser fire.
  if (paddle.laserTimer > 0 && input.fire && state.fireCooldown <= 0 && state.screen === SCREEN_PLAY) {
    state.fireCooldown = 0.22;
    state.stats.shots += 1;
    const y = FIELD.paddleY - BOLT.height;
    state.bolts.push({ x: paddle.x + 10, y });
    state.bolts.push({ x: paddle.x + paddle.w - 10 - BOLT.width, y });
    sfx.laser();
  }

  // Balls.
  for (let i = state.balls.length - 1; i >= 0; i -= 1) {
    const ball = state.balls[i];
    if (ball.stuck) continue;
    const alive = stepBall(state, ball, dt);
    if (!alive) {
      burst(state.particles, ball.x, FIELD.height - 10, '#7dd3fc', 12, 200);
      state.balls.splice(i, 1);
    }
  }
  if (state.screen === SCREEN_TITLE) {
    // Attract mode: the floor is a wall, the wall rebuilds itself.
    for (const ball of state.balls) {
      if (ball.y + ball.r > FIELD.height) {
        ball.y = FIELD.height - ball.r;
        ball.vy = -Math.abs(ball.vy);
      }
    }
    if (state.bricks.length === 0) startWave(state, 1);
  } else if (state.balls.length === 0) {
    loseLife(state, 'ball');
    if (state.screen === SCREEN_OVER) return;
  }

  // Player bolts.
  for (let i = state.bolts.length - 1; i >= 0; i -= 1) {
    if (!stepBolt(state, state.bolts[i], dt)) state.bolts.splice(i, 1);
  }

  // Drones: drift, bob, and shoot.
  state.droneTimer -= dt;
  if (state.droneTimer <= 0 && state.drones.length < DRONE.maxOnField && state.screen === SCREEN_PLAY) {
    state.drones.push(spawnDrone(state.wave, state.rng, FIELD.width));
    state.droneTimer = rangeFloat(state.rng, 7, 11);
  }
  for (let i = state.drones.length - 1; i >= 0; i -= 1) {
    const drone = state.drones[i];
    drone.x += drone.vx * dt;
    drone.phase += dt * 2;
    drone.y = drone.baseY + Math.sin(drone.phase) * 14;
    drone.fireIn -= dt;
    if (drone.fireIn <= 0 && state.screen === SCREEN_PLAY) {
      drone.fireIn = rangeFloat(state.rng, DRONE.fireEveryMin, DRONE.fireEveryMax);
      state.ebolts.push({
        x: drone.x + drone.w / 2 - 4,
        y: drone.y + drone.h,
        w: 8,
        h: 16,
        vy: DRONE.boltSpeed,
      });
      sfx.enemyShot();
    }
    if (drone.x < -DRONE.width - 20 || drone.x > FIELD.width + 20) state.drones.splice(i, 1);
  }

  // Enemy plasma: a hit on the paddle costs a life.
  for (let i = state.ebolts.length - 1; i >= 0; i -= 1) {
    const bolt = state.ebolts[i];
    bolt.y += bolt.vy * dt;
    if (bolt.y > FIELD.height + 20) {
      state.ebolts.splice(i, 1);
      continue;
    }
    if (paddle.invuln <= 0 && bolt.y + bolt.h >= FIELD.paddleY && bolt.y <= FIELD.paddleY + PADDLE.height
      && bolt.x + bolt.w > paddle.x && bolt.x < paddle.x + paddle.w) {
      state.ebolts.splice(i, 1);
      loseLife(state, 'plasma');
      if (state.screen === SCREEN_OVER) return;
    }
  }

  // Power-ups: fall, get caught, or fade away.
  for (let i = state.powerups.length - 1; i >= 0; i -= 1) {
    const p = state.powerups[i];
    p.y += p.vy * dt;
    p.bob += dt * 4;
    if (p.y > FIELD.height + 30) {
      state.powerups.splice(i, 1);
      continue;
    }
    if (p.y + p.h >= FIELD.paddleY && p.y <= FIELD.paddleY + PADDLE.height
      && p.x + p.w > paddle.x && p.x < paddle.x + paddle.w) {
      floatText(state.floats, p.x + p.w / 2, FIELD.paddleY - 24, p.kind.toUpperCase(), p.color);
      applyPowerup(state, p.kind);
      state.powerups.splice(i, 1);
    }
  }

  // Wave cleared: bonus, banner, then the next wall.
  if (state.screen === SCREEN_PLAY && state.bricks.length === 0) {
    if (state.waveClearTimer <= 0) {
      const bonus = SCORE.waveBonusBase + SCORE.waveBonusPerWave * state.wave;
      addScore(state, bonus);
      state.banner = { text: 'WAVE CLEARED', sub: `BONUS +${bonus}`, timer: RULES.waveClearPause };
      state.waveClearTimer = RULES.waveClearPause;
      sfx.waveClear();
    }
  }
  if (state.waveClearTimer > 0) {
    state.waveClearTimer -= dt;
    if (state.waveClearTimer <= 0) {
      startWave(state, state.wave + 1);
      serveBall(state);
    }
  }
}

export { STEP };
