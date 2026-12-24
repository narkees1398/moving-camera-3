class Platform {
  constructor(x, y, width, height, options = {}) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.type = options.type ?? "solid"; // "solid" | "one-way"
    this.color =
      options.color ?? (this.type === "one-way" ? "#263847" : "#2b374e");
    this.borderColor =
      options.borderColor ?? (this.type === "one-way" ? "#4b8b9b" : "#647ea8");
    this.highlightColor =
      options.highlightColor ??
      (this.type === "one-way" ? "#5eead4" : "#7ea6e0");
  }

  draw(ctx) {
    ctx.save();

    // Base fill
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.roundRect(this.x, this.y, this.width, this.height, 6);
    ctx.fill();

    // Border
    ctx.strokeStyle = this.borderColor;
    ctx.lineWidth = 2;
    if (this.type === "one-way") {
      ctx.setLineDash([6, 4]);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Top surface highlight
    ctx.fillStyle = this.highlightColor;
    ctx.fillRect(this.x + 4, this.y, Math.max(0, this.width - 8), 3);

    ctx.restore();
  }
}

window.Platform = Platform;
