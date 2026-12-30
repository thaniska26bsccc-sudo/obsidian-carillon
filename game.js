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
  const particles = Array.from({ length: 92 }, (_, index) => ({
    x: (index * 173 + 37) % WIDTH,
    y: (index * 79 + 19) % HEIGHT,
    radius: index % 9 === 0 ? 2 : index % 3 === 0 ? 1.4 : 0.8,
    phase: index * 0.73,
    speed: 5 + (index % 7) * 3,
    drift: 4 + (index % 5) * 2,
    ember: index % 4 !== 0
  }));

  const farRidge = [
    [0, 333], [54, 272], [96, 312], [163, 205], [225, 294], [282, 255],
    [346, 329], [424, 213], [481, 286], [548, 236], [617, 168], [684, 291],
    [755, 228], [811, 301], [890, 202], [960, 282]
  ];
  const nearRidge = [
    [0, 392], [73, 337], [132, 376], [205, 303], [258, 351], [325, 289],
    [391, 372], [462, 321], [530, 374], [596, 276], [659, 347], [727, 306],
    [787, 377], [852, 321], [919, 278], [960, 316]
  ];
  const crystalFormations = [
    { x: 174, y: 471, height: 45, width: 23 },
    { x: 378, y: 466, height: 53, width: 25 },
    { x: 476, y: 470, height: 40, width: 22 },
    { x: 691, y: 468, height: 58, width: 28 },
    { x: 747, y: 369, height: 40, width: 20 },
    { x: 88, y: 392, height: 48, width: 25 },
    { x: 548, y: 374, height: 46, width: 22 },
    { x: 935, y: 315, height: 55, width: 28 }
  ];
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
    sky.addColorStop(0, "#11121e");
    sky.addColorStop(0.48, "#241b2a");
    sky.addColorStop(1, "#4a2427");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    drawLightPool(735, 245, 330, "rgba(255, 91, 39, 0.24)");
    drawLightPool(205, 388, 245, "rgba(244, 77, 36, 0.15)");
    drawLightPool(540, 340, 210, "rgba(104, 119, 191, 0.11)");
    drawMountainRidges();
    drawQuarrySeams();
    drawDistantCaldera();
    for (const crystal of crystalFormations) drawCrystalFormation(crystal);
    drawFloatingParticles();
    drawAtmosphericHaze();
  }

  function drawLightPool(x, y, radius, color) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, color);
    glow.addColorStop(1, "rgba(255, 76, 33, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function drawMountainRidges() {
    ctx.fillStyle = "#211b29";
    ctx.beginPath();
    ctx.moveTo(farRidge[0][0], farRidge[0][1]);
    for (let index = 1; index < farRidge.length; index += 1) {
      ctx.lineTo(farRidge[index][0], farRidge[index][1]);
    }
    ctx.lineTo(WIDTH, HEIGHT);
    ctx.lineTo(0, HEIGHT);
    ctx.fill();

    ctx.strokeStyle = "rgba(189, 111, 84, 0.17)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(farRidge[0][0], farRidge[0][1]);
    for (let index = 1; index < farRidge.length; index += 1) {
      ctx.lineTo(farRidge[index][0], farRidge[index][1]);
    }
    ctx.stroke();

    const ridgeShade = ctx.createLinearGradient(0, 280, 0, HEIGHT);
    ridgeShade.addColorStop(0, "#30212c");
    ridgeShade.addColorStop(1, "#181821");
    ctx.fillStyle = ridgeShade;
    ctx.beginPath();
    ctx.moveTo(nearRidge[0][0], nearRidge[0][1]);
    for (let index = 1; index < nearRidge.length; index += 1) {
      ctx.lineTo(nearRidge[index][0], nearRidge[index][1]);
    }
    ctx.lineTo(WIDTH, HEIGHT);
    ctx.lineTo(0, HEIGHT);
    ctx.fill();

    ctx.strokeStyle = "rgba(198, 139, 111, 0.22)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(nearRidge[0][0], nearRidge[0][1]);
    for (let index = 1; index < nearRidge.length; index += 1) {
      ctx.lineTo(nearRidge[index][0], nearRidge[index][1]);
    }
    ctx.stroke();
  }

  function drawQuarrySeams() {
    ctx.strokeStyle = "rgba(151, 123, 123, 0.16)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 423);
    ctx.lineTo(78, 414);
    ctx.lineTo(124, 425);
    ctx.moveTo(272, 414);
    ctx.lineTo(347, 402);
    ctx.moveTo(490, 414);
    ctx.lineTo(563, 423);
    ctx.moveTo(675, 414);
    ctx.lineTo(724, 407);
    ctx.moveTo(858, 405);
    ctx.lineTo(960, 417);
    ctx.moveTo(0, 448);
    ctx.lineTo(92, 439);
    ctx.moveTo(328, 446);
    ctx.lineTo(418, 432);
    ctx.moveTo(567, 450);
    ctx.lineTo(644, 439);
    ctx.stroke();

    ctx.strokeStyle = "rgba(8, 10, 17, 0.35)";
    ctx.beginPath();
    ctx.moveTo(34, 391);
    ctx.lineTo(47, 405);
    ctx.lineTo(42, 419);
    ctx.moveTo(305, 370);
    ctx.lineTo(293, 389);
    ctx.lineTo(302, 405);
    ctx.moveTo(818, 378);
    ctx.lineTo(832, 394);
    ctx.lineTo(827, 411);
    ctx.stroke();
  }

  function drawDistantCaldera() {
    const pulse = 0.82 + Math.sin(elapsed * 1.2) * 0.08;
    ctx.save();
    ctx.globalAlpha = pulse;
    const halo = ctx.createRadialGradient(735, 228, 22, 735, 228, 82);
    halo.addColorStop(0, "rgba(255, 126, 55, 0.43)");
    halo.addColorStop(0.55, "rgba(238, 72, 39, 0.13)");
    halo.addColorStop(1, "rgba(238, 72, 39, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(640, 133, 190, 190);
    ctx.fillStyle = "#17151e";
    ctx.beginPath();
    ctx.arc(735, 226, 31, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 145, 73, 0.72)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(735, 226, 35, 0, Math.PI * 2);
    ctx.stroke();
    drawLavaCrack([[737, 197], [731, 211], [739, 220], [730, 234], [736, 253]], 2, 0.9);
    ctx.restore();
  }

  function drawCrystalFormation(crystal) {
    const x = crystal.x;
    const y = crystal.y;
    const height = crystal.height;
    const width = crystal.width;
    const glass = ctx.createLinearGradient(x - width, y - height, x + width, y);
    glass.addColorStop(0, "rgba(80, 115, 153, 0.7)");
    glass.addColorStop(0.48, "rgba(45, 70, 105, 0.9)");
    glass.addColorStop(1, "rgba(24, 31, 53, 0.96)");

    ctx.save();
    ctx.shadowColor = "rgba(96, 162, 208, 0.55)";
    ctx.shadowBlur = 13;
    ctx.fillStyle = glass;
    ctx.strokeStyle = "rgba(147, 195, 220, 0.65)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - width, y);
    ctx.lineTo(x - width * 0.38, y - height * 0.66);
    ctx.lineTo(x - width * 0.12, y - height);
    ctx.lineTo(x + width * 0.18, y - height * 0.53);
    ctx.lineTo(x + width * 0.68, y - height * 0.74);
    ctx.lineTo(x + width, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(197, 230, 243, 0.28)";
    ctx.beginPath();
    ctx.moveTo(x - width * 0.12, y - height);
    ctx.lineTo(x + width * 0.18, y - height * 0.53);
    ctx.lineTo(x - width * 0.1, y - height * 0.17);
    ctx.lineTo(x - width * 0.24, y - height * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawLavaCrack(points, width, opacity) {
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let index = 1; index < points.length; index += 1) {
      ctx.lineTo(points[index][0], points[index][1]);
    }
    ctx.strokeStyle = "#f24725";
    ctx.lineWidth = width;
    ctx.shadowColor = "#ff4c24";
    ctx.shadowBlur = 13;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#ffb35a";
    ctx.lineWidth = Math.max(1, width * 0.24);
    ctx.stroke();
    ctx.restore();
  }

  function drawFloatingParticles() {
    for (const particle of particles) {
      const drift = Math.sin(elapsed * 0.7 + particle.phase) * particle.drift;
      const x = particle.x + drift;
      const y = (particle.y - elapsed * particle.speed + HEIGHT) % HEIGHT;
      const flicker = 0.34 + (Math.sin(elapsed * 2 + particle.phase) + 1) * 0.28;
      ctx.globalAlpha = flicker;
      ctx.fillStyle = particle.ember ? "#ff9a54" : "#b7d4e4";
      if (particle.ember && particle.radius > 1.5) {
        ctx.shadowColor = "#ff6836";
        ctx.shadowBlur = 7;
      }
      ctx.fillRect(x, y, particle.radius, particle.radius * 1.7);
      ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1;
  }

  function drawAtmosphericHaze() {
    const flicker = 0.07 + (Math.sin(elapsed * 3.1) + 1) * 0.025;
    const haze = ctx.createLinearGradient(0, 300, 0, HEIGHT);
    haze.addColorStop(0, "rgba(255, 105, 49, 0)");
    haze.addColorStop(1, `rgba(255, 91, 42, ${flicker})`);
    ctx.fillStyle = haze;
    ctx.fillRect(0, 280, WIDTH, HEIGHT - 280);

    const vignette = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 160, WIDTH / 2, HEIGHT / 2, 620);
    vignette.addColorStop(0, "rgba(5, 6, 12, 0)");
    vignette.addColorStop(1, "rgba(5, 6, 12, 0.43)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  function drawPlatforms() {
    for (const platform of platforms) {
      const rock = ctx.createLinearGradient(0, platform.y, 0, HEIGHT);
      rock.addColorStop(0, "#282631");
      rock.addColorStop(1, "#15161f");
      ctx.fillStyle = rock;
      ctx.fillRect(platform.x, platform.y, platform.width, HEIGHT - platform.y);
      ctx.fillStyle = "#55404a";
      ctx.fillRect(platform.x, platform.y, platform.width, 3);
      ctx.fillStyle = "#b36b4e";
      ctx.fillRect(platform.x, platform.y, platform.width, 1);
      ctx.fillStyle = "rgba(228, 161, 121, 0.16)";
      ctx.fillRect(platform.x + 5, platform.y + 8, Math.max(0, platform.width - 10), 1);

      ctx.save();
      ctx.beginPath();
      ctx.rect(platform.x + 2, platform.y + 4, platform.width - 4, HEIGHT - platform.y - 4);
      ctx.clip();
      for (let x = platform.x + 16; x < platform.x + platform.width - 10; x += 38) {
        ctx.fillStyle = "rgba(4, 6, 13, 0.43)";
        ctx.fillRect(x, platform.y + 15, 1, 12);
        ctx.fillStyle = "rgba(172, 143, 133, 0.15)";
        ctx.fillRect(x + 1, platform.y + 26, 15, 1);
      }
      const crackX = platform.x + platform.width * 0.31;
      const crackLength = Math.min(42, HEIGHT - platform.y - 12);
      drawLavaCrack([
        [crackX, platform.y + 5],
        [crackX - 5, platform.y + 13],
        [crackX + 2, platform.y + 20],
        [crackX - 4, platform.y + Math.min(crackLength, 31)],
        [crackX + 1, platform.y + crackLength]
      ], 3, 0.72);
      if (platform.width > 145) {
        const secondX = platform.x + platform.width * 0.76;
        drawLavaCrack([
          [secondX, platform.y + 8],
          [secondX + 4, platform.y + 16],
          [secondX - 3, platform.y + 23],
          [secondX + 2, platform.y + Math.min(crackLength, 36)]
        ], 2, 0.5);
      }
      ctx.restore();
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
