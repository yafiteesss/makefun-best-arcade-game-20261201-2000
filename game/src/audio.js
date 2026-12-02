// All sound is synthesized with WebAudio: short oscillator blips, no audio files.
// The context is made on the first gesture (browsers block sound before one), and every
// call is a no-op until then, so the screenshot scenes stay silent.
export function createSoundBank() {
  let context = null;
  let master = null;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.16;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freqStart, freqEnd, seconds, type, when = 0) {
    if (!context || !master) return;
    const start = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), start + seconds);
    gain.gain.setValueAtTime(0.9, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  return {
    unlock() {
      if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
    },
    pickup(combo) {
      if (!ensure()) return;
      const base = 520 + Math.min(combo, 8) * 55;
      tone(base, base * 1.5, 0.12, 'sine');
      tone(base * 2, base * 2.4, 0.09, 'triangle', 0.03);
    },
    graze() {
      if (!ensure()) return;
      tone(1180, 1760, 0.16, 'sine');
    },
    hit() {
      if (!ensure()) return;
      tone(220, 42, 0.35, 'sawtooth');
      tone(110, 30, 0.3, 'square', 0.02);
    },
    wave() {
      if (!ensure()) return;
      tone(392, 392, 0.1, 'triangle');
      tone(523, 523, 0.12, 'triangle', 0.09);
      tone(659, 659, 0.16, 'triangle', 0.18);
    },
    over() {
      if (!ensure()) return;
      tone(392, 392, 0.22, 'triangle');
      tone(311, 311, 0.22, 'triangle', 0.2);
      tone(233, 180, 0.5, 'triangle', 0.4);
    },
  };
}
