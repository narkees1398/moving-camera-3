const Physics = {
  isOverlapping(a, b) {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  },

  resolveHorizontalCollisions(entity, colliders) {
    for (const box of colliders) {
      if (!this.isOverlapping(entity, box)) continue;

      if (entity.vx > 0) {
        entity.x = box.x - entity.width;
        entity.vx = 0;
      } else if (entity.vx < 0) {
        entity.x = box.x + box.width;
        entity.vx = 0;
      }
    }
  },

  resolveVerticalCollisions(entity, colliders) {
    entity.grounded = false;

    for (const box of colliders) {
      if (!this.isOverlapping(entity, box)) continue;

      if (entity.vy > 0) {
        // Landing on top of a surface
        entity.y = box.y - entity.height;
        entity.vy = 0;
        entity.grounded = true;
      } else if (entity.vy < 0) {
        // Hitting the underside of a surface
        entity.y = box.y + box.height;
        entity.vy = 0;
      }
    }
  },

  applyWorldBounds(entity, bounds) {
    if (entity.x < bounds.left) {
      entity.x = bounds.left;
      entity.vx = 0;
    } else if (entity.x + entity.width > bounds.right) {
      entity.x = bounds.right - entity.width;
      entity.vx = 0;
    }

    if (entity.y < bounds.top) {
      entity.y = bounds.top;
      if (entity.vy < 0) entity.vy = 0;
    }

    if (entity.y + entity.height >= bounds.bottom) {
      entity.y = bounds.bottom - entity.height;
      entity.vy = 0;
      entity.grounded = true;
    }
  },
};

window.Physics = Physics;
