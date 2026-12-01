// Everything the eye sees: the night sky, the Moon Gate, the flock, the wisps
// and the HUD. The canvas is drawn in a fixed 960x640 world and scaled to the
// window, so a screenshot at any size shows the same frame. The HUD is the
// contract: score big at the top, lanterns for lives top-left, wave top-right,
// the gate quota under the score, and the final score on the game-over screen.
import { FLARE, GATE, LIVES, VIEW } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const GOLD = '#ffd76a';
const GOLD_DIM = '#c9a13b';
const EMBER_RED = '#ff5d4d';
const WISP_PURPLE = '#8b5cf6';
const INK = '#0b1030';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || VIEW.width;
    const h = canvas.clientHeight || VIEW.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }

  function frame() {
    resize();
    const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    const ox = (canvas.width - VIEW.width * scale) / 2;
    const oy = (canvas.height - VIEW.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    return { scale, ox, oy };
  }

  function drawBackground(state) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    g.addColorStop(0, '#0b1030');
    g.addColorStop(0.55, '#171233');
    g.addColorStop(1, '#241536');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Nebula wash, low and slow.
    const neb = ctx.createRadialGradient(200, 140, 10, 200, 140, 320);
    neb.addColorStop(0, 'rgba(90, 70, 180, 0.20)');
    neb.addColorStop(1, 'rgba(90, 70, 180, 0)');
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const neb2 = ctx.createRadialGradient(780, 480, 10, 780, 480, 300);
    neb2.addColorStop(0, 'rgba(40, 120, 140, 0.14)');
    neb2.addColorStop(1, 'rgba(40, 120, 140, 0)');
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Stars.
    for (const star of state.stars) {
      const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(state.time * star.speed + star.phase));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#dfe8ff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // The meadow hill along the bottom.
    ctx.fillStyle = '#0a0d24';
    ctx.beginPath();
    ctx.moveTo(0, VIEW.height);
    ctx.lineTo(0, 596);
    ctx.quadraticCurveTo(240, 566, 480, 592);
    ctx.quadraticCurveTo(720, 614, VIEW.width, 584);
    ctx.lineTo(VIEW.width, VIEW.height);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 200, 150, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 596);
    ctx.quadraticCurveTo(240, 566, 480, 592);
    ctx.quadraticCurveTo(720, 614, VIEW.width, 584);
    ctx.stroke();
  }

  function drawGate(state) {
    const pulse = 1 + 0.06 * Math.sin(state.time * 2.2);
    const r = GATE.radius * pulse;
    const glow = ctx.createRadialGradient(GATE.x, GATE.y, r * 0.3, GATE.x, GATE.y, r * 1.9);
    glow.addColorStop(0, 'rgba(255, 215, 106, 0.28)');
    glow.addColorStop(1, 'rgba(255, 215, 106, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(GATE.x, GATE.y, r * 1.9, 0, Math.PI * 2);
    ctx.fill();
    // Rotating rune ticks around the ring.
    ctx.save();
    ctx.translate(GATE.x, GATE.y);
    ctx.rotate(state.time * 0.35);
    ctx.strokeStyle = 'rgba(255, 215, 106, 0.85)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      const len = i % 3 === 0 ? 12 : 6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r + 8), Math.sin(a) * (r + 8));
      ctx.lineTo(Math.cos(a) * (r + 8 + len), Math.sin(a) * (r + 8 + len));
      ctx.stroke();
    }
    ctx.restore();
    // The ring itself.
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 6;
    ctx.shadowColor = GOLD;
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.arc(GATE.x, GATE.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Inner swirl.
    ctx.strokeStyle = 'rgba(255, 240, 190, 0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(GATE.x, GATE.y, r * 0.55, state.time * 0.8, state.time * 0.8 + Math.PI * 1.4);
    ctx.stroke();
    // Label.
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('M O O N   G A T E', GATE.x, GATE.y - r - 26);
  }

  function drawMote(mote, time) {
    const ember = mote.kind === 'ember';
    const color = ember ? EMBER_RED : GOLD;
    const core = ember ? '#ffd0c2' : '#fff6d8';
    const pulse = ember ? 1 + 0.18 * Math.sin(time * 5 + mote.phase) : 1 + 0.08 * Math.sin(time * 3 + mote.phase);
    const r = mote.radius * pulse;
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    // Sparkle cross.
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.5;
    const s = r + 5;
    ctx.beginPath();
    ctx.moveTo(mote.x - s, mote.y);
    ctx.lineTo(mote.x + s, mote.y);
    ctx.moveTo(mote.x, mote.y - s);
    ctx.lineTo(mote.x, mote.y + s);
    ctx.stroke();
    ctx.restore();
  }

  function drawWisp(wisp, time) {
    const wobble = 1 + 0.1 * Math.sin(time * 2.4 + wisp.phase);
    const r = wisp.radius * wobble;
    ctx.save();
    if (wisp.stun > 0) ctx.globalAlpha = 0.55;
    const body = ctx.createRadialGradient(wisp.x, wisp.y, r * 0.1, wisp.x, wisp.y, r * 1.5);
    body.addColorStop(0, 'rgba(139, 92, 246, 0.85)');
    body.addColorStop(0.6, 'rgba(76, 42, 160, 0.55)');
    body.addColorStop(1, 'rgba(40, 20, 90, 0)');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(wisp.x, wisp.y, r * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a1650';
    ctx.beginPath();
    ctx.arc(wisp.x, wisp.y, r * 0.85, 0, Math.PI * 2);
    ctx.fill();
    // Two watching eyes.
    const look = Math.sin(time * 1.3 + wisp.phase) * 2;
    ctx.fillStyle = '#e8d9ff';
    ctx.shadowColor = WISP_PURPLE;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(wisp.x - r * 0.34, wisp.y - r * 0.15 + look, r * 0.16, 0, Math.PI * 2);
    ctx.arc(wisp.x + r * 0.34, wisp.y - r * 0.15 + look, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  function drawShepherd(state) {
    const s = state.shepherd;
    const flicker = 1 + 0.07 * Math.sin(state.time * 9) + 0.04 * Math.sin(state.time * 23);
    ctx.save();
    if (s.invuln > 0 && Math.floor(state.time * 12) % 2 === 0) ctx.globalAlpha = 0.35;
    // Trail.
    for (let i = s.trail.length - 1; i >= 0; i -= 1) {
      const p = s.trail[i];
      const a = (1 - i / s.trail.length) * 0.35;
      ctx.globalAlpha = a * (s.invuln > 0 && Math.floor(state.time * 12) % 2 === 0 ? 0.35 : 1);
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 10 * (1 - i / s.trail.length) + 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Glow field: the ring that gathers motes.
    const glow = ctx.createRadialGradient(s.x, s.y, 8, s.x, s.y, 112);
    glow.addColorStop(0, 'rgba(255, 215, 106, 0.16)');
    glow.addColorStop(1, 'rgba(255, 215, 106, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 112, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 215, 106, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(s.x, s.y, 112, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Lantern body.
    ctx.shadowColor = GOLD;
    ctx.shadowBlur = 26;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 15 * flicker, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fffbe8';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 7 * flicker, 0, Math.PI * 2);
    ctx.fill();
    // Little handle arc on top.
    ctx.strokeStyle = '#c9a13b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s.x, s.y - 14, 7, Math.PI, 0);
    ctx.stroke();
    ctx.restore();
  }

  function drawLanternIcon(x, y, lit, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    if (!lit) ctx.globalAlpha = 0.25;
    ctx.shadowColor = GOLD;
    ctx.shadowBlur = lit ? 10 : 0;
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fffbe8';
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = GOLD_DIM;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -8, 4, Math.PI, 0);
    ctx.stroke();
    ctx.restore();
  }

  function drawHud(state, screen) {
    // Top strip.
    ctx.fillStyle = 'rgba(5, 8, 24, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, 54);
    ctx.fillStyle = 'rgba(255, 215, 106, 0.25)';
    ctx.fillRect(0, 54, VIEW.width, 2);
    // Lives, top-left.
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cdd6ff';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('LIVES', 18, 22);
    for (let i = 0; i < LIVES; i += 1) drawLanternIcon(32 + i * 30, 40, i < state.lives);
    // Score, top-centre.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cdd6ff';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('SCORE', VIEW.width / 2, 20);
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 40px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(String(state.score), VIEW.width / 2, 50);
    // Wave, top-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#cdd6ff';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('WAVE', VIEW.width - 18, 20);
    ctx.fillStyle = '#e8d9ff';
    ctx.font = 'bold 40px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(String(state.wave), VIEW.width - 18, 50);
    // Gate quota bar under the score.
    const barW = 170;
    const barX = VIEW.width / 2 - barW / 2;
    const barY = 62;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cdd6ff';
    ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`GATE ${Math.min(state.banked, state.quota)}/${state.quota}`, barX, barY + 11);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, barX + 64, barY, barW - 64, 10, 5);
    ctx.fill();
    ctx.fillStyle = GOLD;
    const frac = Math.min(1, state.banked / state.quota);
    if (frac > 0) {
      roundRect(ctx, barX + 64, barY, (barW - 64) * frac, 10, 5);
      ctx.fill();
    }
    // Chain multiplier.
    if (state.chain >= 2) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ff9d5c';
      ctx.font = `bold ${22 + Math.min(6, state.chain)}px "Trebuchet MS", Verdana, sans-serif`;
      ctx.fillText(`CHAIN x${state.chain}`, VIEW.width / 2, 108);
    }
    // Flare meter, bottom-left.
    const ready = state.flareCd <= 0;
    ctx.textAlign = 'left';
    ctx.fillStyle = ready ? GOLD : '#8b93b8';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(ready ? 'FLARE READY  [SPACE / CLICK]' : 'FLARE ...', 18, VIEW.height - 18);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, 18, VIEW.height - 34, 120, 6, 3);
    ctx.fill();
    if (!ready) {
      ctx.fillStyle = GOLD;
      roundRect(ctx, 18, VIEW.height - 34, 120 * (1 - state.flareCd / FLARE.cooldown), 6, 3);
      ctx.fill();
    }
    // Keys hint, bottom-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8b93b8';
    ctx.font = '12px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('MOUSE / WASD move  ·  P pause  ·  M mute', VIEW.width - 18, VIEW.height - 18);
    // Centre message — except on the game-over screen, where the overlay
    // already carries the same words.
    if (state.message && screen !== SCREEN_OVER) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 12;
      ctx.fillText(state.message, VIEW.width / 2, 210);
      ctx.shadowBlur = 0;
    }
  }

  function dim() {
    ctx.fillStyle = 'rgba(5, 8, 24, 0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  function drawTitle(state, best) {
    dim();
    ctx.textAlign = 'center';
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 66px "Trebuchet MS", Verdana, sans-serif';
    ctx.shadowColor = GOLD;
    ctx.shadowBlur = 30;
    ctx.fillText('STARLIGHT', VIEW.width / 2, 190);
    ctx.fillText('SHEPHERD', VIEW.width / 2, 258);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#e8ecff';
    ctx.font = '21px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Guide the lost motes home through the Moon Gate.', VIEW.width / 2, 306);
    ctx.fillStyle = '#cdd6ff';
    ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Motes drift into your light and follow you — lead them into the gate to score.', VIEW.width / 2, 348);
    ctx.fillText('Violet wisps hunt your light: one touch scatters your flock and costs a lantern.', VIEW.width / 2, 376);
    ctx.fillText('Bank a chain at once to multiply it. Red embers are worth 50. SPACE fires a flare.', VIEW.width / 2, 404);
    const blink = 0.78 + 0.22 * Math.sin(state.time * 4);
    ctx.globalAlpha = blink;
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('CLICK OR PRESS ENTER TO BEGIN', VIEW.width / 2, 472);
    ctx.globalAlpha = 1;
    if (best > 0) {
      ctx.fillStyle = '#cdd6ff';
      ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText(`BEST  ${best}`, VIEW.width / 2, 514);
    }
    ctx.fillStyle = '#8b93b8';
    ctx.font = '14px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('An original arcade game — no cabinet, no clone.', VIEW.width / 2, 556);
  }

  function drawPaused() {
    dim();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 54px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PAUSED', VIEW.width / 2, 300);
    ctx.fillStyle = '#cdd6ff';
    ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Press P to keep playing', VIEW.width / 2, 344);
  }

  function drawOver(state, best) {
    dim();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff8d7a';
    ctx.font = 'bold 56px "Trebuchet MS", Verdana, sans-serif';
    ctx.shadowColor = '#ff5d4d';
    ctx.shadowBlur = 24;
    ctx.fillText('THE LIGHT FADES', VIEW.width / 2, 200);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#cdd6ff';
    ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('FINAL SCORE', VIEW.width / 2, 268);
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 84px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(String(state.score), VIEW.width / 2, 352);
    ctx.fillStyle = '#e8ecff';
    ctx.font = '22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`BEST  ${best}      ·      WAVE REACHED  ${state.wave}`, VIEW.width / 2, 402);
    const blink = 0.78 + 0.22 * Math.sin(state.time * 4);
    ctx.globalAlpha = blink;
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PRESS R TO PLAY AGAIN', VIEW.width / 2, 470);
    ctx.globalAlpha = 1;
  }

  function draw(state, screen, best) {
    const { scale } = frame();
    void scale;
    ctx.save();
    if (state.shake > 0) {
      const mag = state.shake * 9;
      const ox = Math.sin(state.time * 91) * mag;
      const oy = Math.cos(state.time * 113) * mag;
      ctx.translate(ox, oy);
    }
    drawBackground(state);
    drawGate(state);
    // Flock chain threads.
    if (state.flock.length > 1) {
      ctx.strokeStyle = 'rgba(255, 215, 106, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(state.shepherd.x, state.shepherd.y);
      for (const mote of state.flock) ctx.lineTo(mote.x, mote.y);
      ctx.stroke();
    }
    for (const mote of state.motes) drawMote(mote, state.time);
    for (const wisp of state.wisps) drawWisp(wisp, state.time);
    drawShepherd(state);
    drawHud(state, screen);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
    ctx.restore();
  }

  return { draw, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER };
}
