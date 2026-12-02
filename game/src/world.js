// The world: one lantern-moth, falling wisps to catch, cinders to dodge. A fixed-step
// update (STEP seconds) so the same seed always replays the same sky. Score pays for
// risk: pickups chained inside the combo window raise the multiplier, and a cinder
// that grazes past without touching pays a graze bonus.
import {
  CINDER,
  COMBO_MAX,
  COMBO_WINDOW,
  GRAZE_RADIUS,
  LIVES,
  PLAYER,
  STEP,
  VIEW,
  WAVE_SECONDS,
  WISP,
  waveTuning,
} from './config.js';

export const EVENT_PICKUP = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_GRAZE = 8;
export const EVENT_WAVE = 16;

export const KIND_WISP = 'wisp';
export const KIND_CINDER = 'cinder';

function makeStars(random) {
  const stars = [];
  for (let i = 0; i < 110; i += 1) {
    stars.push({
      x: random.range(0, VIEW.width),
      y: random.range(0, VIEW.height),
      r: random.range(0.6, 2.1),
      phase: random.range(0, Math.PI * 2),
      speed: random.range(0.4, 1.4),
    });
  }
  return stars;
}

export function createWorld(random) {
  const state = {
    score: 0,
    lives: LIVES,
    wave: 1,
    waveTime: 0,
    combo: 0,
    comboTimer: 0,
    time: 0,
    shake: 0,
    player: { x: VIEW.width / 2, y: VIEW.height - 110, vx: 0, vy: 0, invuln: 0 },
    wisps: [],
    cinders: [],
    particles: [],
    popups: [],
    stars: makeStars(random),
    wispTimer: 0.6,
    cinderTimer: 1.4,
  };

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random.range(0, Math.PI * 2);
      const power = random.range(speed * 0.3, speed);
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * power,
        vy: Math.sin(angle) * power,
        life: random.range(0.35, 0.8),
        maxLife: 0.8,
        size: random.range(1.5, 4),
        color,
      });
    }
  }

  function popup(x, y, text, color) {
    state.popups.push({ x, y, text, color, life: 1 });
  }

  function spawnWisp() {
    const tuning = waveTuning(state.wave);
    state.wisps.push({
      kind: KIND_WISP,
      x: random.range(30, VIEW.width - 30),
      y: -20,
      vy: random.range(WISP.fallMin, WISP.fallMax) * tuning.fallBoost,
      phase: random.range(0, Math.PI * 2),
      sway: random.range(12, WISP.sway),
      r: WISP.radius,
      hue: random.pick(['gold', 'cyan', 'rose']),
      active: true,
    });
  }

  function spawnCinder(x) {
    const tuning = waveTuning(state.wave);
    state.cinders.push({
      kind: KIND_CINDER,
      x: x ?? random.range(30, VIEW.width - 30),
      y: -24,
      vy: random.range(CINDER.fallMin, CINDER.fallMax) * tuning.fallBoost,
      vx: random.range(-CINDER.driftMax, CINDER.driftMax),
      r: random.range(CINDER.radiusMin, CINDER.radiusMax),
      spin: random.range(-2.4, 2.4),
      angle: random.range(0, Math.PI * 2),
      grazed: false,
      active: true,
    });
  }

  function spawnSurge() {
    const count = 7 + state.wave;
    for (let i = 0; i < count; i += 1) {
      spawnCinder(40 + ((VIEW.width - 80) * i) / (count - 1));
    }
    popup(VIEW.width / 2, VIEW.height / 2 - 60, 'EMBER SURGE!', '#ff7a5c');
  }

  function multiplier() {
    return Math.max(1, Math.min(state.combo, COMBO_MAX));
  }

  function collectWisp(wisp) {
    wisp.active = false;
    state.combo += 1;
    state.comboTimer = COMBO_WINDOW;
    const gained = WISP.baseValue * multiplier();
    state.score += gained;
    burst(wisp.x, wisp.y, '#ffd166', 10, 130);
    popup(wisp.x, wisp.y - 14, `+${gained}`, '#ffe9a8');
    return EVENT_PICKUP;
  }

  function hitCinder(cinder) {
    cinder.active = false;
    state.lives -= 1;
    state.combo = 0;
    state.comboTimer = 0;
    state.player.invuln = PLAYER.invulnSeconds;
    state.shake = 0.45;
    burst(state.player.x, state.player.y, '#ff5c47', 26, 260);
    burst(state.player.x, state.player.y, '#ffb347', 14, 180);
    if (state.lives <= 0) return EVENT_HIT | EVENT_OVER;
    return EVENT_HIT;
  }

  function steerPlayer(control, attract) {
    const player = state.player;
    let tx = 0;
    let ty = 0;
    if (attract) {
      // Title-screen drift: wander after the lowest wisp, so the scene stays alive.
      let target = null;
      for (const wisp of state.wisps) {
        if (wisp.active && (target === null || wisp.y > target.y)) target = wisp;
      }
      if (target) {
        tx = target.x - player.x;
        ty = target.y - 90 - player.y;
      } else {
        tx = Math.sin(state.time * 0.7) * 120;
        ty = 0;
      }
      const len = Math.hypot(tx, ty) || 1;
      player.vx += (tx / len) * PLAYER.accel * 0.45 * STEP;
      player.vy += (ty / len) * PLAYER.accel * 0.45 * STEP;
    } else if (control && control.key) {
      player.vx += control.key.x * PLAYER.accel * STEP;
      player.vy += control.key.y * PLAYER.accel * STEP;
    } else if (control && control.mouse) {
      const dx = control.mouse.x - player.x;
      const dy = control.mouse.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const pull = Math.min(1, dist / 90);
        player.vx += (dx / dist) * PLAYER.accel * 1.4 * pull * STEP;
        player.vy += (dy / dist) * PLAYER.accel * 1.4 * pull * STEP;
      }
    }
    player.vx *= PLAYER.drag;
    player.vy *= PLAYER.drag;
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > PLAYER.maxSpeed) {
      player.vx = (player.vx / speed) * PLAYER.maxSpeed;
      player.vy = (player.vy / speed) * PLAYER.maxSpeed;
    }
    player.x = Math.min(VIEW.width - PLAYER.radius, Math.max(PLAYER.radius, player.x + player.vx * STEP));
    player.y = Math.min(VIEW.height - PLAYER.radius, Math.max(PLAYER.radius, player.y + player.vy * STEP));
    if (player.invuln > 0) player.invuln -= STEP;
  }

  function step(dt, control, attract) {
    void dt;
    let events = 0;
    state.time += STEP;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - STEP);
    if (state.comboTimer > 0) {
      state.comboTimer -= STEP;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    steerPlayer(control, attract);

    // Spawning follows the wave: faster falls and tighter gaps as waves climb.
    const tuning = waveTuning(state.wave);
    state.wispTimer -= STEP;
    if (state.wispTimer <= 0) {
      spawnWisp();
      state.wispTimer = tuning.wispEvery * random.range(0.75, 1.25);
    }
    if (!attract) {
      state.cinderTimer -= STEP;
      if (state.cinderTimer <= 0) {
        spawnCinder();
        state.cinderTimer = tuning.cinderEvery * random.range(0.75, 1.25);
      }
      state.waveTime += STEP;
      if (state.waveTime >= WAVE_SECONDS) {
        state.waveTime = 0;
        state.wave += 1;
        events |= EVENT_WAVE;
        if (waveTuning(state.wave).surge) spawnSurge();
      }
    }

    const player = state.player;
    for (const wisp of state.wisps) {
      if (!wisp.active) continue;
      wisp.y += wisp.vy * STEP;
      wisp.phase += STEP * 2;
      wisp.x += Math.sin(wisp.phase) * wisp.sway * STEP;
      if (wisp.y > VIEW.height + 30) {
        wisp.active = false;
        continue;
      }
      const dx = wisp.x - player.x;
      const dy = wisp.y - player.y;
      if (dx * dx + dy * dy < (wisp.r + PLAYER.radius + 6) ** 2) {
        events |= collectWisp(wisp);
      }
    }
    for (const cinder of state.cinders) {
      if (!cinder.active) continue;
      cinder.y += cinder.vy * STEP;
      cinder.x += cinder.vx * STEP;
      cinder.angle += cinder.spin * STEP;
      if (cinder.x < cinder.r || cinder.x > VIEW.width - cinder.r) cinder.vx *= -1;
      if (cinder.y > VIEW.height + 40) {
        cinder.active = false;
        continue;
      }
      const dx = cinder.x - player.x;
      const dy = cinder.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist < cinder.r + PLAYER.radius - 2) {
        if (player.invuln <= 0) events |= hitCinder(cinder);
        continue;
      }
      if (!cinder.grazed && dist < GRAZE_RADIUS && player.invuln <= 0) {
        cinder.grazed = true;
        const gained = 5 * multiplier();
        state.score += gained;
        popup(cinder.x, cinder.y - 18, `GRAZE +${gained}`, '#7df9ff');
        burst(cinder.x, cinder.y, '#7df9ff', 6, 90);
        events |= EVENT_GRAZE;
      }
    }

    state.wisps = state.wisps.filter((w) => w.active);
    state.cinders = state.cinders.filter((c) => c.active);
    for (const particle of state.particles) {
      particle.x += particle.vx * STEP;
      particle.y += particle.vy * STEP;
      particle.vx *= 0.96;
      particle.vy *= 0.96;
      particle.life -= STEP;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    for (const pop of state.popups) {
      pop.y -= 34 * STEP;
      pop.life -= STEP * 0.9;
    }
    state.popups = state.popups.filter((p) => p.life > 0);
    return events;
  }

  function reset() {
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.waveTime = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.time = 0;
    state.shake = 0;
    state.player.x = VIEW.width / 2;
    state.player.y = VIEW.height - 110;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.invuln = 0;
    state.wisps = [];
    state.cinders = [];
    state.particles = [];
    state.popups = [];
    state.wispTimer = 0.6;
    state.cinderTimer = 1.4;
  }

  return { state, step, reset, multiplier };
}
