// Tuning for Starlight Shepherd: every number the game plays by lives here, so a
// balance change is one edit in one file and the rules stay readable.
export const VIEW = { width: 960, height: 640 };
export const STEP = 1 / 60;
export const LIVES = 3;
export const BEST_KEY = 'starlight-shepherd-best';

export const SHEPHERD = {
  radius: 16,
  speed: 350,
  glow: 112,
  accel: 2800,
  trail: 14,
};

export const MOTE = {
  radius: 7,
  drift: 26,
  wander: 1.6,
  followGap: 30,
  followSpeed: 460,
  maxFree: 14,
};

export const EMBER = {
  radius: 9,
  value: 50,
  spawnEvery: 14,
  maxAlive: 1,
};

export const WISP = {
  radius: 19,
  baseSpeed: 78,
  speedPerWave: 12,
  maxSpeed: 230,
  seekWander: 0.9,
  lungeRange: 140,
  lungeFactor: 1.45,
};

export const GATE = { x: 812, y: 320, radius: 66, pull: 150 };

export const FLARE = {
  radius: 200,
  cooldown: 4,
  push: 520,
  stun: 1.4,
};

export const WAVE = {
  baseQuota: 4,
  quotaPerWave: 2,
  baseMotes: 7,
  motesPerWave: 2,
  baseWisps: 2,
  wispsPerWave: 1,
  maxWisps: 7,
};

export const SCORE = {
  mote: 10,
  waveBonus: 100,
  comboWindow: 3,
  comboMax: 5,
};
