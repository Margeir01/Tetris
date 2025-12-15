// ======================
// TETRIS (spillbar base)
// - 10x20 board
// - 7-bag queue
// - Next preview
// - Ghost piece
// - WASD + piltaster
// - Rotasjon + enkle wall kicks
// - Pause (P)
// ======================

const COLS = 10;
const ROWS = 20;

// Canvas
const game = document.getElementById("game");
const ctx = game.getContext("2d");

const nextCanvas = document.getElementById("next");
const nctx = nextCanvas.getContext("2d");

const holdCanvas = document.getElementById("hold");
const hctx = holdCanvas.getContext("2d");

const scoreEl = document.getElementById("score");
const linesEl = document.getElementById("lines");
const levelEl = document.getElementById("level");

// Hold canvas internstørrelsen i sync med gridet (ikke skaler i CSS uten å vite hva du gjør)
game.width = 320;
game.height = 640;

let BLOCK = game.width / COLS; // 32

// Farger
const COLORS = {
  I: "#5eead4",
  O: "#fde047",
  T: "#c084fc",
  S: "#4ade80",
  Z: "#f87171",
  J: "#60a5fa",
  L: "#fb923c",
  G: "rgba(255,255,255,0.15)" // ghost
};

// Shapes i 4x4
const SHAPES = {
  I: [
    [0,0,0,0],
    [1,1,1,1],
    [0,0,0,0],
    [0,0,0,0]
  ],
  O: [
    [0,1,1,0],
    [0,1,1,0],
    [0,0,0,0],
    [0,0,0,0]
  ],
  T: [
    [0,1,0,0],
    [1,1,1,0],
    [0,0,0,0],
    [0,0,0,0]
  ],
  S: [
    [0,1,1,0],
    [1,1,0,0],
    [0,0,0,0],
    [0,0,0,0]
  ],
  Z: [
    [1,1,0,0],
    [0,1,1,0],
    [0,0,0,0],
    [0,0,0,0]
  ],
  J: [
    [1,0,0,0],
    [1,1,1,0],
    [0,0,0,0],
    [0,0,0,0]
  ],
  L: [
    [0,0,1,0],
    [1,1,1,0],
    [0,0,0,0],
    [0,0,0,0]
  ],
};

// ======================
// BOARD & HELPERS
// ======================
function makeBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}
let board = makeBoard();

function cloneMatrix(m) {
  return m.map(r => r.slice());
}

function spawnPiece(type) {
  return {
    type,
    m: cloneMatrix(SHAPES[type]),
    x: 3,
    y: -1,
    rot: 0
  };
}

// ======================
// 7-BAG RANDOMIZER
// ======================
function newBag() {
  const bag = ["I","O","T","S","Z","J","L"];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

let bag = newBag();
let queue = [];

function refillQueue() {
  while (queue.length < 5) {
    if (bag.length === 0) bag = newBag();
    queue.push(bag.pop());
  }
}

refillQueue();
let current = spawnPiece(queue.shift());
refillQueue();

// ======================
// SCORE (enkel)
// ======================
let score = 0;
let lines = 0;
let level = 1;

function updateHUD() {
  scoreEl.textContent = String(score);
  linesEl.textContent = String(lines);
  levelEl.textContent = String(level);
}

// ======================
// COLLISION / MERGE / CLEAR
// ======================
function collides(b, p) {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (!p.m[r][c]) continue;

      const x = p.x + c;
      const y = p.y + r;

      if (x < 0 || x >= COLS) return true;
      if (y >= ROWS) return true;
      if (y >= 0 && b[y][x]) return true;
    }
  }
  return false;
}

function merge(b, p) {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (!p.m[r][c]) continue;
      const x = p.x + c;
      const y = p.y + r;
      if (y >= 0) b[y][x] = p.type;
    }
  }
}

function clearLines(b) {
  let cleared = 0;
  for (let y = ROWS - 1; y >= 0; y--) {
    if (b[y].every(cell => cell)) {
      b.splice(y, 1);
      b.unshift(Array(COLS).fill(null));
      cleared++;
      y++;
    }
  }
  return cleared;
}

// ======================
// ROTASJON (CW) + enkle wall-kicks
// ======================
function rotateCW(m) {
  return m.map((_, r) => m.map(row => row[r]).reverse());
}

function tryRotate() {
  const rotated = rotateCW(current.m);
  const base = { ...current, m: rotated, rot: (current.rot + 1) % 4 };

  const kicks = [0, -1, 1, -2, 2];
  for (const dx of kicks) {
    const test = { ...base, x: base.x + dx };
    if (!collides(board, test)) {
      current = test;
      return true;
    }
  }
  return false;
}

