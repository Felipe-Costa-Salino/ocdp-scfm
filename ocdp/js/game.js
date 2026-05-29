document.addEventListener("DOMContentLoaded", () => {
  menuMusic.play().catch(() => {});
});

let gameStarted = false;

const getEl = id => document.getElementById(id);

const gameOverScreen = getEl("gameOverScreen");
const backToMenu = getEl("backToMenu");

const menu = getEl("menu");
const playButton = getEl("playButton");
const heartsContainer = getEl("hearts");
const scoreContainer = getEl("scoreContainer");
const joystick = getEl("joystick");
const stick = getEl("stick");
const shootJoystick = getEl("shootJoystick");
const shootStick = getEl("shootStick");

let score = 0;

function updateScore() {
  if (scoreContainer) {
    scoreContainer.innerText = score;
  }
}

const menuMusic = new Audio("assets/menu.mp3");
menuMusic.loop = true;
menuMusic.volume = 0.5;

const gameMusic = new Audio("assets/game.mp3");
gameMusic.loop = true;
gameMusic.volume = 0.5;

// ===============================
// SPRITES
// ===============================

const bodyIdle = new Image();
bodyIdle.src = "assets/body_idle.png";

const bodyWalk = [new Image(), new Image(), new Image()];
bodyWalk[0].src = "assets/walk1.png";
bodyWalk[1].src = "assets/walk2.png";
bodyWalk[2].src = "assets/walk3.png";

const headSprites = {
  up: new Image(),
  down: new Image(),
  left: new Image(),
  right: new Image(),
};

headSprites.up.src = "assets/head_up.png";
headSprites.down.src = "assets/head_down.png";
headSprites.left.src = "assets/head_left.png";
headSprites.right.src = "assets/head_right.png";

// ===== ENEMY SPRITES =====
const enemyWalkChaser = [new Image(), new Image(), new Image()];
enemyWalkChaser[0].src = "assets/chaser1.png";
enemyWalkChaser[1].src = "assets/chaser2.png";
enemyWalkChaser[2].src = "assets/chaser3.png";

const enemyWalkJumper = [new Image(), new Image(), new Image()];
enemyWalkJumper[0].src = "assets/jumper1.png";
enemyWalkJumper[1].src = "assets/jumper2.png";
enemyWalkJumper[2].src = "assets/jumper3.png";

let lastAimDir = "down";
let walkFrame = 0;
let walkTimer = 0;

// ===== TIRO =====
let bullets = [];
let shootCooldown = 0;
let shooting = false;
let aimX = 0;
let aimY = 0;

playButton.addEventListener("click", () => {
  menu.style.display = "none";
  gameStarted = true;

  menuMusic.pause();
  menuMusic.currentTime = 0;

  gameMusic.currentTime = 0;
  gameMusic.play().catch(() => {});

  heartsContainer.style.display = "flex";
  scoreContainer.style.display = "block";
  joystick.style.display = "block";
  shootJoystick.style.display = "block";

  spawnEnemies();
});

document.addEventListener("DOMContentLoaded", () => {
  ["hearts","scoreContainer","joystick","shootJoystick"].forEach(id => {
    const el = getEl(id);
    if (el) el.style.display = "none";
  });
});

let roomQueue = [];

const canvas = getEl("gameCanvas");
const ctx = canvas.getContext("2d");

const BASE_WIDTH = 800;
const BASE_HEIGHT = 600;

canvas.width = BASE_WIDTH;
canvas.height = BASE_HEIGHT;

ctx.imageSmoothingEnabled = true;

// ===== SALA (será atualizada no resize) =====
let room = {
  width: 0,
  height: 0,
  x: 0,
  y: 0
};

// ===== SALAS =====
const startRoom = {
  color: "#8b5a5a",
  doors: ["top", "bottom", "left", "right"]
};

