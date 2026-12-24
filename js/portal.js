class Portal {
  constructor(x, y, options = {}) {
    this.x = x;
    this.y = y;
    this.width = options.width ?? 48;
    this.height = options.height ?? 84;
    this.pulse = 0;
  }

  update(dt) {
    this.pulse += dt * 4;
  }

  contains(entity) {
    return Physics.isOverlapping(entity, this);
  }

  draw(ctx) {
    const cx = this.x + this.width / 2;
    const cy = this.y + this.height / 2;
    const glowScale = 1 + Math.sin(this.pulse) * 0.08;

    ctx.save();

    // Outer ambient glow
    const grad = ctx.createRadialGradient(
      cx,
      cy,
      6,
      cx,
      cy,
      this.height * 0.65 * glowScale
    );
    grad.addColorStop(0, "rgba(74, 222, 128, 0.75)");
    grad.addColorStop(0.5, "rgba(34, 197, 94, 0.25)");
    grad.addColorStop(1, "rgba(34, 197, 94, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, this.height * 0.65 * glowScale, 0, Math.PI * 2);
    ctx.fill();

    // Portal frame
    ctx.fillStyle = "rgba(16, 48, 34, 0.9)";
    ctx.strokeStyle = "#4ade80";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(
      cx,
      cy,
      (this.width / 2) * glowScale,
      (this.height / 2) * glowScale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.stroke();

    // Inner bright core
    ctx.fillStyle = "rgba(187, 247, 208, 0.85)";
    ctx.beginPath();
    ctx.ellipse(cx, cy, this.width * 0.24, this.height * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Label
    ctx.fillStyle = "#bbf7d0";
    ctx.font = "12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText("EXIT", cx, this.y - 8);

    ctx.restore();
  }
}

window.Portal = Portal;