// ======================
// GHOST PIECE
// ======================
function getGhostPiece() {
  let g = {
    ...current,
    m: cloneMatrix(current.m),
  };
  while (!collides(board, { ...g, y: g.y + 1 })) {
    g.y++;
  }
  return g;
}

// ======================
// DRAWING
// ======================
function drawCell(x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
  ctx.strokeStyle = "#1d1d27";
  ctx.strokeRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
}

function drawBoard() {
  ctx.clearRect(0, 0, game.width, game.height);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const cell = board[y][x];
      if (cell) {
        drawCell(x, y, COLORS[cell]);
      } else {
        ctx.strokeStyle = "#161622";
        ctx.strokeRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
      }
    }
  }
}

function drawGhost() {
  const ghost = getGhostPiece();
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (!ghost.m[r][c]) continue;
      const x = ghost.x + c;
      const y = ghost.y + r;
      if (y >= 0) drawCell(x, y, COLORS.G);
    }
  }
}

function drawCurrent() {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (!current.m[r][c]) continue;
      const x = current.x + c;
      const y = current.y + r;
      if (y >= 0) drawCell(x, y, COLORS[current.type]);
    }
  }
}

function drawMiniPiece(context, type, ox, oy, size) {
  const m = SHAPES[type];
  context.fillStyle = COLORS[type];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (!m[r][c]) continue;
      context.fillRect((ox + c) * size, (oy + r) * size, size, size);
    }
  }
}

function drawNext() {
  nctx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  const size = 32;
  queue.slice(0, 5).forEach((t, i) => drawMiniPiece(nctx, t, 1, i * 4, size));
}

function drawHold() {
  // UI finnes, men hold-logikk er ikke aktivert i denne versjonen ennå
  hctx.clearRect(0, 0, holdCanvas.width, holdCanvas.height);
}

function drawPauseOverlay() {
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillRect(0, 0, game.width, game.height);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 48px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("PAUSE", game.width / 2, game.height / 2);
}

// ======================
// GAME LOOP / GRAVITY
// ======================
let running = true;
let paused = false;

let dropTimer = 0;
let last = performance.now();

function dropInterval() {
  return Math.max(100, 700 - (level - 1) * 50);
}

function softDrop() {
  const test = { ...current, y: current.y + 1 };
  if (!collides(board, test)) {
    current = test;
    return;
  }

  merge(board, current);

  const cleared = clearLines(board);
  if (cleared > 0) {
    lines += cleared;
    score += cleared * 100 * level;
    level = 1 + Math.floor(lines / 10);
    updateHUD();
  }

  current = spawnPiece(queue.shift());
  refillQueue();

  if (collides(board, current)) {
    running = false;
    alert("Game over.");
  }
}

function hardDrop() {
  let t = { ...current };
  while (!collides(board, { ...t, y: t.y + 1 })) {
    t = { ...t, y: t.y + 1 };
    score += 2;
  }
  current = t;
  updateHUD();
  softDrop();
}

function update(now) {
  if (!running) return;

  const dt = now - last;
  last = now;

  if (!paused) {
    dropTimer += dt;

    if (dropTimer >= dropInterval()) {
      dropTimer = 0;
      softDrop();
    }
  }

  drawBoard();
  drawGhost();
  drawCurrent();
  drawNext();
  drawHold();

  if (paused) drawPauseOverlay();

  requestAnimationFrame(update);
}

// ======================
// INPUT (WASD + PILER + PAUSE)
// ======================
document.addEventListener("keydown", (e) => {
  if (!running) return;

  const k = e.key;
  const code = e.code;

  // Pause / resume
  if (k === "p" || k === "P" || e.code === "Escape") {
  paused = !paused;
  return;
}


  // Når pauset: ignorer resten
  if (paused) return;

  // Hindre scroll
  if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(code)) {
    e.preventDefault();
  }

  // Flytt venstre
  if (k === "ArrowLeft" || k === "a" || k === "A") {
    const t = { ...current, x: current.x - 1 };
    if (!collides(board, t)) current = t;
    return;
  }

  // Flytt høyre
  if (k === "ArrowRight" || k === "d" || k === "D") {
    const t = { ...current, x: current.x + 1 };
    if (!collides(board, t)) current = t;
    return;
  }

  // Soft drop
  if (k === "ArrowDown" || k === "s" || k === "S") {
    softDrop();
    score += 1;
    updateHUD();
    return;
  }

  // Rotasjon
  if (k === "ArrowUp" || k === "w" || k === "W") {
    tryRotate();
    return;
  }

  // Hard drop
  if (code === "Space") {
    hardDrop();
    return;
  }
});

updateHUD();
requestAnimationFrame(update);