const rooms = [
  { color: "#8b8b5a", doors: ["top", "bottom"] },
  { color: "#5a8b5a", doors: ["left", "right"] },
  { color: "#5a6b8b", doors: ["top"] },
  { color: "#8b5a7a", doors: ["bottom", "left"] },
  { color: "#7a5a8b", doors: ["top", "right"] },
  { color: "#5a8b8b", doors: ["top", "left", "right"] },
  { color: "#8b7a5a", doors: ["bottom"] },
  { color: "#6f8b5a", doors: ["left", "top"] },
  { color: "#8b6f5a", doors: ["right"] },
  { color: "#5a7a8b", doors: ["bottom", "right"] }
];

let currentRoom = startRoom;

// ===== PLAYER =====
const player = {
  x: BASE_WIDTH / 2,
  y: BASE_HEIGHT / 2,
  size: 20,
  speed: 3
};

// ===== VIDAS =====
let lives = 5;
const maxLives = 5;

function updateHearts() {
  if (!heartsContainer) return;

  let html = "";
  for (let i = 0; i < maxLives; i++) {
    html += `<div class="heart ${i >= lives ? "empty" : ""}"></div>`;
  }
  heartsContainer.innerHTML = html;
}

updateHearts();

// ===== INIMIGOS =====
let enemies = [];
let damageCooldown = 0;

function spawnEnemies() {
  enemies = [];
  if (currentRoom === startRoom) return;

  const amount = Math.floor(Math.random() * 5) + 1;

  for (let i = 0; i < amount; i++) {
    const isChaser = Math.random() < 0.5;

    enemies.push({
      type: isChaser ? "chaser" : "jumper",
      x: room.x + Math.random() * room.width,
      y: room.y + Math.random() * room.height,
      size: 15,
      speed: isChaser ? 1.5 : 1,
      jumpTimer: 0,
      hp: 5,

      frame: 0,
      frameTimer: 0
    });
  }
}

// ===== REDIMENSIONAMENTO PARA CELULAR (SALA CENTRALIZADA) =====
function resizeCanvas() {
  const maxWidth = window.innerWidth;
  const maxHeight = window.innerHeight;
  
  const scaleX = maxWidth / BASE_WIDTH;
  const scaleY = maxHeight / BASE_HEIGHT;
  const scale = Math.min(scaleX, scaleY);
  
  const newWidth = BASE_WIDTH * scale;
  const newHeight = BASE_HEIGHT * scale;
  
  canvas.style.width = `${newWidth}px`;
  canvas.style.height = `${newHeight}px`;
  
  // Mantém a resolução lógica fixa (800x600)
  canvas.width = BASE_WIDTH;
  canvas.height = BASE_HEIGHT;
  
  // Recalcula a sala CENTRALIZADA
  room.width = canvas.width * 0.85; // 85% da largura do canvas
  room.height = canvas.height * 0.85; // 85% da altura do canvas
  room.x = (canvas.width - room.width) / 2;
  room.y = (canvas.height - room.height) / 2;
}

// ===== JOYSTICK DE ANDAR =====
let movePointerId = null;
let inputX = 0;
let inputY = 0;

const maxDistance = 40;

const getPos = e => {
  return {
    x: e.clientX,
    y: e.clientY
  };
};

