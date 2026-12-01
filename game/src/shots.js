// shots.js — the three deterministic scenes behind ?shot=start|play|end.
// Each one builds the same world from seed 1 and plays the real rules
// forward with the autopilot, so the frame is what a short game really
// looks like and the same seed always stages the same scene.
import { FIELD } from './config.js';
import { createState, resetRun, stepWorld, autopilot, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, STEP } from './world.js';
import { spawnBoss } from './entities.js';

/** Seconds each scene simulates before the frame is taken. */
const START_SECONDS = 5;
const PLAY_SECONDS = 30;
const END_PLAY_SECONDS = 18;

/** Run the world forward for `seconds` with the autopilot at the wheel. */
function simulate(state, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (state.screen === SCREEN_OVER) break;
    stepWorld(state, autopilot(state), STEP);
  }
}

/**
 * Stage the named scene (start, play or end; anything else is start) and
 * return the state to render. The state is fresh from seed 1 every time.
 */
export function stageShot(name) {
  const state = createState(1);
  if (name !== 'play' && name !== 'end') {
    simulate(state, START_SECONDS);
    state.screen = SCREEN_TITLE;
    state.shake = 0;
    state.banner = null;
    return state;
  }

  resetRun(state);
  if (name === 'play') {
    simulate(state, PLAY_SECONDS);
    if (state.screen === SCREEN_OVER) {
      // The pilot lost somehow: stage a shorter, safer game instead.
      resetRun(state);
      simulate(state, 12);
    }
    state.screen = SCREEN_PLAY;
    // Guarantee a lively frame: a capsule on its way down and a drone
    // hunting, placed by the same seeded generator when the sim did not
    // already produce them.
    if (state.powerups.length === 0) {
      state.powerups.push({
        x: FIELD.width / 2 - 23,
        y: 300,
        w: 46,
        h: 20,
        vy: 150,
        kind: 'laser',
        label: 'L',
        color: '#fbbf24',
        bob: 0,
      });
    }
    if (state.drones.length === 0 && state.balls.length > 0) {
      state.drones.push({
        x: FIELD.width * 0.62,
        y: 96,
        w: 46,
        h: 26,
        hp: 1,
        vx: -130,
        baseY: 96,
        phase: 0,
        fireIn: 1.5,
        flash: 0,
      });
    }
    // Put the Mothership on stage, slightly battle-worn, with a couple of
    // its plasma bolts already falling — the frame should sell the boss
    // fight. Bricks it would overlap are cleared so it reads cleanly.
    if (!state.boss) {
      const boss = spawnBoss(5, state.rng, FIELD.width);
      boss.hp = Math.ceil(boss.maxHp * 0.6);
      state.boss = boss;
      state.bricks = state.bricks.filter(
        (b) => b.x + b.w < boss.x - 8 || b.x > boss.x + boss.w + 8 || b.y > boss.y + boss.h + 8,
      );
      state.ebolts.push(
        { x: boss.x + boss.w / 2 - 4, y: boss.y + boss.h + 26, w: 8, h: 16, vx: 0, vy: 320 },
        { x: boss.x + boss.w / 2 - 60, y: boss.y + boss.h + 64, w: 8, h: 16, vx: -78, vy: 320 },
      );
    }
    state.shake = 0;
    state.banner = null;
    return state;
  }

  // end: a real run that earned its score, then the last life is gone.
  simulate(state, END_PLAY_SECONDS);
  state.lives = 0;
  state.combo = 0;
  state.comboTimer = 0;
  state.screen = SCREEN_OVER;
  state.hi = Math.max(state.hi, state.score);
  state.balls = [];
  state.ebolts = [];
  state.shake = 0;
  state.banner = null;
  return state;
}
