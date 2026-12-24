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

const stateManager = new StateManager(GAME_STATES.MENU);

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

function drawFrameOverlay() {
  const { width, height } = screen;
  const state = stateManager.getState();

  ctx.save();
  ctx.strokeStyle = "rgba(120, 180, 255, 0.18)";
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  ctx.strokeStyle = "rgba(120, 180, 255, 0.25)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 12, height / 2);
  ctx.lineTo(width / 2 + 12, height / 2);
  ctx.moveTo(width / 2, height / 2 - 12);
  ctx.lineTo(width / 2, height / 2 + 12);
  ctx.stroke();

  if (state === GAME_STATES.PLAYING) {
    ctx.fillStyle = "rgba(230, 233, 239, 0.75)";
    ctx.font = "16px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      `Active Gameplay — Level ${gameData.level} (Press P or Esc to pause)`,
      width / 2,
      height / 2 + 32
    );
  }
  ctx.restore();
}

function render() {
  drawBackground();
  drawGrid();
  drawFrameOverlay();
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

// Keyboard shortcuts
window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();

  if (stateManager.is(GAME_STATES.MENU) && (key === "enter" || key === " ")) {
    event.preventDefault();
    gameData.level = 1;
    stateManager.setState(GAME_STATES.PLAYING);
  } else if (stateManager.is(GAME_STATES.PLAYING) && (key === "p" || key === "escape")) {
    stateManager.setState(GAME_STATES.PAUSED);
  } else if (stateManager.is(GAME_STATES.PAUSED) && (key === "p" || key === "escape")) {
    stateManager.setState(GAME_STATES.PLAYING);
  }
});

// Subscribe UI + canvas re-render to state changes
stateManager.subscribe((nextState) => {
  updateUI(nextState);
  render();
});

window.addEventListener("resize", resizeCanvas);

// Initialize
updateUI(stateManager.getState());
resizeCanvas();
