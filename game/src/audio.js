// Gobble Dash — all sound is synthesised with WebAudio at run time.
// No audio files ship with the game, so it stays silent until the player
// first presses a key or clicks, then every effect is a small oscillator
// or noise-burst recipe below. Mute is a single flag the HUD shows.

export class SoundBoard {
  constructor() {
    this.context = null;
    this.muted = false;
    this.musicTimer = null;
  }

  // Browsers only allow audio after a user gesture; call from input handlers.
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
    } catch {
      this.context = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, seconds, type, volume, when = 0, slideTo = null) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + when;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), start + seconds);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain).connect(this.context.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  noise(seconds, volume, when = 0, lowpass = 1200) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + when;
    const length = Math.max(1, Math.floor(this.context.sampleRate * seconds));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.context.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(this.context.destination);
    source.start(start);
  }

  jump() {
    this.tone(280, 0.16, 'sine', 0.16, 0, 620);
  }

  dash() {
    this.noise(0.18, 0.14, 0, 3200);
    this.tone(520, 0.12, 'triangle', 0.08, 0, 900);
  }

  corn() {
    this.tone(880, 0.09, 'triangle', 0.16);
    this.tone(1318, 0.12, 'triangle', 0.14, 0.07);
  }

  pie() {
    this.tone(659, 0.1, 'triangle', 0.16);
    this.tone(988, 0.1, 'triangle', 0.16, 0.08);
    this.tone(1318, 0.16, 'triangle', 0.16, 0.16);
  }

  feather() {
    this.tone(1046, 0.1, 'sine', 0.14);
    this.tone(1568, 0.2, 'sine', 0.12, 0.08);
  }

  hide() {
    this.tone(392, 0.14, 'sine', 0.12, 0, 330);
    this.tone(523, 0.18, 'sine', 0.1, 0.1);
  }

  thud() {
    this.noise(0.22, 0.3, 0, 500);
    this.tone(140, 0.2, 'sawtooth', 0.18, 0, 60);
  }

  knife() {
    this.tone(1800, 0.14, 'sawtooth', 0.05, 0, 300);
  }

  gobble() {
    // A comic gobble: four short low blips, the last one longer.
    const notes = [220, 196, 220, 165];
    notes.forEach((freq, i) => {
      this.tone(freq, i === 3 ? 0.22 : 0.09, 'square', 0.07, i * 0.11, freq * 0.82);
    });
  }

  caught() {
    const notes = [392, 370, 349, 311];
    notes.forEach((freq, i) => this.tone(freq, 0.24, 'sawtooth', 0.12, i * 0.2));
  }

  escaped() {
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((freq, i) => this.tone(freq, 0.22, 'triangle', 0.15, i * 0.13));
  }

  click() {
    this.tone(700, 0.05, 'square', 0.08);
  }
}
