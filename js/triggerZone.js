class TriggerZone {
  constructor(x, y, width, height, options = {}) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;

    this.id = options.id ?? null;
    this.label = options.label ?? "Camera Zone";
    this.shiftX = options.shiftX ?? 0;
    this.shiftY = options.shiftY ?? 0;
    this.transitions = options.transitions ?? null; // Optional chained camera transitions
    this.chainIds = options.chainIds ?? []; // Optional extra platform triggerIds to activate
    this.once = options.once ?? false;

    this.active = false;
    this.triggered = false;
    this.color = options.color ?? "rgba(56, 189, 248, 0.14)";
    this.borderColor = options.borderColor ?? "rgba(56, 189, 248, 0.55)";
  }

  reset() {
    this.active = false;
    this.triggered = false;
  }

  contains(entity) {
    return Physics.isOverlapping(entity, this);
  }

  draw(ctx) {
    ctx.save();

    ctx.fillStyle = this.active
      ? "rgba(56, 189, 248, 0.28)"
      : this.color;
    ctx.fillRect(this.x, this.y, this.width, this.height);

    ctx.strokeStyle = this.active ? "#7dd3fc" : this.borderColor;
    ctx.lineWidth = this.active ? 2.5 : 1.5;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(this.x, this.y, this.width, this.height);
    ctx.setLineDash([]);

    ctx.fillStyle = this.active ? "#e0f2fe" : "rgba(186, 230, 253, 0.85)";
    ctx.font = "12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(this.label, this.x + this.width / 2, this.y + 8);

    ctx.restore();
  }
}

window.TriggerZone = TriggerZone;
