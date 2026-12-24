class Platform {
  constructor(x, y, width, height, options = {}) {
    this.baseX = x;
    this.baseY = y;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;

    // Dynamic transformation options (triggered by camera zones)
    this.triggerId = options.triggerId ?? null;
    this.shiftX = options.shiftX ?? 0;
    this.shiftY = options.shiftY ?? 0;
    this.shiftSpeed = options.shiftSpeed ?? 4.5;
    this.active = false;
    this.dx = 0;
    this.dy = 0;

    this.type = options.type ?? "solid"; // "solid" | "one-way"
    this.color =
      options.color ?? (this.type === "one-way" ? "#263847" : "#2b374e");
    this.borderColor =
      options.borderColor ?? (this.type === "one-way" ? "#4b8b9b" : "#647ea8");
    this.highlightColor =
      options.highlightColor ??
      (this.type === "one-way" ? "#5eead4" : "#7ea6e0");
    this.activeBorderColor = options.activeBorderColor ?? "#fbbf24";
  }

  setActive(isActive) {
    this.active = isActive;
  }

  reset() {
    this.x = this.baseX;
    this.y = this.baseY;
    this.dx = 0;
    this.dy = 0;
    this.active = false;
  }

  update(dt) {
    const prevX = this.x;
    const prevY = this.y;

    const targetX = this.active ? this.baseX + this.shiftX : this.baseX;
    const targetY = this.active ? this.baseY + this.shiftY : this.baseY;

    const alpha = 1 - Math.exp(-this.shiftSpeed * dt);
    this.x += (targetX - this.x) * alpha;
    this.y += (targetY - this.y) * alpha;

    // Snap when very close to avoid micro-jitter
    if (Math.abs(targetX - this.x) < 0.1) this.x = targetX;
    if (Math.abs(targetY - this.y) < 0.1) this.y = targetY;

    this.dx = this.x - prevX;
    this.dy = this.y - prevY;
  }

  draw(ctx) {
    const isDynamic = this.shiftX !== 0 || this.shiftY !== 0;

    ctx.save();

    // Subtle ghost outline showing base position when shifted
    if (isDynamic && (this.x !== this.baseX || this.y !== this.baseY)) {
      ctx.strokeStyle = "rgba(251, 191, 36, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(this.baseX, this.baseY, this.width, this.height);
      ctx.setLineDash([]);
    }

    // Base fill
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.roundRect(this.x, this.y, this.width, this.height, 6);
    ctx.fill();

    // Border
    ctx.strokeStyle = this.active && isDynamic ? this.activeBorderColor : this.borderColor;
    ctx.lineWidth = 2;
    if (this.type === "one-way") {
      ctx.setLineDash([6, 4]);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Top surface highlight
    ctx.fillStyle = this.active && isDynamic ? this.activeBorderColor : this.highlightColor;
    ctx.fillRect(this.x + 4, this.y, Math.max(0, this.width - 8), 3);

    ctx.restore();
  }
}

window.Platform = Platform;
