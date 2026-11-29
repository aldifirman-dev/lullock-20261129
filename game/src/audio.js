export function createAudio() {
  let context = null;
  let master = null;
  let padGain = null;
  let padFilter = null;
  let cricketGain = null;
  let muted = false;
  let level = 0;
  let lastChime = 0;
  const oscillators = [];

  function setVolume(value, duration = 1.2) {
    level = Math.max(0, Math.min(1, value));
    if (!context || !master || !padGain || !cricketGain) return;
    const now = context.currentTime;
    const hush = muted ? 0 : 1;
    master.gain.setTargetAtTime(hush * (0.32 - level * 0.22), now, duration / 3);
    padGain.gain.setTargetAtTime(0.055 * (1 - level * 0.58), now, duration / 3);
    cricketGain.gain.setTargetAtTime(0.006 * (1 - level * 0.8), now, duration / 3);
  }

  async function start() {
    if (!context) {
      const AudioContextType = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextType) throw new Error('Web Audio is not available in this browser.');
      context = new AudioContextType();
      master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);
      padGain = context.createGain();
      padFilter = context.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.value = 540;
      padFilter.connect(padGain);
      padGain.connect(master);
      for (const frequency of [110, 164.81, 220]) {
        const oscillator = context.createOscillator();
        oscillator.type = 'sine';
        oscillator.frequency.value = frequency;
        oscillator.detune.value = (Math.random() - 0.5) * 5;
        oscillator.connect(padFilter);
        oscillator.start();
        oscillators.push(oscillator);
      }
      const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let index = 0; index < samples.length; index += 1) {
        samples[index] = (Math.random() * 2 - 1) * 0.18;
      }
      const noise = context.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const cricket = context.createBiquadFilter();
      cricket.type = 'bandpass';
      cricket.frequency.value = 3900;
      cricket.Q.value = 3;
      cricketGain = context.createGain();
      noise.connect(cricket);
      cricket.connect(cricketGain);
      cricketGain.connect(master);
      noise.start();
    }
    if (context.state === 'suspended') await context.resume();
    setVolume(level, 1.5);
  }

  function chime(index = 0) {
    if (!context || muted) return;
    const now = context.currentTime;
    if (now - lastChime < 0.18) return;
    lastChime = now;
    const notes = [523.25, 587.33, 659.25, 783.99, 698.46, 587.33, 523.25, 880];
    const tone = context.createOscillator();
    const envelope = context.createGain();
    tone.type = 'sine';
    tone.frequency.value = notes[index % notes.length];
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(0.12 * (1 - level * 0.55), now + 0.045);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
    tone.connect(envelope);
    envelope.connect(master);
    tone.start(now);
    tone.stop(now + 1.9);
  }

  return {
    start,
    turn: () => chime(0),
    settle: chime,
    setVolume,
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      setVolume(level, 0.18);
    },
    close() {
      if (context) void context.close();
    },
  };
}
