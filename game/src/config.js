// config.js — every tunable number for Neon Breaker lives here, so the
// balance of the game can be read (and tuned) in one place.
export const FIELD = {
  width: 1280,
  height: 800,
  hudHeight: 64,
  brickTop: 118,
  paddleY: 742,
};

export const PADDLE = {
  width: 120,
  height: 16,
  speed: 760,
  wideScale: 1.6,
  wideSeconds: 12,
  laserSeconds: 8,
  corner: 8,
};

export const BALL = {
  radius: 8,
  baseSpeed: 520,
  maxSpeed: 820,
  speedPerWave: 26,
  slowScale: 0.62,
  slowSeconds: 6,
  maxBalls: 5,
};

export const BRICKS = {
  cols: 10,
  width: 104,
  height: 26,
  gapX: 8,
  gapY: 10,
  rowsBase: 4,
  rowsPerWave: 1,
  rowsMax: 7,
  // Row colours, top row first: the hardest rows glow the hottest.
  rowColors: ['#a78bfa', '#e879f9', '#ff2d78', '#fbbf24', '#a3e635', '#22d3ee', '#34d399'],
  coreChance: 0.16,
  dropChance: 0.22,
  // Ghost bricks flicker in and out of phase: one hit, but hard to read.
  ghostChance: 0.1,
  ghostMinWave: 3,
  // Splitter bricks burst into two extra balls when they break.
  splitterChance: 0.09,
  splitterMinWave: 2,
};

export const DRONE = {
  width: 46,
  height: 26,
  speed: 130,
  fireEveryMin: 2.1,
  fireEveryMax: 3.4,
  boltSpeed: 300,
  score: 150,
  maxOnField: 3,
};

// The Mothership: a boss that owns every fifth wave. It drifts above a
// thinner brick wall, fires three-way plasma spreads, and soaks up hits
// behind a health bar. Each return visit is tougher than the last.
export const BOSS = {
  every: 5,
  width: 150,
  height: 54,
  y: 94,
  hpBase: 10,
  hpPerBoss: 6,
  speed: 64,
  boltSpeed: 320,
  boltSpreadX: 78,
  fireEvery: 1.7,
  brickRows: 3,
  brickTopBoost: 74,
};

export const BOLT = {
  width: 6,
  height: 18,
  speed: 980,
};

export const POWERUP = {
  fallSpeed: 150,
  width: 46,
  height: 20,
  kinds: ['wide', 'multi', 'laser', 'shield', 'slow', 'life'],
  labels: { wide: 'W', multi: 'M', laser: 'L', shield: 'S', slow: 'T', life: '+' },
  colors: { wide: '#22d3ee', multi: '#e879f9', laser: '#fbbf24', shield: '#34d399', slow: '#a78bfa', life: '#ff2d78' },
  // A life capsule is rare; the rest share the remaining weight evenly.
  lifeWeight: 0.06,
};

export const SCORE = {
  brick: 50,
  drone: 150,
  boss: 1000,
  bossRepeat: 250,
  waveBonusBase: 400,
  waveBonusPerWave: 100,
  comboStep: 10,
  comboWindow: 4,
};

export const RULES = {
  startLives: 3,
  maxLives: 5,
  serveSeconds: 0.4,
  waveClearPause: 1.7,
  hurtInvulnerable: 1.6,
  paddleStun: 0,
};

export const FX = {
  shakeBrick: 4,
  shakeDrone: 9,
  shakeLose: 16,
  shakeShield: 8,
  shakeBoss: 13,
  flashShield: 0.35,
  // Slow motion on a lost life: real time crawls for a heartbeat so the
  // player feels the hit and can regroup before the next serve.
  slowmoSeconds: 0.55,
  slowmoScale: 0.35,
  // Hit-stop: a few frozen frames on the biggest impacts.
  hitStopCore: 0.035,
  hitStopBoss: 0.055,
  // The red edge-glow that lingers after a lost life.
  flashHurt: 0.35,
};

export const PALETTE = {
  bgTop: '#070716',
  bgBottom: '#0d0221',
  grid: 'rgba(120, 90, 255, 0.07)',
  star: '#c7d2fe',
  hudText: '#e0f2fe',
  hudDim: '#7dd3fc',
  titleA: '#22d3ee',
  titleB: '#ff2d78',
  danger: '#fb7185',
};
