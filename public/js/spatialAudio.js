export class SpatialAudioEngine {
  constructor() {
    this.ctx = null;
    this.isRunning = false;
    this.isMuted = false;
    this.stepTimer = null;
    this.stepIndex = 0;

    this.sourceBus = null;
    this.lowShelf = null;
    this.lowPass = null;
    this.panner = null;
    this.dryGain = null;
    this.wetGain = null;
    this.convolver = null;
    this.masterGain = null;

    this.activeMetrics = {
      pan: 0,
      cutoffHz: 16000,
      gain: 0.72,
      gainDb: 0,
      reverbMix: 0.2,
      bassBoostDb: 0
    };
  }

  createHallImpulse(ctx, duration = 1.9, decay = 2.6) {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = ctx.createBuffer(2, length, rate);

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env * 0.55;
      }
    }
    return impulse;
  }

  initGraph() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }

    if (this.sourceBus) return;

    this.sourceBus = this.ctx.createGain();
    this.sourceBus.gain.value = 0.85;

    // Corner / rear-wall bass buildup
    this.lowShelf = this.ctx.createBiquadFilter();
    this.lowShelf.type = 'lowshelf';
    this.lowShelf.frequency.value = 160;
    this.lowShelf.gain.value = 0;

    // Air absorption, off-axis speaker roll-off, and pillar acoustic shadow
    this.lowPass = this.ctx.createBiquadFilter();
    this.lowPass.type = 'lowpass';
    this.lowPass.frequency.value = 14000;
    this.lowPass.Q.value = 0.7;

    // Physical L/R stereo balance shift based on seat column
    this.panner = this.ctx.createStereoPanner();
    this.panner.pan.value = 0;

    // Direct vs reverberant auditorium balance
    this.dryGain = this.ctx.createGain();
    this.dryGain.gain.value = 0.8;

    this.convolver = this.ctx.createConvolver();
    this.convolver.buffer = this.createHallImpulse(this.ctx, 1.9, 2.5);

    this.wetGain = this.ctx.createGain();
    this.wetGain.gain.value = 0.22;

    // Distance attenuation & mute control
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;

    this.sourceBus.connect(this.lowShelf);
    this.lowShelf.connect(this.lowPass);
    this.lowPass.connect(this.panner);

    this.panner.connect(this.dryGain);
    this.dryGain.connect(this.masterGain);

    this.panner.connect(this.convolver);
    this.convolver.connect(this.wetGain);
    this.wetGain.connect(this.masterGain);

    this.masterGain.connect(this.ctx.destination);
  }

  triggerStep() {
    if (!this.ctx || !this.isRunning) return;
    const now = this.ctx.currentTime;

    // Cinematic 4-bar chord progression (Cmaj9 -> Am9 -> Fmaj7 -> G6)
    const chords = [
      [130.81, 196.0, 246.94, 293.66, 329.63],
      [110.0, 164.81, 220.0, 246.94, 329.63],
      [87.31, 174.61, 220.0, 261.63, 329.63],
      [98.0, 196.0, 246.94, 293.66, 329.63]
    ];

    const chord = chords[Math.floor(this.stepIndex / 4) % chords.length];
    const beatInBar = this.stepIndex % 4;

    // Warm orchestral pad on beat 0 of every bar
    if (beatInBar === 0) {
      chord.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime((idx - 2) * 4, now);

        const peak = idx === 0 ? 0.16 : 0.065;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(peak, now + 0.18);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 2.35);

        osc.connect(g);
        g.connect(this.sourceBus);
        osc.start(now);
        osc.stop(now + 2.4);
      });
    }

    // Crisp harmonic chime arpeggio (makes high-frequency muffling & stereo panning immediately audible)
    const arpFreqs = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51];
    const noteFreq = arpFreqs[(this.stepIndex * 2 + beatInBar) % arpFreqs.length];
    const bell = this.ctx.createOscillator();
    const bellGain = this.ctx.createGain();
    bell.type = 'triangle';
    bell.frequency.setValueAtTime(noteFreq, now);
    bellGain.gain.setValueAtTime(0.0001, now);
    bellGain.gain.linearRampToValueAtTime(0.085, now + 0.015);
    bellGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.45);
    bell.connect(bellGain);
    bellGain.connect(this.sourceBus);
    bell.start(now);
    bell.stop(now + 0.48);

    // Subtle acoustic transient click/shaker (high-frequency reference for pillar/corner roll-off)
    const bufLen = Math.floor(this.ctx.sampleRate * 0.055);
    const noiseBuf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.28));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuf;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(4200, now);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(beatInBar === 0 ? 0.085 : 0.045, now);

    noise.connect(hp);
    hp.connect(nGain);
    nGain.connect(this.sourceBus);
    noise.start(now);

    this.stepIndex += 1;
  }

  start(initialSeat = null) {
    this.initGraph();
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    if (initialSeat) {
      this.updateForSeat(initialSeat);
    }

    if (this.isRunning) return;
    this.isRunning = true;
    this.stepIndex = 0;
    this.triggerStep();
    this.stepTimer = setInterval(() => this.triggerStep(), 560);
    this.applyAudioTargets();
  }

  stop() {
    this.isRunning = false;
    if (this.stepTimer) {
      clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04);
    }
  }

  setMuted(muted) {
    this.isMuted = Boolean(muted);
    this.applyAudioTargets();
  }

  updateForSeat(seat) {
    if (!seat || !seat.acoustics) return;
    const a = seat.acoustics;

    this.activeMetrics = {
      pan: a.pan ?? 0,
      cutoffHz: a.cutoffHz ?? 14000,
      gain: a.gain ?? 0.72,
      gainDb: a.gainDb ?? 0,
      reverbMix: a.reverbMix ?? 0.22,
      bassBoostDb: a.bassBoostDb ?? 0
    };

    this.applyAudioTargets();
  }

  applyAudioTargets() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const m = this.activeMetrics;
    const tau = 0.06;

    this.panner.pan.setTargetAtTime(m.pan, now, tau);
    this.lowPass.frequency.setTargetAtTime(m.cutoffHz, now, tau);
    this.lowShelf.gain.setTargetAtTime(m.bassBoostDb, now, tau);
    this.dryGain.gain.setTargetAtTime(1 - m.reverbMix * 0.55, now, tau);
    this.wetGain.gain.setTargetAtTime(m.reverbMix * 1.15, now, tau);

    const targetGain = this.isRunning && !this.isMuted ? m.gain : 0.0001;
    this.masterGain.gain.setTargetAtTime(targetGain, now, tau);
  }
}
