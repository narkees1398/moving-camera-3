const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const width = window.innerWidth;
  const height = window.innerHeight;

  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  render(width, height);
}

function render(width, height) {
  ctx.clearRect(0, 0, width, height);

  // Background fill
  ctx.fillStyle = "#181b22";
  ctx.fillRect(0, 0, width, height);

  // Simple foundation message
  ctx.fillStyle = "#9aa4b2";
  ctx.font = "16px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Canvas initialized — Phase 1 Ready", width / 2, height / 2);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
