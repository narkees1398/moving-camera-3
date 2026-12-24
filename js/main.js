const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d", { alpha: false });

const hud = document.getElementById("hud");
const hudState = document.getElementById("hudState");
const hudLevel = document.getElementById("hudLevel");
const overlay = document.getElementById("overlay");
const overlayEyebrow = document.getElementById("overlayEyebrow");
const overlayTitle = document.getElementById("overlayTitle");
const overlaySubtitle = document.getElementById("overlaySubtitle");
const overlayActions = document.getElementById("overlayActions");

// Virtual game screen dimensions (16:9)
const GAME_CONFIG = {
  baseWidth: 1280,
  baseHeight: 720,
  worldWidth: 3200,
  worldHeight: 720,
  gridSize: 40,
  padding: 32,
  totalLevels: 3,
  groundY: 620,
};

const screen = {
  width: GAME_CONFIG.baseWidth,
  height: GAME_CONFIG.baseHeight,
  scale: 1,
  dpr: 1,
};

const gameData = {
  level: 1,
};

const input = {
  left: false,
  right: false,
  jumpHeld: false,
  jumpPressed: false,
};

const stateManager = new StateManager(GAME_STATES.MENU);

const player = new Player({
  width: 40,
  height: 56,
  spawnX: 120,
  spawnY: GAME_CONFIG.groundY - 56,
  speed: 340,
  gravity: 1600,
  jumpForce: 640,
});

// Reusable platform instances spanning the wider world
// Platforms with `triggerId` dynamically slide/shift when that camera trigger activates
const platforms = [
  new Platform(260, 520, 180, 24),
  new Platform(520, 440, 200, 20, {
    type: "one-way",
    triggerId: "zone-right",
    shiftX: 80,
    shiftY: -40,
  }),
  new Platform(800, 360, 180, 24, {
    triggerId: "zone-right",
    shiftX: 120,
    shiftY: 0,
  }),
  new Platform(1060, 480, 200, 20, { type: "one-way" }),
  new Platform(1360, 420, 220, 24, {
    triggerId: "zone-ahead",
    shiftX: 0,
    shiftY: -90,
  }),
  new Platform(1680, 340, 180, 20, {
    type: "one-way",
    triggerId: "zone-ahead",
    shiftX: -80,
    shiftY: 60,
  }),
  new Platform(1960, 460, 220, 24),
  new Platform(2280, 380, 200, 20, {
    type: "one-way",
    triggerId: "zone-left",
    shiftX: -90,
    shiftY: -40,
  }),
  new Platform(2580, 500, 240, 24, {
    triggerId: "zone-left",
    shiftX: -120,
    shiftY: 0,
  }),
  new Platform(2900, 420, 180, 24),
];

const worldBounds = {
  left: 0,
  top: 0,
  right: GAME_CONFIG.worldWidth,
  bottom: GAME_CONFIG.groundY,
};

const camera = new Camera({
  viewportWidth: GAME_CONFIG.baseWidth,
  viewportHeight: GAME_CONFIG.baseHeight,
  worldWidth: GAME_CONFIG.worldWidth,
  worldHeight: GAME_CONFIG.worldHeight,
  offsetX: 0,
  offsetY: 0,
  lookAheadDistance: 120,
  smoothing: 6.5,
});
camera.snapTo(player);

// Camera trigger zones that shift the camera and transform linked platforms
const triggerZones = [
  new TriggerZone(480, 320, 220, 300, {
    id: "zone-right",
    label: "Shift Right (+200)",
    shiftX: 200,
    shiftY: 0,
  }),
  new TriggerZone(1320, 260, 260, 360, {
    id: "zone-ahead",
    label: "Shift Ahead (+260)",
    shiftX: 260,
    shiftY: 0,
  }),
  new TriggerZone(2220, 260, 260, 360, {
    id: "zone-left",
    label: "Shift Left (-180)",
    shiftX: -180,
    shiftY: 0,
  }),
];

let activeZoneLabel = "None";

function updateTriggerZones() {
  let matchedZone = null;

  for (const zone of triggerZones) {
    const inside = zone.contains(player);
    zone.active = inside;
    if (inside) {
      zone.triggered = true;
      matchedZone = zone;
    }
  }

  // Activate or reset platforms linked to trigger zones
  for (const platform of platforms) {
    if (platform.triggerId) {
      platform.setActive(matchedZone !== null && matchedZone.id === platform.triggerId);
    }
  }

  if (matchedZone) {
    camera.shift(matchedZone.shiftX, matchedZone.shiftY);
    activeZoneLabel = matchedZone.label;
  } else {
    camera.clearShift();
    activeZoneLabel = "None";
  }
}

function updatePlatforms(dt) {
  for (const platform of platforms) {
    platform.update(dt);

    // Carry the player smoothly if standing on top of a shifting platform
    if (
      player.grounded &&
      (platform.dx !== 0 || platform.dy !== 0) &&
      player.x + player.width > platform.x &&
      player.x < platform.x + platform.width &&
      Math.abs(player.y + player.height - (platform.y - platform.dy)) <= 6
    ) {
      player.x += platform.dx;
      player.y += platform.dy;
    }
  }
}

