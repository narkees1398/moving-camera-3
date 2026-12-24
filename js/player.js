class Player {
  constructor(config = {}) {
    this.width = config.width ?? 40;
    this.height = config.height ?? 56;

    // Initial spawn location
    this.spawnX = config.spawnX ?? 120;
    this.spawnY = config.spawnY ?? 480;

    // Current position
    this.x = this.spawnX;
    this.y = this.spawnY;

    // Movement & physics
    this.vx = 0;
    this.vy = 0;
    this.speed = config.speed ?? 320; // px/s
    this.gravity = config.gravity ?? 1600; // px/s^2
    this.jumpForce = config.jumpForce ?? 620; // px/s
    this.maxFallSpeed = config.maxFallSpeed ?? 900; // px/s

    this.grounded = false;
    this.facing = 1; // 1 = right, -1 = left
    this.color = config.color ?? "#3b82f6";
  }

  reset() {
    this.x = this.spawnX;
    this.y = this.spawnY;
    this.vx = 0;
    this.vy = 0;
    this.grounded = false;
    this.facing = 1;
  }

  update(dt, input, groundY, worldWidth) {
    // Horizontal movement
    let moveDir = 0;
    if (input.left) moveDir -= 1;
    if (input.right) moveDir += 1;

    this.vx = moveDir * this.speed;
    if (moveDir !== 0) {
      this.facing = moveDir;
    }

    // Jump when grounded
    if (input.jump && this.grounded) {
      this.vy = -this.jumpForce;
      this.grounded = false;
    }

    // Apply gravity
    this.vy = Math.min(this.vy + this.gravity * dt, this.maxFallSpeed);

    // Integrate position
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Clamp horizontally within world bounds
    if (this.x < 0) {
      this.x = 0;
    } else if (this.x + this.width > worldWidth) {
      this.x = worldWidth - this.width;
    }

    // Simple ground collision
    if (this.y + this.height >= groundY) {
      this.y = groundY - this.height;
      this.vy = 0;
      this.grounded = true;
    } else {
      this.grounded = false;
    }
  }

  draw(ctx) {
    ctx.save();

    // Body
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.roundRect(this.x, this.y, this.width, this.height, 8);
    ctx.fill();

    // Highlight border
    ctx.strokeStyle = "#93c5fd";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Visor / eyes indicating facing direction
    const eyeWidth = 14;
    const eyeHeight = 8;
    const eyeY = this.y + 14;
    const eyeX =
      this.facing === 1
        ? this.x + this.width - eyeWidth - 6
        : this.x + 6;

    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.roundRect(eyeX, eyeY, eyeWidth, eyeHeight, 4);
    ctx.fill();

    ctx.restore();
  }
}

window.Player = Player;
