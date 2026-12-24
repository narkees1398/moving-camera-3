class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.sfxVolume = 1.0;
    this.musicVolume = 1.0;
    this.musicTimer = null;
    this.musicStep = 0;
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
    if (this.muted) {
      this.stopMusic();
    }
    return this.muted;
  }

  startMusic() {
    if (this.muted || this.musicTimer) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Gentle ambient arpeggio notes (C minor / pentatonic feel)
    const notes = [261.63, 311.13, 392.0, 466.16, 392.0, 311.13, 233.08, 311.13];
    this.musicTimer = setInterval(() => {
      if (this.muted || this.musicVolume <= 0) return;
      const freq = notes[this.musicStep % notes.length];
      this.playTone({ freq, duration: 0.28, type: "sine", gain: 0.035 * this.musicVolume, isMusic: true });
      if (this.musicStep % 4 === 0) {
        this.playTone({ freq: freq * 0.5, duration: 0.45, type: "triangle", gain: 0.04 * this.musicVolume, isMusic: true });
      }
      this.musicStep += 1;
    }, 340);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  playTone({ freq = 440, endFreq = null, duration = 0.12, type = "sine", gain = 0.12, isMusic = false } = {}) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const scaledGain = isMusic ? gain : gain * this.sfxVolume;
    if (scaledGain <= 0.001) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    vol.gain.setValueAtTime(scaledGain, now);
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

  playCollect() {
    this.playTone({ freq: 659.25, duration: 0.07, type: "sine", gain: 0.12 });
    setTimeout(() => this.playTone({ freq: 987.77, duration: 0.11, type: "sine", gain: 0.12 }), 55);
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