if (joystick && stick) {
  joystick.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    movePointerId = e.pointerId;
    
    const rect = joystick.getBoundingClientRect();
    const pos = getPos(e);
    
    let dx = pos.x - (rect.left + rect.width / 2);
    let dy = pos.y - (rect.top + rect.height / 2);
    
    const dist = Math.hypot(dx, dy) || 1;
    
    if (dist > maxDistance) {
      dx = (dx / dist) * maxDistance;
      dy = (dy / dist) * maxDistance;
    }
    
    inputX = dx / maxDistance;
    inputY = dy / maxDistance;
    
    stick.style.left = `${dx + rect.width / 2 - 30}px`;
    stick.style.top = `${dy + rect.height / 2 - 30}px`;
  });

  joystick.addEventListener("pointermove", (e) => {
    if (e.pointerId !== movePointerId) return;
    e.preventDefault();
    
    const rect = joystick.getBoundingClientRect();
    const pos = getPos(e);

    let dx = pos.x - (rect.left + rect.width / 2);
    let dy = pos.y - (rect.top + rect.height / 2);

    const dist = Math.hypot(dx, dy) || 1;

    if (dist > maxDistance) {
      dx = (dx / dist) * maxDistance;
      dy = (dy / dist) * maxDistance;
    }

    inputX = dx / maxDistance;
    inputY = dy / maxDistance;

    stick.style.left = `${dx + rect.width / 2 - 30}px`;
    stick.style.top = `${dy + rect.height / 2 - 30}px`;
  });

  joystick.addEventListener("pointerup", (e) => {
    if (e.pointerId !== movePointerId) return;
    e.preventDefault();
    
    movePointerId = null;
    inputX = inputY = 0;
    stick.style.left = "30px";
    stick.style.top = "30px";
  });
}

// ===== JOYSTICK DE TIRO =====
let shootPointerId = null;

if (shootJoystick && shootStick) {
  shootJoystick.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    shootPointerId = e.pointerId;
    shooting = true;
    
    const rect = shootJoystick.getBoundingClientRect();
    const pos = getPos(e);
    
    let dx = pos.x - (rect.left + rect.width / 2);
    let dy = pos.y - (rect.top + rect.height / 2);
    
    const dist = Math.hypot(dx, dy) || 1;
    
    if (dist > maxDistance) {
      dx = (dx / dist) * maxDistance;
      dy = (dy / dist) * maxDistance;
    }
    
    aimX = dx / maxDistance;
    aimY = dy / maxDistance;
    
    shootStick.style.left = `${dx + rect.width / 2 - 30}px`;
    shootStick.style.top = `${dy + rect.height / 2 - 30}px`;
  });

  shootJoystick.addEventListener("pointermove", (e) => {
    if (e.pointerId !== shootPointerId) return;
    e.preventDefault();
    
    const rect = shootJoystick.getBoundingClientRect();
    const pos = getPos(e);

    let dx = pos.x - (rect.left + rect.width / 2);
    let dy = pos.y - (rect.top + rect.height / 2);

    const dist = Math.hypot(dx, dy) || 1;

    if (dist > maxDistance) {
      dx = (dx / dist) * maxDistance;
      dy = (dy / dist) * maxDistance;
    }

    aimX = dx / maxDistance;
    aimY = dy / maxDistance;

    shootStick.style.left = `${dx + rect.width / 2 - 30}px`;
    shootStick.style.top = `${dy + rect.height / 2 - 30}px`;
  });

  shootJoystick.addEventListener("pointerup", (e) => {
    if (e.pointerId !== shootPointerId) return;
    e.preventDefault();
    
    shootPointerId = null;
    shooting = false;
    aimX = 0;
    aimY = 0;
    shootStick.style.left = "30px";
    shootStick.style.top = "30px";
  });
}

// ===== PORTAS =====
const doorSize = 60;
let roomCooldown = 0;

function getDoors() {
  const base = {
    top: {
      x: room.x + room.width / 2 - doorSize / 2,
      y: room.y - 10,
      w: doorSize,
      h: 20
    },
    bottom: {
      x: room.x + room.width / 2 - doorSize / 2,
      y: room.y + room.height - 10,
      w: doorSize,
      h: 20
    },
    left: {
      x: room.x - 10,
      y: room.y + room.height / 2 - doorSize / 2,
      w: 20,
      h: doorSize
    },
    right: {
      x: room.x + room.width - 10,
      y: room.y + room.height / 2 - doorSize / 2,
      w: 20,
      h: doorSize
    }
  };

  const active = {};
  for (const d of currentRoom.doors) active[d] = base[d];
  return active;
}

function changeRoom(dir) {
  currentRoom = rooms[Math.floor(Math.random() * rooms.length)];
  spawnEnemies();
}

const isColliding = (a, b) =>
  a.x < b.x + b.w &&
  a.x + a.w > b.x &&
  a.y < b.y + b.h &&
  a.y + a.h > b.y;

