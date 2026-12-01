// The night itself: shepherd, motes, wisps, the Moon Gate and the waves. One
// fixed step (STEP) advances everything; the step takes the steering for the
// frame and returns which events happened, so the loop and the screenshot
// autopilot drive the same rules. No Math.random here: all chance comes from
// the seeded source, so a seed replays the same night.
import { EMBER, FLARE, GATE, MOTE, SCORE, SHEPHERD, STEP, VIEW, WAVE, WISP, LIVES } from './config.js';

export const EVENT_NONE = 0;
export const EVENT_GATHER = 1;
export const EVENT_BANK = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_WAVE = 16;
export const EVENT_FLARE = 32;

const TAU = Math.PI * 2;

function quotaFor(wave) {
  return WAVE.baseQuota + (wave - 1) * WAVE.quotaPerWave;
}
function motesFor(wave) {
  return Math.min(MOTE.maxFree, WAVE.baseMotes + (wave - 1) * WAVE.motesPerWave);
}
function wispsFor(wave) {
  return Math.min(WAVE.maxWisps, WAVE.baseWisps + (wave - 1) * WAVE.wispsPerWave);
}
function wispSpeed(wave) {
  return Math.min(WISP.maxSpeed, WISP.baseSpeed + (wave - 1) * WISP.speedPerWave);
}
function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(random) {
  const state = {
    shepherd: { x: 220, y: VIEW.height / 2, vx: 0, vy: 0, invuln: 0, trail: [] },
    motes: [],
    wisps: [],
    flock: [],
    stars: [],
    score: 0,
    lives: LIVES,
    wave: 1,
    banked: 0,
    quota: quotaFor(1),
    chain: 0,
    chainTimer: 0,
    flareCd: 0,
    emberTimer: EMBER.spawnEvery,
    message: '',
    messageTimer: 0,
    shake: 0,
    time: 0,
    over: false,
    nextId: 1,
  };

  function farFrom(x, y, px, py, min) {
    return dist(x, y, px, py) >= min;
  }

  function spawnPoint(awayFrom, minDist) {
    for (let tries = 0; tries < 24; tries += 1) {
      const x = random.range(50, VIEW.width - 50);
      const y = random.range(70, VIEW.height - 50);
      let ok = true;
      for (const p of awayFrom) {
        if (!farFrom(x, y, p.x, p.y, minDist)) {
          ok = false;
          break;
        }
      }
      if (ok) return { x, y };
    }
    return { x: random.range(80, VIEW.width - 80), y: random.range(90, VIEW.height - 60) };
  }

  function spawnMote(kind) {
    const at = spawnPoint(
      [state.shepherd, { x: GATE.x, y: GATE.y }],
      kind === 'ember' ? 200 : 140,
    );
    const mote = {
      id: state.nextId,
      kind,
      state: 'free',
      x: at.x,
      y: at.y,
      vx: 0,
      vy: 0,
      angle: random.angle(),
      wanderT: random.range(0, 2),
      radius: kind === 'ember' ? EMBER.radius : MOTE.radius,
      value: kind === 'ember' ? EMBER.value : SCORE.mote,
      phase: random.range(0, TAU),
    };
    state.nextId += 1;
    state.motes.push(mote);
    return mote;
  }

  function spawnWisp() {
    const edge = random.int(0, 3);
    let x;
    let y;
    if (edge === 0) {
      x = random.range(0, VIEW.width);
      y = 60;
    } else if (edge === 1) {
      x = random.range(0, VIEW.width);
      y = VIEW.height - 10;
    } else if (edge === 2) {
      x = 10;
      y = random.range(60, VIEW.height);
    } else {
      x = VIEW.width - 10;
      y = random.range(60, VIEW.height);
    }
    if (dist(x, y, state.shepherd.x, state.shepherd.y) < 260) {
      x = VIEW.width - x;
      y = VIEW.height - y + 60;
    }
    state.wisps.push({
      x,
      y,
      vx: 0,
      vy: 0,
      stun: 0,
      wanderT: random.range(0, TAU),
      radius: WISP.radius,
      phase: random.range(0, TAU),
    });
  }

  function scatterFlock() {
    for (const mote of state.flock) {
      const a = random.angle();
      mote.state = 'free';
      mote.vx = Math.cos(a) * 260;
      mote.vy = Math.sin(a) * 260;
    }
    state.flock = [];
  }

  function showMessage(text, seconds) {
    state.message = text;
    state.messageTimer = seconds;
  }

  function reset() {
    state.shepherd.x = 220;
    state.shepherd.y = VIEW.height / 2;
    state.shepherd.vx = 0;
    state.shepherd.vy = 0;
    state.shepherd.invuln = 0;
    state.shepherd.trail = [];
    state.motes = [];
    state.wisps = [];
    state.flock = [];
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.banked = 0;
    state.quota = quotaFor(1);
    state.chain = 0;
    state.chainTimer = 0;
    state.flareCd = 0;
    state.emberTimer = EMBER.spawnEvery;
    state.message = '';
    state.messageTimer = 0;
    state.shake = 0;
    state.time = 0;
    state.over = false;
    state.stars = [];
    for (let i = 0; i < 90; i += 1) {
      state.stars.push({
        x: random.range(0, VIEW.width),
        y: random.range(0, VIEW.height),
        r: random.range(0.6, 2.1),
        phase: random.range(0, TAU),
        speed: random.range(0.6, 2.4),
      });
    }
    for (let i = 0; i < motesFor(1); i += 1) spawnMote('mote');
    for (let i = 0; i < wispsFor(1); i += 1) spawnWisp();
  }

  function moveShepherd(dt, steer) {
    const s = state.shepherd;
    let dx = steer.mx;
    let dy = steer.my;
    let speed = SHEPHERD.speed;
    if (steer.mouse && steer.dist !== undefined) {
      speed = SHEPHERD.speed * Math.min(1, steer.dist / 70);
      if (steer.dist < 6) {
        dx = 0;
        dy = 0;
      }
    }
    const wantVx = dx * speed;
    const wantVy = dy * speed;
    const k = Math.min(1, (SHEPHERD.accel * dt) / Math.max(1, Math.hypot(wantVx - s.vx, wantVy - s.vy)));
    s.vx += (wantVx - s.vx) * k;
    s.vy += (wantVy - s.vy) * k;
    s.x = Math.min(VIEW.width - SHEPHERD.radius, Math.max(SHEPHERD.radius, s.x + s.vx * dt));
    s.y = Math.min(VIEW.height - SHEPHERD.radius, Math.max(56 + SHEPHERD.radius, s.y + s.vy * dt));
    s.trail.unshift({ x: s.x, y: s.y });
    if (s.trail.length > SHEPHERD.trail) s.trail.pop();
  }

  function stepMotes(dt, attract) {
    const s = state.shepherd;
    for (const mote of state.motes) {
      if (mote.state === 'flock') continue;
      mote.wanderT -= dt;
      if (mote.wanderT <= 0) {
        mote.wanderT = random.range(0.8, 2.4);
        mote.angle += random.range(-MOTE.wander, MOTE.wander);
      }
      const drift = mote.kind === 'ember' ? MOTE.drift * 0.5 : MOTE.drift;
      mote.vx += (Math.cos(mote.angle) * drift - mote.vx) * Math.min(1, dt * 2);
      mote.vy += (Math.sin(mote.angle) * drift - mote.vy) * Math.min(1, dt * 2);
      mote.x += mote.vx * dt;
      mote.y += mote.vy * dt;
      if (mote.x < mote.radius + 8) {
        mote.x = mote.radius + 8;
        mote.angle = Math.PI - mote.angle;
      }
      if (mote.x > VIEW.width - mote.radius - 8) {
        mote.x = VIEW.width - mote.radius - 8;
        mote.angle = Math.PI - mote.angle;
      }
      if (mote.y < 56 + mote.radius) {
        mote.y = 56 + mote.radius;
        mote.angle = -mote.angle;
      }
      if (mote.y > VIEW.height - mote.radius - 8) {
        mote.y = VIEW.height - mote.radius - 8;
        mote.angle = -mote.angle;
      }
      if (!attract && dist(mote.x, mote.y, s.x, s.y) < SHEPHERD.glow) {
        mote.state = 'flock';
        mote.vx = 0;
        mote.vy = 0;
        state.flock.push(mote);
      }
    }
    // The flock trails the shepherd in a chain: each mote chases the one ahead.
    for (let i = 0; i < state.flock.length; i += 1) {
      const mote = state.flock[i];
      const anchor = i === 0 ? s : state.flock[i - 1];
      const d = dist(mote.x, mote.y, anchor.x, anchor.y);
      if (d > MOTE.followGap) {
        const sp = MOTE.followSpeed * Math.min(1.6, d / MOTE.followGap);
        mote.x += ((anchor.x - mote.x) / d) * sp * dt;
        mote.y += ((anchor.y - mote.y) / d) * sp * dt;
      }
    }
  }

  function stepWisps(dt, attract) {
    const s = state.shepherd;
    const speed = wispSpeed(state.wave);
    for (const wisp of state.wisps) {
      wisp.wanderT += dt;
      const wobble = Math.sin(wisp.wanderT * WISP.seekWander + wisp.phase) * 0.6;
      if (wisp.stun > 0) {
        wisp.stun -= dt;
        wisp.x += wisp.vx * dt * 0.25;
        wisp.y += wisp.vy * dt * 0.25;
      } else {
        const d = Math.max(1, dist(wisp.x, wisp.y, s.x, s.y));
        const chase = attract ? 0.25 : 1;
        // A wisp close to the light lunges: the danger is real near the gate.
        const lunge = !attract && d < WISP.lungeRange ? WISP.lungeFactor : 1;
        const tx = ((s.x - wisp.x) / d) * speed * chase * lunge;
        const ty = ((s.y - wisp.y) / d) * speed * chase * lunge;
        wisp.vx += (tx + -ty * wobble * 0.4 - wisp.vx) * Math.min(1, dt * 1.5);
        wisp.vy += (ty + tx * wobble * 0.4 - wisp.vy) * Math.min(1, dt * 1.5);
        wisp.x += wisp.vx * dt;
        wisp.y += wisp.vy * dt;
      }
      wisp.x = Math.min(VIEW.width - 10, Math.max(10, wisp.x));
      wisp.y = Math.min(VIEW.height - 10, Math.max(56, wisp.y));
    }
  }

  function bankFlock(attract) {
    let events = EVENT_NONE;
    let bankedNow = 0;
    const kept = [];
    for (const mote of state.flock) {
      if (!attract && dist(mote.x, mote.y, GATE.x, GATE.y) < GATE.radius) {
        bankedNow += 1;
        if (state.chainTimer > 0) state.chain = Math.min(SCORE.comboMax, state.chain + 1);
        else state.chain = 1;
        state.chainTimer = SCORE.comboWindow;
        state.score += mote.value * state.chain;
        state.banked += 1;
        const index = state.motes.indexOf(mote);
        if (index >= 0) state.motes.splice(index, 1);
      } else {
        kept.push(mote);
      }
    }
    state.flock = kept;
    if (bankedNow > 0) {
      events |= EVENT_BANK;
      if (state.banked >= state.quota) {
        const bonus = SCORE.waveBonus * state.wave;
        state.score += bonus;
        state.wave += 1;
        state.banked = 0;
        state.quota = quotaFor(state.wave);
        showMessage(`WAVE ${state.wave - 1} CLEARED  +${bonus}`, 2.4);
        for (let i = 0; i < 3; i += 1) spawnMote('mote');
        events |= EVENT_WAVE;
      }
    }
    return events;
  }

  function step(dt, steer, flare, attract) {
    let events = EVENT_NONE;
    state.time += dt;
    if (state.messageTimer > 0) {
      state.messageTimer -= dt;
      if (state.messageTimer <= 0) state.message = '';
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 1.6);
    if (state.shepherd.invuln > 0) state.shepherd.invuln -= dt;
    if (state.flareCd > 0) state.flareCd -= dt;
    if (state.chainTimer > 0) {
      state.chainTimer -= dt;
      if (state.chainTimer <= 0) state.chain = 0;
    }

    if (attract) {
      const t = state.time;
      const tx = VIEW.width / 2 + Math.sin(t * 0.45) * 250;
      const ty = 340 + Math.cos(t * 0.3) * 130;
      const dx = tx - state.shepherd.x;
      const dy = ty - state.shepherd.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      moveShepherd(dt, { mx: dx / d, my: dy / d });
    } else {
      moveShepherd(dt, steer);
    }

    if (flare && !attract) events |= fireFlare();
    stepMotes(dt, attract);
    stepWisps(dt, attract);

    // Keep the night stocked: motes drift in, wisps creep in, an ember glows.
    const freeMotes = state.motes.filter((m) => m.state !== 'flock').length;
    if (freeMotes < motesFor(state.wave) && state.time % 0.5 < dt) spawnMote('mote');
    if (state.wisps.length < wispsFor(state.wave)) spawnWisp();
    state.emberTimer -= dt;
    if (state.emberTimer <= 0) {
      state.emberTimer = EMBER.spawnEvery;
      if (!state.motes.some((m) => m.kind === 'ember')) spawnMote('ember');
    }

    events |= bankFlock(attract);

    // A wisp's touch scatters the flock and costs a lantern.
    if (!attract && state.shepherd.invuln <= 0 && !state.over) {
      for (const wisp of state.wisps) {
        if (wisp.stun > 0) continue;
        if (dist(wisp.x, wisp.y, state.shepherd.x, state.shepherd.y) < wisp.radius + SHEPHERD.radius - 4) {
          state.lives -= 1;
          state.shepherd.invuln = 2;
          state.shake = 0.6;
          scatterFlock();
          showMessage(state.lives > 0 ? 'A WISP CAUGHT YOU!' : 'THE LIGHT FADES', 2);
          events |= EVENT_HIT;
          if (state.lives <= 0) {
            state.over = true;
            events |= EVENT_OVER;
          }
          break;
        }
      }
    }
    return events;
  }

  function fireFlare() {
    if (state.flareCd > 0) return EVENT_NONE;
    state.flareCd = FLARE.cooldown;
    const s = state.shepherd;
    for (const wisp of state.wisps) {
      const d = dist(wisp.x, wisp.y, s.x, s.y);
      if (d < FLARE.radius) {
        const push = Math.max(1, d);
        wisp.vx = ((wisp.x - s.x) / push) * FLARE.push;
        wisp.vy = ((wisp.y - s.y) / push) * FLARE.push;
        wisp.stun = FLARE.stun;
      }
    }
    return EVENT_FLARE;
  }

  reset();

  return {
    state,
    reset,
    step,
    fireFlare,
    quotaFor,
    STEP,
  };
}
