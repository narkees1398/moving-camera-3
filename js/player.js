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
    this.speed = config.speed ?? 340; // max horizontal speed (px/s)
    this.acceleration = config.acceleration ?? 2400; // ground accel (px/s^2)
    this.deceleration = config.deceleration ?? 2200; // ground friction (px/s^2)
    this.airAcceleration = config.airAcceleration ?? 1500;
    this.airDeceleration = config.airDeceleration ?? 600;

    this.gravity = config.gravity ?? 1600; // px/s^2
    this.jumpForce = config.jumpForce ?? 640; // px/s
    this.jumpCutMultiplier = config.jumpCutMultiplier ?? 0.5;
    this.maxFallSpeed = config.maxFallSpeed ?? 900; // px/s

    // Jump feel helpers
    this.coyoteDuration = 0.1; // seconds after leaving ground
    this.jumpBufferDuration = 0.1; // seconds before landing
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;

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
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.facing = 1;
  }

  moveToward(current, target, maxDelta) {
    if (Math.abs(target - current) <= maxDelta) return target;
    return current + Math.sign(target - current) * maxDelta;
  }

  update(dt, input, groundY, worldWidth) {
    // Horizontal smooth acceleration / deceleration
    let moveDir = 0;
    if (input.left) moveDir -= 1;
    if (input.right) moveDir += 1;

    const targetVx = moveDir * this.speed;
    const accel = this.grounded
      ? moveDir !== 0
        ? this.acceleration
        : this.deceleration
      : moveDir !== 0
        ? this.airAcceleration
        : this.airDeceleration;

    this.vx = this.moveToward(this.vx, targetVx, accel * dt);

    if (moveDir !== 0) {
      this.facing = moveDir;
    }

    // Update coyote time & jump buffer timers
    if (this.grounded) {
      this.coyoteTimer = this.coyoteDuration;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (input.jumpPressed) {
      this.jumpBufferTimer = this.jumpBufferDuration;
      input.jumpPressed = false;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    // Execute jump if buffered and within coyote time
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.vy = -this.jumpForce;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
    }

    // Variable jump height: cut upward velocity when jump key is released early
    if (!input.jumpHeld && this.vy < 0) {
      this.vy *= Math.pow(this.jumpCutMultiplier, dt * 10);
    }

    // Apply gravity
    this.vy = Math.min(this.vy + this.gravity * dt, this.maxFallSpeed);

    // Integrate position
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Clamp horizontally within world bounds
    if (this.x < 0) {
      this.x = 0;
      this.vx = 0;
    } else if (this.x + this.width > worldWidth) {
      this.x = worldWidth - this.width;
      this.vx = 0;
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
