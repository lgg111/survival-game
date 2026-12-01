// Sound with no audio files: a tiny WebAudio synth. Chop, pickup, craft, bite
// and howl are all a few oscillators shaped in code, so the game stays offline.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur);
  }

  function unlock() {
    const ac = ensure();
    if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    chop() { tone(180, 0.09, 'square', 0.08, 90); },
    pickup() { tone(660, 0.08, 'sine', 0.07, 990); },
    craft() { tone(440, 0.12, 'triangle', 0.09, 660); tone(660, 0.14, 'triangle', 0.07, 880); },
    hurt() { tone(140, 0.18, 'sawtooth', 0.1, 70); },
    eat() { tone(520, 0.07, 'sine', 0.06, 700); },
    howl() { tone(320, 0.7, 'sawtooth', 0.045, 640); },
    fire() { tone(90, 0.4, 'sine', 0.04, 60); },
    day() { tone(523, 0.15, 'sine', 0.06); tone(784, 0.2, 'sine', 0.05); },
  };
}
