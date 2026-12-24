const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d", { alpha: false });

const hud = document.getElementById("hud");
const hudState = document.getElementById("hudState");
const hudLevel = document.getElementById("hudLevel");
const hudScore = document.getElementById("hudScore");
const hudCheckpoint = document.getElementById("hudCheckpoint");
const hudLives = document.getElementById("hudLives");
const hudTimer = document.getElementById("hudTimer");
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
  totalLevels: 2,
  groundY: 620,
};

const screen = {
  width: GAME_CONFIG.baseWidth,
  height: GAME_CONFIG.baseHeight,
  scale: 1,
  dpr: 1,
};

const PROGRESS_STORAGE_KEY = "movingCamera_progress_v1";

function loadProgress() {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return { unlockedLevel: 1, completedLevels: [], bestScore: 0, levelStats: {} };
    const parsed = JSON.parse(raw);
    return {
      unlockedLevel: Math.max(1, Math.min(GAME_CONFIG.totalLevels, parsed.unlockedLevel || 1)),
      completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
      bestScore: typeof parsed.bestScore === "number" ? parsed.bestScore : 0,
      levelStats: parsed.levelStats && typeof parsed.levelStats === "object" ? parsed.levelStats : {},
    };
  } catch {
    return { unlockedLevel: 1, completedLevels: [], bestScore: 0, levelStats: {} };
  }
}

function saveProgress() {
  try {
    localStorage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        unlockedLevel: gameData.unlockedLevel,
        completedLevels: Array.from(gameData.completedLevels),
        bestScore: gameData.bestScore,
        levelStats: gameData.levelStats,
      })
    );
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

const savedProgress = loadProgress();

