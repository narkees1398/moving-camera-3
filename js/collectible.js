class Collectible {
  constructor(x, y, options = {}) {
    this.baseX = x;
    this.baseY = y;
    this.x = x;
    this.y = y;
    this.type = options.type ?? "coin"; // "coin" | "gem" | "life"
    this.size = options.size ?? (this.type === "gem" ? 22 : 18);
    this.width = this.size;
    this.height = this.size;
    this.value = options.value ?? (this.type === "gem" ? 150 : this.type === "life" ? 200 : 50);
    this.collected = false;
    this.bobTimer = options.phase ?? (x * 0.02);
  }

  reset() {
    this.collected = false;
    this.x = this.baseX;
    this.y = this.baseY;
  }

  update(dt) {
    if (this.collected) return;
    this.bobTimer += dt * 3.5;
    this.y = this.baseY + Math.sin(this.bobTimer) * 5;
  }

  contains(entity) {
    if (this.collected) return false;
    return Physics.isOverlapping(entity, this);
  }

  draw(ctx) {
    if (this.collected) return;

    const cx = this.x + this.width / 2;
    const cy = this.y + this.height / 2;
    const r = this.size / 2;

    ctx.save();

    if (this.type === "gem") {
      // Diamond bonus gem
      ctx.fillStyle = "#38bdf8";
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r, cy);
      ctx.lineTo(cx, cy + r);
      ctx.lineTo(cx - r, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (this.type === "life") {
      // Extra life heart/plus badge
      ctx.fillStyle = "#4ade80";
      ctx.strokeStyle = "#dcfce7";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#052e16";
      ctx.fillRect(cx - 2, cy - 5, 4, 10);
      ctx.fillRect(cx - 5, cy - 2, 10, 4);
    } else {
      // Spinning gold coin
      const spinWidth = Math.max(0.3, Math.abs(Math.cos(this.bobTimer * 0.9)));
      ctx.fillStyle = "#fbbf24";
      ctx.strokeStyle = "#fef3c7";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * spinWidth, r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }
}

window.Collectible = Collectible;
