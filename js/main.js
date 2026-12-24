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

// Sample platforms for testing collision detection
const platforms = [
  { x: 260, y: 520, width: 180, height: 24 },
  { x: 520, y: 440, width: 200, height: 24 },
  { x: 800, y: 360, width: 180, height: 24 },
  { x: 980, y: 500, width: 180, height: 24 },
];

const worldBounds = {
  left: 0,
  top: 0,
  right: GAME_CONFIG.baseWidth,
  bottom: GAME_CONFIG.groundY,
};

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
  const { width, height } = screen;
  const step = GAME_CONFIG.gridSize;

  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
  ctx.lineWidth = 1;
  ctx.beginPath();

  for (let x = step; x < width; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }

  for (let y = step; y < height; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }

  ctx.stroke();
  ctx.restore();
}

function drawGround() {
  const { width, height } = screen;
  const groundY = GAME_CONFIG.groundY;

  ctx.save();
  ctx.fillStyle = "#222b3d";
  ctx.fillRect(0, groundY, width, height - groundY);

  ctx.strokeStyle = "#4b628c";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(width, groundY);
  ctx.stroke();
  ctx.restore();
}

function drawPlatforms() {
  ctx.save();
  for (const p of platforms) {
    ctx.fillStyle = "#2b374e";
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.width, p.height, 6);
    ctx.fill();

    ctx.strokeStyle = "#647ea8";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Top surface highlight
    ctx.fillStyle = "#7ea6e0";
    ctx.fillRect(p.x + 4, p.y, p.width - 8, 3);
  }
  ctx.restore();
}

function drawDebugInfo() {
  if (!stateManager.is(GAME_STATES.PLAYING)) return;

  ctx.save();
  ctx.fillStyle = "rgba(230, 233, 239, 0.7)";
  ctx.font = "14px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(
    `Player: (${Math.round(player.x)}, ${Math.round(player.y)}) | v: (${Math.round(player.vx)}, ${Math.round(player.vy)}) | Grounded: ${player.grounded}`,
    24,
    60
  );
  ctx.restore();
}

function render() {
  drawBackground();
  drawGrid();
  drawGround();
  drawPlatforms();
  player.draw(ctx);
  drawDebugInfo();
}

// Game loop
let lastTime = performance.now();

function gameLoop(now) {
  const rawDt = (now - lastTime) / 1000;
  const dt = Math.min(rawDt, 0.05); // clamp dt to keep physics stable
  lastTime = now;

  if (stateManager.is(GAME_STATES.PLAYING)) {
    player.update(dt, input, platforms, worldBounds);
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
