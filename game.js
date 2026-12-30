(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;
  const spotlightCanvas = document.createElement("canvas");
  spotlightCanvas.width = WIDTH;
  spotlightCanvas.height = HEIGHT;
  const spotlightCtx = spotlightCanvas.getContext("2d");
  const GRAVITY = 1550;
  const MOVE_SPEED = 285;
  const MOVE_ACCELERATION = 2200;
  const MOVE_DECELERATION = 2600;
  const JUMP_SPEED = 610;
  const JUMP_BUFFER_DURATION = 0.14;
  const COYOTE_DURATION = 0.1;
  const fragileWarningDuration = 1.1;
  const bellStrikePoints = 100;
  const chordPoints = 500;
  const stageCompletePoints = 1000;

  const levelLayouts = {
    1: {
      platforms: [
        { x: 0, y: 472, width: WIDTH, type: "solid", material: "obsidian" },
        { x: 145, y: 420, width: 170, type: "landing", material: "obsidian-glass", dropThrough: true },
        { x: 380, y: 400, width: 170, type: "walkway", material: "volcanic-glass", dropThrough: true },
        { x: 615, y: 420, width: 170, type: "elevated", material: "volcanic-glass", dropThrough: true }
      ],
      lavaPools: [],
      bells: [
        { x: 225, y: 405, note: "C5", frequency: 523.25, color: "#ffbc70", rgb: [255, 188, 112] },
        { x: 465, y: 385, note: "D5", frequency: 587.33, color: "#78dfe0", rgb: [120, 223, 224] },
        { x: 685, y: 405, note: "E5", frequency: 659.25, color: "#c49bff", rgb: [196, 155, 255] }
      ],
      gates: [
        { x: 820, y: 0, width: 14, height: 472, sequence: ["C5", "D5", "E5"], color: "#85dfe2" }
      ]
    },
    2: {
      platforms: [
        { x: 0, y: 472, width: 255, type: "solid", material: "obsidian" },
        { x: 350, y: 472, width: 260, type: "solid", material: "obsidian" },
        { x: 350, y: 420, width: 80, type: "walkway", material: "volcanic-glass" },
        { x: 80, y: 365, width: 120, type: "elevated", material: "volcanic-glass", dropThrough: true },
        { x: 220, y: 300, width: 140, type: "walkway", material: "volcanic-glass", dropThrough: true },
        { x: 380, y: 320, width: 130, type: "fragile", material: "deep-glass", dropThrough: true, fragile: true },
        { x: 530, y: 290, width: 90, type: "fragile", material: "deep-glass", dropThrough: true, fragile: true },
        { x: 635, y: 345, width: 110, type: "fragile", material: "deep-glass", dropThrough: true, fragile: true },
        { x: 635, y: 405, width: 110, type: "walkway", material: "volcanic-glass", dropThrough: true },
        { x: 745, y: 430, width: 105, type: "walkway", material: "volcanic-glass" },
        { x: 790, y: 405, width: 45, type: "elevated", material: "volcanic-glass", dropThrough: true },
        { x: 850, y: 430, width: 110, type: "landing", material: "obsidian-glass", dropThrough: true }
      ],
      lavaPools: [
        { x: 255, y: 472, width: 95, height: HEIGHT - 472 },
        { x: 610, y: 472, width: 350, height: HEIGHT - 472 }
      ],
      bells: [
        { x: 125, y: 305, note: "C5", frequency: 523.25, color: "#ffbc70", rgb: [255, 188, 112] },
        { x: 280, y: 265, note: "D5", frequency: 587.33, color: "#78dfe0", rgb: [120, 223, 224] },
        { x: 445, y: 285, note: "E5", frequency: 659.25, color: "#c49bff", rgb: [196, 155, 255] },
        { x: 680, y: 390, note: "F5", frequency: 698.46, color: "#ff8eaa", rgb: [255, 142, 170] },
        { x: 770, y: 415, note: "G5", frequency: 783.99, color: "#85e0a6", rgb: [133, 224, 166] },
        { x: 815, y: 390, note: "A5", frequency: 880, color: "#f5d875", rgb: [245, 216, 117] }
      ],
      gates: [
        { x: 620, y: 0, width: 14, height: 472, sequence: ["C5", "D5", "E5"], color: "#85dfe2" },
        { x: 835, y: 0, width: 14, height: 472, sequence: ["F5", "G5", "A5"], color: "#f0a2ce" }
      ]
    }
  };

  const platformStyles = {
    solid: {
      face: ["#302832", "#171820"],
      edge: "#c27a55",
      trim: "rgba(247, 158, 96, 0.2)"
    },
    elevated: {
      face: ["#26333e", "#171c28"],
      edge: "#a9d8e4",
      trim: "rgba(147, 215, 232, 0.32)"
    },
    walkway: {
      face: ["#29323c", "#171b25"],
      edge: "#83c6d1",
      trim: "rgba(129, 210, 221, 0.28)"
    },
    landing: {
      face: ["#34313a", "#191a23"],
      edge: "#e1b273",
      trim: "rgba(239, 191, 122, 0.3)"
    },
    fragile: {
      face: ["#394050", "#171c2a"],
      edge: "#b9a2ff",
      trim: "rgba(181, 165, 255, 0.34)"
    }
  };

  const chordWindow = 10;
  const levelTwoMinStrikeGap = 0.35;
  const levelTwoMaxStrikeGap = 1.4;
  const gateOpeningDuration = 0.85;
  const tutorialPages = [
    {
      title: "Walk the quarry",
      lines: [
        "Hold A / D, arrow keys, or drag left/right to walk.",
        "The obsidian floor is a safe route beneath every ledge."
      ]
    },
    {
      title: "Jump between ledges",
      lines: [
        "Press W, Up, or Space to jump onto the low glass ledges.",
        "Click/tap to jump; S / Down drops through a ledge."
      ]
    },
    {
      title: "Strike the bells",
      lines: [
        "Level 1 bells ring on touch; Level 2 bells are collected on touch.",
        "In Level 2, press E or click a nearby bell to strike it."
      ]
    },
    {
      title: "Listen for each pitch",
      lines: [
        "Amber C5, cyan D5, and violet E5 each have a distinct pitch.",
        "Listen for the notes, or follow their labels if sound is off."
      ]
    },
    {
      title: "Play the harmonic chord",
      lines: [
        "Follow the chord shown in the HUD and play its notes in order.",
        "Level 1 has ten seconds; Level 2 beats must be 0.35-1.40s apart."
      ]
    },
    {
      title: "Unlock the acoustic gate",
      lines: [
        "The gate displays the chord and tracks your note progress.",
        "Complete the sequence, wait for it to open, then reach the doorway."
      ]
    }
  ];
  const tutorialBackButton = { x: 236, y: 402, width: 150, height: 42 };
  const tutorialNextButton = { x: 574, y: 402, width: 190, height: 42 };
  const endScreenButton = { x: 330, y: 402, width: 300, height: 48 };
  const endScreenMenuButton = { x: 330, y: 462, width: 300, height: 40 };
  const mainMenuPlayButton = { x: 330, y: 384, width: 300, height: 40 };
  const mainMenuInstructionsButton = { x: 330, y: 434, width: 300, height: 40 };
  const mainMenuExitButton = { x: 330, y: 484, width: 300, height: 40 };
  const pauseResumeButton = { x: 228, y: 402, width: 156, height: 44 };
  const pauseRestartButton = { x: 402, y: 402, width: 156, height: 44 };
  const pauseMenuButton = { x: 576, y: 402, width: 156, height: 44 };
  const exitReturnButton = { x: 330, y: 402, width: 300, height: 44 };

  const player = {
    x: 62,
    y: 426,
    width: 30,
    height: 46,
    vx: 0,
    vy: 0,
    grounded: true,
    facing: 1,
    animation: "idle",
    animationTime: 0,
    jumpBufferTimer: 0,
    coyoteTimer: 0,
    dropThroughTimer: 0,
    groundedPlatform: null
  };

  const keys = new Set();
  const pointerControl = {
  active: false,
  pointerId: null,
  startX: 0,
  startY: 0,
  targetX: null,
  moved: false
  };
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  let audioContext = null;
  const particles = Array.from({ length: 56 }, (_, index) => ({
    x: (index * 173 + 37) % WIDTH,
    y: (index * 79 + 19) % HEIGHT,
    radius: index % 9 === 0 ? 2 : index % 3 === 0 ? 1.4 : 0.8,
    phase: index * 0.73,
    speed: 2 + (index % 5) * 1.5,
    drift: 2 + (index % 4),
    ember: index % 5 === 0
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
    { x: 88, y: 392, height: 48, width: 25 },
    { x: 548, y: 374, height: 46, width: 22 },
    { x: 935, y: 315, height: 55, width: 28 }
  ];
  let currentLevel = 1;
  let platforms = [];
  let lavaPools = [];
  let bellSpots = [];
  let acousticGates = [];
  let obstacles = [];
  let solidColliders = [];
  let bells = [];
  let strikeHistory = [];
  let state = "title";
  let tutorialStep = 0;
  let score = 0;
  let retryCount = 0;
  let currentPitch = "--";
  let jumpRequested = false;
  let dropRequested = false;
  let elapsed = 0;
  let lastFrame = 0;
  let messageTimer = 0;
  let message = "";
  let strikeFeedback = null;

  function configureLevel() {
    const layout = levelLayouts[currentLevel];
    platforms = layout.platforms.map((platform) => ({
      ...platform,
      state: "intact",
      crackTimer: 0
    }));
    lavaPools = layout.lavaPools;
    bellSpots = layout.bells;
    acousticGates = layout.gates.map((gate) => ({
      ...gate,
      sequence: [...gate.sequence],
      openingAt: null,
      opened: false,
      progress: 0,
      sequenceStartedAt: null
    }));
    obstacles = [];
    solidColliders = [
      ...platforms
        .filter((platform) => platform.type === "solid")
        .map((platform) => ({ x: platform.x, y: platform.y, width: platform.width, height: HEIGHT - platform.y })),
      ...obstacles,
      ...acousticGates
    ];
  }

  function resetGame() {
    configureLevel();
    clearInputState();
    elapsed = 0;
    score = 0;
    retryCount = 0;
    currentPitch = "--";
    player.x = 62;
    player.y = 426;
    player.vx = 0;
    player.vy = 0;
    player.grounded = true;
    player.facing = 1;
    player.animation = "idle";
    player.animationTime = 0;
    player.jumpBufferTimer = 0;
    player.coyoteTimer = 0;
    player.dropThroughTimer = 0;
    player.groundedPlatform = platforms[0];
    restoreFragilePlatforms();
    bells = bellSpots.map((bell) => ({
      ...bell,
      collected: false,
      state: "dormant",
      proximity: 0,
      activatedAt: 0,
      lastStrikeAt: -Infinity,
      feedbackKind: null,
      feedbackAt: -Infinity,
      scoredForChord: false
    }));
    strikeHistory = [];
    strikeFeedback = null;
    for (const gate of acousticGates) {
      gate.openingAt = null;
      gate.opened = false;
      gate.progress = 0;
      gate.sequenceStartedAt = null;
    }
    message = "";
    messageTimer = 0;
  }

  function restoreFragilePlatforms() {
    for (const platform of platforms) {
      if (!platform.fragile) continue;
      platform.state = "intact";
      platform.crackTimer = 0;
    }
  }

  function clearInputState() {
    keys.clear();
    pointerControl.active = false;
    pointerControl.pointerId = null;
    pointerControl.targetX = null;
    pointerControl.moved = false;
    jumpRequested = false;
    dropRequested = false;
    player.vx = 0;
  }

  function startGame(isRetry) {
    return startLevel(currentLevel, isRetry);
  }

  function startLevel(level, isRetry) {
    const retries = retryCount + Number(Boolean(isRetry));
    const previousScore = score;
    const previousLevel = currentLevel;
    currentLevel = level;
    initializeAudio();
    resetGame();
    if (level !== previousLevel) score = previousScore;
    retryCount = retries;
    state = "playing";
    message = currentLevel === 1
      ? "Follow the ledges and ring C5, D5, then E5."
      : "UPPER CDE · DROP WITH S · LOWER FGA";
    messageTimer = 5;
  }

  function continueAfterWin() {
    startLevel(currentLevel === 1 ? 2 : 1, false);
  }

  function startNewGame() {
    currentLevel = 1;
    startLevel(1, false);
  }

  function returnToMainMenu() {
    currentLevel = 1;
    resetGame();
    state = "title";
  }

  function exitGame() {
    clearInputState();
    state = "exiting";
    window.close();
  }

  function startTutorial() {
    currentLevel = 1;
    resetGame();
    tutorialStep = 0;
    state = "tutorial";
  }

  function advanceTutorial() {
    if (tutorialStep === tutorialPages.length - 1) {
      startGame();
      return;
    }
    tutorialStep += 1;
  }

  function initializeAudio() {
    if (!AudioContextConstructor) return;
    if (!audioContext) audioContext = new AudioContextConstructor();
    if (audioContext.state === "suspended") {
      audioContext.resume().catch((error) => {
        console.warn("The carillon audio context could not be resumed.", error);
      });
    }
  }

  function playBellTone(bell) {
    if (!audioContext || audioContext.state !== "running") return;
    const oscillator = audioContext.createOscillator();
    const volume = audioContext.createGain();
    const startTime = audioContext.currentTime;
    const endTime = startTime + 1.05;

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(bell.frequency, startTime);
    volume.gain.setValueAtTime(0.0001, startTime);
    volume.gain.exponentialRampToValueAtTime(0.16, startTime + 0.035);
    volume.gain.exponentialRampToValueAtTime(0.0001, endTime);
    oscillator.connect(volume);
    volume.connect(audioContext.destination);
    oscillator.start(startTime);
    oscillator.stop(endTime);
  }

  function playStrikeCue(isSuccess) {
    if (!audioContext || audioContext.state !== "running") return;
    const now = audioContext.currentTime;
    const frequencies = isSuccess ? [1046.5] : [164.81, 155.56];
    for (let index = 0; index < frequencies.length; index += 1) {
      const oscillator = audioContext.createOscillator();
      const volume = audioContext.createGain();
      const startTime = now + index * 0.035;
      const endTime = startTime + (isSuccess ? 0.16 : 0.26);
      oscillator.type = isSuccess ? "sine" : "triangle";
      oscillator.frequency.setValueAtTime(frequencies[index], startTime);
      volume.gain.setValueAtTime(0.0001, startTime);
      volume.gain.exponentialRampToValueAtTime(isSuccess ? 0.035 : 0.055, startTime + 0.015);
      volume.gain.exponentialRampToValueAtTime(0.0001, endTime);
      oscillator.connect(volume);
      volume.connect(audioContext.destination);
      oscillator.start(startTime);
      oscillator.stop(endTime);
    }
  }

  function playChordSuccessCue(gate) {
    if (!audioContext || audioContext.state !== "running") return;
    const now = audioContext.currentTime;
    gate.sequence.forEach((note, index) => {
      const bell = bells.find((item) => item.note === note);
      if (!bell) return;
      const oscillator = audioContext.createOscillator();
      const volume = audioContext.createGain();
      const startTime = now + index * 0.07;
      const endTime = startTime + 0.32;
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(bell.frequency, startTime);
      volume.gain.setValueAtTime(0.0001, startTime);
      volume.gain.exponentialRampToValueAtTime(0.045, startTime + 0.02);
      volume.gain.exponentialRampToValueAtTime(0.0001, endTime);
      oscillator.connect(volume);
      volume.connect(audioContext.destination);
      oscillator.start(startTime);
      oscillator.stop(endTime);
    });
  }

  function respawnPlayer(reason) {
    retryCount += 1;
    clearInputState();
    player.x = 62;
    player.y = 426;
    player.vx = 0;
    player.vy = 0;
    player.grounded = true;
    player.facing = 1;
    player.animation = "idle";
    player.animationTime = 0;
    player.jumpBufferTimer = 0;
    player.coyoteTimer = 0;
    player.dropThroughTimer = 0;
    player.groundedPlatform = platforms[0];
    restoreFragilePlatforms();
    message = reason;
    messageTimer = 2.2;
  }

  function requestJump() {
    if (state === "title") {
      startTutorial();
      return;
    }
    if (state === "won") {
      continueAfterWin();
      return;
    }
    if (state === "lost") {
      startGame(true);
      return;
    }
    if (state === "playing") jumpRequested = true;
  }

  function onKeyDown(event) {
    const key = event.key.toLowerCase();
    if (["arrowleft", "arrowright", "arrowup", "arrowdown", " ", "w", "a", "s", "d"].includes(key)) {
      event.preventDefault();
    }

    if (key === "r" && !event.repeat && state !== "title" && state !== "tutorial") {
      startGame(state === "playing" || state === "paused" || state === "lost");
      return;
    }
    if (state === "tutorial") {
      if (key === "escape") {
        startLevel(1, false);
        return;
      }
      if (key === "arrowleft") {
        tutorialStep = Math.max(0, tutorialStep - 1);
        return;
      }
      if (["arrowright", "enter", " "].includes(key)) {
        advanceTutorial();
        return;
      }
      return;
    }
    if (state === "exiting") {
      if (key === "escape" || key === "enter" || key === " ") returnToMainMenu();
      return;
    }
    if (key === "m" && !event.repeat && state !== "title") {
      returnToMainMenu();
      return;
    }
    if (state === "won") {
      if (key === "enter" || key === " ") continueAfterWin();
      return;
    }
    if (state === "lost") {
      if (key === "enter" || key === " ") startGame(true);
      return;
    }
    if ((key === "escape" || key === "p") && !event.repeat) {
      if (state === "playing") {
        clearInputState();
        state = "paused";
      } else if (state === "paused") state = "playing";
      return;
    }
    if (state === "paused" && (key === "enter" || key === " ")) {
      state = "playing";
      return;
    }
    if (state === "title") {
      if (key === "t" && !event.repeat) startTutorial();
      else if (key === "enter" || key === " ") startNewGame();
      return;
    }
    if (state === "playing" && key === "e" && !event.repeat) {
      ringNearestBell();
      return;
    }

    if (state === "playing" && ["arrowleft", "arrowright", "a", "d"].includes(key)) {
      keys.add(key);
    }
    if (["arrowdown", "s"].includes(key) && !event.repeat && state === "playing" &&
      player.grounded && player.groundedPlatform && player.groundedPlatform.dropThrough) {
      dropRequested = true;
    }
    if (["arrowup", "w", " "].includes(key) && !event.repeat) requestJump();
  }

  function onKeyUp(event) {
    keys.delete(event.key.toLowerCase());
  }

  function update(dt) {
    if (state === "paused" || state === "exiting") return;
    elapsed += dt;
    if (messageTimer > 0) messageTimer -= dt;
    if (state === "playing") {
      const timingWindowMissed = currentLevel === 2 && expireLevelTwoTimingWindow();
      if (!timingWindowMissed && chordAttemptExpired()) {
        state = "lost";
        message = "The chord faded before the gate opened.";
        messageTimer = 0;
      } else if (!timingWindowMissed && state === "playing") {
        refreshGateProgress();
      }
    }
    if (state !== "playing") return;
    updateFragilePlatforms(dt);
    player.dropThroughTimer = Math.max(0, player.dropThroughTimer - dt);

    const keyboardDirection =
      Number(keys.has("arrowright") || keys.has("d")) -
      Number(keys.has("arrowleft") || keys.has("a"));
    const pointerDelta = pointerControl.targetX === null
      ? 0
      : pointerControl.targetX - (player.x + player.width / 2);
    const pointerDirection = pointerControl.active && pointerControl.moved &&
      Math.abs(pointerDelta) > 12
      ? Math.sign(pointerDelta)
      : 0;
    const direction = keyboardDirection || pointerDirection;
    const targetVelocity = direction * MOVE_SPEED;
    const velocityDelta = targetVelocity - player.vx;
    const velocityRate = direction === 0 ? MOVE_DECELERATION : MOVE_ACCELERATION;
    player.vx += Math.sign(velocityDelta) *
      Math.min(Math.abs(velocityDelta), velocityRate * dt);
    if (direction !== 0) player.facing = direction;

    if (jumpRequested) player.jumpBufferTimer = JUMP_BUFFER_DURATION;
    else player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
    if (player.grounded) player.coyoteTimer = COYOTE_DURATION;
    else player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);

    if (player.jumpBufferTimer > 0 && (player.grounded || player.coyoteTimer > 0)) {
      player.vy = -JUMP_SPEED;
      player.grounded = false;
      player.groundedPlatform = null;
      player.jumpBufferTimer = 0;
      player.coyoteTimer = 0;
    }
    jumpRequested = false;
    if (dropRequested && player.grounded) {
      player.vy = Math.max(player.vy, 100);
      player.grounded = false;
      player.dropThroughTimer = 0.18;
      player.groundedPlatform = null;
    }
    dropRequested = false;

    const previousX = player.x;
    const previousY = player.y;
    const previousBottom = player.y + player.height;
    player.x += player.vx * dt;
    player.x = Math.max(0, Math.min(WIDTH - player.width, player.x));
    for (const collider of solidColliders) {
      if (collider.sequence && collider.opened) continue;
      resolveHorizontalCollision(collider, previousX, previousY);
    }
    player.vy += GRAVITY * dt;
    player.y += player.vy * dt;
    player.grounded = false;
    player.groundedPlatform = null;

    if (player.vy >= 0) {
      const currentBottom = player.y + player.height;
      let landingPlatform = null;
      for (const platform of platforms) {
        if (platform.state === "gone") continue;
        if (platform.dropThrough && player.dropThroughTimer > 0) continue;
        const overlapsPlatform = player.x + player.width > platform.x &&
          player.x < platform.x + platform.width;
        if (overlapsPlatform && previousBottom <= platform.y && currentBottom >= platform.y &&
          (!landingPlatform || platform.y < landingPlatform.y)) {
          landingPlatform = platform;
        }
      }
      for (const obstacle of obstacles) {
        const overlapsObstacle = player.x + player.width > obstacle.x &&
          player.x < obstacle.x + obstacle.width;
        if (overlapsObstacle && previousBottom <= obstacle.y && currentBottom >= obstacle.y &&
          (!landingPlatform || obstacle.y < landingPlatform.y)) {
          landingPlatform = obstacle;
        }
      }
      if (landingPlatform) {
        player.y = landingPlatform.y - player.height;
        player.vy = 0;
        player.grounded = true;
        player.groundedPlatform = landingPlatform;
        if (landingPlatform.fragile && landingPlatform.state === "intact") {
          landingPlatform.state = "cracking";
          landingPlatform.crackTimer = fragileWarningDuration;
        }
      }
    } else {
      for (const collider of solidColliders) {
        if (collider.sequence && collider.opened) continue;
        const colliderBottom = collider.y + collider.height;
        const overlapsCollider = player.x + player.width > collider.x &&
          player.x < collider.x + collider.width;
        if (overlapsCollider && previousY >= colliderBottom && player.y < colliderBottom) {
          player.y = colliderBottom;
          player.vy = 0;
          break;
        }
      }
    }

    const hitLava = lavaPools.some((pool) =>
      overlaps(player.x, player.y, player.width, player.height, pool.x, pool.y, pool.width, pool.height)
    );
    if (hitLava) respawnPlayer("Lava flares beneath you; you return to solid ground.");
    else if (player.y > HEIGHT - player.height) respawnPlayer("The dark returns you to the beginning.");

    player.y = Math.max(0, player.y);
    const nextAnimation = !player.grounded
      ? player.vy < 0 ? "jump" : "fall"
      : player.vx !== 0 ? "walk" : "idle";
    if (nextAnimation === player.animation) player.animationTime += dt;
    else {
      player.animation = nextAnimation;
      player.animationTime = 0;
    }

    for (const bell of bells) {
      const bob = Math.sin(elapsed * 2.7 + bell.x) * 3;
      const playerCenterX = player.x + player.width / 2;
      const playerCenterY = player.y + player.height / 2;
      const distance = Math.hypot(playerCenterX - bell.x, playerCenterY - (bell.y + bob));
      bell.proximity = Math.max(0, 1 - distance / 106);
      if (!bell.collected) bell.state = bell.proximity > 0 ? "approaching" : "dormant";

      if (!bell.collected && overlaps(
        player.x,
        player.y,
        player.width,
        player.height,
        bell.x - 11,
        bell.y + bob - 15,
        22,
        22
      )) {
        bell.collected = true;
        if (currentLevel === 1) strikeBell(bell);
        else {
          bell.state = "collected";
          message = `${bell.note} collected. Press E to strike it on beat.`;
          messageTimer = 1.5;
        }
      }
    }

    const allBellsCollected = bells.every((bell) => bell.collected);
    const atExit = overlaps(player.x, player.y, player.width, player.height, 887, 411, 48, 59);
    const allGatesOpen = acousticGates.every((gate) => gate.opened);
    if (atExit && allBellsCollected && allGatesOpen) {
      score += stageCompletePoints;
      state = "won";
      message = `Level complete. +${stageCompletePoints} points.`;
      messageTimer = 3;
    }
    else if (atExit && messageTimer <= 0) {
      message = !allBellsCollected
        ? "The carillon needs every bell."
        : "The doorway still answers to a missing chord.";
      messageTimer = 1.5;
    }
  }

  function refreshGateProgress() {
    strikeHistory = strikeHistory.filter((strike) => elapsed - strike.time <= chordWindow);
    for (const gate of acousticGates) {
      if (gate.openingAt !== null) {
        if (elapsed - gate.openingAt >= gateOpeningDuration) gate.opened = true;
        continue;
      }
      let progress = 0;
      const maxLength = Math.min(gate.sequence.length, strikeHistory.length);
      for (let length = 1; length <= maxLength; length += 1) {
        const historyStart = strikeHistory.length - length;
        const matchesPrefix = gate.sequence.slice(0, length).every((note, index) =>
          strikeHistory[historyStart + index].note === note
        );
        if (matchesPrefix) progress = length;
      }
      if (progress === 0) gate.sequenceStartedAt = null;
      else if (gate.progress === 0 || gate.sequenceStartedAt === null) {
        gate.sequenceStartedAt = elapsed;
      }
      gate.progress = progress;
      if (progress === gate.sequence.length && gate.openingAt === null && !gate.opened) {
        gate.openingAt = elapsed;
      }
    }
  }

  function chordAttemptExpired() {
    return acousticGates.some((gate) =>
      !gate.opened && gate.openingAt === null && gate.sequenceStartedAt !== null &&
      elapsed - gate.sequenceStartedAt > chordWindow
    );
  }

  function nextLockedGate() {
    return acousticGates.find((gate) => !gate.opened && gate.openingAt === null) || null;
  }

  function levelTwoStrikeFailure(note) {
    const gate = nextLockedGate();
    if (!gate) return null;
    const expectedNote = gate.sequence[gate.progress] || gate.sequence[0];
    if (note !== expectedNote) return `WRONG NOTE · NEED ${expectedNote}`;
    if (gate.progress === 0) return null;

    const previousStrike = strikeHistory[strikeHistory.length - 1];
    if (!previousStrike) return `BEAT MISSED · REPLAY ${gate.sequence[0]}`;
    const gap = elapsed - previousStrike.time;
    if (gap < levelTwoMinStrikeGap) return `TOO SOON · REPLAY ${gate.sequence[0]}`;
    if (gap > levelTwoMaxStrikeGap) return `BEAT MISSED · REPLAY ${gate.sequence[0]}`;
    return null;
  }

  function resetChordAttempt() {
    strikeHistory = [];
    for (const gate of acousticGates) {
      if (gate.opened || gate.openingAt !== null) continue;
      gate.progress = 0;
      gate.sequenceStartedAt = null;
    }
  }

  function showStrikeFeedback(kind, text, bell) {
    strikeFeedback = { kind, text, at: elapsed };
    if (bell) {
      bell.feedbackKind = kind;
      bell.feedbackAt = elapsed;
    }
    if (kind === "miss") {
      message = text;
      messageTimer = 1.8;
      playStrikeCue(false);
    } else {
      playStrikeCue(true);
    }
  }

  function expireLevelTwoTimingWindow() {
    if (currentLevel !== 2) return false;
    const gate = nextLockedGate();
    if (!gate || gate.progress === 0) return false;
    const lastStrike = strikeHistory[strikeHistory.length - 1];
    if (!lastStrike || elapsed - lastStrike.time <= levelTwoMaxStrikeGap) return false;

    const bell = bells.find((item) => item.note === lastStrike.note);
    resetChordAttempt();
    showStrikeFeedback("miss", `BEAT MISSED · REPLAY ${gate.sequence[0]}`, bell);
    return true;
  }

  function ringNearestBell() {
    const playerCenterX = player.x + player.width / 2;
    const playerCenterY = player.y + player.height / 2;
    let nearestBell = null;
    let nearestDistance = Infinity;
    for (const bell of bells) {
      if (!bell.collected || (currentLevel !== 2 && elapsed - bell.lastStrikeAt < 0.3)) continue;
      const bob = Math.sin(elapsed * 2.7 + bell.x) * 3;
      const distance = Math.hypot(playerCenterX - bell.x, playerCenterY - (bell.y + bob));
      if (distance < nearestDistance) {
        nearestBell = bell;
        nearestDistance = distance;
      }
    }
    if (!nearestBell || nearestDistance > 58) return;
    if (elapsed - nearestBell.lastStrikeAt < 0.3) {
      if (currentLevel === 2 && (!strikeFeedback || elapsed - strikeFeedback.at > 0.25)) {
        const failure = levelTwoStrikeFailure(nearestBell.note) || "TOO SOON · WAIT FOR THE BEAT";
        resetChordAttempt();
        showStrikeFeedback("miss", failure, nearestBell);
      }
      return;
    }
    strikeBell(nearestBell);
  }

  function strikeBell(bell) {
    if (elapsed - bell.lastStrikeAt < 0.3) return;
    const failure = currentLevel === 2 ? levelTwoStrikeFailure(bell.note) : null;
    bell.state = "activated";
    bell.activatedAt = elapsed;
    bell.lastStrikeAt = elapsed;
    currentPitch = bell.note;
    playBellTone(bell);
    if (failure) {
      resetChordAttempt();
      showStrikeFeedback("miss", failure, bell);
      return;
    }

    const previousProgress = acousticGates.map((gate) => gate.progress);
    strikeHistory.push({ note: bell.note, time: elapsed });
    refreshGateProgress();
    const progressedChord = acousticGates.some((gate, index) =>
      gate.progress > previousProgress[index]
    );
    const awardedBellPoints = progressedChord && !bell.scoredForChord;
    if (awardedBellPoints) {
      score += bellStrikePoints;
      bell.scoredForChord = true;
    }
    const openedGate = acousticGates.find((gate) =>
      gate.openingAt === elapsed && gate.progress === gate.sequence.length
    );
    if (openedGate) {
      score += chordPoints;
      const points = chordPoints + Number(awardedBellPoints) * bellStrikePoints;
      message = `Chord opens the gate. +${points} points.`;
      messageTimer = 2.2;
      showStrikeFeedback("success", "CHORD LOCKED", bell);
      playChordSuccessCue(openedGate);
    } else {
      message = awardedBellPoints
        ? `${bell.note} rings. +${bellStrikePoints} points.`
        : `${bell.note} rings through the quarry.`;
      messageTimer = 1.5;
      if (currentLevel === 2) showStrikeFeedback("success", `ON BEAT · ${bell.note}`, bell);
    }
  }

  function updateFragilePlatforms(dt) {
    for (const platform of platforms) {
      if (platform.state !== "cracking") continue;
      platform.crackTimer = Math.max(0, platform.crackTimer - dt);
      if (platform.crackTimer === 0) platform.state = "gone";
    }
  }

  function overlaps(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function resolveHorizontalCollision(collider, previousX, previousY) {
    const verticalOverlap = previousY < collider.y + collider.height &&
      previousY + player.height > collider.y;
    if (!verticalOverlap) return;

    const overlapsHorizontally = player.x < collider.x + collider.width &&
      player.x + player.width > collider.x;
    if (!overlapsHorizontally) return;

    if (player.vx > 0 && previousX < collider.x) {
      player.x = collider.x - player.width;
      player.vx = 0;
    } else if (player.vx < 0 && previousX + player.width > collider.x + collider.width) {
      player.x = collider.x + collider.width;
      player.vx = 0;
    }
  }

  function drawBackground() {
    if (currentLevel === 2) {
      drawDeepQuarryBackground();
      return;
    }

    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, "#11121e");
    sky.addColorStop(0.48, "#241b2a");
    sky.addColorStop(1, "#4a2427");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    drawLightPool(735, 245, 330, "rgba(255, 91, 39, 0.16)");
    drawLightPool(205, 388, 245, "rgba(244, 77, 36, 0.08)");
    drawLightPool(540, 340, 210, "rgba(104, 119, 191, 0.15)");
    drawMountainRidges();
    drawQuarrySeams();
    drawDistantCaldera();
    for (const crystal of crystalFormations) drawCrystalFormation(crystal);
    drawFloatingParticles();
    drawAtmosphericHaze();
  }

  function drawDeepQuarryBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, "#090e1b");
    sky.addColorStop(0.5, "#17192b");
    sky.addColorStop(1, "#38202b");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    drawLightPool(490, 260, 390, "rgba(91, 104, 190, 0.16)");
    drawLightPool(184, 382, 250, "rgba(255, 82, 43, 0.11)");
    drawLightPool(785, 398, 260, "rgba(189, 70, 105, 0.12)");
    drawDeepMountainRidges();
    drawDeepCaldera();
    drawQuarrySeams();
    drawCrystalFormation({ x: 122, y: 390, height: 74, width: 35 });
    drawCrystalFormation({ x: 468, y: 367, height: 88, width: 41 });
    drawCrystalFormation({ x: 844, y: 380, height: 69, width: 32 });
    drawFloatingParticles();
    drawAtmosphericHaze();
  }

  function drawDeepMountainRidges() {
    const farCliff = [
      [0, 342], [52, 263], [103, 302], [165, 188], [224, 273], [296, 231],
      [355, 310], [420, 192], [482, 278], [536, 216], [604, 154], [670, 279],
      [729, 210], [794, 283], [865, 171], [924, 248], [960, 222]
    ];
    const nearCliff = [
      [0, 400], [63, 337], [126, 374], [196, 289], [264, 360], [322, 281],
      [389, 366], [455, 315], [524, 376], [589, 268], [656, 349], [723, 292],
      [791, 372], [854, 310], [920, 269], [960, 313]
    ];
    ctx.fillStyle = "#141827";
    ctx.beginPath();
    ctx.moveTo(farCliff[0][0], farCliff[0][1]);
    for (let index = 1; index < farCliff.length; index += 1) {
      ctx.lineTo(farCliff[index][0], farCliff[index][1]);
    }
    ctx.lineTo(WIDTH, HEIGHT);
    ctx.lineTo(0, HEIGHT);
    ctx.fill();

    ctx.strokeStyle = "rgba(136, 154, 194, 0.16)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(farCliff[0][0], farCliff[0][1]);
    for (let index = 1; index < farCliff.length; index += 1) {
      ctx.lineTo(farCliff[index][0], farCliff[index][1]);
    }
    ctx.stroke();

    const nearShade = ctx.createLinearGradient(0, 275, 0, HEIGHT);
    nearShade.addColorStop(0, "#282239");
    nearShade.addColorStop(1, "#11151f");
    ctx.fillStyle = nearShade;
    ctx.beginPath();
    ctx.moveTo(nearCliff[0][0], nearCliff[0][1]);
    for (let index = 1; index < nearCliff.length; index += 1) {
      ctx.lineTo(nearCliff[index][0], nearCliff[index][1]);
    }
    ctx.lineTo(WIDTH, HEIGHT);
    ctx.lineTo(0, HEIGHT);
    ctx.fill();

    ctx.strokeStyle = "rgba(173, 131, 166, 0.2)";
    ctx.beginPath();
    ctx.moveTo(nearCliff[0][0], nearCliff[0][1]);
    for (let index = 1; index < nearCliff.length; index += 1) {
      ctx.lineTo(nearCliff[index][0], nearCliff[index][1]);
    }
    ctx.stroke();
  }

  function drawDeepCaldera() {
    const pulse = 0.82 + Math.sin(elapsed * 1.1) * 0.08;
    ctx.save();
    ctx.globalAlpha = pulse;
    const halo = ctx.createRadialGradient(492, 218, 18, 492, 218, 116);
    halo.addColorStop(0, "rgba(255, 122, 67, 0.29)");
    halo.addColorStop(0.58, "rgba(202, 70, 76, 0.1)");
    halo.addColorStop(1, "rgba(91, 83, 151, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(360, 85, 265, 265);
    ctx.fillStyle = "#111522";
    ctx.beginPath();
    ctx.ellipse(492, 219, 52, 43, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 150, 100, 0.44)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(492, 219, 61, 50, -0.08, 0, Math.PI * 2);
    ctx.stroke();
    drawLavaCrack([[490, 179], [498, 196], [487, 211], [497, 226], [486, 250]], 3, 0.72);
    ctx.restore();

    drawLavaCrack([[161, 303], [171, 318], [164, 330], [174, 344]], 2, 0.32);
    drawLavaCrack([[776, 294], [766, 308], [773, 323], [763, 339]], 2, 0.3);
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
    halo.addColorStop(0, "rgba(255, 126, 55, 0.3)");
    halo.addColorStop(0.55, "rgba(238, 72, 39, 0.09)");
    halo.addColorStop(1, "rgba(238, 72, 39, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(640, 133, 190, 190);
    ctx.fillStyle = "#17151e";
    ctx.beginPath();
    ctx.arc(735, 226, 31, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 145, 73, 0.52)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(735, 226, 35, 0, Math.PI * 2);
    ctx.stroke();
    drawLavaCrack([[737, 197], [731, 211], [739, 220], [730, 234], [736, 253]], 2, 0.62);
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
    const flicker = 0.035 + (Math.sin(elapsed * 2.2) + 1) * 0.012;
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

  function spotlightAngle() {
    return Math.PI / 2 + Math.sin(elapsed * 0.38) * 1.16;
  }

  function drawSpotlight() {
    const originX = 492;
    const originY = 218;
    const direction = spotlightAngle();
    const reach = Math.hypot(WIDTH, HEIGHT) + 32;

    spotlightCtx.clearRect(0, 0, WIDTH, HEIGHT);
    spotlightCtx.globalCompositeOperation = "source-over";
    spotlightCtx.fillStyle = "rgba(4, 6, 15, 0.62)";
    spotlightCtx.fillRect(0, 0, WIDTH, HEIGHT);
    spotlightCtx.globalCompositeOperation = "destination-out";

    function eraseCone(halfAngle, strength) {
      const fade = spotlightCtx.createRadialGradient(originX, originY, 0, originX, originY, reach);
      fade.addColorStop(0, `rgba(0, 0, 0, ${strength})`);
      fade.addColorStop(0.84, `rgba(0, 0, 0, ${strength})`);
      fade.addColorStop(1, "rgba(0, 0, 0, 0)");
      spotlightCtx.fillStyle = fade;
      spotlightCtx.beginPath();
      spotlightCtx.moveTo(originX, originY);
      spotlightCtx.lineTo(
        originX + Math.cos(direction - halfAngle) * reach,
        originY + Math.sin(direction - halfAngle) * reach
      );
      spotlightCtx.arc(originX, originY, reach, direction - halfAngle, direction + halfAngle);
      spotlightCtx.closePath();
      spotlightCtx.fill();
    }

    eraseCone(0.54, 0.12);
    eraseCone(0.49, 0.16);
    eraseCone(0.44, 0.22);
    eraseCone(0.39, 0.3);
    eraseCone(0.34, 0.82);
    spotlightCtx.globalCompositeOperation = "source-over";
    ctx.drawImage(spotlightCanvas, 0, 0);

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const beam = ctx.createRadialGradient(originX, originY, 8, originX, originY, reach);
    beam.addColorStop(0, "rgba(155, 190, 255, 0.1)");
    beam.addColorStop(0.72, "rgba(155, 190, 255, 0.04)");
    beam.addColorStop(1, "rgba(155, 190, 255, 0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(
      originX + Math.cos(direction - 0.4) * reach,
      originY + Math.sin(direction - 0.4) * reach
    );
    ctx.arc(originX, originY, reach, direction - 0.4, direction + 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawPlatforms() {
    for (const platform of platforms) {
      if (platform.state === "gone") continue;
      const style = platformStyles[platform.type];
      const platformDepth = platform.type === "solid" ? HEIGHT - platform.y : 36;
      const rock = ctx.createLinearGradient(0, platform.y, 0, platform.y + platformDepth);
      rock.addColorStop(0, style.face[0]);
      rock.addColorStop(1, style.face[1]);
      ctx.fillStyle = rock;
      ctx.fillRect(platform.x, platform.y, platform.width, platformDepth);
      ctx.fillStyle = style.edge;
      ctx.fillRect(platform.x, platform.y, platform.width, 3);
      ctx.fillStyle = platform.material === "obsidian" ? "#b36b4e" : "#c2d4d7";
      ctx.fillRect(platform.x, platform.y, platform.width, 1);
      ctx.fillStyle = style.trim;
      ctx.fillRect(platform.x + 5, platform.y + 7, Math.max(0, platform.width - 10), 1);

      ctx.save();
      ctx.beginPath();
      ctx.rect(platform.x + 2, platform.y + 4, platform.width - 4, platformDepth - 4);
      ctx.clip();
      for (let x = platform.x + 16; x < platform.x + platform.width - 10; x += platform.type === "walkway" ? 27 : 38) {
        ctx.fillStyle = "rgba(4, 6, 13, 0.43)";
        ctx.fillRect(x, platform.y + 15, 1, 12);
        ctx.fillStyle = style.trim;
        ctx.fillRect(x + 1, platform.y + 26, 15, 1);
      }

      if (platform.material === "obsidian") {
        const crackX = platform.x + platform.width * 0.31;
        const crackLength = Math.min(42, platformDepth - 12);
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
      } else {
        ctx.strokeStyle = style.trim;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(platform.x + 10, platform.y + 18);
        ctx.lineTo(platform.x + platform.width * 0.32, platform.y + 32);
        ctx.lineTo(platform.x + platform.width * 0.52, platform.y + 22);
        ctx.moveTo(platform.x + platform.width * 0.61, platform.y + 37);
        ctx.lineTo(platform.x + platform.width * 0.76, platform.y + 27);
        ctx.lineTo(platform.x + platform.width - 9, platform.y + 39);
        ctx.stroke();
      }
      ctx.restore();
      if (platform.fragile) drawPlatformCleavage(platform);
    }
  }

  function drawPlatformCleavage(platform) {
    const progress = platform.state === "cracking"
      ? 1 - platform.crackTimer / fragileWarningDuration
      : 0;
    const pulse = 0.72 + (Math.sin(elapsed * (8 + progress * 18)) + 1) * 0.14;
    const centerX = platform.x + platform.width * 0.53;
    const spread = 8 + progress * platform.width * 0.23;
    const depth = 5 + progress * 26;
    ctx.save();
    ctx.globalAlpha = platform.state === "cracking" ? 0.45 + pulse * 0.5 : 0.34;
    ctx.strokeStyle = platform.state === "cracking" ? "#ffd08b" : "#b7e6f0";
    ctx.shadowColor = platform.state === "cracking" ? "#ff8c56" : "#8bd5e6";
    ctx.shadowBlur = progress * 9;
    ctx.lineWidth = 1 + progress;
    ctx.beginPath();
    ctx.moveTo(centerX, platform.y);
    ctx.lineTo(centerX - 3, platform.y + depth * 0.35);
    ctx.lineTo(centerX + 2, platform.y + depth * 0.62);
    ctx.lineTo(centerX - 1, platform.y + depth);
    ctx.moveTo(centerX - 2, platform.y + depth * 0.4);
    ctx.lineTo(centerX - spread, platform.y + depth * 0.72);
    ctx.moveTo(centerX + 1, platform.y + depth * 0.6);
    ctx.lineTo(centerX + spread, platform.y + depth);
    ctx.stroke();
    ctx.restore();
  }

  function drawLavaPools() {
    for (const pool of lavaPools) {
      const centerX = pool.x + pool.width / 2;
      const pulse = 0.78 + (Math.sin(elapsed * 3 + pool.x) + 1) * 0.11;
      const glow = ctx.createRadialGradient(centerX, pool.y + 15, 2, centerX, pool.y + 20, pool.width);
      glow.addColorStop(0, `rgba(255, 104, 42, ${pulse * 0.62})`);
      glow.addColorStop(1, "rgba(255, 75, 35, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(pool.x - 18, pool.y - 15, pool.width + 36, pool.height + 15);

      const lava = ctx.createLinearGradient(0, pool.y, 0, HEIGHT);
      lava.addColorStop(0, "#ff9a4f");
      lava.addColorStop(0.18, "#ef4d2b");
      lava.addColorStop(1, "#6e2029");
      ctx.fillStyle = lava;
      ctx.beginPath();
      ctx.moveTo(pool.x, pool.y + 9);
      ctx.lineTo(pool.x + pool.width * 0.23, pool.y + 4 + Math.sin(elapsed * 2 + pool.x) * 2);
      ctx.lineTo(pool.x + pool.width * 0.5, pool.y + 8);
      ctx.lineTo(pool.x + pool.width * 0.76, pool.y + 3 + Math.sin(elapsed * 2.4 + pool.x) * 2);
      ctx.lineTo(pool.x + pool.width, pool.y + 7);
      ctx.lineTo(pool.x + pool.width, HEIGHT);
      ctx.lineTo(pool.x, HEIGHT);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 203, 125, 0.72)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pool.x + 5, pool.y + 10);
      ctx.quadraticCurveTo(centerX, pool.y + 3, pool.x + pool.width - 5, pool.y + 9);
      ctx.stroke();
    }
  }

  function drawObstacles() {
    for (const obstacle of obstacles) drawCrystalFormation(obstacle.crystal);
  }

  function drawBell(bell) {
    const bob = Math.sin(elapsed * 2.7 + bell.x) * 3;
    const x = bell.x;
    const y = bell.y + bob;
    const activated = bell.state === "activated";
    const ringPulse = activated ? Math.max(0, 1 - (elapsed - bell.activatedAt) / 1.15) : 0;
    const approachPulse = bell.proximity * (0.72 + (Math.sin(elapsed * 7 + bell.x) + 1) * 0.14);
    const glowRadius = 17 + bell.proximity * 18 + ringPulse * 28;
    const glowStrength = activated ? 0.24 + ringPulse * 0.32 : approachPulse * 0.42;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, glowRadius);
    glow.addColorStop(0, bellRgba(bell, glowStrength));
    glow.addColorStop(0.38, bellRgba(bell, glowStrength * 0.48));
    glow.addColorStop(1, bellRgba(bell, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(x - glowRadius, y - glowRadius, glowRadius * 2, glowRadius * 2);

    if (bell.proximity > 0 || activated) {
      ctx.strokeStyle = bellRgba(bell, activated ? 0.55 + ringPulse * 0.35 : approachPulse * 0.75);
      ctx.lineWidth = activated ? 1.5 + ringPulse : 1;
      ctx.beginPath();
      ctx.arc(x, y, 15 + bell.proximity * 8 + ringPulse * 24, elapsed * 1.4, elapsed * 1.4 + Math.PI * 1.35);
      ctx.stroke();
    }

    const feedbackAge = elapsed - bell.feedbackAt;
    const feedbackPulse = feedbackAge < 0.8 ? Math.max(0, 1 - feedbackAge / 0.8) : 0;
    if (feedbackPulse > 0) {
      ctx.strokeStyle = bell.feedbackKind === "miss"
        ? `rgba(255, 75, 96, ${feedbackPulse * 0.9})`
        : bellRgba(bell, feedbackPulse * 0.85);
      ctx.lineWidth = 1.2 + feedbackPulse * 1.8;
      ctx.beginPath();
      ctx.arc(x, y, 18 + (1 - feedbackPulse) * 28, 0, Math.PI * 2);
      ctx.stroke();
    }

    const swing = Math.sin(elapsed * 4 + bell.x) * bell.proximity * 0.14 +
      Math.sin(elapsed * 8) * ringPulse * 0.04;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(swing);
    ctx.strokeStyle = bellRgba(bell, 0.38 + approachPulse * 0.4 + ringPulse * 0.2);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -27);
    ctx.lineTo(0, -15);
    ctx.stroke();

    ctx.fillStyle = bell.color;
    ctx.beginPath();
    ctx.moveTo(-9, -4);
    ctx.quadraticCurveTo(-8, -14, 0, -15);
    ctx.quadraticCurveTo(8, -14, 9, -4);
    ctx.lineTo(12, 3);
    ctx.lineTo(-12, 3);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#392f37";
    ctx.fillRect(-12, 3, 24, 3);
    ctx.fillStyle = bellRgba(bell, 0.72);
    ctx.fillRect(-8, -5, 2, 6);
    ctx.fillStyle = activated ? "#fff0c8" : bellRgba(bell, 0.8);
    ctx.beginPath();
    ctx.arc(0, -2, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (bell.proximity > 0.12 || activated) {
      ctx.textAlign = "center";
      ctx.font = "9px 'DM Mono', monospace";
      ctx.fillStyle = bellRgba(bell, activated ? 0.9 : 0.45 + bell.proximity * 0.5);
      ctx.fillText(bell.note, x, y - glowRadius - 3);
    }
  }

  function bellRgba(bell, alpha) {
    const [red, green, blue] = bell.rgb;
    return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
  }

  function drawExit() {
    const active = bells.length > 0 && bells.every((bell) => bell.collected) &&
      acousticGates.every((gate) => gate.opened);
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

  function drawAcousticGates() {
    for (const gate of acousticGates) {
      const pulse = 0.72 + (Math.sin(elapsed * 4 + gate.x) + 1) * 0.14;
      const openingProgress = gate.openingAt === null
        ? 0
        : Math.min(1, (elapsed - gate.openingAt) / gateOpeningDuration);
      const opened = gate.opened || openingProgress >= 1;
      const alpha = 0.48 + pulse * 0.24;
      ctx.save();
      if (opened) {
        ctx.globalAlpha = 0.22 + pulse * 0.12;
        ctx.strokeStyle = gate.color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(gate.x + 1, gate.y);
        ctx.lineTo(gate.x + 1, gate.y + gate.height);
        ctx.moveTo(gate.x + gate.width - 1, gate.y);
        ctx.lineTo(gate.x + gate.width - 1, gate.y + gate.height);
        ctx.stroke();
      } else {
        const easedProgress = 1 - Math.pow(1 - openingProgress, 3);
        const remainingHeight = gate.height * (1 - easedProgress);
        const segmentHeight = remainingHeight / 2;
        const segmentAlpha = alpha * (1 - openingProgress * 0.45);
        drawGateSegment(gate, gate.y, segmentHeight, segmentAlpha);
        drawGateSegment(gate, gate.y + gate.height - segmentHeight, segmentHeight, segmentAlpha);
      }
      ctx.restore();

      ctx.textAlign = "center";
      ctx.font = "9px 'DM Mono', monospace";
      ctx.fillStyle = gate.opened ? "#d7e8d1" : gate.openingAt !== null ? "#fff0c8" : gate.color;
      const status = gate.opened ? "OPEN" : gate.openingAt !== null ? "OPENING" : `${gate.progress}/${gate.sequence.length}`;
      ctx.fillText(status, gate.x + gate.width / 2, gate.y + 15);
      ctx.font = "8px 'DM Mono', monospace";
      ctx.fillStyle = "rgba(234, 224, 202, 0.86)";
      ctx.fillText(gate.sequence.join(" · "), gate.x + gate.width / 2, gate.y + 26);
    }
  }

  function drawGateSegment(gate, y, height, alpha) {
    if (height <= 0.5) return;
    ctx.globalAlpha = alpha;
    ctx.shadowColor = gate.color;
    ctx.shadowBlur = 16;
    ctx.fillStyle = gate.color;
    ctx.fillRect(gate.x, y, gate.width, height);
    ctx.shadowBlur = 0;
    if (height > 6) {
      ctx.fillStyle = "rgba(12, 14, 24, 0.88)";
      ctx.fillRect(gate.x + 4, y + 3, gate.width - 8, height - 6);
    }
    ctx.strokeStyle = gate.color;
    ctx.lineWidth = 1;
    for (let stripeY = y + 9; stripeY < y + height - 5; stripeY += 12) {
      ctx.beginPath();
      ctx.moveTo(gate.x + 5, stripeY);
      ctx.lineTo(gate.x + gate.width - 5, stripeY + 4);
      ctx.stroke();
    }
  }

  function drawPlayer() {
    const centerX = Math.round(player.x + player.width / 2);
    const y = Math.round(player.y);
    const walking = player.animation === "walk";
    const jumping = player.animation === "jump";
    const falling = player.animation === "fall";
    const phase = player.animationTime;
    const stride = walking ? Math.sin(phase * 12) : 0;
    const bob = walking ? Math.abs(stride) * 1.1 : Math.sin(phase * 2.8) * 0.7;
    const legReach = jumping ? 2.6 : falling ? -2.2 : stride * 3.2;

    ctx.fillStyle = "rgba(4, 5, 11, 0.42)";
    ctx.beginPath();
    ctx.ellipse(
      centerX,
      y + player.height + 3 + Math.min(18, Math.abs(player.vy) * 0.02),
      Math.max(7, 17 - Math.abs(player.vy) * 0.012),
      4,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.save();
    ctx.translate(centerX, y + bob);
    ctx.scale(player.facing, 1);

    const beam = ctx.createLinearGradient(4, 5, 38, 6);
    beam.addColorStop(0, "rgba(255, 218, 147, 0.2)");
    beam.addColorStop(1, "rgba(255, 179, 87, 0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(5, 4);
    ctx.lineTo(39, -8);
    ctx.lineTo(39, 15);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#634a3c";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-8, 27);
    ctx.lineTo(-12, 4);
    ctx.stroke();
    ctx.strokeStyle = "#8b929b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-17, 6);
    ctx.lineTo(-6, 4);
    ctx.stroke();
    ctx.fillStyle = "#30374a";
    ctx.fillRect(-13, 20, 8, 12);
    ctx.fillStyle = "#b77a4d";
    ctx.fillRect(-12, 22, 6, 2);

    ctx.fillStyle = "#9e513d";
    ctx.beginPath();
    ctx.moveTo(-5, 14);
    ctx.lineTo(5, 14);
    ctx.lineTo(1, 21);
    ctx.lineTo(-9, 18 - Math.sin(phase * 8) * 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#d08a54";
    ctx.beginPath();
    ctx.moveTo(-6, 13);
    ctx.lineTo(6, 13);
    ctx.lineTo(4, 17);
    ctx.lineTo(-6, 17);
    ctx.closePath();
    ctx.fill();

    function drawLeg(hipX, reach) {
      ctx.strokeStyle = "#353b4b";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(hipX, 31);
      ctx.lineTo(hipX + reach * 0.5, 37);
      ctx.lineTo(hipX + reach, 42);
      ctx.stroke();
      ctx.strokeStyle = "#b17c50";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hipX + reach - 2, 43);
      ctx.lineTo(hipX + reach + 3, 43);
      ctx.stroke();
    }

    drawLeg(-4, legReach);
    drawLeg(4, -legReach);

    const coat = ctx.createLinearGradient(-9, 17, 9, 34);
    coat.addColorStop(0, "#596477");
    coat.addColorStop(0.45, "#394254");
    coat.addColorStop(1, "#222938");
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.moveTo(-7, 15);
    ctx.lineTo(6, 15);
    ctx.lineTo(10, 21);
    ctx.lineTo(8, 33);
    ctx.lineTo(5, 35);
    ctx.lineTo(-7, 34);
    ctx.lineTo(-10, 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#c18a57";
    ctx.fillRect(-1, 18, 2, 13);
    ctx.fillStyle = "#dbc18d";
    ctx.fillRect(1, 24, 2, 2);
    ctx.fillStyle = "#222937";
    ctx.fillRect(5, 25, 5, 7);
    ctx.fillStyle = "#b67d50";
    ctx.fillRect(5, 25, 5, 1);

    const armReach = jumping ? -3 : falling ? 3 : stride * 2.2;
    ctx.strokeStyle = "#32394a";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-7, 19);
    ctx.lineTo(-10 - armReach, 25);
    ctx.lineTo(-8 - armReach, 29);
    ctx.moveTo(7, 19);
    ctx.lineTo(10 + armReach, 24);
    ctx.lineTo(9 + armReach, 28);
    ctx.stroke();
    ctx.fillStyle = "#c28d5a";
    ctx.beginPath();
    ctx.arc(-8 - armReach, 30, 2.4, 0, Math.PI * 2);
    ctx.arc(9 + armReach, 29, 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#d7b68a";
    ctx.beginPath();
    ctx.ellipse(0, 10, 6.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#303648";
    ctx.beginPath();
    ctx.ellipse(0, 6, 9, 5, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#9d704b";
    ctx.fillRect(-9, 5, 18, 3);
    ctx.fillStyle = "#d4a466";
    ctx.beginPath();
    ctx.ellipse(5, 6, 3, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffe1a0";
    ctx.beginPath();
    ctx.arc(6, 6, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#292d3a";
    ctx.fillRect(2, 9, 2, 2);
    ctx.fillStyle = "#a8533e";
    ctx.fillRect(-5, 14, 8, 2);

    ctx.restore();
  }

  function drawHud() {
    const hasTwoBellRows = currentLevel === 2;
    const hudX = 18;
    const hudY = 16;
    const hudWidth = 410;
    const hudHeight = 223;
    const hudRight = hudX + hudWidth - 14;
    ctx.fillStyle = "rgba(8, 10, 18, 0.48)";
    ctx.fillRect(hudX, hudY, hudWidth, hudHeight);
    ctx.strokeStyle = "rgba(221, 210, 187, 0.2)";
    ctx.strokeRect(hudX + 0.5, hudY + 0.5, hudWidth - 1, hudHeight - 1);
    ctx.fillStyle = "#c8b58c";
    ctx.font = "10px 'DM Mono', monospace";
    ctx.textAlign = "left";
    ctx.fillText(currentLevel === 1 ? "LEVEL 1 · QUIET QUARRY" : "LEVEL 2 · ECHOING RIFT", 30, 33);
    ctx.fillStyle = "#eee5d3";
    ctx.font = "9px 'DM Mono', monospace";
    ctx.fillText(`SCORE ${String(score).padStart(4, "0")}`, 30, 52);
    ctx.fillStyle = "#c8b58c";
    ctx.fillText(`POS ${String(Math.round(player.x)).padStart(3, "0")},${String(Math.round(player.y)).padStart(3, "0")}`, 166, 52);
    ctx.fillStyle = "#c8b58c";
    ctx.textAlign = "right";
    ctx.fillText(`RETRIES ${String(retryCount).padStart(2, "0")}`, hudRight, 52);

    ctx.textAlign = "left";
    ctx.fillStyle = "#a9abb8";
    ctx.font = "9px 'DM Mono', monospace";
    ctx.fillText("BELLS", 30, 72);
    for (let index = 0; index < bells.length; index += 1) {
      const bell = bells[index];
      const column = hasTwoBellRows ? index % 3 : index;
      const row = hasTwoBellRows ? Math.floor(index / 3) : 0;
      const x = 84 + column * 104;
      const y = 89 + row * 15;
      ctx.fillStyle = bell.collected ? bell.color : bell.proximity > 0.3 ? "#d9c08f" : "#6f7180";
      ctx.beginPath();
      ctx.arc(x + 3, y - 3, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = bell.collected ? "#eee5d3" : "#a9abb8";
      const bellHasRung = Number.isFinite(bell.lastStrikeAt);
      const bellStatus = bell.collected
        ? bellHasRung ? "RUNG" : "READY"
        : bell.proximity > 0.3 ? "NEAR" : "WAIT";
      ctx.fillText(`${bell.note} ${bellStatus}`, x + 11, y);
    }

    const currentBell = bells.find((bell) => bell.note === currentPitch);
    ctx.fillStyle = "#a9abb8";
    ctx.fillText("PITCH", 30, 116);
    ctx.fillStyle = currentBell ? currentBell.color : "#eee5d3";
    ctx.fillText(currentPitch, 82, 116);

    const activeGateIndex = acousticGates.findIndex((gate) => !gate.opened);
    const gateIndex = activeGateIndex === -1 ? acousticGates.length - 1 : activeGateIndex;
    const gate = acousticGates[gateIndex];
    ctx.fillStyle = "#a9abb8";
    ctx.fillText("CHORD", 30, 134);
    ctx.fillStyle = "#d8d1c3";
    ctx.fillText(gate.sequence.join(" > "), 82, 134);
    for (let index = 0; index < gate.sequence.length; index += 1) {
      ctx.fillStyle = index < gate.progress ? gate.color : "rgba(194, 198, 208, 0.2)";
      ctx.fillRect(240 + index * 27, 142, 19, 6);
    }
    ctx.textAlign = "right";
    ctx.fillStyle = "#eee5d3";
    ctx.fillText(`${gate.progress}/${gate.sequence.length}`, hudRight, 152);

    const lastStrike = strikeHistory[strikeHistory.length - 1];
    const timingGate = nextLockedGate();
    const timingStrike = timingGate && timingGate.progress > 0 ? lastStrike : null;
    const strikeGap = timingStrike ? Math.max(0, elapsed - timingStrike.time) : 0;
    const timingFeedbackIsRecent = strikeFeedback && elapsed - strikeFeedback.at < 1.4;
    ctx.textAlign = "left";
    ctx.fillStyle = "#a9abb8";
    if (hasTwoBellRows) {
      const gateSummary = acousticGates.map((item, index) => {
        const status = item.opened ? "OPEN" : item.openingAt !== null ? "OPENING" : "LOCKED";
        return `${index + 1} ${status}`;
      }).join(" · ");
      ctx.fillText("GATES", 30, 176);
      ctx.fillStyle = acousticGates.some((item) => !item.opened) ? "#f0d7a4" : "#d7e8d1";
      ctx.fillText(gateSummary, 82, 176);
    } else {
      const gateStatus = gate.opened ? "OPEN" : gate.openingAt !== null ? "OPENING" : "LOCKED";
      ctx.fillText("GATE", 30, 176);
      ctx.fillStyle = gate.opened ? "#d7e8d1" : gate.openingAt !== null ? "#fff0c8" : gate.color;
      ctx.fillText(gateStatus, 82, 176);
    }

    const direction = spotlightAngle();
    const normalizedDegrees = (direction * 180 / Math.PI + 360) % 360;
    const headings = ["→", "↘", "↓", "↙", "←", "↖", "↑", "↗"];
    const headingIndex = Math.round(normalizedDegrees / 45) % headings.length;
    ctx.font = "8px 'DM Mono', monospace";
    ctx.fillStyle = "#c8b58c";
    ctx.fillText(
      `SPOTLIGHT ${headings[headingIndex]} ${Math.round(normalizedDegrees)}°`,
      30,
      193
    );
    ctx.textAlign = "right";
    ctx.fillStyle = timingFeedbackIsRecent
      ? strikeFeedback.kind === "miss" ? "#ff8eaa" : "#b9e8d9"
      : "#c8b58c";
    ctx.fillText(
      timingFeedbackIsRecent
        ? strikeFeedback.text
        : hasTwoBellRows ? "BEAT 0.35-1.40s" : `CHORD ${chordWindow}s`,
      hudRight,
      193
    );
    ctx.fillStyle = "rgba(194, 198, 208, 0.17)";
    ctx.fillRect(82, 155, 232, 5);
    ctx.textAlign = "left";
    ctx.fillStyle = "#a9abb8";
    ctx.fillText(hasTwoBellRows ? "BEAT" : "TIME", 30, 162);
    if (hasTwoBellRows && timingStrike) {
      const gapProgress = Math.min(1, strikeGap / levelTwoMaxStrikeGap);
      ctx.fillStyle = strikeGap >= levelTwoMinStrikeGap ? gate.color : "#d5b477";
      ctx.fillRect(82, 155, 232 * gapProgress, 5);
      ctx.strokeStyle = "rgba(232, 224, 207, 0.5)";
      ctx.lineWidth = 1;
      const minimumX = 82 + 232 * levelTwoMinStrikeGap / levelTwoMaxStrikeGap;
      ctx.beginPath();
      ctx.moveTo(minimumX, 153);
      ctx.lineTo(minimumX, 162);
      ctx.moveTo(314, 153);
      ctx.lineTo(314, 162);
      ctx.stroke();
    } else if (!hasTwoBellRows) {
      const startedAt = gate.sequenceStartedAt;
      const remaining = startedAt === null
        ? chordWindow
        : Math.max(0, chordWindow - (elapsed - startedAt));
      ctx.fillStyle = "#85dfe2";
      ctx.fillRect(82, 155, 232 * remaining / chordWindow, 5);
    }

    ctx.textAlign = "left";
    ctx.fillStyle = "#a9abb8";
    ctx.fillText("PLATFORM", 30, 210);
    const stability = platformStabilityStatus();
    ctx.fillStyle = stability.indexOf("WARNING") === 0 ? "#ffb883" : "#c8b58c";
    ctx.fillText(stability, 94, 210);

    const openedGates = acousticGates.filter((item) => item.opened).length;
    const collectedBells = bells.filter((bell) => bell.collected).length;
    const allRequiredDone = collectedBells === bells.length && openedGates === acousticGates.length;
    const atReadyExit = allRequiredDone &&
      overlaps(player.x, player.y, player.width, player.height, 887, 411, 48, 59);
    const totalTasks = bells.length + acousticGates.length + 1;
    const completedTasks = collectedBells + openedGates + Number(atReadyExit);
    const completion = completedTasks / totalTasks;
    ctx.fillStyle = "rgba(194, 198, 208, 0.17)";
    ctx.fillRect(128, 220, 232, 6);
    ctx.fillStyle = "#85dfe2";
    ctx.fillRect(128, 220, 232 * completion, 6);
    ctx.textAlign = "left";
    ctx.fillStyle = "#a9abb8";
    ctx.fillText(`STAGE ${completedTasks}/${totalTasks}`, 30, 235);
    ctx.textAlign = "right";
    ctx.fillStyle = "#eee5d3";
    ctx.fillText(`${Math.round(completion * 100)}%`, hudRight, 235);

    if (messageTimer > 0) {
      ctx.textAlign = "center";
      ctx.font = "12px 'DM Mono', monospace";
      ctx.fillStyle = "rgba(10, 12, 20, 0.72)";
      ctx.fillRect(WIDTH / 2 - 190, HEIGHT - 51, 380, 30);
      ctx.fillStyle = "#e6d9bd";
      ctx.fillText(message, WIDTH / 2, HEIGHT - 31);
    }
  }

  function platformStabilityStatus() {
    const cracking = platforms.find((platform) =>
      platform.fragile && platform.state === "cracking"
    );
    if (cracking) return `WARNING · CRACKING ${cracking.crackTimer.toFixed(1)}s`;
    if (player.groundedPlatform && player.groundedPlatform.fragile) {
      return "WARNING · UNSTABLE GLASS";
    }
    const playerCenterX = player.x + player.width / 2;
    const playerBottom = player.y + player.height;
    const fragileAhead = platforms.some((platform) =>
      platform.fragile && platform.state === "intact" &&
      Math.abs(platform.x + platform.width / 2 - playerCenterX) < 150 &&
      Math.abs(platform.y - playerBottom) < 145
    );
    if (fragileAhead) return "CLEAVAGE AHEAD";
    if (platforms.some((platform) => platform.fragile && platform.state === "gone")) {
      return "CLEAVAGE COLLAPSED";
    }
    return "PLATFORMS STABLE";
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
    const controls = state === "won"
      ? "ENTER / SPACE CONTINUE · M MAIN MENU"
      : state === "lost"
        ? `ENTER / SPACE RETRY · R RESTART · M MENU`
        : state === "exiting"
          ? "ENTER / ESC RETURN TO MENU · CLOSE THIS TAB TO LEAVE"
          : state === "paused"
            ? "ESC / P / ENTER RESUME · R RESTART · M MENU"
            : state === "title"
              ? "ENTER PLAY · T INSTRUCTIONS"
              : "A / D OR ← / → MOVE    W / ↑ / SPACE JUMP    S / ↓ DROP    ESC PAUSE";
    ctx.fillText(controls, WIDTH / 2, 369);
  }

  function drawTutorial() {
    const page = tutorialPages[tutorialStep];
    ctx.fillStyle = "rgba(7, 9, 17, 0.84)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "rgba(18, 21, 33, 0.98)";
    ctx.fillRect(120, 60, 720, 420);
    ctx.strokeStyle = "rgba(196, 180, 145, 0.38)";
    ctx.lineWidth = 1;
    ctx.strokeRect(120.5, 60.5, 719, 419);

    ctx.textAlign = "left";
    ctx.fillStyle = "#bda778";
    ctx.font = "11px 'DM Mono', monospace";
    ctx.fillText("LEVEL 1 FIELD GUIDE", 158, 98);
    ctx.textAlign = "right";
    ctx.fillStyle = "#a9abb8";
    ctx.fillText(`${String(tutorialStep + 1).padStart(2, "0")} / ${tutorialPages.length}`, 802, 98);

    ctx.textAlign = "center";
    ctx.fillStyle = "#f1ece2";
    ctx.font = "700 29px 'Manrope', 'Segoe UI', sans-serif";
    ctx.fillText(page.title, WIDTH / 2, 148);
    ctx.fillStyle = "#d1cfca";
    ctx.font = "15px 'Manrope', 'Segoe UI', sans-serif";
    ctx.fillText(page.lines[0], WIDTH / 2, 198);
    ctx.fillText(page.lines[1], WIDTH / 2, 226);

    ctx.fillStyle = "#a9abb8";
    ctx.font = "10px 'DM Mono', monospace";
    ctx.fillText("THREE NOTES · ONE HARMONIC CHORD", WIDTH / 2, 258);
    for (let index = 0; index < bells.length; index += 1) {
      const bell = bells[index];
      const x = 316 + index * 132;
      ctx.fillStyle = bellRgba(bell, 0.1);
      ctx.fillRect(x, 270, 92, 42);
      ctx.strokeStyle = bellRgba(bell, 0.68);
      ctx.strokeRect(x + 0.5, 270.5, 91, 41);
      ctx.fillStyle = bell.color;
      ctx.beginPath();
      ctx.arc(x + 19, 291, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ede6d9";
      ctx.font = "13px 'DM Mono', monospace";
      ctx.textAlign = "left";
      ctx.fillText(bell.note, x + 34, 296);
      if (index < bells.length - 1) {
        ctx.textAlign = "center";
        ctx.fillStyle = "#b8a680";
        ctx.font = "16px 'DM Mono', monospace";
        ctx.fillText("→", x + 112, 297);
      }
    }

    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(231, 220, 196, 0.76)";
    ctx.font = "10px 'DM Mono', monospace";
    ctx.fillText("KEYBOARD  ← / → CHANGE LESSON · ENTER / SPACE NEXT · ESC SKIP", WIDTH / 2, 345);
    ctx.fillText("MOUSE  CLICK BACK / NEXT · DRAG TO WALK · CLICK OR TAP TO JUMP", WIDTH / 2, 367);

    drawTutorialButton(tutorialBackButton, "←  BACK", tutorialStep > 0, false);
    drawTutorialButton(
      tutorialNextButton,
      tutorialStep === tutorialPages.length - 1 ? "BEGIN LEVEL 1  →" : "NEXT  →",
      true,
      true
    );
  }

  function drawTutorialButton(button, label, enabled, primary) {
    ctx.fillStyle = enabled
      ? primary ? "rgba(189, 154, 101, 0.24)" : "rgba(206, 211, 221, 0.08)"
      : "rgba(206, 211, 221, 0.025)";
    ctx.fillRect(button.x, button.y, button.width, button.height);
    ctx.strokeStyle = enabled
      ? primary ? "rgba(219, 186, 128, 0.8)" : "rgba(206, 211, 221, 0.32)"
      : "rgba(206, 211, 221, 0.12)";
    ctx.strokeRect(button.x + 0.5, button.y + 0.5, button.width - 1, button.height - 1);
    ctx.textAlign = "center";
    ctx.fillStyle = enabled ? "#eee5d3" : "rgba(206, 211, 221, 0.32)";
    ctx.font = "11px 'DM Mono', monospace";
    ctx.fillText(label, button.x + button.width / 2, button.y + 26);
  }

  function handleTutorialPointer(event) {
    const { x, y } = canvasPointerPosition(event);
    if (containsPoint(tutorialBackButton, x, y)) {
      tutorialStep = Math.max(0, tutorialStep - 1);
    } else if (containsPoint(tutorialNextButton, x, y)) {
      advanceTutorial();
    }
  }

  function canvasPointerPosition(event) {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left) * WIDTH / bounds.width,
      y: (event.clientY - bounds.top) * HEIGHT / bounds.height
    };
  }

  function tryPointerBellInteraction(x, y) {
    let nearestBell = null;
    let nearestDistance = Infinity;
    const playerCenterX = player.x + player.width / 2;
    const playerCenterY = player.y + player.height / 2;
    for (const bell of bells) {
      const bob = Math.sin(elapsed * 2.7 + bell.x) * 3;
      const pointerDistance = Math.hypot(x - bell.x, y - (bell.y + bob));
      const playerDistance = Math.hypot(
        playerCenterX - bell.x,
        playerCenterY - (bell.y + bob)
      );
      if (pointerDistance <= 24 && playerDistance <= 58 && pointerDistance < nearestDistance) {
        nearestBell = bell;
        nearestDistance = pointerDistance;
      }
    }
    if (!nearestBell) return false;
    if (!nearestBell.collected) nearestBell.collected = true;
    strikeBell(nearestBell);
    return true;
  }

  function containsPoint(rect, x, y) {
    return x >= rect.x && x <= rect.x + rect.width &&
      y >= rect.y && y <= rect.y + rect.height;
  }

  function render() {
    drawBackground();
    drawLavaPools();
    drawPlatforms();
    drawObstacles();
    drawSpotlight();
    if (currentLevel === 2) drawLevelTwoLaneLabels();
    drawExit();
    drawAcousticGates();
    for (const bell of bells) drawBell(bell);
    drawPlayer();
    drawHud();

    if (state === "tutorial") {
      drawTutorial();
    } else if (state === "title") {
      drawOverlay(
        "Obsidian Carillon",
        "A horror-adventure beneath the volcanic glass.",
        "THE BELLS REMEMBER WHO ANSWERS"
      );
      drawMenuButton(mainMenuPlayButton, "PLAY", true);
      drawMenuButton(mainMenuInstructionsButton, "INSTRUCTIONS", false);
      drawMenuButton(mainMenuExitButton, "EXIT", false, true);
    } else if (state === "exiting") {
      drawOverlay(
        "The quarry falls quiet",
        "Close this browser tab to leave the game.",
        "THE BELLS WILL WAIT IN THE DARK"
      );
      drawMenuButton(exitReturnButton, "RETURN TO MENU", false);
    } else if (state === "paused") {
      drawOverlay("A held breath", "The night waits where you left it.", "RESUME, RESTART THIS LEVEL, OR RETURN TO MENU");
      drawMenuButton(pauseResumeButton, "RESUME", true);
      drawMenuButton(pauseRestartButton, "RESTART LEVEL", false);
      drawMenuButton(pauseMenuButton, "MAIN MENU", false);
    } else if (state === "won") {
      drawOverlay(
        currentLevel === 1 ? "The night sings" : "The rift answers",
        `Level ${currentLevel} complete · score ${score}`,
        "ALL CHORD GATES OPEN"
      );
      drawEndScreenButton(currentLevel === 1 ? "CONTINUE TO LEVEL 2" : "RETURN TO LEVEL 1");
      drawMenuButton(endScreenMenuButton, "MAIN MENU", false);
    } else if (state === "lost") {
      drawOverlay(
        "A chord unmade",
        "The sequence timed out before the gate opened.",
        `RETRIES ${retryCount} · PRESS ENTER TO RETRY LEVEL ${currentLevel}`
      );
      drawEndScreenButton(`RETRY LEVEL ${currentLevel}`);
      drawMenuButton(endScreenMenuButton, "MAIN MENU", false);
    }
  }

  function drawLevelTwoLaneLabels() {
    ctx.textAlign = "center";
    ctx.font = "9px 'DM Mono', monospace";
    ctx.fillStyle = "rgba(227, 216, 195, 0.58)";
    ctx.fillText("UPPER LANE · C5 / D5 / E5", 450, 285);
    ctx.fillStyle = "rgba(255, 190, 145, 0.58)";
    ctx.fillText("LOWER LANE · F5 / G5 / A5", 760, 463);
  }

  function drawEndScreenButton(label) {
    drawMenuButton(endScreenButton, label, true);
  }

  function drawMenuButton(button, label, primary, danger = false) {
    ctx.fillStyle = danger
      ? "rgba(116, 35, 48, 0.22)"
      : primary ? "rgba(189, 154, 101, 0.24)" : "rgba(206, 211, 221, 0.08)";
    ctx.fillRect(button.x, button.y, button.width, button.height);
    ctx.strokeStyle = danger
      ? "rgba(206, 91, 105, 0.66)"
      : primary ? "rgba(219, 186, 128, 0.8)" : "rgba(206, 211, 221, 0.32)";
    ctx.strokeRect(button.x + 0.5, button.y + 0.5, button.width - 1, button.height - 1);
    ctx.textAlign = "center";
    ctx.fillStyle = "#eee5d3";
    ctx.font = "11px 'DM Mono', monospace";
    ctx.fillText(label, button.x + button.width / 2, button.y + button.height / 2 + 4);
  }

  function frame(timestamp) {
    const dt = lastFrame === 0 ? 0 : Math.min((timestamp - lastFrame) / 1000, 0.033);
    lastFrame = timestamp;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    canvas.focus();
    if (state === "tutorial") {
      handleTutorialPointer(event);
      return;
    }
    const { x, y } = canvasPointerPosition(event);
    if (state === "won") {
      if (containsPoint(endScreenButton, x, y)) continueAfterWin();
      else if (containsPoint(endScreenMenuButton, x, y)) returnToMainMenu();
    } else if (state === "lost") {
      if (containsPoint(endScreenButton, x, y)) startGame(true);
      else if (containsPoint(endScreenMenuButton, x, y)) returnToMainMenu();
    } else if (state === "title") {
      if (containsPoint(mainMenuPlayButton, x, y)) startNewGame();
      else if (containsPoint(mainMenuInstructionsButton, x, y)) startTutorial();
      else if (containsPoint(mainMenuExitButton, x, y)) exitGame();
    } else if (state === "exiting") {
      if (containsPoint(exitReturnButton, x, y)) returnToMainMenu();
    } else if (state === "paused") {
      if (containsPoint(pauseResumeButton, x, y)) state = "playing";
      else if (containsPoint(pauseRestartButton, x, y)) startGame(true);
      else if (containsPoint(pauseMenuButton, x, y)) returnToMainMenu();
    } else if (state === "playing") {
      pointerControl.active = true;
      pointerControl.pointerId = event.pointerId;
      pointerControl.startX = x;
      pointerControl.startY = y;
      pointerControl.targetX = null;
      pointerControl.moved = false;
      if (canvas.setPointerCapture) canvas.setPointerCapture(event.pointerId);
    }
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!pointerControl.active || event.pointerId !== pointerControl.pointerId) return;
    const { x, y } = canvasPointerPosition(event);
    if (!pointerControl.moved &&
      Math.hypot(x - pointerControl.startX, y - pointerControl.startY) >= 12) {
      pointerControl.moved = true;
    }
    if (pointerControl.moved) pointerControl.targetX = x;
  });
  canvas.addEventListener("pointerup", (event) => {
    if (!pointerControl.active || event.pointerId !== pointerControl.pointerId) return;
    const { x, y } = canvasPointerPosition(event);
    const wasDragged = pointerControl.moved;
    pointerControl.active = false;
    pointerControl.pointerId = null;
    pointerControl.targetX = null;
    pointerControl.moved = false;
    if (!wasDragged && state === "playing" && !tryPointerBellInteraction(x, y)) {
      requestJump();
    }
  });
  canvas.addEventListener("pointercancel", () => {
    pointerControl.active = false;
    pointerControl.pointerId = null;
    pointerControl.targetX = null;
    pointerControl.moved = false;
  });
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", clearInputState);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state === "playing") {
      clearInputState();
      state = "paused";
    }
    lastFrame = 0;
  });

  resetGame();
  requestAnimationFrame(frame);
})();