function configureContext() {
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
}

function resizeCanvas() {
  const aspectRatio = GAME_CONFIG.baseWidth / GAME_CONFIG.baseHeight;
  const maxWidth = Math.max(1, window.innerWidth - GAME_CONFIG.padding);
  const maxHeight = Math.max(1, window.innerHeight - GAME_CONFIG.padding);

  let displayWidth = maxWidth;
  let displayHeight = displayWidth / aspectRatio;

  if (displayHeight > maxHeight) {
    displayHeight = maxHeight;
    displayWidth = displayHeight * aspectRatio;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  screen.width = GAME_CONFIG.baseWidth;
  screen.height = GAME_CONFIG.baseHeight;
  screen.scale = displayWidth / GAME_CONFIG.baseWidth;
  screen.dpr = dpr;

  canvas.width = Math.round(displayWidth * dpr);
  canvas.height = Math.round(displayHeight * dpr);
  canvas.style.width = `${Math.round(displayWidth)}px`;
  canvas.style.height = `${Math.round(displayHeight)}px`;

  ctx.setTransform(screen.scale * dpr, 0, 0, screen.scale * dpr, 0, 0);
  configureContext();

  render();
}

function createButton(label, className, onClick) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `btn ${className}`.trim();
  btn.textContent = label;
  btn.addEventListener("click", onClick);
  return btn;
}

function updateUI(state) {
  hudState.textContent = state.replace("_", " ");
  hudLevel.textContent = `Level ${gameData.level}`;

  overlayActions.innerHTML = "";

  if (state === GAME_STATES.PLAYING) {
    hud.classList.remove("hidden");
    overlay.classList.add("hidden");
    return;
  }

  hud.classList.add("hidden");
  overlay.classList.remove("hidden");

  switch (state) {
    case GAME_STATES.MENU:
      overlayEyebrow.textContent = "Moving Camera";
      overlayTitle.textContent = "Main Menu";
      overlaySubtitle.textContent = "Press Start or Enter to begin.";
      overlayActions.append(
        createButton("Start Game", "btn-primary", () => {
          gameData.level = 1;
          player.reset();
          stateManager.setState(GAME_STATES.PLAYING);
        })
      );
      break;

    case GAME_STATES.PAUSED:
      overlayEyebrow.textContent = `Level ${gameData.level}`;
      overlayTitle.textContent = "Paused";
      overlaySubtitle.textContent = "Game is paused. Press P or Esc to resume.";
      overlayActions.append(
        createButton("Resume", "btn-primary", () => {
          stateManager.setState(GAME_STATES.PLAYING);
        }),
        createButton("Main Menu", "", () => {
          stateManager.setState(GAME_STATES.MENU);
        })
      );
      break;

    case GAME_STATES.LEVEL_COMPLETE:
      overlayEyebrow.textContent = `Level ${gameData.level}`;
      overlayTitle.textContent = "Level Completed";
      overlaySubtitle.textContent = "Great job! Continue to the next level.";
      if (gameData.level < GAME_CONFIG.totalLevels) {
        overlayActions.append(
          createButton("Next Level", "btn-success", () => {
            gameData.level += 1;
            player.reset();
            stateManager.setState(GAME_STATES.PLAYING);
          })
        );
      } else {
        overlayActions.append(
          createButton("Claim Victory", "btn-success", () => {
            stateManager.setState(GAME_STATES.VICTORY);
          })
        );
      }
      overlayActions.append(
        createButton("Main Menu", "", () => {
          stateManager.setState(GAME_STATES.MENU);
        })
      );
      break;

    case GAME_STATES.GAME_OVER:
      overlayEyebrow.textContent = `Level ${gameData.level}`;
      overlayTitle.textContent = "Game Over";
      overlaySubtitle.textContent = "You ran out of tries. Give it another shot.";
      overlayActions.append(
        createButton("Retry Level", "btn-danger", () => {
          player.reset();
          stateManager.setState(GAME_STATES.PLAYING);
        }),
        createButton("Main Menu", "", () => {
          stateManager.setState(GAME_STATES.MENU);
        })
      );
      break;

    case GAME_STATES.VICTORY:
      overlayEyebrow.textContent = "Congratulations";
      overlayTitle.textContent = "Victory!";
      overlaySubtitle.textContent = "You cleared all levels.";
      overlayActions.append(
        createButton("Play Again", "btn-primary", () => {
          gameData.level = 1;
          player.reset();
          stateManager.setState(GAME_STATES.PLAYING);
        }),
        createButton("Main Menu", "", () => {
          stateManager.setState(GAME_STATES.MENU);
        })
      );
      break;
  }
}

function drawBackground() {
  const { width, height } = screen;
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, "#1c2433");
  gradient.addColorStop(1, "#111620");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

