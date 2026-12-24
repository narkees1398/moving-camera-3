class Hazard {
  constructor(x, y, width, height, options = {}) {
    this.baseX = x;
    this.baseY = y;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.type = options.type ?? "spikes"; // "spikes" | "lava" | "blade" | "laser"

    // Moving hazard options
    this.moveX = options.moveX ?? 0;
    this.moveY = options.moveY ?? 0;
    this.moveSpeed = options.moveSpeed ?? 2.0;
    this.movePhase = options.movePhase ?? 0;
    this.moveTimer = this.movePhase;

    // Timed obstacle options (cycles between active and inactive)
    this.activeDuration = options.activeDuration ?? null; // seconds (null = always active)
    this.inactiveDuration = options.inactiveDuration ?? 1.5;
    this.cycleTimer = options.cycleOffset ?? 0;
    this.isActive = true;
    this.isWarning = false;
  }

  reset() {
    this.x = this.baseX;
    this.y = this.baseY;
    this.moveTimer = this.movePhase;
    this.cycleTimer = 0;
    this.isActive = true;
    this.isWarning = false;
  }

  update(dt) {
    // Oscillating movement
    if (this.moveX !== 0 || this.moveY !== 0) {
      this.moveTimer += dt * this.moveSpeed;
      const wave = (Math.sin(this.moveTimer) + 1) * 0.5;
      this.x = this.baseX + this.moveX * wave;
      this.y = this.baseY + this.moveY * wave;
    }

    // Timed on/off cycle
    if (this.activeDuration !== null) {
      const totalCycle = this.activeDuration + this.inactiveDuration;
      this.cycleTimer = (this.cycleTimer + dt) % Math.max(0.01, totalCycle);
      this.isActive = this.cycleTimer < this.activeDuration;
      // Show brief warning during the last 0.45s before turning back on
      this.isWarning = !this.isActive && totalCycle - this.cycleTimer <= 0.45;
    } else {
      this.isActive = true;
      this.isWarning = false;
    }
  }

  contains(entity) {
    if (!this.isActive) return false;

    // Slightly forgiving hitbox (4px inset) for fairer gameplay
    const inset = 4;
    return (
      entity.x + inset < this.x + this.width &&
      entity.x + entity.width - inset > this.x &&
      entity.y + inset < this.y + this.height &&
      entity.y + entity.height - inset > this.y
    );
  }

  draw(ctx) {
    ctx.save();

    if (this.type === "spikes") {
      const spikeWidth = 20;
      const count = Math.max(1, Math.floor(this.width / spikeWidth));
      const actualWidth = this.width / count;

      ctx.fillStyle = "#ef4444";
      ctx.strokeStyle = "#fca5a5";
      ctx.lineWidth = 1.5;

      for (let i = 0; i < count; i++) {
        const sx = this.x + i * actualWidth;
        ctx.beginPath();
        ctx.moveTo(sx, this.y + this.height);
        ctx.lineTo(sx + actualWidth / 2, this.y);
        ctx.lineTo(sx + actualWidth, this.y + this.height);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (this.type === "blade") {
      const cx = this.x + this.width / 2;
      const cy = this.y + this.height / 2;
      const radius = Math.min(this.width, this.height) / 2;

      ctx.fillStyle = "#ef4444";
      ctx.strokeStyle = "#fecaca";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#7f1d1d";
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.type === "laser") {
      if (this.isActive) {
        ctx.fillStyle = "rgba(239, 68, 68, 0.85)";
        ctx.fillRect(this.x, this.y, this.width, this.height);
        ctx.fillStyle = "#fef2f2";
        ctx.fillRect(this.x + this.width * 0.25, this.y, Math.max(2, this.width * 0.5), this.height);
      } else if (this.isWarning) {
        ctx.fillStyle = "rgba(251, 191, 36, 0.45)";
        ctx.fillRect(this.x, this.y, this.width, this.height);
      } else {
        ctx.strokeStyle = "rgba(239, 68, 68, 0.22)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        ctx.strokeRect(this.x, this.y, this.width, this.height);
        ctx.setLineDash([]);
      }
    } else {
      ctx.fillStyle = "rgba(239, 68, 68, 0.85)";
      ctx.fillRect(this.x, this.y, this.width, this.height);
      ctx.fillStyle = "#fca5a5";
      ctx.fillRect(this.x, this.y, this.width, 4);
    }

    ctx.restore();
  }
}

window.Hazard = Hazard;
