// Starlight Cartographer — every sound is synthesized live with WebAudio: no audio
// files, nothing fetched. A soft thrust hum while the engine burns, a scan tick,
// a discovery chime, a collision thud, a flare alarm and a win fanfare.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let hum = null;

  function ensure() {
    if (ctx === null) {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      ctx = new AudioContext();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0) {
    const ac = ensure();
    if (ac === null || muted) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, ac.currentTime + when);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + when + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(ac.currentTime + when);
    osc.stop(ac.currentTime + when + dur + 0.05);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      if (muted) this.setThrust(false);
      return muted;
    },
    get muted() {
      return muted;
    },
    setThrust(on) {
      const ac = ensure();
      if (ac === null) return;
      if (on && !muted && hum === null) {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sawtooth';
        osc.frequency.value = 52;
        g.gain.value = 0.035;
        const filter = ac.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 320;
        osc.connect(filter);
        filter.connect(g);
        g.connect(ac.destination);
        osc.start();
        hum = { osc, g };
      } else if (!on && hum !== null) {
        hum.osc.stop();
        hum = null;
      }
    },
    scanTick() {
      tone(880, 0.06, 'sine', 0.05);
    },
    charted() {
      tone(523.25, 0.16, 'sine', 0.12);
      tone(659.25, 0.16, 'sine', 0.12, 0.09);
      tone(783.99, 0.3, 'sine', 0.14, 0.18);
    },
    canister() {
      tone(987.77, 0.1, 'triangle', 0.1);
      tone(1318.5, 0.18, 'triangle', 0.1, 0.07);
    },
    hit() {
      tone(90, 0.25, 'square', 0.16);
      tone(55, 0.3, 'sawtooth', 0.12, 0.02);
    },
    flare() {
      tone(440, 0.2, 'square', 0.07);
      tone(440, 0.2, 'square', 0.07, 0.25);
    },
    dock() {
      tone(392, 0.12, 'sine', 0.08);
      tone(523.25, 0.2, 'sine', 0.08, 0.1);
    },
    win() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.35, 'sine', 0.13, i * 0.13));
    },
    lose() {
      [392, 329.63, 261.63].forEach((f, i) => tone(f, 0.4, 'sine', 0.11, i * 0.18));
    },
  };
}
