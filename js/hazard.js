class Hazard {
  constructor(x, y, width, height, options = {}) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.type = options.type ?? "spikes"; // "spikes" | "lava"
  }

  contains(entity) {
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
