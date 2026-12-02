// The screenshot scenes behind ?shot=start|play|wave|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by an autopilot, so
// the frame is what a short game really looks like and the same seed gives the same frame.
import { STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const WAVE_SECONDS = 60;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Steer toward the lowest wisp while keeping clear of the nearest cinder. */
function autopilot(state) {
  const player = state.player;
  let wisp = null;
  for (const item of state.wisps) {
    if (item.active && (wisp === null || item.y > wisp.y)) wisp = item;
  }
  const targetX = wisp === null ? 480 : wisp.x;
  const targetY = wisp === null ? 420 : wisp.y - 40;
  let mx = targetX - player.x;
  let my = targetY - player.y;
  // Flee a cinder that is close and above the player.
  for (const cinder of state.cinders) {
    if (!cinder.active) continue;
    const dx = player.x - cinder.x;
    const dy = player.y - cinder.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 130 && cinder.y < player.y + 30) {
      const push = (130 - dist) / 130;
      mx += (dx / (dist || 1)) * 260 * push;
      my += (dy / (dist || 1)) * 120 * push;
    }
  }
  const len = Math.hypot(mx, my) || 1;
  return { key: { x: mx / len, y: my / len }, mouse: null };
}

/** A hurried pilot: it chases wisps and never dodges, so it is caught out once the sky fills. */
function recklessPilot(state) {
  const player = state.player;
  let wisp = null;
  for (const item of state.wisps) {
    if (item.active && (wisp === null || item.y > wisp.y)) wisp = item;
  }
  if (!wisp) return { key: null, mouse: null };
  const mx = wisp.x - player.x;
  const my = wisp.y - player.y;
  const len = Math.hypot(mx, my) || 1;
  return { key: { x: mx / len, y: my / len }, mouse: null };
}

function playFor(world, seconds, pilot, attract) {
  let events = 0;
  for (let i = 0; i < seconds / STEP; i += 1) {
    events = world.step(STEP, pilot(world.state), attract);
    if (events & EVENT_OVER) break;
  }
  return events;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best
 * score to show. Unknown names stage the title scene.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    playFor(world, PLAY_SECONDS, autopilot, false);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'wave') {
    playFor(world, WAVE_SECONDS, autopilot, false);
    const over = world.state.lives === 0;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    playFor(world, END_LIMIT_SECONDS, recklessPilot, false);
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  playFor(world, START_SECONDS, autopilot, true);
  return { screen: SCREEN_TITLE, best: 0 };
}

// Keep the frame-count loop honest for the screenshot helper: one sample per frame.
export { SAMPLE };
