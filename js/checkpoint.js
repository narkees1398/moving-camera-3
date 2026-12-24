class Checkpoint {
  constructor(x, y, options = {}) {
    this.x = x;
    this.y = y;
    this.width = options.width ?? 24;
    this.height = options.height ?? 68;
    this.activated = false;
  }

  contains(entity) {
    return Physics.isOverlapping(entity, this);
  }

  draw(ctx) {
    ctx.save();

    // Pole
    ctx.fillStyle = this.activated ? "#cbd5e1" : "#64748b";
    ctx.fillRect(this.x + this.width / 2 - 2, this.y, 4, this.height);

    // Flag
    ctx.fillStyle = this.activated ? "#22c55e" : "#475569";
    ctx.beginPath();
    ctx.moveTo(this.x + this.width / 2 + 2, this.y + 4);
    ctx.lineTo(this.x + this.width / 2 + 28, this.y + 16);
    ctx.lineTo(this.x + this.width / 2 + 2, this.y + 28);
    ctx.closePath();
    ctx.fill();

    // Base pad
    ctx.fillStyle = this.activated ? "#4ade80" : "#64748b";
    ctx.beginPath();
    ctx.roundRect(this.x, this.y + this.height - 8, this.width, 8, 3);
    ctx.fill();

    ctx.restore();
  }
}

window.Checkpoint = Checkpoint;
