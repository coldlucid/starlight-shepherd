// All sound is synthesized with WebAudio: no audio files, no network, nothing to
// load. Every effect is a short oscillator or noise envelope; the night hum is
// two detuned sines kept very quiet under the game.
export function createAudio() {
  let ctx = null;
  let hum = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      return ctx;
    } catch {
      return null;
    }
  }

  function tone(freq, dur, type, vol, slideTo, delay = 0) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const t0 = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      // Sound is garnish: a failure here must never stop the game.
    }
  }

  function noise(dur, vol, lowpass) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const t0 = c.currentTime;
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = c.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter).connect(gain).connect(c.destination);
      src.start(t0);
    } catch {
      // Sound is garnish.
    }
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    startHum() {
      const c = ensure();
      if (!c || hum) return;
      try {
        const g = c.createGain();
        g.gain.value = 0.035;
        g.connect(c.destination);
        const a = c.createOscillator();
        a.type = 'sine';
        a.frequency.value = 110;
        const b = c.createOscillator();
        b.type = 'sine';
        b.frequency.value = 165.3;
        a.connect(g);
        b.connect(g);
        a.start();
        b.start();
        hum = { a, b, g };
      } catch {
        hum = null;
      }
    },
    /** A mote joins the flock: the pitch climbs with the flock, so a long chain sings higher. */
    gather(flockSize) {
      const base = 520 + Math.min(flockSize, 10) * 42;
      tone(base, 0.14, 'sine', 0.16, base * 1.5);
    },
    /** Motes bank at the gate: a little arpeggio, longer for a bigger chain. */
    bank(chain) {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      const count = Math.min(4, 1 + chain);
      for (let i = 0; i < count; i += 1) tone(notes[i], 0.22, 'triangle', 0.2, null, i * 0.06);
    },
    hit() {
      tone(180, 0.4, 'sawtooth', 0.22, 55);
      noise(0.25, 0.18, 900);
    },
    flare() {
      tone(320, 0.35, 'sine', 0.16, 940);
      noise(0.3, 0.1, 2400);
    },
    waveClear(wave) {
      const notes = [392, 523.25, 659.25, 783.99];
      notes.forEach((f, i) => tone(f, 0.3, 'triangle', 0.18, null, i * 0.09));
      if (wave >= 3) tone(1046.5, 0.4, 'triangle', 0.18, null, 0.4);
    },
    gameOver() {
      [392, 311.13, 233.08, 174.61].forEach((f, i) => tone(f, 0.5, 'triangle', 0.16, null, i * 0.16));
    },
    click() {
      tone(660, 0.07, 'sine', 0.12);
    },
  };
}