// ===== UPDATE =====
function update() {
  if (roomCooldown > 0) roomCooldown--;
  if (damageCooldown > 0) damageCooldown--;

  player.x += inputX * player.speed;
  player.y += inputY * player.speed;

  const isMoving = inputX !== 0 || inputY !== 0;

  if (isMoving) {
    walkTimer++;
    if (walkTimer > 10) {
      walkFrame = (walkFrame + 1) % 3;
      walkTimer = 0;
    }
  } else {
    walkFrame = 0;
  }

  player.x = Math.max(room.x + player.size, Math.min(player.x, room.x + room.width - player.size));
  player.y = Math.max(room.y + player.size, Math.min(player.y, room.y + room.height - player.size));

  const doors = getDoors();

  const playerBox = {
    x: player.x - player.size,
    y: player.y - player.size,
    w: player.size * 2,
    h: player.size * 2
  };
  

  for (const dir in doors) {
    if (roomCooldown === 0 && isColliding(playerBox, doors[dir])) {
      changeRoom(dir);
      roomCooldown = 20;

      if (dir === "top") player.y = room.y + room.height - player.size - 5;
      if (dir === "bottom") player.y = room.y + player.size + 5;
      if (dir === "left") player.x = room.x + room.width - player.size - 5;
      if (dir === "right") player.x = room.x + player.size + 5;
    }
  }

  if (shootCooldown > 0) shootCooldown--;

  if (shooting && (aimX || aimY) && shootCooldown === 0) {
    bullets.push({
      x: player.x,
      y: player.y,
      vx: aimX * 6,
      vy: aimY * 6,
      size: 5
    });
    shootCooldown = 10;
  }

  bullets.forEach(b => {
    b.x += b.vx;
    b.y += b.vy;
  });

  if (Math.abs(aimX) > Math.abs(aimY)) {
    lastAimDir = aimX > 0 ? "right" : "left";
  } else if (aimX !== 0 || aimY !== 0) {
    lastAimDir = aimY > 0 ? "down" : "up";
  }

  bullets.forEach(b => {
    enemies.forEach(e => {
      const hit =
        Math.abs(b.x - e.x) < e.size &&
        Math.abs(b.y - e.y) < e.size;

      if (hit) {
        e.hp--;
        b.dead = true;

        if (e.hp <= 0) {
          e.dead = true;
          score++;
          updateScore();
        }
      }
    });
  });

  bullets = bullets.filter(b => !b.dead);
  enemies = enemies.filter(e => !e.dead);

  enemies.forEach(e => {
    const dx = player.x - e.x;
    const dy = player.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;

    // animação
    e.frameTimer++;
    if (e.frameTimer > 10) {
      e.frame = (e.frame + 1) % 3;
      e.frameTimer = 0;
    }

    if (e.type === "chaser") {
      e.x += (dx / dist) * e.speed;
      e.y += (dy / dist) * e.speed;
    } else if (--e.jumpTimer <= 0) {
      e.x += (dx / dist) * 40;
      e.y += (dy / dist) * 40;
      e.jumpTimer = 60;
    }

    // Mantém inimigos dentro da sala
    e.x = Math.max(room.x + e.size, Math.min(e.x, room.x + room.width - e.size));
    e.y = Math.max(room.y + e.size, Math.min(e.y, room.y + room.height - e.size));
  });
}