function drawGrid() {
  const step = GAME_CONFIG.gridSize;
  const startX = Math.floor(camera.x / step) * step;
  const endX = camera.x + screen.width + step;
  const startY = Math.floor(camera.y / step) * step;
  const endY = camera.y + screen.height + step;

  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
  ctx.lineWidth = 1;
  ctx.beginPath();

  for (let x = startX; x < endX; x += step) {
    ctx.moveTo(x, startY);
    ctx.lineTo(x, endY);
  }

  for (let y = startY; y < endY; y += step) {
    ctx.moveTo(startX, y);
    ctx.lineTo(endX, y);
  }

  ctx.stroke();
  ctx.restore();
}

function drawGround() {
  const groundY = GAME_CONFIG.groundY;
  const worldWidth = GAME_CONFIG.worldWidth;

  ctx.save();
  ctx.fillStyle = "#222b3d";
  ctx.fillRect(0, groundY, worldWidth, GAME_CONFIG.worldHeight - groundY);

  ctx.strokeStyle = "#4b628c";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(worldWidth, groundY);
  ctx.stroke();
  ctx.restore();
}

function drawPlatforms() {
  for (const platform of platforms) {
    platform.draw(ctx);
  }
}

function drawTriggerZones() {
  for (const zone of triggerZones) {
    zone.draw(ctx);
  }
}

function drawDebugInfo() {
  if (!stateManager.is(GAME_STATES.PLAYING)) return;

  ctx.save();
  ctx.fillStyle = "rgba(230, 233, 239, 0.72)";
  ctx.font = "14px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(
    `Player: (${Math.round(player.x)}, ${Math.round(player.y)}) | Camera: (${Math.round(camera.x)}, ${Math.round(camera.y)}) | Trigger: ${activeZoneLabel}`,
    24,
    60
  );
  ctx.restore();
}

function render() {
  drawBackground();

  // World-space rendering transformed by the moving camera
  camera.apply(ctx);
  drawGrid();
  drawTriggerZones();
  drawGround();
  drawPlatforms();
  player.draw(ctx);
  camera.restore(ctx);

  // Screen-space HUD/debug
  drawDebugInfo();
}

// Game loop
let lastTime = performance.now();

function gameLoop(now) {
  const rawDt = (now - lastTime) / 1000;
  const dt = Math.min(rawDt, 0.05); // clamp dt to keep physics stable
  lastTime = now;

  if (stateManager.is(GAME_STATES.PLAYING)) {
    updatePlatforms(dt);
    player.update(dt, input, platforms, worldBounds);
    updateTriggerZones();
    camera.update(dt, player);
  }

  render();
  requestAnimationFrame(gameLoop);
}

// Wire HUD buttons for quick state testing
document.getElementById("btnPause").addEventListener("click", () => {
  stateManager.setState(GAME_STATES.PAUSED);
});
document.getElementById("btnLevelComplete").addEventListener("click", () => {
  stateManager.setState(GAME_STATES.LEVEL_COMPLETE);
});
document.getElementById("btnGameOver").addEventListener("click", () => {
  stateManager.setState(GAME_STATES.GAME_OVER);
});
document.getElementById("btnVictory").addEventListener("click", () => {
  stateManager.setState(GAME_STATES.VICTORY);
});

// Keyboard input & shortcuts
window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();

  if (["arrowleft", "arrowright", "arrowup", " "].includes(key)) {
    event.preventDefault();
  }

  if (key === "arrowleft" || key === "a") input.left = true;
  if (key === "arrowright" || key === "d") input.right = true;
  if (key === "arrowup" || key === "w" || key === " ") {
    if (!input.jumpHeld && !event.repeat) {
      input.jumpPressed = true;
    }
    input.jumpHeld = true;
  }

  if (stateManager.is(GAME_STATES.MENU) && (key === "enter" || key === " ")) {
    event.preventDefault();
    gameData.level = 1;
    player.reset();
    stateManager.setState(GAME_STATES.PLAYING);
  } else if (stateManager.is(GAME_STATES.PLAYING) && (key === "p" || key === "escape")) {
    stateManager.setState(GAME_STATES.PAUSED);
  } else if (stateManager.is(GAME_STATES.PAUSED) && (key === "p" || key === "escape")) {
    stateManager.setState(GAME_STATES.PLAYING);
  }
});

window.addEventListener("keyup", (event) => {
  const key = event.key.toLowerCase();

  if (key === "arrowleft" || key === "a") input.left = false;
  if (key === "arrowright" || key === "d") input.right = false;
  if (key === "arrowup" || key === "w" || key === " ") input.jumpHeld = false;
});

// Subscribe UI to state changes
stateManager.subscribe((nextState) => {
  updateUI(nextState);
});

window.addEventListener("resize", resizeCanvas);

// Initialize
updateUI(stateManager.getState());
resizeCanvas();
requestAnimationFrame(gameLoop);
