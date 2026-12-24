class Camera {
  constructor(config = {}) {
    this.viewportWidth = config.viewportWidth ?? 1280;
    this.viewportHeight = config.viewportHeight ?? 720;
    this.worldWidth = config.worldWidth ?? this.viewportWidth;
    this.worldHeight = config.worldHeight ?? this.viewportHeight;

    // Current top-left world coordinate of the camera viewport
    this.x = 0;
    this.y = 0;

    // Target coordinate before smoothing
    this.targetX = 0;
    this.targetY = 0;

    // Camera offsets (relative to centered player framing)
    this.offsetX = config.offsetX ?? 0;
    this.offsetY = config.offsetY ?? 0;

    // Look-ahead shifting based on facing direction
    this.lookAheadDistance = config.lookAheadDistance ?? 110;
    this.currentLookAhead = 0;
    this.lookAheadSpeed = config.lookAheadSpeed ?? 4.5;

    // Smoothness (higher = snappier, lower = floatier)
    this.smoothing = config.smoothing ?? 6.5;

    // Camera zoom
    this.zoom = config.zoom ?? 1;
    this.targetZoom = 1;
    this.zoomSmoothing = config.zoomSmoothing ?? 5;

    // Optional manual shift (e.g. peek / cutscene / shake offset)
    this.shiftX = 0;
    this.shiftY = 0;

    // Smooth camera transition queue (for chained camera pans/peeks)
    this.transitionQueue = [];
    this.activeTransition = null;
    this.transitionElapsed = 0;
    this.transitionStartX = 0;
    this.transitionStartY = 0;
  }

  queueTransition(steps) {
    if (!Array.isArray(steps) || steps.length === 0) return;
    this.transitionQueue = steps.map((s) => ({
      shiftX: s.shiftX ?? 0,
      shiftY: s.shiftY ?? 0,
      zoom: s.zoom ?? 1,
      duration: s.duration ?? 0.6,
      smoothing: s.smoothing ?? this.smoothing,
    }));
    this.startNextTransition();
  }

  startNextTransition() {
    if (this.transitionQueue.length === 0) {
      this.activeTransition = null;
      return;
    }
    this.activeTransition = this.transitionQueue.shift();
    this.transitionElapsed = 0;
    this.transitionStartX = this.shiftX;
    this.transitionStartY = this.shiftY;
    this.targetZoom = this.activeTransition.zoom;
  }

  clearTransitions() {
    this.transitionQueue = [];
    this.activeTransition = null;
    this.shiftX = 0;
    this.shiftY = 0;
    this.targetZoom = 1;
  }

  setWorldSize(width, height) {
    this.worldWidth = width;
    this.worldHeight = height;
    this.clamp();
  }

  setOffset(x, y) {
    this.offsetX = x;
    this.offsetY = y;
  }

  shift(dx, dy) {
    this.shiftX = dx;
    this.shiftY = dy;
  }

  clearShift() {
    this.shiftX = 0;
    this.shiftY = 0;
  }

  computeTarget(target) {
    const centerX = target.x + target.width / 2;
    const centerY = target.y + target.height / 2;

    const desiredX =
      centerX - this.viewportWidth / 2 + this.offsetX + this.currentLookAhead + this.shiftX;
    const desiredY =
      centerY - this.viewportHeight / 2 + this.offsetY + this.shiftY;

    const maxX = Math.max(0, this.worldWidth - this.viewportWidth);
    const maxY = Math.max(0, this.worldHeight - this.viewportHeight);

    this.targetX = Math.max(0, Math.min(desiredX, maxX));
    this.targetY = Math.max(0, Math.min(desiredY, maxY));
  }

  snapTo(target) {
    const facing = target.facing ?? 1;
    this.currentLookAhead = facing * this.lookAheadDistance;
    this.computeTarget(target);
    this.x = this.targetX;
    this.y = this.targetY;
  }

  update(dt, target) {
    // Advance active chained camera transition if any
    if (this.activeTransition) {
      this.transitionElapsed += dt;
      const t = Math.min(1, this.transitionElapsed / Math.max(0.01, this.activeTransition.duration));
      // Smoothstep easing
      const eased = t * t * (3 - 2 * t);
      this.shiftX =
        this.transitionStartX + (this.activeTransition.shiftX - this.transitionStartX) * eased;
      this.shiftY =
        this.transitionStartY + (this.activeTransition.shiftY - this.transitionStartY) * eased;

      if (t >= 1) {
        this.startNextTransition();
      }
    }

    // Smoothly shift look-ahead in the direction the target faces
    const desiredLookAhead = (target.facing ?? 1) * this.lookAheadDistance;
    const lookAlpha = 1 - Math.exp(-this.lookAheadSpeed * dt);
    this.currentLookAhead += (desiredLookAhead - this.currentLookAhead) * lookAlpha;

    this.computeTarget(target);

    // Frame-rate independent exponential smoothing
    const smoothRate = this.activeTransition?.smoothing ?? this.smoothing;
    const alpha = 1 - Math.exp(-smoothRate * dt);
    this.x += (this.targetX - this.x) * alpha;
    this.y += (this.targetY - this.y) * alpha;

    // Smooth zoom interpolation
    const zoomAlpha = 1 - Math.exp(-this.zoomSmoothing * dt);
    this.zoom += (this.targetZoom - this.zoom) * zoomAlpha;

    this.clamp();
  }

  clamp() {
    const maxX = Math.max(0, this.worldWidth - this.viewportWidth);
    const maxY = Math.max(0, this.worldHeight - this.viewportHeight);
    this.x = Math.max(0, Math.min(this.x, maxX));
    this.y = Math.max(0, Math.min(this.y, maxY));
  }

  apply(ctx) {
    ctx.save();
    if (this.zoom !== 1) {
      const cx = this.viewportWidth / 2;
      const cy = this.viewportHeight / 2;
      ctx.translate(cx, cy);
      ctx.scale(this.zoom, this.zoom);
      ctx.translate(-cx - Math.round(this.x), -cy - Math.round(this.y));
    } else {
      ctx.translate(-Math.round(this.x), -Math.round(this.y));
    }
  }

  restore(ctx) {
    ctx.restore();
  }
}

window.Camera = Camera;