// ===== DRAW =====
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Fundo preto
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Desenha a sala (já está centralizada pelo room.x e room.y)
  ctx.fillStyle = currentRoom.color;
  ctx.fillRect(room.x, room.y, room.width, room.height);

  ctx.fillStyle = "#999";

  const doors = getDoors();

  for (const dir in doors) {
    const d = doors[dir];

    if (dir === "bottom") {
      ctx.fillRect(d.x, d.y + 20, d.w, d.h);
    } else if (dir === "top") {
      ctx.fillRect(d.x, d.y - 10, d.w, d.h);
    } else if (dir === "left") {
      ctx.fillRect(d.x - 10, d.y, d.w, d.h);
    } else if (dir === "right") {
      ctx.fillRect(d.x + 10, d.y, d.w, d.h);
    } else {
      ctx.fillRect(d.x, d.y, d.w, d.h);
    }
  }

  ctx.fillStyle = "yellow";
  bullets.forEach(b => {
    ctx.fillRect(b.x - b.size, b.y - b.size, b.size * 2, b.size * 2);
  });

  const px = player.x;
  const py = player.y;

  let bodyImg = (inputX || inputY)
    ? bodyWalk[walkFrame]
    : bodyIdle;

  const scale = 0.5;
  const width = bodyIdle.width * scale;
  const height = bodyIdle.height * scale;

  const drawX = Math.round(px - width / 2);
  const drawY = Math.round(py - height / 2);

  ctx.imageSmoothingEnabled = true;

  ctx.drawImage(bodyImg, drawX, drawY, width, height);

  const headImg = headSprites[lastAimDir];

  ctx.drawImage(headImg, drawX, drawY, width, height);

  enemies.forEach(e => {

    const spriteArray = e.type === "chaser" ? enemyWalkChaser : enemyWalkJumper;
    const img = spriteArray[e.frame];

    const scaleE = 0.3;
    const w = img.width * scaleE;
    const h = img.height * scaleE;

    const drawEX = Math.round(e.x - w / 2);
    const drawEY = Math.round(e.y - h / 2);

    const facingLeft = player.x < e.x;

    ctx.save();

    if (facingLeft) {
      ctx.scale(-1, 1);
      ctx.drawImage(img, -drawEX - w, drawEY, w, h);
    } else {
      ctx.drawImage(img, drawEX, drawEY, w, h);
    }

    ctx.restore();
  });

  // Dano ao player
  enemies.forEach(e => {
    const hit =
      Math.abs(player.x - e.x) < player.size + e.size &&
      Math.abs(player.y - e.y) < player.size + e.size;

    if (hit && damageCooldown === 0) {
      lives--;
      updateHearts();
      damageCooldown = 60;

      if (lives <= 0) {
        gameOver();
      }
    }
  });
}

// ===== GAME OVER =====
function gameOver() {
  gameStarted = false;

  if (gameOverScreen) gameOverScreen.style.display = "flex";

  gameMusic.pause();
  gameMusic.currentTime = 0;

  menuMusic.pause();
  menuMusic.currentTime = 0;

  if (heartsContainer) heartsContainer.style.display = "none";
  if (scoreContainer) scoreContainer.style.display = "none";
  if (joystick) joystick.style.display = "none";
  if (shootJoystick) shootJoystick.style.display = "none";

  currentRoom = startRoom;

  player.x = canvas.width / 2;
  player.y = canvas.height / 2;

  enemies = [];
  bullets = [];
}

// ===== LOOP =====
function gameLoop() {
  if (gameStarted) {
    update();
    draw();
  }
  requestAnimationFrame(gameLoop);
}

// Inicializa o resize e eventos
resizeCanvas();
window.addEventListener('resize', () => {
  resizeCanvas();
  // Reposiciona o jogador dentro da nova sala
  player.x = Math.max(room.x + player.size, Math.min(player.x, room.x + room.width - player.size));
  player.y = Math.max(room.y + player.size, Math.min(player.y, room.y + room.height - player.size));
});

gameLoop();

if (backToMenu) {
  backToMenu.addEventListener("click", () => {
    if (gameOverScreen) gameOverScreen.style.display = "none";

    if (menu) menu.style.display = "flex";

    menuMusic.currentTime = 0;
    menuMusic.play().catch(() => {});

    gameStarted = false;
    lives = 5;
    score = 0;

    updateHearts();
    updateScore();

    enemies = [];
    bullets = [];
    
    currentRoom = startRoom;
    player.x = canvas.width / 2;
    player.y = canvas.height / 2;
  });
}