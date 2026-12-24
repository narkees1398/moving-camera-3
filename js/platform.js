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

    // Continuous moving platform options (oscillation / patrol)
    this.moveX = options.moveX ?? 0;
    this.moveY = options.moveY ?? 0;
    this.moveSpeed = options.moveSpeed ?? 1.6;
    this.movePhase = options.movePhase ?? 0;
    this.moveTimer = this.movePhase;

    // Optional multi-step repositioning sequence while active
    // Array of { x, y, duration } offsets relative to baseX/baseY
    this.sequence = options.sequence ?? null;
    this.sequenceTimer = 0;

    // Rotating & rise/fall platform options
    this.rotateSpeed = options.rotateSpeed ?? 0; // radians/sec (visual tilt/rocking)
    this.maxAngle = options.maxAngle ?? 0.22; // max tilt angle in radians
    this.angle = 0;
    this.rotateTimer = 0;

    this.fallOnStep = options.fallOnStep ?? false;
    this.fallDelay = options.fallDelay ?? 0.45;
    this.fallDistance = options.fallDistance ?? 160;
    this.respawnDelay = options.respawnDelay ?? 2.2;
    this.stepped = false;
    this.fallTimer = 0;
    this.fallOffsetY = 0;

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
    this.moveTimer = this.movePhase;
    this.sequenceTimer = 0;
    this.angle = 0;
    this.rotateTimer = 0;
    this.stepped = false;
    this.fallTimer = 0;
    this.fallOffsetY = 0;
  }

  triggerFall() {
    if (this.fallOnStep && !this.stepped) {
      this.stepped = true;
      this.fallTimer = 0;
    }
  }

  update(dt) {
    const prevX = this.x;
    const prevY = this.y;

    let offsetX = 0;
    let offsetY = 0;

    // Continuous oscillating motion
    if (this.moveX !== 0 || this.moveY !== 0) {
      this.moveTimer += dt * this.moveSpeed;
      const wave = (Math.sin(this.moveTimer) + 1) * 0.5;
      offsetX += this.moveX * wave;
      offsetY += this.moveY * wave;
    }

    // Trigger-driven shift or multi-step repositioning sequence
    if (this.active) {
      if (this.sequence && this.sequence.length > 0) {
        const totalDuration = this.sequence.reduce((sum, s) => sum + (s.duration ?? 1), 0);
        this.sequenceTimer = (this.sequenceTimer + dt) % Math.max(0.01, totalDuration);

        let acc = 0;
        let currentStep = this.sequence[0];
        for (const step of this.sequence) {
          acc += step.duration ?? 1;
          if (this.sequenceTimer <= acc) {
            currentStep = step;
            break;
          }
        }
        offsetX += currentStep.x ?? 0;
        offsetY += currentStep.y ?? 0;
      } else {
        offsetX += this.shiftX;
        offsetY += this.shiftY;
      }
    } else {
      this.sequenceTimer = 0;
    }

    // Rotating tilt animation
    if (this.rotateSpeed !== 0) {
      this.rotateTimer += dt * this.rotateSpeed;
      this.angle = Math.sin(this.rotateTimer) * this.maxAngle;
    }

    // Rise & fall behavior when stepped on
    if (this.fallOnStep && this.stepped) {
      this.fallTimer += dt;
      if (this.fallTimer >= this.fallDelay && this.fallTimer < this.fallDelay + this.respawnDelay) {
        this.fallOffsetY = this.fallDistance;
      } else if (this.fallTimer >= this.fallDelay + this.respawnDelay) {
        this.fallOffsetY = 0;
        this.stepped = false;
        this.fallTimer = 0;
      }
    }

    const targetX = this.baseX + offsetX;
    const targetY = this.baseY + offsetY + this.fallOffsetY;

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

    const cx = this.x + this.width / 2;
    const cy = this.y + this.height / 2;
    if (this.angle !== 0) {
      ctx.translate(cx, cy);
      ctx.rotate(this.angle);
      ctx.translate(-cx, -cy);
    }

    // Base fill
    ctx.fillStyle = this.fallOnStep && this.stepped ? "#4b3528" : this.color;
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
