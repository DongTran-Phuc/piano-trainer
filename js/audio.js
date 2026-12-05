import { midiToFreq } from './music.js';

export class PianoAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.activeVoices = new Map();
    this.demoReleaseTimers = new Map();
    this.muted = false;
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.18, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime);

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.02);
    }
  }

  noteOn(midi, velocity = 0.85) {
    const ctx = this._ensureContext();
    if (!ctx || this.muted) return;

    const pendingTimer = this.demoReleaseTimers.get(midi);
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      this.demoReleaseTimers.delete(midi);
    }

    this.noteOff(midi);

    const now = ctx.currentTime;
    const freq = midiToFreq(midi);

    const voiceGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(7200, freq * 8), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 2.2), now + 1.4);

    // Envelope with brisk piano hammer attack and warm natural decay
    const peak = 0.28 * velocity;
    voiceGain.gain.setValueAtTime(0.0001, now);
    voiceGain.gain.linearRampToValueAtTime(peak, now + 0.008);
    voiceGain.gain.exponentialRampToValueAtTime(peak * 0.45, now + 0.16);
    voiceGain.gain.exponentialRampToValueAtTime(0.0008, now + 2.6);

    const partials = [
      { ratio: 1, type: 'triangle', amp: 1.0 },
      { ratio: 2, type: 'sine', amp: 0.42 },
      { ratio: 3, type: 'sine', amp: 0.18 },
      { ratio: 4, type: 'sine', amp: 0.08 }
    ];

    const oscs = partials.map((p) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = p.type;
      osc.frequency.setValueAtTime(freq * p.ratio, now);
      g.gain.setValueAtTime(p.amp, now);
      osc.connect(g);
      g.connect(filter);
      osc.start(now);
      return osc;
    });

    filter.connect(voiceGain);
    voiceGain.connect(this.compressor);

    const stopAt = now + 2.8;
    oscs.forEach((osc) => osc.stop(stopAt));

    this.activeVoices.set(midi, { oscs, voiceGain });
  }

  noteOff(midi) {
    if (!this.ctx) return;
    const voice = this.activeVoices.get(midi);
    if (!voice) return;

    const now = this.ctx.currentTime;
    try {
      voice.voiceGain.gain.cancelScheduledValues(now);
      voice.voiceGain.gain.setValueAtTime(Math.max(0.0001, voice.voiceGain.gain.value), now);
      voice.voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      voice.oscs.forEach((osc) => {
        try {
          osc.stop(now + 0.16);
        } catch {
          // already stopped
        }
      });
    } catch {
      // ignore audio teardown race
    }
    this.activeVoices.delete(midi);
  }

  playWrongTick() {
    const ctx = this._ensureContext();
    if (!ctx || this.muted) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(88, now + 0.12);

    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(g);
    g.connect(this.compressor);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playMetronomeTick(isDownbeat = false) {
    const ctx = this._ensureContext();
    if (!ctx || this.muted) return;

    const trigger = () => {
      const now = ctx.currentTime;

      // Crisp woodblock click with rapid pitch drop so it cuts clearly on tablet speakers
      const clickOsc = ctx.createOscillator();
      const clickGain = ctx.createGain();
      clickOsc.type = 'triangle';
      const startFreq = isDownbeat ? 1200 : 860;
      const endFreq = isDownbeat ? 880 : 640;
      clickOsc.frequency.setValueAtTime(startFreq, now);
      clickOsc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.028);

      const peak = isDownbeat ? 0.28 : 0.18;
      clickGain.gain.setValueAtTime(peak, now);
      clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

      clickOsc.connect(clickGain);
      clickGain.connect(this.compressor);
      clickOsc.start(now);
      clickOsc.stop(now + 0.06);

      // Subtle body resonance layer
      const bodyOsc = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      bodyOsc.type = 'sine';
      bodyOsc.frequency.setValueAtTime(isDownbeat ? 620 : 480, now);
      bodyGain.gain.setValueAtTime(isDownbeat ? 0.14 : 0.09, now);
      bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

      bodyOsc.connect(bodyGain);
      bodyGain.connect(this.compressor);
      bodyOsc.start(now);
      bodyOsc.stop(now + 0.05);
    };

    if (ctx.state === 'suspended') {
      ctx.resume().then(trigger).catch(() => {});
    } else {
      trigger();
    }
  }

  playNoteWithDuration(midi, durationSec = 0.5, velocity = 0.78) {
    this.noteOn(midi, velocity);
    const holdMs = Math.max(80, Math.round(durationSec * 900));
    const timer = setTimeout(() => {
      this.demoReleaseTimers.delete(midi);
      this.noteOff(midi);
    }, holdMs);
    this.demoReleaseTimers.set(midi, timer);
  }

  stopAllDemoNotes() {
    for (const [midi, timer] of this.demoReleaseTimers.entries()) {
      clearTimeout(timer);
      this.demoReleaseTimers.delete(midi);
      this.noteOff(midi);
    }
  }
}