const gameData = {
  level: 1,
  score: 0,
  lives: 3,
  maxLives: 3,
  timeRemaining: null,
  levelElapsed: 0,
  timedOut: false,
  unlockedLevel: savedProgress.unlockedLevel,
  completedLevels: new Set(savedProgress.completedLevels),
  bestScore: savedProgress.bestScore,
  levelStats: savedProgress.levelStats,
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

// Active level data
let currentLevel = null;
let platforms = [];
let triggerZones = [];
let checkpoints = [];
let hazards = [];
let collectibles = [];
let exitPortal = null;
let worldBounds = {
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

let activeZoneLabel = "None";
let screenFadeAlpha = 0;

function loadLevel(levelNumber) {
  currentLevel = createLevel(levelNumber);
  GAME_CONFIG.worldWidth = currentLevel.worldWidth;
  GAME_CONFIG.worldHeight = currentLevel.worldHeight;
  GAME_CONFIG.groundY = currentLevel.groundY;

  platforms = currentLevel.platforms;
  triggerZones = currentLevel.triggerZones;
  checkpoints = currentLevel.checkpoints || [];
  hazards = currentLevel.hazards || [];
  collectibles = currentLevel.collectibles || [];
  exitPortal = currentLevel.portal;

  worldBounds = {
    left: 0,
    top: 0,
    right: currentLevel.worldWidth,
    bottom: currentLevel.groundY,
  };

  player.spawnX = currentLevel.spawn.x;
  player.spawnY = currentLevel.spawn.y;
  player.reset();

  camera.setWorldSize(currentLevel.worldWidth, currentLevel.worldHeight);
  camera.clearTransitions();
  camera.zoom = 1;
  camera.snapTo(player);
  activeZoneLabel = "None";
  screenFadeAlpha = 0.85;

  // Initialize countdown timer if the level defines a timeLimit
  gameData.timeRemaining =
    typeof currentLevel.timeLimit === "number" ? currentLevel.timeLimit : null;
  gameData.levelElapsed = 0;
  gameData.timedOut = false;
  updateHudInfo();
  updateTimerDisplay();
}

function updateHudInfo() {
  hudScore.textContent = `Score: ${gameData.score}`;
  const activatedCount = checkpoints.filter((cp) => cp.activated).length;
  hudCheckpoint.textContent =
    checkpoints.length > 0 ? `CP: ${activatedCount}/${checkpoints.length}` : "CP: None";
  hudLives.textContent = `Lives: ${gameData.lives}`;
}

function formatTime(seconds) {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function updateTimerDisplay() {
  if (gameData.timeRemaining === null) {
    hudTimer.classList.add("hidden");
    hudTimer.classList.remove("timer-warning");
    return;
  }

  hudTimer.classList.remove("hidden");
  hudTimer.textContent = `Time: ${formatTime(gameData.timeRemaining)}`;
  if (gameData.timeRemaining <= 10) {
    hudTimer.classList.add("timer-warning");
  } else {
    hudTimer.classList.remove("timer-warning");
  }
}

function updateTimer(dt) {
  if (gameData.timeRemaining === null) return;

  gameData.timeRemaining -= dt;
  if (gameData.timeRemaining <= 0) {
    gameData.timeRemaining = 0;
    gameData.timedOut = true;
    updateTimerDisplay();
    stateManager.setState(GAME_STATES.GAME_OVER);
    return;
  }

  updateTimerDisplay();
}

loadLevel(gameData.level);

function updateTriggerZones() {
  let matchedZone = null;

  for (const zone of triggerZones) {
    const inside = zone.contains(player);
    const justEntered = inside && !zone.active;
    zone.active = inside;
    if (inside) {
      zone.triggered = true;
      matchedZone = zone;
      if (justEntered && zone.transitions) {
        camera.queueTransition(zone.transitions);
      }
      if (justEntered && window.soundManager) {
        window.soundManager.playTrigger();
      }
    }
  }

  // Activate or reset platforms linked to the active trigger zone (or its chained IDs)
  const activeIds = new Set();
  if (matchedZone) {
    if (matchedZone.id) activeIds.add(matchedZone.id);
    for (const cid of matchedZone.chainIds) activeIds.add(cid);
  }

  for (const platform of platforms) {
    if (platform.triggerId) {
      platform.setActive(activeIds.has(platform.triggerId));
    }
  }

  if (matchedZone) {
    if (!matchedZone.transitions) {
      camera.clearTransitions();
      camera.shift(matchedZone.shiftX, matchedZone.shiftY);
    }
    activeZoneLabel = matchedZone.label;
  } else {
    camera.clearTransitions();
    activeZoneLabel = "None";
  }
}

function updatePlatforms(dt) {
  for (const platform of platforms) {
    platform.update(dt);

    // Carry the player smoothly if standing on top of a shifting platform
    if (
      player.grounded &&
      player.x + player.width > platform.x &&
      player.x < platform.x + platform.width &&
      Math.abs(player.y + player.height - (platform.y - platform.dy)) <= 6
    ) {
      platform.triggerFall();
      if (platform.dx !== 0 || platform.dy !== 0) {
        player.x += platform.dx;
        player.y += platform.dy;
      }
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

function clearInput() {
  input.left = false;
  input.right = false;
  input.jumpHeld = false;
  input.jumpPressed = false;
}

function startLevel(levelNumber) {
  if (levelNumber === 1) {
    gameData.score = 0;
  }
  gameData.level = levelNumber;
  gameData.lives = gameData.maxLives;
  clearInput();
  loadLevel(levelNumber);
  stateManager.setState(GAME_STATES.PLAYING);
}

function handleHazardHit() {
  if (window.soundManager) window.soundManager.playHit();
  gameData.lives -= 1;
  hudLives.textContent = `Lives: ${gameData.lives}`;

  if (gameData.lives <= 0) {
    if (window.soundManager) window.soundManager.playGameOver();
    stateManager.setState(GAME_STATES.GAME_OVER);
    return;
  }

  // Respawn at initial spawn or last activated checkpoint
  clearInput();
  player.reset();
  camera.clearTransitions();
  camera.snapTo(player);
}

function updateCheckpointsAndHazards(dt) {
  for (const cp of checkpoints) {
    if (!cp.activated && cp.contains(player)) {
      cp.activated = true;
      player.spawnX = cp.x;
      player.spawnY = GAME_CONFIG.groundY - player.height;
      gameData.score += 100;
      updateHudInfo();
      if (window.soundManager) window.soundManager.playCollect();
    }
  }

  for (const item of collectibles) {
    item.update(dt);
    if (item.contains(player)) {
      item.collected = true;
      if (item.type === "life" && gameData.lives < gameData.maxLives) {
        gameData.lives += 1;
      } else {
        gameData.score += item.value;
      }
      updateHudInfo();
      if (window.soundManager) window.soundManager.playCollect();
    }
  }

  for (const hazard of hazards) {
    hazard.update(dt);
    if (hazard.contains(player)) {
      handleHazardHit();
      return;
    }
  }
}

const settings = {
  showDebug: true,
};

function createSettingsPanel() {
  const panel = document.createElement("div");
  panel.className = "settings-panel";

  const makeSlider = (labelText, initialValue, onChange) => {
    const row = document.createElement("label");
    row.className = "setting-row";
    const span = document.createElement("span");
    span.textContent = labelText;
    const inputEl = document.createElement("input");
    inputEl.type = "range";
    inputEl.min = "0";
    inputEl.max = "100";
    inputEl.value = String(Math.round(initialValue * 100));
    inputEl.addEventListener("input", () => onChange(Number(inputEl.value) / 100));
    row.append(span, inputEl);
    return row;
  };

  const makeToggle = (labelText, checked, onChange) => {
    const row = document.createElement("label");
    row.className = "setting-row";
    const span = document.createElement("span");
    span.textContent = labelText;
    const inputEl = document.createElement("input");
    inputEl.type = "checkbox";
    inputEl.checked = checked;
    inputEl.addEventListener("change", () => onChange(inputEl.checked));
    row.append(span, inputEl);
    return row;
  };

  panel.append(
    makeSlider("SFX Volume", soundManager.sfxVolume, (v) => {
      soundManager.sfxVolume = v;
    }),
    makeSlider("Music Volume", soundManager.musicVolume, (v) => {
      soundManager.musicVolume = v;
    }),
    makeToggle("Show Debug Info", settings.showDebug, (v) => {
      settings.showDebug = v;
    })
  );

  return panel;
}

function updateUI(state) {
  hudState.textContent = state.replace("_", " ");
  hudLevel.textContent = currentLevel ? currentLevel.name : `Level ${gameData.level}`;
  updateHudInfo();

  overlayActions.innerHTML = "";

  if (state === GAME_STATES.PLAYING) {
    hud.classList.remove("hidden");
    overlay.classList.add("hidden");
    if (window.soundManager) window.soundManager.startMusic();
    return;
  }

  if (window.soundManager) window.soundManager.stopMusic();
  clearInput();
  hud.classList.add("hidden");
  overlay.classList.remove("hidden");

  switch (state) {
    case GAME_STATES.MENU: {
      overlayEyebrow.textContent = "Moving Camera";
      overlayTitle.textContent = "Main Menu";
      overlaySubtitle.textContent =
        gameData.bestScore > 0
          ? `Best Score: ${gameData.bestScore} — Choose a level or press Enter to start.`
          : "Choose a level or press Enter to start from Level 1.";

      const l1Done = gameData.completedLevels.has(1) ? " ✓" : "";
      const l2Done = gameData.completedLevels.has(2) ? " ✓" : "";
      const l2Unlocked = gameData.unlockedLevel >= 2;

      const btnLevel2 = createButton(
        l2Unlocked ? `Level 2${l2Done}` : "🔒 Level 2",
        "",
        () => startLevel(2)
      );
      btnLevel2.disabled = !l2Unlocked;

      overlayActions.append(
        createButton("Start Game", "btn-primary", () => startLevel(1)),
        createButton(`Level 1${l1Done}`, "", () => startLevel(1)),
        btnLevel2
      );
      break;
    }

    case GAME_STATES.PAUSED:
      overlayEyebrow.textContent = `Level ${gameData.level}`;
      overlayTitle.textContent = "Paused";
      overlaySubtitle.textContent = "Adjust settings or press P / Esc to resume.";
      overlayActions.append(
        createSettingsPanel(),
        createButton("Resume", "btn-primary", () => {
          stateManager.setState(GAME_STATES.PLAYING);
        }),
        createButton("Restart Level", "", () => startLevel(gameData.level)),
        createButton("Main Menu", "", () => {
          stateManager.setState(GAME_STATES.MENU);
        })
      );
      break;

    case GAME_STATES.LEVEL_COMPLETE: {
      const collectedCount = collectibles.filter((c) => c.collected).length;
      const stats = gameData.levelStats[gameData.level];
      const bestTimeStr = stats?.bestTime ? `${stats.bestTime.toFixed(1)}s` : `${gameData.levelElapsed.toFixed(1)}s`;
      overlayEyebrow.textContent = currentLevel ? currentLevel.name : `Level ${gameData.level}`;
      overlayTitle.textContent = "Level Completed";
      overlaySubtitle.textContent = `Score: ${gameData.score} | Time: ${gameData.levelElapsed.toFixed(1)}s (Best: ${bestTimeStr}) | Items: ${collectedCount}/${collectibles.length}`;
      if (gameData.level < GAME_CONFIG.totalLevels) {
        overlayActions.append(
          createButton("Next Level", "btn-success", () => startLevel(gameData.level + 1))
        );
      } else {
        overlayActions.append(
          createButton("Claim Victory", "btn-success", () => {
            stateManager.setState(GAME_STATES.VICTORY);
          })
        );
      }
      overlayActions.append(
        createButton("Replay Level", "", () => startLevel(gameData.level)),
        createButton("Main Menu", "", () => {
          stateManager.setState(GAME_STATES.MENU);
        })
      );
      break;

    case GAME_STATES.GAME_OVER:
      overlayEyebrow.textContent = currentLevel ? currentLevel.name : `Level ${gameData.level}`;
      overlayTitle.textContent = gameData.timedOut ? "Time's Up!" : "Game Over";
      overlaySubtitle.textContent = gameData.timedOut
        ? `The countdown expired before you reached the exit. Final Score: ${gameData.score}`
        : `You lost all lives. Final Score: ${gameData.score}`;
      overlayActions.append(
        createButton("Retry Level", "btn-danger", () => startLevel(gameData.level)),
        createButton("Main Menu", "", () => {
          stateManager.setState(GAME_STATES.MENU);
        })
      );
      break;

    case GAME_STATES.VICTORY:
      overlayEyebrow.textContent = "Congratulations";
      overlayTitle.textContent = "Victory!";
      overlaySubtitle.textContent = `You cleared all levels! Final Score: ${gameData.score}`;
      overlayActions.append(
        createButton("Play Again", "btn-primary", () => startLevel(1)),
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

  // Subtle parallax stars for depth
  ctx.save();
  ctx.fillStyle = "rgba(186, 230, 253, 0.22)";
  const parallaxX = typeof camera !== "undefined" && camera ? camera.x * 0.15 : 0;
  for (let i = 0; i < 36; i++) {
    const sx = ((i * 197 - parallaxX) % width + width) % width;
    const sy = (i * 89) % (height - 140);
    const r = (i % 3) + 1;
    ctx.fillRect(sx, sy, r, r);
  }
  ctx.restore();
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

function isVisibleInCamera(obj) {
  return (
    obj.x + (obj.width ?? 0) >= camera.x - 40 &&
    obj.x <= camera.x + screen.width + 40
  );
}

function drawPlatforms() {
  for (const platform of platforms) {
    if (isVisibleInCamera(platform)) {
      platform.draw(ctx);
    }
  }
}

function drawTriggerZones() {
  for (const zone of triggerZones) {
    if (isVisibleInCamera(zone)) {
      zone.draw(ctx);
    }
  }
}

function drawDebugInfo() {
  if (!stateManager.is(GAME_STATES.PLAYING) || !settings.showDebug) return;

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

function drawCameraEffects() {
  const { width, height } = screen;

  // Subtle vignette glow when a camera trigger zone or zoom is active
  if (activeZoneLabel !== "None" || Math.abs(camera.zoom - 1) > 0.01) {
    ctx.save();
    const grad = ctx.createRadialGradient(
      width / 2,
      height / 2,
      width * 0.28,
      width / 2,
      height / 2,
      width * 0.65
    );
    grad.addColorStop(0, "rgba(56, 189, 248, 0)");
    grad.addColorStop(1, "rgba(56, 189, 248, 0.14)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // Screen fade-in transition
  if (screenFadeAlpha > 0.005) {
    ctx.save();
    ctx.fillStyle = `rgba(10, 13, 20, ${screenFadeAlpha})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

function render() {
  drawBackground();

  // World-space rendering transformed by the moving camera
  camera.apply(ctx);
  drawGrid();
  drawTriggerZones();
  drawGround();
  for (const cp of checkpoints) cp.draw(ctx);
  for (const hazard of hazards) hazard.draw(ctx);
  for (const item of collectibles) item.draw(ctx);
  drawPlatforms();
  if (exitPortal) exitPortal.draw(ctx);
  player.draw(ctx);
  camera.restore(ctx);

  // Screen-space effects & HUD/debug
  drawCameraEffects();
  drawDebugInfo();
}

// Game loop
let lastTime = performance.now();

function gameLoop(now) {
  const rawDt = (now - lastTime) / 1000;
  const dt = Math.min(rawDt, 0.05); // clamp dt to keep physics stable
  lastTime = now;

  if (screenFadeAlpha > 0) {
    screenFadeAlpha = Math.max(0, screenFadeAlpha - dt * 2.2);
  }

  if (stateManager.is(GAME_STATES.PLAYING)) {
    gameData.levelElapsed += dt;
    updateTimer(dt);
    if (!stateManager.is(GAME_STATES.PLAYING)) {
      render();
      requestAnimationFrame(gameLoop);
      return;
    }
    updatePlatforms(dt);
    player.update(dt, input, platforms, worldBounds);
    updateTriggerZones();
    updateCheckpointsAndHazards(dt);
    camera.update(dt, player);

    if (exitPortal) {
      exitPortal.update(dt);
      if (exitPortal.contains(player)) {
        const timeBonus = gameData.timeRemaining ? Math.round(gameData.timeRemaining * 10) : 0;
        gameData.score += 250 + timeBonus;
        gameData.completedLevels.add(gameData.level);
        if (gameData.level + 1 > gameData.unlockedLevel) {
          gameData.unlockedLevel = Math.min(GAME_CONFIG.totalLevels, gameData.level + 1);
        }
        if (gameData.score > gameData.bestScore) {
          gameData.bestScore = gameData.score;
        }

        // Update per-level performance stats
        const collectedCount = collectibles.filter((c) => c.collected).length;
        const prev = gameData.levelStats[gameData.level] || {};
        gameData.levelStats[gameData.level] = {
          bestScore: Math.max(prev.bestScore ?? 0, gameData.score),
          bestTime: prev.bestTime ? Math.min(prev.bestTime, gameData.levelElapsed) : gameData.levelElapsed,
          bestCollectibles: Math.max(prev.bestCollectibles ?? 0, collectedCount),
          totalCollectibles: collectibles.length,
        };

        saveProgress();
        updateHudInfo();
        if (window.soundManager) window.soundManager.playWin();

        if (gameData.level >= GAME_CONFIG.totalLevels) {
          stateManager.setState(GAME_STATES.VICTORY);
        } else {
          stateManager.setState(GAME_STATES.LEVEL_COMPLETE);
        }
      }
    }
  }

  render();
  requestAnimationFrame(gameLoop);
}

// Wire HUD buttons
const btnMute = document.getElementById("btnMute");
btnMute.addEventListener("click", () => {
  const muted = soundManager.toggleMute();
  btnMute.textContent = muted ? "Sound: Off" : "Sound: On";
  if (!muted && stateManager.is(GAME_STATES.PLAYING)) {
    soundManager.startMusic();
  }
});
document.getElementById("btnRestart").addEventListener("click", () => {
  startLevel(gameData.level);
});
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
    startLevel(1);
  } else if (stateManager.is(GAME_STATES.PLAYING) && (key === "p" || key === "escape")) {
    stateManager.setState(GAME_STATES.PAUSED);
  } else if (stateManager.is(GAME_STATES.PAUSED) && (key === "p" || key === "escape")) {
    stateManager.setState(GAME_STATES.PLAYING);
  } else if (
    (stateManager.is(GAME_STATES.PLAYING) || stateManager.is(GAME_STATES.PAUSED)) &&
    key === "r"
  ) {
    startLevel(gameData.level);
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
