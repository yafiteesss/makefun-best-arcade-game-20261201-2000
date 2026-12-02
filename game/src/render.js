// Everything the eye sees: the night sky, the lantern-moth, the falling wisps and
// cinders, the HUD (score on top, lives in a corner, wave number) and the four screens.
// All art is drawn on the canvas: no image files, no fonts to load.
import { COMBO_WINDOW, LIVES, PLAYER, VIEW } from './config.js';
import { KIND_CINDER, KIND_WISP } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const WISP_COLORS = {
  gold: { core: '#ffe9a8', glow: '#ffd166', ring: '#ffbf3f' },
  cyan: { core: '#d8fbff', glow: '#7df9ff', ring: '#38bdf8' },
  rose: { core: '#ffe3ee', glow: '#ff8fb3', ring: '#f472b6' },
};
const TITLE_FONT = "'Trebuchet MS', system-ui, sans-serif";

function flamePath(ctx, x, y, size) {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.bezierCurveTo(x + size * 0.7, y - size * 0.3, x + size * 0.55, y + size * 0.5, x, y + size * 0.6);
  ctx.bezierCurveTo(x - size * 0.55, y + size * 0.5, x - size * 0.7, y - size * 0.3, x, y - size);
  ctx.closePath();
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');
  const trail = [];

  function drawSky(state) {
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    sky.addColorStop(0, '#0b1030');
    sky.addColorStop(0.55, '#141a3d');
    sky.addColorStop(1, '#05060f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Two slow nebula blobs, fixed in the sky.
    for (const [x, y, r, color] of [
      [180, 150, 260, 'rgba(88, 60, 180, 0.20)'],
      [780, 420, 300, 'rgba(20, 110, 140, 0.16)'],
    ]) {
      const nebula = ctx.createRadialGradient(x, y, 0, x, y, r);
      nebula.addColorStop(0, color);
      nebula.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = nebula;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (const star of state.stars) {
      const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(state.time * star.speed + star.phase));
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = '#cdd8ff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawWisp(wisp) {
    const colors = WISP_COLORS[wisp.hue];
    const pulse = 1 + 0.14 * Math.sin(wisp.phase * 2);
    ctx.save();
    ctx.shadowColor = colors.glow;
    ctx.shadowBlur = 18;
    ctx.fillStyle = colors.glow;
    ctx.beginPath();
    ctx.arc(wisp.x, wisp.y, wisp.r * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = colors.core;
    ctx.beginPath();
    ctx.arc(wisp.x, wisp.y, wisp.r * 0.45 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = colors.ring;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(wisp.x, wisp.y, (wisp.r + 6) * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawCinder(cinder) {
    ctx.save();
    ctx.translate(cinder.x, cinder.y);
    ctx.rotate(cinder.angle);
    ctx.shadowColor = '#ff5c2a';
    ctx.shadowBlur = 16;
    const r = cinder.r;
    ctx.fillStyle = '#3a1c12';
    ctx.strokeStyle = '#ff7a3c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 7; i += 1) {
      const angle = (i / 7) * Math.PI * 2;
      const rr = r * (i % 2 === 0 ? 1 : 0.72);
      const x = Math.cos(angle) * rr;
      const y = Math.sin(angle) * rr;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(-r * 0.25, -r * 0.2, r * 0.22, 0, Math.PI * 2);
    ctx.arc(r * 0.3, r * 0.25, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPlayer(state) {
    const player = state.player;
    trail.push({ x: player.x, y: player.y });
    if (trail.length > 16) trail.shift();
    for (let i = 0; i < trail.length; i += 1) {
      const point = trail[i];
      ctx.globalAlpha = (i / trail.length) * 0.28;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(point.x, point.y, 3 + (i / trail.length) * 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const blink = player.invuln > 0 && Math.floor(state.time * 14) % 2 === 0;
    ctx.save();
    if (blink) ctx.globalAlpha = 0.35;
    const flap = Math.sin(state.time * 16) * 0.5;
    const tilt = Math.max(-0.4, Math.min(0.4, player.vx / 900));
    ctx.translate(player.x, player.y);
    ctx.rotate(tilt);
    // Wings: two pale petals that beat as the moth flies.
    ctx.fillStyle = 'rgba(190, 220, 255, 0.85)';
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.rotate(side * (0.5 + flap * 0.35));
      ctx.beginPath();
      ctx.ellipse(side * 13, -4, 13, 6.5, side * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // The lantern body: a warm glowing core.
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath();
    ctx.arc(0, -1, PLAYER.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
    // Two dark eyes, looking where it flies.
    ctx.fillStyle = '#241505';
    ctx.beginPath();
    ctx.arc(-4.5, -2, 2, 0, Math.PI * 2);
    ctx.arc(4.5, -2, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawParticles(state) {
    for (const particle of state.particles) {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawPopups(state) {
    ctx.textAlign = 'center';
    ctx.font = `700 17px ${TITLE_FONT}`;
    for (const pop of state.popups) {
      ctx.globalAlpha = Math.max(0, pop.life);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(state) {
    // Score, dead centre at the top.
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(205, 216, 255, 0.75)';
    ctx.font = `700 13px ${TITLE_FONT}`;
    ctx.fillText('S C O R E', VIEW.width / 2, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 34px ${TITLE_FONT}`;
    ctx.fillText(String(state.score), VIEW.width / 2, 60);
    // Combo meter under the score while a chain is alive.
    if (state.combo >= 2) {
      const mult = Math.min(state.combo, 8);
      ctx.fillStyle = '#ffd166';
      ctx.font = `800 16px ${TITLE_FONT}`;
      ctx.fillText(`COMBO x${mult}`, VIEW.width / 2, 84);
      const width = 120;
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(VIEW.width / 2 - width / 2, 90, width, 5);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(VIEW.width / 2 - width / 2, 90, width * (state.comboTimer / COMBO_WINDOW), 5);
    }
    // Lives, as little flames in the top-left corner.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(205, 216, 255, 0.75)';
    ctx.font = `700 13px ${TITLE_FONT}`;
    ctx.fillText('LIVES', 20, 26);
    for (let i = 0; i < LIVES; i += 1) {
      ctx.save();
      ctx.globalAlpha = i < state.lives ? 1 : 0.22;
      ctx.fillStyle = i < state.lives ? '#ff9a3c' : '#8a8fa8';
      ctx.shadowColor = '#ff7a3c';
      ctx.shadowBlur = i < state.lives ? 10 : 0;
      flamePath(ctx, 34 + i * 30, 46, 9);
      ctx.fill();
      ctx.restore();
    }
    // Wave number, top-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(205, 216, 255, 0.75)';
    ctx.font = `700 13px ${TITLE_FONT}`;
    ctx.fillText('WAVE', VIEW.width - 20, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 30px ${TITLE_FONT}`;
    ctx.fillText(String(state.wave), VIEW.width - 20, 58);
    ctx.textAlign = 'center';
  }

  function overlay(title, lines, accent) {
    ctx.fillStyle = 'rgba(5, 6, 15, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = `800 58px ${TITLE_FONT}`;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 26;
    ctx.fillText(title, VIEW.width / 2, VIEW.height / 2 - 70);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#e8ecff';
    ctx.font = `400 19px ${TITLE_FONT}`;
    lines.forEach((line, index) => {
      ctx.fillText(line, VIEW.width / 2, VIEW.height / 2 - 18 + index * 30);
    });
  }

  function draw(state, screen, best) {
    ctx.save();
    if (state.shake > 0) {
      const power = state.shake * 22;
      ctx.translate((Math.random() - 0.5) * power, (Math.random() - 0.5) * power);
    }
    drawSky(state);
    for (const wisp of state.wisps) drawWisp(wisp);
    for (const cinder of state.cinders) drawCinder(cinder);
    drawParticles(state);
    drawPlayer(state);
    drawPopups(state);
    ctx.restore();

    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawHud(state);
      // A fresh wave announces itself for its first two seconds.
      if (state.waveTime < 2 && state.wave > 0) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - state.waveTime / 2);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffd166';
        ctx.font = `800 40px ${TITLE_FONT}`;
        ctx.fillText(`WAVE ${state.wave}`, VIEW.width / 2, VIEW.height / 2 - 40);
        ctx.restore();
      }
    }
    if (screen === SCREEN_TITLE) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd166';
      ctx.font = `800 64px ${TITLE_FONT}`;
      ctx.shadowColor = '#ffd166';
      ctx.shadowBlur = 30;
      ctx.fillText('LUMEN DRIFT', VIEW.width / 2, 168);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#e8ecff';
      ctx.font = `400 21px ${TITLE_FONT}`;
      ctx.fillText('Catch the falling light. Dodge the burning cinders.', VIEW.width / 2, 214);
      ctx.fillText('Chain pickups for a combo — skim a cinder for a graze bonus.', VIEW.width / 2, 246);
      ctx.fillStyle = '#9fb0e8';
      ctx.font = `400 17px ${TITLE_FONT}`;
      ctx.fillText('Move: mouse or arrow keys / WASD      Pause: P      Start: Space or click', VIEW.width / 2, 300);
      ctx.fillStyle = '#ffd166';
      ctx.font = `700 22px ${TITLE_FONT}`;
      ctx.fillText('— press SPACE or click to fly —', VIEW.width / 2, 352);
      if (best > 0) {
        ctx.fillStyle = '#9fb0e8';
        ctx.font = `400 16px ${TITLE_FONT}`;
        ctx.fillText(`Best score: ${best}`, VIEW.width / 2, 396);
      }
      ctx.restore();
    } else if (screen === SCREEN_PAUSED) {
      overlay('PAUSED', ['Press P or Space to keep flying.'], '#9fb0e8');
    } else if (screen === SCREEN_OVER) {
      overlay('GAME OVER', [
        `Final score: ${state.score}`,
        `Best score: ${Math.max(best, state.score)}   ·   Reached wave ${state.wave}`,
        '',
        'Press Space or click to fly again.',
      ], '#ff7a5c');
    }
  }

  return { draw };
}
