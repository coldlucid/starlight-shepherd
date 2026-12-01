// The screenshot scenes behind ?shot=start|play|gate|end. Each one plays the
// real rules forward from a fresh world, steered by a simple autopilot (gather
// the nearest mote, run for the gate with a chain, keep clear of wisps, flare
// when one closes in), so every frame is what a short game really looks like
// and the same seed always gives the same frame.
import { GATE, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const GATE_SECONDS = 40;
const END_LIMIT_SECONDS = 150;
const SAMPLE = 1 / 30;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Where the pilot wants to go: the gate with a chain, else the nearest mote. */
function pickTarget(state, reckless) {
  const s = state.shepherd;
  if (state.flock.length >= 3) return { x: GATE.x, y: GATE.y };
  let best = null;
  let bestD = Infinity;
  for (const mote of state.motes) {
    if (mote.state === 'flock') continue;
    const d = dist(mote.x, mote.y, s.x, s.y);
    // A reckless pilot cannot resist a red ember, however close the wisps are.
    const value = mote.kind === 'ember' ? d * (reckless ? 0.4 : 0.7) : d;
    if (value < bestD) {
      bestD = value;
      best = mote;
    }
  }
  if (best) return { x: best.x, y: best.y };
  return { x: GATE.x, y: GATE.y };
}

/**
 * The autopilot's steering for one step. `bold` plays to win (flares early,
 * gives wisps room); `reckless` chases embers, never flares and never looks
 * at a wisp, so it is caught out once the wisps speed up, as a hurried player is.
 */
function autopilot(state, bold) {
  const s = state.shepherd;
  const target = pickTarget(state, !bold);
  let dx = target.x - s.x;
  let dy = target.y - s.y;
  const d = Math.max(1, Math.hypot(dx, dy));
  dx /= d;
  dy /= d;
  let flare = false;
  if (bold) {
    for (const wisp of state.wisps) {
      const wd = dist(wisp.x, wisp.y, s.x, s.y);
      const danger = 170;
      if (wd < danger) {
        // Flee: away from the wisp, weighted by how close it is.
        const w = (danger - wd) / danger;
        dx += ((s.x - wisp.x) / Math.max(1, wd)) * w * 1.6;
        dy += ((s.y - wisp.y) / Math.max(1, wd)) * w * 1.6;
        if (wd < 120) flare = true;
      }
    }
  }
  const len = Math.max(1, Math.hypot(dx, dy));
  return { mx: dx / len, my: dy / len, flare };
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the
 * best score to show. Any other name is the title scene.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'gate' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      world.step(STEP, { mx: 0, my: 0 }, false, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'gate') {
    let banked = 0;
    for (let i = 0; i < GATE_SECONDS / STEP; i += 1) {
      const before = state.banked;
      const events = world.step(STEP, autopilot(state, true), autopilot(state, true).flare, false);
      if (state.banked > before) banked += 1;
      if (banked >= 3) {
        // A few frames of the chain still streaming through the gate.
        for (let j = 0; j < 12; j += 1) world.step(STEP, autopilot(state, true), false, false);
        break;
      }
      if (events & EVENT_OVER) break;
    }
    return { screen: state.over ? SCREEN_OVER : SCREEN_PLAY, best: state.score };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const bold = name !== 'end';
  for (let i = 0; i < limit / STEP; i += 1) {
    const pilot = autopilot(state, bold);
    const events = world.step(STEP, pilot, pilot.flare, false);
    if (events & EVENT_OVER) break;
  }
  const over = state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: state.score };
}
