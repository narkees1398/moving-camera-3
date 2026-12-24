class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone({ freq = 440, endFreq = null, duration = 0.12, type = "sine", gain = 0.12 } = {}) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    vol.gain.setValueAtTime(gain, now);
    vol.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(vol);
    vol.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  }

  playJump() {
    this.playTone({ freq: 260, endFreq: 520, duration: 0.14, type: "triangle", gain: 0.14 });
  }

  playCheckpoint() {
    this.playTone({ freq: 523.25, endFreq: 783.99, duration: 0.18, type: "sine", gain: 0.14 });
  }

  playTrigger() {
    this.playTone({ freq: 340, endFreq: 480, duration: 0.12, type: "sine", gain: 0.08 });
  }

  playHit() {
    this.playTone({ freq: 200, endFreq: 70, duration: 0.22, type: "sawtooth", gain: 0.14 });
  }

  playWin() {
    this.playTone({ freq: 523.25, duration: 0.12, type: "triangle", gain: 0.14 });
    setTimeout(() => this.playTone({ freq: 659.25, duration: 0.12, type: "triangle", gain: 0.14 }), 90);
    setTimeout(() => this.playTone({ freq: 783.99, duration: 0.22, type: "triangle", gain: 0.16 }), 180);
  }

  playGameOver() {
    this.playTone({ freq: 300, duration: 0.15, type: "sawtooth", gain: 0.12 });
    setTimeout(() => this.playTone({ freq: 220, endFreq: 110, duration: 0.28, type: "sawtooth", gain: 0.12 }), 140);
  }
}

window.soundManager = new SoundManager();
