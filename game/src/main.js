// main.js — the wiring: the canvas, the frame loop, and the ?shot= scenes.
// In normal play it runs the world in fixed 1/120 steps from real input;
// with ?shot=start|play|end&seed=1 it stages one deterministic scene,
// draws a single frame, and sets window.__shotReady for the screenshot run.
import { FIELD, FX } from './config.js';
import { createState, resetRun, stepWorld, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, STEP } from './world.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { ensureAudio, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? '1') || 1;

/** Fit the 1280x800 field into the window, letterboxed. */
function fit() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - FIELD.width * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - FIELD.height * scale) / 2)}px`;
}
window.addEventListener('resize', fit);
fit();

function loadBest() {
  try {
    return Number(window.localStorage.getItem('neon-breaker-best') ?? '0') || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    window.localStorage.setItem('neon-breaker-best', String(score));
  } catch {
    // Private mode or a file URL without storage: the game plays on.
  }
}

if (shotName) {
  // Screenshot mode: one staged frame, no loop, no audio, no storage.
  const state = stageShot(shotName);
  state.hi = loadBest();
  render(ctx, state);
  window.__shotReady = true;
} else {
  const state = createState(seed);
  state.hi = loadBest();
  const input = createInput(canvas);
  let last = performance.now();
  let prevScreen = state.screen;

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    const frameInput = input.poll();

    if (frameInput.mute) toggleMute();
    if (frameInput.pause && state.screen === SCREEN_PLAY) state.paused = !state.paused;

    if (frameInput.start) {
      ensureAudio();
      if (state.screen === SCREEN_TITLE || state.screen === SCREEN_OVER) {
        resetRun(state);
      } else if (state.screen === SCREEN_PLAY && state.serving) {
        // A click also launches; stepWorld sees the same flag.
      }
    }
    if ((frameInput.launch || frameInput.fire) && state.screen === SCREEN_PLAY) ensureAudio();

    // Game feel runs on the clock, not the sim: hit-stop freezes the
    // world for a few frames on a big impact, and a lost life crawls in
    // slow motion before the next serve.
    let simDt = dt;
    if (state.hitStop > 0) {
      state.hitStop -= dt;
      simDt = 0;
    } else if (state.slowmo > 0) {
      state.slowmo -= dt;
      simDt = dt * FX.slowmoScale;
    }

    if (!state.paused && simDt > 0) {
      // Fixed steps, so fast and slow machines play the same game.
      let remaining = simDt;
      while (remaining > 0) {
        const step = Math.min(STEP, remaining);
        stepWorld(state, frameInput, step);
        frameInput.launch = false;
        frameInput.fire = false;
        remaining -= step;
        if (state.screen === SCREEN_OVER) break;
      }
    }

    if (prevScreen !== SCREEN_OVER && state.screen === SCREEN_OVER) saveBest(state.hi);
    prevScreen = state.screen;

    render(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
