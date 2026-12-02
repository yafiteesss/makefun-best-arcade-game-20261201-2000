// Lumen Drift: the numbers that tune the game. One place, so a balance change is one edit.
export const VIEW = { width: 960, height: 600 };
export const STEP = 1 / 60;
export const LIVES = 3;
export const BEST_KEY = 'lumen-drift-best';
export const COMBO_WINDOW = 2.5;
export const COMBO_MAX = 8;
export const GRAZE_RADIUS = 54;
export const WAVE_SECONDS = 22;

export const PLAYER = {
  radius: 14,
  accel: 2800,
  maxSpeed: 430,
  drag: 0.88,
  invulnSeconds: 2,
};

export const WISP = {
  radius: 11,
  baseValue: 10,
  fallMin: 55,
  fallMax: 95,
  sway: 26,
};

export const CINDER = {
  radiusMin: 11,
  radiusMax: 19,
  fallMin: 120,
  fallMax: 190,
  driftMax: 60,
};

// Spawn pacing per wave: the interval shrinks and the fall speed grows as waves climb.
export function waveTuning(wave) {
  return {
    wispEvery: Math.max(0.42, 0.95 - wave * 0.06),
    cinderEvery: Math.max(0.55, 1.35 - wave * 0.09),
    fallBoost: 1 + (wave - 1) * 0.09,
    surge: wave % 5 === 0,
  };
}
