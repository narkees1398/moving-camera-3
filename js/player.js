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

    // Visual animation state (idle, walk, jump, fall, land)
    this.scaleX = 1;
    this.scaleY = 1;
    this.wasGrounded = false;
    this.animState = "idle";
    this.animTime = 0;
    this.landTimer = 0;
    this.tilt = 0;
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

  update(dt, input, platforms, bounds) {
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
      this.scaleX = 0.82;
      this.scaleY = 1.2;
      if (window.soundManager) window.soundManager.playJump();
    }

    // Variable jump height: cut upward velocity when jump key is released early
    if (!input.jumpHeld && this.vy < 0) {
      this.vy *= Math.pow(this.jumpCutMultiplier, dt * 10);
    }

    // Apply gravity
    this.vy = Math.min(this.vy + this.gravity * dt, this.maxFallSpeed);

    // Axis-separated movement & collision resolution
    this.x += this.vx * dt;
    Physics.resolveHorizontalCollisions(this, platforms);

    const prevBottom = this.y + this.height;
    this.y += this.vy * dt;
    Physics.resolveVerticalCollisions(this, platforms, prevBottom);

    // World boundary restrictions (includes ground floor at bounds.bottom)
    Physics.applyWorldBounds(this, bounds);

    // Landing squash & state
    if (this.grounded && !this.wasGrounded) {
      this.scaleX = 1.22;
      this.scaleY = 0.78;
      this.landTimer = 0.12;
    }
    this.wasGrounded = this.grounded;
    if (this.landTimer > 0) {
      this.landTimer = Math.max(0, this.landTimer - dt);
    }

    // Determine animation state
    this.animTime += dt;
    if (!this.grounded) {
      this.animState = this.vy < 0 ? "jump" : "fall";
    } else if (this.landTimer > 0) {
      this.animState = "land";
    } else if (Math.abs(this.vx) > 20) {
      this.animState = "walk";
    } else {
      this.animState = "idle";
    }

    // Subtle forward lean when walking
    const targetTilt = this.animState === "walk" ? Math.sign(this.vx) * 0.08 : 0;
    this.tilt += (targetTilt - this.tilt) * (1 - Math.exp(-12 * dt));

    // Smoothly relax squash & stretch back to (1, 1)
    const relax = 1 - Math.exp(-14 * dt);
    this.scaleX += (1 - this.scaleX) * relax;
    this.scaleY += (1 - this.scaleY) * relax;
  }

  draw(ctx) {
    ctx.save();

    // Anchor squash & stretch at the bottom-center of the player
    const anchorX = this.x + this.width / 2;
    const anchorY = this.y + this.height;
    ctx.translate(anchorX, anchorY);
    ctx.rotate(this.tilt);

    let animScaleX = this.scaleX;
    let animScaleY = this.scaleY;
    let bobY = 0;

    if (this.animState === "idle") {
      // Gentle breathing
      animScaleY *= 1 + Math.sin(this.animTime * 3.2) * 0.025;
      animScaleX *= 1 - Math.sin(this.animTime * 3.2) * 0.015;
    } else if (this.animState === "walk") {
      // Bouncy stride bob
      bobY = -Math.abs(Math.sin(this.animTime * 12)) * 4;
    } else if (this.animState === "jump") {
      animScaleX *= 0.92;
      animScaleY *= 1.08;
    } else if (this.animState === "fall") {
      animScaleX *= 0.95;
      animScaleY *= 1.05;
    }

    ctx.translate(0, bobY);
    ctx.scale(animScaleX, animScaleY);

    const drawX = -this.width / 2;
    const drawY = -this.height;

    // Animated feet
    const footStride = this.animState === "walk" ? Math.sin(this.animTime * 12) * 6 : 0;
    const footLift = this.animState === "jump" ? -3 : 0;
    ctx.fillStyle = "#1d4ed8";
    ctx.beginPath();
    ctx.roundRect(drawX + 5 + footStride, -6 + footLift, 11, 6, 3);
    ctx.roundRect(drawX + this.width - 16 - footStride, -6 + footLift, 11, 6, 3);
    ctx.fill();

    // Body
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.roundRect(drawX, drawY, this.width, this.height - 4, 8);
    ctx.fill();

    // Highlight border
    ctx.strokeStyle = "#93c5fd";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Visor / eyes indicating facing direction & vertical state
    const eyeWidth = 14;
    const eyeHeight = this.animState === "idle" && Math.sin(this.animTime * 1.7) > 0.97 ? 2 : 8;
    const eyeOffsetY = this.animState === "jump" ? -2 : this.animState === "fall" ? 3 : 0;
    const eyeY = drawY + 14 + eyeOffsetY + (8 - eyeHeight) / 2;
    const eyeX =
      this.facing === 1
        ? drawX + this.width - eyeWidth - 6
        : drawX + 6;

    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.roundRect(eyeX, eyeY, eyeWidth, eyeHeight, 4);
    ctx.fill();

    ctx.restore();
  }
}

window.Player = Player;
