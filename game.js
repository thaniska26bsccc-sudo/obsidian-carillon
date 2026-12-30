(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;
  const GRAVITY = 1550;
  const MOVE_SPEED = 285;
  const JUMP_SPEED = 610;

  const platforms = [
    { x: 0, y: 472, width: 212 },
    { x: 275, y: 472, width: 170 },
    { x: 510, y: 472, width: 165 },
    { x: 755, y: 472, width: 205 },
    { x: 230, y: 400, width: 135 },
    { x: 400, y: 344, width: 145 },
    { x: 590, y: 294, width: 145 },
    { x: 720, y: 370, width: 140 }
  ];

  const bellSpots = [
    { x: 308, y: 365 },
    { x: 473, y: 309 },
    { x: 653, y: 259 },
    { x: 799, y: 335 },
    { x: 884, y: 432 }
  ];

  const player = {
    x: 62,
    y: 430,
    width: 24,
    height: 42,
    vx: 0,
    vy: 0,
    grounded: true,
    facing: 1
  };

  const keys = new Set();
  const stars = Array.from({ length: 68 }, (_, index) => ({
    x: (index * 173 + 37) % WIDTH,
    y: (index * 79 + 19) % 310,
    radius: index % 8 === 0 ? 1.5 : 0.8,
    phase: index * 0.73
  }));
  let bells = [];
  let state = "title";
  let jumpRequested = false;
  let elapsed = 0;
  let lastFrame = 0;
  let messageTimer = 0;
  let message = "";

  function resetGame() {
    jumpRequested = false;
    player.x = 62;
    player.y = 430;
    player.vx = 0;
    player.vy = 0;
    player.grounded = true;
    player.facing = 1;
    bells = bellSpots.map((bell) => ({ ...bell, collected: false }));
    message = "";
    messageTimer = 0;
  }

  function startGame() {
    resetGame();
    state = "playing";
  }

  function requestJump() {
    if (state === "title" || state === "won") {
      startGame();
      return;
    }
    if (state === "playing") jumpRequested = true;
  }

  function onKeyDown(event) {
    const key = event.key.toLowerCase();
    if (["arrowleft", "arrowright", "arrowup", " "].includes(key)) {
      event.preventDefault();
    }

    if (key === "r") {
      startGame();
      return;
    }
    if (key === "escape" || key === "p") {
      if (state === "playing") state = "paused";
      else if (state === "paused") state = "playing";
      return;
    }
    if (state === "title" && (key === "enter" || key === " ")) {
      startGame();
      if (key === " ") jumpRequested = true;
      return;
    }
    if (state === "won" && (key === "enter" || key === " ")) {
      startGame();
      return;
    }

    keys.add(key);
    if (["arrowup", "w", " "].includes(key) && !event.repeat) requestJump();
  }

  function onKeyUp(event) {
    keys.delete(event.key.toLowerCase());
  }

  function update(dt) {
    elapsed += dt;
    if (messageTimer > 0) messageTimer -= dt;
    if (state !== "playing") return;

    const movingLeft = keys.has("arrowleft") || keys.has("a");
    const movingRight = keys.has("arrowright") || keys.has("d");
    player.vx = (Number(movingRight) - Number(movingLeft)) * MOVE_SPEED;
    if (player.vx !== 0) player.facing = Math.sign(player.vx);

    if (jumpRequested && player.grounded) {
      player.vy = -JUMP_SPEED;
      player.grounded = false;
    }
    jumpRequested = false;

    const previousBottom = player.y + player.height;
    player.x += player.vx * dt;
    player.x = Math.max(0, Math.min(WIDTH - player.width, player.x));
    player.vy += GRAVITY * dt;
    player.y += player.vy * dt;
    player.grounded = false;

    if (player.vy >= 0) {
      const currentBottom = player.y + player.height;
      for (const platform of platforms) {
        const overlapsPlatform = player.x + player.width > platform.x &&
          player.x < platform.x + platform.width;
        if (overlapsPlatform && previousBottom <= platform.y && currentBottom >= platform.y) {
          player.y = platform.y - player.height;
          player.vy = 0;
          player.grounded = true;
          break;
        }
      }
    }

    if (player.y > HEIGHT + 80) {
      player.x = 62;
      player.y = 430;
      player.vx = 0;
      player.vy = 0;
      message = "The dark returns you to the beginning.";
      messageTimer = 2.2;
    }

    for (const bell of bells) {
      if (!bell.collected && overlaps(player.x, player.y, player.width, player.height, bell.x - 12, bell.y - 16, 24, 32)) {
        bell.collected = true;
        message = "A clear note joins the night.";
        messageTimer = 1.5;
      }
    }

    const allBellsCollected = bells.every((bell) => bell.collected);
    const atExit = overlaps(player.x, player.y, player.width, player.height, 886, 414, 52, 58);
    if (atExit && allBellsCollected) state = "won";
    else if (atExit && messageTimer <= 0) {
      message = "The carillon needs every bell.";
      messageTimer = 1.5;
    }
  }

  function overlaps(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, "#111827");
    sky.addColorStop(0.58, "#20243a");
    sky.addColorStop(1, "#343044");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const glow = ctx.createRadialGradient(738, 126, 8, 738, 126, 260);
    glow.addColorStop(0, "rgba(204, 190, 166, 0.17)");
    glow.addColorStop(1, "rgba(204, 190, 166, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(420, 0, 520, 390);

    ctx.fillStyle = "#d8d0bc";
    ctx.beginPath();
    ctx.arc(738, 126, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(97, 99, 112, 0.22)";
    ctx.beginPath();
    ctx.arc(727, 116, 7, 0, Math.PI * 2);
    ctx.arc(751, 137, 5, 0, Math.PI * 2);
    ctx.arc(750, 111, 3, 0, Math.PI * 2);
    ctx.fill();

    for (const star of stars) {
      const alpha = 0.28 + (Math.sin(elapsed * 1.5 + star.phase) + 1) * 0.28;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#eee8d8";
      ctx.fillRect(star.x, star.y, star.radius, star.radius);
    }
    ctx.globalAlpha = 1;

    drawRuins();
  }

  function drawRuins() {
    ctx.fillStyle = "#171b2a";
    ctx.beginPath();
    ctx.moveTo(0, 344);
    ctx.lineTo(58, 344);
    ctx.lineTo(58, 222);
    ctx.lineTo(74, 222);
    ctx.lineTo(74, 193);
    ctx.lineTo(88, 193);
    ctx.lineTo(88, 222);
    ctx.lineTo(103, 222);
    ctx.lineTo(103, 344);
    ctx.lineTo(157, 344);
    ctx.lineTo(157, 268);
    ctx.lineTo(175, 268);
    ctx.lineTo(175, 244);
    ctx.lineTo(194, 268);
    ctx.lineTo(194, 344);
    ctx.lineTo(272, 344);
    ctx.lineTo(272, 287);
    ctx.lineTo(291, 287);
    ctx.lineTo(291, 254);
    ctx.lineTo(310, 287);
    ctx.lineTo(310, 344);
    ctx.lineTo(0, 344);
    ctx.fill();

    ctx.fillStyle = "#1b1e2d";
    ctx.beginPath();
    ctx.moveTo(502, 344);
    ctx.lineTo(502, 276);
    ctx.lineTo(523, 276);
    ctx.lineTo(523, 232);
    ctx.lineTo(546, 276);
    ctx.lineTo(546, 344);
    ctx.lineTo(824, 344);
    ctx.lineTo(824, 215);
    ctx.lineTo(842, 215);
    ctx.lineTo(842, 179);
    ctx.lineTo(861, 215);
    ctx.lineTo(861, 344);
    ctx.lineTo(960, 344);
    ctx.lineTo(960, 393);
    ctx.lineTo(502, 393);
    ctx.fill();

    ctx.strokeStyle = "rgba(178, 166, 141, 0.12)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24, 363);
    ctx.lineTo(188, 363);
    ctx.moveTo(784, 352);
    ctx.lineTo(939, 352);
    ctx.stroke();
  }

  function drawPlatforms() {
    for (const platform of platforms) {
      ctx.fillStyle = "#292a37";
      ctx.fillRect(platform.x, platform.y, platform.width, HEIGHT - platform.y);
      ctx.fillStyle = "#656071";
      ctx.fillRect(platform.x, platform.y, platform.width, 4);
      ctx.fillStyle = "rgba(209, 195, 165, 0.12)";
      ctx.fillRect(platform.x + 5, platform.y + 8, Math.max(0, platform.width - 10), 1);
      ctx.fillStyle = "rgba(5, 7, 15, 0.28)";
      for (let x = platform.x + 15; x < platform.x + platform.width - 8; x += 38) {
        ctx.fillRect(x, platform.y + 13, 1, 7);
        ctx.fillRect(x + 13, platform.y + 28, 12, 1);
      }
    }
  }

  function drawBell(bell) {
    if (bell.collected) return;
    const bob = Math.sin(elapsed * 2.7 + bell.x) * 3;
    const x = bell.x;
    const y = bell.y + bob;
    ctx.strokeStyle = "rgba(221, 184, 116, 0.4)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y - 27);
    ctx.lineTo(x, y - 15);
    ctx.stroke();
    ctx.fillStyle = "rgba(217, 180, 112, 0.14)";
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d8b576";
    ctx.beginPath();
    ctx.moveTo(x - 9, y - 4);
    ctx.quadraticCurveTo(x - 8, y - 14, x, y - 15);
    ctx.quadraticCurveTo(x + 8, y - 14, x + 9, y - 4);
    ctx.lineTo(x + 12, y + 3);
    ctx.lineTo(x - 12, y + 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#8c704a";
    ctx.fillRect(x - 12, y + 3, 24, 3);
    ctx.fillStyle = "#e8d4a9";
    ctx.beginPath();
    ctx.arc(x, y - 2, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawExit() {
    const active = bells.length > 0 && bells.every((bell) => bell.collected);
    ctx.fillStyle = active ? "rgba(198, 169, 113, 0.17)" : "rgba(120, 126, 151, 0.12)";
    ctx.beginPath();
    ctx.ellipse(911, 469, 39, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = active ? "#b39464" : "#555766";
    ctx.beginPath();
    ctx.moveTo(887, 470);
    ctx.lineTo(887, 437);
    ctx.quadraticCurveTo(887, 411, 911, 411);
    ctx.quadraticCurveTo(935, 411, 935, 437);
    ctx.lineTo(935, 470);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = active ? "#373344" : "#292b38";
    ctx.beginPath();
    ctx.moveTo(893, 469);
    ctx.lineTo(893, 438);
    ctx.quadraticCurveTo(893, 418, 911, 418);
    ctx.quadraticCurveTo(929, 418, 929, 438);
    ctx.lineTo(929, 469);
    ctx.closePath();
    ctx.fill();
    if (active) {
      ctx.fillStyle = "rgba(221, 190, 133, 0.45)";
      ctx.beginPath();
      ctx.ellipse(911, 452, 9, 17, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPlayer() {
    const x = Math.round(player.x);
    const y = Math.round(player.y);
    ctx.fillStyle = "rgba(4, 5, 11, 0.35)";
    ctx.beginPath();
    ctx.ellipse(x + player.width / 2, y + player.height + 2, 16, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#252838";
    ctx.fillRect(x + 4, y + 17, 16, 19);
    ctx.fillStyle = "#b88755";
    ctx.fillRect(x + 6, y + 4, 13, 13);
    ctx.fillStyle = "#d9b786";
    ctx.fillRect(x + 8, y + 1, 10, 12);
    ctx.fillStyle = "#171925";
    ctx.fillRect(x + (player.facing > 0 ? 15 : 8), y + 7, 2, 2);
    ctx.fillStyle = "#858193";
    ctx.fillRect(x + 3, y + 36, 8, 6);
    ctx.fillRect(x + 14, y + 36, 8, 6);
    ctx.fillStyle = "#bc9a67";
    ctx.fillRect(x + 3, y + 35, 8, 2);
    ctx.fillRect(x + 14, y + 35, 8, 2);
    ctx.fillStyle = "#d3bc8d";
    ctx.fillRect(x + (player.facing > 0 ? 20 : 2), y + 20, 3, 9);
  }

  function drawHud() {
    ctx.fillStyle = "rgba(8, 10, 18, 0.48)";
    ctx.fillRect(18, 17, 181, 41);
    ctx.strokeStyle = "rgba(221, 210, 187, 0.2)";
    ctx.strokeRect(18.5, 17.5, 180, 40);
    ctx.fillStyle = "#c8b58c";
    ctx.font = "11px 'DM Mono', monospace";
    ctx.textAlign = "left";
    ctx.fillText("CARILLON BELLS", 30, 34);
    const count = bells.filter((bell) => bell.collected).length;
    ctx.fillStyle = "#f0e5ce";
    ctx.font = "15px 'DM Mono', monospace";
    ctx.fillText(`${String(count).padStart(2, "0")}  /  ${bells.length}`, 30, 50);

    if (messageTimer > 0) {
      ctx.textAlign = "center";
      ctx.font = "12px 'DM Mono', monospace";
      ctx.fillStyle = "rgba(10, 12, 20, 0.72)";
      ctx.fillRect(WIDTH / 2 - 190, HEIGHT - 51, 380, 30);
      ctx.fillStyle = "#e6d9bd";
      ctx.fillText(message, WIDTH / 2, HEIGHT - 31);
    }
  }

  function drawOverlay(title, subtitle, detail) {
    ctx.fillStyle = "rgba(9, 11, 20, 0.67)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.textAlign = "center";
    ctx.fillStyle = "#c5a873";
    ctx.font = "11px 'DM Mono', monospace";
    ctx.fillText("✦   A NOCTURNE IN OBSIDIAN   ✦", WIDTH / 2, 193);
    ctx.fillStyle = "#f2eee5";
    ctx.font = "700 39px 'Manrope', 'Segoe UI', sans-serif";
    ctx.fillText(title, WIDTH / 2, 246);
    ctx.fillStyle = "#c5c2c2";
    ctx.font = "14px 'Manrope', 'Segoe UI', sans-serif";
    ctx.fillText(subtitle, WIDTH / 2, 279);
    ctx.fillStyle = "#d5b477";
    ctx.font = "12px 'DM Mono', monospace";
    ctx.fillText(detail, WIDTH / 2, 333);
    ctx.fillStyle = "rgba(231, 220, 196, 0.56)";
    ctx.font = "10px 'DM Mono', monospace";
    ctx.fillText("A / D or ← / →  MOVE       W / ↑ / SPACE  JUMP       ESC  PAUSE", WIDTH / 2, 369);
  }

  function render() {
    drawBackground();
    drawPlatforms();
    drawExit();
    for (const bell of bells) drawBell(bell);
    drawPlayer();
    drawHud();

    if (state === "title") {
      drawOverlay("Obsidian Carillon", "A silent ruin. Five bells. One way home.", "PRESS  ENTER  OR  CLICK  TO BEGIN");
    } else if (state === "paused") {
      drawOverlay("A held breath", "The night waits where you left it.", "PRESS  ESC  OR  P  TO RESUME");
    } else if (state === "won") {
      drawOverlay("The night sings", "Every bell is ringing. The way home is open.", "PRESS  ENTER  OR  R  TO PLAY AGAIN");
    }
  }

  function frame(timestamp) {
    const dt = lastFrame === 0 ? 0 : Math.min((timestamp - lastFrame) / 1000, 0.033);
    lastFrame = timestamp;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }

  canvas.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    canvas.focus();
    requestJump();
  });
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", () => keys.clear());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state === "playing") state = "paused";
    lastFrame = 0;
  });

  resetGame();
  requestAnimationFrame(frame);
})();
