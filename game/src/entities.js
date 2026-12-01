// entities.js — the factories that build the things on the field: the
// brick wall of a wave, the hunter drones, the falling power-up capsules,
// and the particles and floating score texts that sell every hit.
import { BRICKS, DRONE, FIELD, POWERUP } from './config.js';
import { pick, rangeFloat } from './random.js';

/** Lay out the brick wall for a wave. Rows near the top are tougher cores. */
export function buildBricks(wave, rng) {
  const rows = Math.min(BRICKS.rowsBase + (wave - 1) * BRICKS.rowsPerWave, BRICKS.rowsMax);
  const totalW = BRICKS.cols * BRICKS.width + (BRICKS.cols - 1) * BRICKS.gapX;
  const x0 = (FIELD.width - totalW) / 2;
  const bricks = [];
  for (let row = 0; row < rows; row += 1) {
    const color = BRICKS.rowColors[row % BRICKS.rowColors.length];
    for (let col = 0; col < BRICKS.cols; col += 1) {
      // A few seeded gaps keep the wall from looking like a solid slab.
      if (rng() < 0.06 && row > 0) continue;
      const tough = row < 2;
      const core = rng() < BRICKS.coreChance && wave >= 2;
      const hp = 1 + (tough ? 1 : 0) + (core ? 1 : 0);
      bricks.push({
        x: x0 + col * (BRICKS.width + BRICKS.gapX),
        y: FIELD.brickTop + row * (BRICKS.height + BRICKS.gapY),
        w: BRICKS.width,
        h: BRICKS.height,
        hp,
        maxHp: hp,
        color,
        core,
        flash: 0,
      });
    }
  }
  return bricks;
}

/** A hunter drone: drifts across the top of the field and shoots plasma. */
export function spawnDrone(wave, rng, fieldW) {
  const fromLeft = rng() < 0.5;
  return {
    x: fromLeft ? -DRONE.width : fieldW,
    y: 84 + rng() * 40,
    w: DRONE.width,
    h: DRONE.height,
    hp: wave >= 4 ? 2 : 1,
    vx: (fromLeft ? 1 : -1) * DRONE.speed * (0.9 + rng() * 0.4),
    baseY: 84 + rng() * 40,
    phase: rng() * Math.PI * 2,
    fireIn: rangeFloat(rng, DRONE.fireEveryMin, DRONE.fireEveryMax),
    flash: 0,
  };
}

/** Roll a falling power-up capsule for a broken brick. */
export function maybeDrop(rng, x, y) {
  if (rng() >= BRICKS.dropChance) return null;
  let kind;
  if (rng() < POWERUP.lifeWeight) kind = 'life';
  else kind = pick(rng, POWERUP.kinds.filter((k) => k !== 'life'));
  return {
    x: x - POWERUP.width / 2,
    y,
    w: POWERUP.width,
    h: POWERUP.height,
    vy: POWERUP.fallSpeed,
    kind,
    label: POWERUP.labels[kind],
    color: POWERUP.colors[kind],
    bob: rng() * Math.PI * 2,
  };
}

/** A burst of sparks at a point. */
export function burst(particles, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: 0.35 + Math.random() * 0.4,
      maxLife: 0.75,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

/** A rising score popup. */
export function floatText(floats, x, y, text, color) {
  floats.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
}
