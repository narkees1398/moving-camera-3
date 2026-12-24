const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d", { alpha: false });

// Virtual game screen dimensions (16:9)
const GAME_CONFIG = {
  baseWidth: 1280,
  baseHeight: 720,
  gridSize: 40,
  padding: 32,
};

const screen = {
  width: GAME_CONFIG.baseWidth,
  height: GAME_CONFIG.baseHeight,
  scale: 1,
  dpr: 1,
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

  // Set backing store resolution scaled by DPR
  canvas.width = Math.round(displayWidth * dpr);
  canvas.height = Math.round(displayHeight * dpr);

  // Set CSS display size
  canvas.style.width = `${Math.round(displayWidth)}px`;
  canvas.style.height = `${Math.round(displayHeight)}px`;

  // Map drawing coordinates to virtual game dimensions (1280x720)
  ctx.setTransform(screen.scale * dpr, 0, 0, screen.scale * dpr, 0, 0);
  configureContext();

  render();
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

  ctx.save();
  // Safe-area guide border
  ctx.strokeStyle = "rgba(120, 180, 255, 0.18)";
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  // Center crosshair
  ctx.strokeStyle = "rgba(120, 180, 255, 0.25)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 12, height / 2);
  ctx.lineTo(width / 2 + 12, height / 2);
  ctx.moveTo(width / 2, height / 2 - 12);
  ctx.lineTo(width / 2, height / 2 + 12);
  ctx.stroke();

  // Status label
  ctx.fillStyle = "rgba(230, 233, 239, 0.7)";
  ctx.font = "16px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    `Game Screen Ready (${width}×${height} | scale ${screen.scale.toFixed(2)}x | DPR ${screen.dpr})`,
    width / 2,
    height / 2 + 32
  );
  ctx.restore();
}

function render() {
  drawBackground();
  drawGrid();
  drawFrameOverlay();
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
