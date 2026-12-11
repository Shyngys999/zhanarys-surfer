import * as THREE from 'three';
import { createHeroCharacter, createChaserCharacter } from './characters.js';
import { AlphardFactory } from './alphardModel.js';
import {
  AstanaEnvironment,
  createPindoshCoinMesh,
  createBoostPickupMesh,
  createLowBarrier,
  createHighBarrier,
  createCafeMamyrGoal
} from './astanaWorld.js';
import { BOOST_CONFIG } from './storage.js';

export const GOAL_DISTANCE = 1500; // meters to Cafe Mamyr!
const LANE_X = [-2.65, 0, 2.65];

export class ZhanarysGame {
  constructor({ canvas, storage, sound, callbacks }) {
    this.canvas = canvas;
    this.storage = storage;
    this.sound = sound;
    this.callbacks = callbacks || {};

    this.state = 'menu'; // menu | playing | paused | gameover | victory
    this.endlessMode = false;

    // Renderer tuned for iPhone Retina 60FPS
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    // Scene & crisp Astana sunlit sky
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x5ec6f2);
    this.scene.fog = new THREE.Fog(0x7fd4f7, 48, 175);

    this.camera = new THREE.PerspectiveCamera(
      62,
      window.innerWidth / window.innerHeight,
      0.1,
      260
    );

    this._setupLights();
    this.environment = new AstanaEnvironment(this.scene);
    this.alphardFactory = new AlphardFactory();

    // Characters
    this.hero = createHeroCharacter();
    this.scene.add(this.hero.root);

    this.chaser = createChaserCharacter();
    this.scene.add(this.chaser.root);

    // Dynamic entities
    this.obstacles = [];
    this.coins = [];
    this.boostPickups = [];
    this.particles = [];
    this.mamyrGoalMesh = null;

    // Showcase parked Alphards in menu background
    this._setupMenuScene();

    // Run state
    this.resetRunVariables();

    // Resize listener
    this._onResize = this._onResize.bind(this);
    window.addEventListener('resize', this._onResize);

    // Animation loop
    this.lastTime = performance.now();
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  _setupLights() {
    const hemi = new THREE.HemisphereLight(0xdff5ff, 0x3b4859, 0.95);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4d6, 1.35);
    sun.position.set(18, 34, 22);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 5;
    sun.shadow.camera.far = 95;
    sun.shadow.camera.left = -22;
    sun.shadow.camera.right = 22;
    sun.shadow.camera.top = 28;
    sun.shadow.camera.bottom = -18;
    this.scene.add(sun);

    const fill = new THREE.DirectionalLight(0x80deea, 0.45);
    fill.position.set(-16, 12, -10);
    this.scene.add(fill);
  }

  _setupMenuScene() {
    // Place hero facing camera on Astana boulevard
    this.hero.root.position.set(0, 0, 0);
    this.hero.root.rotation.set(0, 0, 0);
    // Chaser peering aggressively behind him on the side!
    this.chaser.root.position.set(-2.2, 0, -4.6);
    this.chaser.root.rotation.set(0, 0.35, 0);
    this.chaser.root.visible = true;

    // Showcase iconic Toyota Alphards right on the Start Screen!
    const whiteAlphard = this.alphardFactory.createAlphard({ colorIndex: 0, withRamp: true });
    whiteAlphard.mesh.position.set(LANE_X[2], 0, -10.5);
    this.scene.add(whiteAlphard.mesh);
    this.obstacles.push({ type: 'showcase', mesh: whiteAlphard.mesh, z: -10.5 });

    const blackAlphard = this.alphardFactory.createAlphard({ colorIndex: 1, moving: true });
    blackAlphard.mesh.position.set(LANE_X[0], 0, -14.5);
    this.scene.add(blackAlphard.mesh);
    this.obstacles.push({ type: 'showcase', mesh: blackAlphard.mesh, z: -14.5 });

    this.camera.position.set(1.5, 2.35, 5.1);
    this.camera.lookAt(0, 1.45, 0);
  }

  resetRunVariables() {
    this.lane = 1;
    this.prevLane = 1;
    this.playerX = 0;
    this.playerY = 0;
    this.vy = 0;
    this.groundY = 0;
    this.isRolling = false;
    this.rollTimer = 0;
    this.laneSwitchCooldown = 0;
    this.lastLaneSwitchTime = -99;

    this.baseSpeed = 20.5;
    this.speed = this.baseSpeed;
    this.distance = 0;
    this.score = 0;
    this.runCoins = 0;
    this.nextSpawnZ = -26;
    this.spawnCounter = 0;

    // Chaser state (Photo 2!)
    this.chaserCloseTimer = 4.2; // Starts right behind you at run launch!
    this.chaserZ = 4.5;
    this.invulnerableTimer = 0;
    this.cameraShake = 0;
    this.mamyrSpawned = false;
    this.milestonesHit = new Set();

    // Active boosts
    this.boosts = {
      kumys: 0,
      magnet: 0,
      board: 0
    };

    // Reset attachments
    if (this.hero.attachments.jetpack) this.hero.attachments.jetpack.visible = false;
    if (this.hero.attachments.magnet) this.hero.attachments.magnet.visible = false;
    if (this.hero.attachments.board) this.hero.attachments.board.visible = false;
  }

  clearDynamicEntities() {
    for (const o of this.obstacles) this.scene.remove(o.mesh);
    for (const c of this.coins) this.scene.remove(c.mesh);
    for (const b of this.boostPickups) this.scene.remove(b.mesh);
    for (const p of this.particles) this.scene.remove(p.mesh);
    this.obstacles = [];
    this.coins = [];
    this.boostPickups = [];
    this.particles = [];
    if (this.mamyrGoalMesh) {
      this.scene.remove(this.mamyrGoalMesh);
      this.mamyrGoalMesh = null;
    }
  }

  startGame() {
    this.sound.unlock();
    this.clearDynamicEntities();
    this.resetRunVariables();
    this.endlessMode = false;
    this.state = 'playing';

    // Turn hero & chaser to sprint forward (-Z)
    this.hero.root.position.set(0, 0, 0);
    this.hero.root.rotation.set(0, Math.PI, 0);
    this.chaser.root.position.set(0, 0, 4.4);
    this.chaser.root.rotation.set(0, Math.PI, 0);
    this.chaser.root.visible = true;

    // Pre-populate road ahead so it's immediately exciting!
    this.nextSpawnZ = -24;
    while (this.nextSpawnZ > -145) {
      this._spawnWave(this.nextSpawnZ);
      this.nextSpawnZ -= 21;
    }

    this.sound.startMusic();
    this._emitToast('🏃‍♂️ Беги в Кафе «Мамыр»! Уходи от погони!');
    this._emitHUD();
  }

  continueEndless() {
    if (this.state !== 'victory') return;
    this.endlessMode = true;
    this.state = 'playing';
    if (this.mamyrGoalMesh) {
      this.scene.remove(this.mamyrGoalMesh);
      this.mamyrGoalMesh = null;
    }
    this.hero.root.rotation.set(0, Math.PI, 0);
    this.chaser.root.rotation.set(0, Math.PI, 0);
    this.invulnerableTimer = 2.0;
    this.nextSpawnZ = -34;
    while (this.nextSpawnZ > -145) {
      this._spawnWave(this.nextSpawnZ);
      this.nextSpawnZ -= 19;
    }
    this.sound.startMusic();
    this._emitToast('🔥 БЕСКОНЕЧНЫЙ ЗАБЕГ ПО АСТАНЕ!');
  }

  returnToMenu() {
    this.sound.stopMusic();
    this.clearDynamicEntities();
    this.resetRunVariables();
    this.state = 'menu';
    this._setupMenuScene();
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.sound.stopMusic();
      return true;
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this.lastTime = performance.now();
      this.sound.startMusic();
      return false;
    }
    return false;
  }

  // --- Player Controls ---
  moveLeft() {
    if (this.state !== 'playing') return;
    if (this.lane > 0) {
      this.prevLane = this.lane;
      this.lane -= 1;
      this.lastLaneSwitchTime = performance.now();
      this.sound.playSwipe();
    }
  }

  moveRight() {
    if (this.state !== 'playing') return;
    if (this.lane < 2) {
      this.prevLane = this.lane;
      this.lane += 1;
      this.lastLaneSwitchTime = performance.now();
      this.sound.playSwipe();
    }
  }

  jump() {
    if (this.state !== 'playing') return;
    if (this.boosts.kumys > 0) return; // Already flying!
    if (this.playerY <= this.groundY + 0.14) {
      const superJump = this.boosts.board > 0;
      this.vy = superJump ? 17.6 : 14.8;
      this.isRolling = false;
      this.rollTimer = 0;
      this.sound.playJump();
    }
  }

  roll() {
    if (this.state !== 'playing') return;
    if (this.boosts.kumys > 0) return;
    if (this.playerY > this.groundY + 0.25) {
      // Classic Subway Surfers fast air-slam!
      this.vy = -36;
    }
    this.isRolling = true;
    this.rollTimer = 0.68;
    this.sound.playRoll();
  }

  activateOwnedBoost(type) {
    if (this.state !== 'playing') return false;
    if (!this.storage.consumeBoost(type)) {
      this._emitToast(`Нет зарядов «${BOOST_CONFIG[type].name}»! Купи в магазине.`);
      return false;
    }
    this._applyBoost(type);
    this._emitHUD();
    return true;
  }

  _applyBoost(type) {
    const duration = this.storage.getBoostDuration(type);
    this.boosts[type] = Math.max(this.boosts[type], duration);
    this.sound.playBoost(type);

    if (type === 'kumys') {
      this.isRolling = false;
      this.rollTimer = 0;
      this.vy = 0;
      this._emitToast('🥛 ТУРБО КУМЫС! Полетели над Альфардами!');
      // Spawn a rich sky-line of bonus Pindosh Coins!
      this._spawnSkyCoinTrail();
    } else if (type === 'magnet') {
      this._emitToast('🌐 МАГНИТ БАЙТЕРЕКА! Все Пиндош Коины летят к тебе + x2!');
    } else if (type === 'board') {
      this._emitToast('🛹 БРОНЕ-БОРД «АСТАНА»! Щит от Альфардов + Супер-Прыжок!');
    }
    this._spawnParticles(this.playerX, this.playerY + 1.2, 0, BOOST_CONFIG[type].color, 18);
  }

  _spawnSkyCoinTrail() {
    const lane = this.lane;
    for (let i = 0; i < 22; i++) {
      const z = -12 - i * 3.4;
      const trailLane = (i % 10 < 5) ? lane : (lane === 1 ? 0 : 1);
      this._spawnCoin(LANE_X[trailLane], 6.4, z);
    }
  }

  _spawnCoin(x, y, z) {
    const mesh = createPindoshCoinMesh();
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.coins.push({ mesh, x, y, z, collected: false });
  }

  _spawnBoostPickup(type, lane, y, z) {
    const mesh = createBoostPickupMesh(type);
    mesh.position.set(LANE_X[lane], y, z);
    this.scene.add(mesh);
    this.boostPickups.push({ mesh, type, lane, y, z, collected: false });
  }

  _spawnWave(z) {
    this.spawnCounter++;

    // Guaranteed solvable lane layout!
    // Choose 0, 1, or 2 lanes to have Toyota Alphards; always keep >=1 lane passable!
    const lanes = [0, 1, 2];
    const roll = Math.random();
    const openLane = lanes[Math.floor(Math.random() * 3)];

    // Decide obstacle per lane
    for (const lane of lanes) {
      if (lane === openLane) {
        // Put either open road with Pindosh Coin line, jump barrier, or high roll sign
        const sub = Math.random();
        if (sub < 0.42) {
          // Pure coin line!
          for (let i = 0; i < 5; i++) {
            this._spawnCoin(LANE_X[lane], 0.95, z - i * 2.5 + 4);
          }
        } else if (sub < 0.72) {
          // Low jumpable Astana barrier + coin arc over it!
          const mesh = createLowBarrier();
          mesh.position.set(LANE_X[lane], 0, z);
          this.scene.add(mesh);
          this.obstacles.push({
            type: 'low',
            mesh,
            lane,
            z,
            halfLen: 0.45,
            height: 1.05
          });
          for (let i = -2; i <= 2; i++) {
            const arcY = 2.45 - Math.abs(i) * 0.42;
            this._spawnCoin(LANE_X[lane], arcY, z + i * 1.9);
          }
        } else {
          // High roll-under Astana highway sign + coins underneath!
          const mesh = createHighBarrier();
          mesh.position.set(LANE_X[lane], 0, z);
          this.scene.add(mesh);
          this.obstacles.push({
            type: 'high',
            mesh,
            lane,
            z,
            halfLen: 0.5,
            clearanceY: 1.35
          });
          for (let i = -1; i <= 1; i++) {
            this._spawnCoin(LANE_X[lane], 0.72, z + i * 2.2);
          }
        }
        continue;
      }

      // Non-open lane: Toyota Alphard (parked, ramped, or moving!) or barrier
      const obstacleChoice = Math.random();
      if (obstacleChoice < 0.76) {
        const isMoving = this.distance > 120 && Math.random() < 0.34;
        const withRamp = !isMoving && Math.random() < 0.42;
        const alphard = this.alphardFactory.createAlphard({
          moving: isMoving,
          withRamp
        });
        alphard.mesh.position.set(LANE_X[lane], 0, z);
        this.scene.add(alphard.mesh);

        this.obstacles.push({
          type: 'alphard',
          mesh: alphard.mesh,
          wheels: alphard.wheels,
          lane,
          z,
          halfLen: alphard.length * 0.5,
          height: alphard.height,
          rampLength: alphard.rampLength,
          moving: isMoving,
          extraSpeed: isMoving ? 11 + Math.random() * 5 : 0,
          honked: false
        });

        // Put Pindosh Coins on top of ramped Alphard roofs!
        if (withRamp || Math.random() < 0.45) {
          for (let i = -1; i <= 1; i++) {
            this._spawnCoin(LANE_X[lane], alphard.height + 0.9, z + i * 2.0);
          }
        }
      } else if (roll < 0.5) {
        const mesh = createLowBarrier();
        mesh.position.set(LANE_X[lane], 0, z);
        this.scene.add(mesh);
        this.obstacles.push({
          type: 'low',
          mesh,
          lane,
          z,
          halfLen: 0.45,
          height: 1.05
        });
      }
    }

    // Periodically spawn one of our 3 cool Astana Boosts!
    if (this.spawnCounter % 5 === 0) {
      const types = ['kumys', 'magnet', 'board'];
      const chosen = types[Math.floor(Math.random() * types.length)];
      this._spawnBoostPickup(chosen, openLane, 1.3, z - 8);
    }
  }

  _spawnParticles(x, y, z, colorHex, count = 12) {
    const color = new THREE.Color(colorHex);
    const geo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 9,
        vy: 2 + Math.random() * 7,
        vz: (Math.random() - 0.5) * 9,
        life: 0.55 + Math.random() * 0.4
      });
    }
  }

  _spawnConfetti(centerZ = 0) {
    const palette = [0x00e5ff, 0xffd600, 0xff4081, 0x69f0ae, 0xffffff];
    const geo = new THREE.PlaneGeometry(0.28, 0.16);
    for (let i = 0; i < 65; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: palette[i % palette.length],
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        (Math.random() - 0.5) * 9,
        2.5 + Math.random() * 5,
        centerZ + (Math.random() - 0.5) * 6
      );
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 4,
        vy: 2 + Math.random() * 4,
        vz: (Math.random() - 0.5) * 4,
        life: 2.2 + Math.random() * 1.4,
        spin: true
      });
    }
  }

  _triggerShieldSmash() {
    this.boosts.board = 0;
    this.invulnerableTimer = 1.65;
    this.cameraShake = 0.55;
    this.sound.playShieldBreak();
    this._emitToast('💥 Броне-Борд спас от Альфарда!');
    this._spawnParticles(this.playerX, this.playerY + 1.0, 0, '#00e5ff', 28);
    this._spawnParticles(this.playerX, this.playerY + 1.0, 0, '#ffd600', 18);

    // Clear obstacles immediately near player so recovery is clean
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      if (Math.abs(o.z) < 16) {
        this.scene.remove(o.mesh);
        this.obstacles.splice(i, 1);
      }
    }
  }

  _triggerStumble(pushBackLane) {
    if (this.invulnerableTimer > 0) return;
    if (this.chaserCloseTimer > 0.25) {
      // Stumbled twice while chaser was already on our heels -> CAUGHT!
      this._triggerGameOver('Он догнал тебя после спотыкания!');
      return;
    }
    this.lane = pushBackLane;
    this.chaserCloseTimer = 6.0;
    this.invulnerableTimer = 0.85;
    this.cameraShake = 0.35;
    this.sound.playStumble();
    this._emitToast('⚠️ Задел Альфард! Преследователь прямо за спиной!');
  }

  _triggerGameOver(reason = 'Попался преследователю!') {
    this.state = 'gameover';
    this.sound.stopMusic();
    this.sound.playCaught();
    this.cameraShake = 0.45;

    // Position Photo 2 Chaser right beside Zhanarys facing camera!
    this.hero.root.rotation.set(0, 0.25, 0);
    this.chaser.root.visible = true;
    this.chaser.root.position.set(this.playerX + 1.05, Math.max(0, this.groundY), 0.35);
    this.chaser.root.rotation.set(0, -0.35, 0);

    const summary = {
      score: Math.floor(this.score),
      distance: Math.floor(this.distance),
      coinsCollected: this.runCoins,
      reachedMamyr: false,
      reason
    };
    this.storage.recordRun(summary);
    if (this.callbacks.onGameOver) this.callbacks.onGameOver(summary);
  }

  _triggerVictory() {
    this.state = 'victory';
    this.sound.stopMusic();
    this.sound.playVictory();
    this._spawnConfetti(0);

    // Face camera celebrating in front of Cafe Mamyr!
    this.playerY = 0;
    this.hero.root.position.set(0, 0, 0);
    this.hero.root.rotation.set(0, 0, 0);

    // Chaser stops panting behind the finish line!
    this.chaser.root.visible = true;
    this.chaser.root.position.set(-1.9, 0, 4.2);
    this.chaser.root.rotation.set(0, 0.3, 0);

    const bonusCoins = 500;
    this.runCoins += bonusCoins;

    const summary = {
      score: Math.floor(this.score) + 2500,
      distance: Math.floor(this.distance),
      coinsCollected: this.runCoins,
      bonusCoins,
      reachedMamyr: true
    };
    this.storage.recordRun(summary);
    if (this.callbacks.onVictory) this.callbacks.onVictory(summary);
  }

  _updatePlaying(dt) {
    // Speed escalation as run progresses
    const targetBaseSpeed = Math.min(35, 20.5 + this.distance * 0.0095);
    const boostFactor = this.boosts.kumys > 0 ? 1.55 : (this.boosts.board > 0 ? 1.12 : 1.0);
    this.speed += (targetBaseSpeed * boostFactor - this.speed) * Math.min(1, dt * 4);

    // Advance distance & score
    const dz = this.speed * dt;
    this.distance += dz;
    const scoreMult = this.boosts.magnet > 0 ? 2 : 1;
    this.score += dz * 2.5 * scoreMult;

    // Astana flavor milestones!
    this._checkMilestones();

    // Update timers
    if (this.invulnerableTimer > 0) this.invulnerableTimer -= dt;
    if (this.chaserCloseTimer > 0) this.chaserCloseTimer -= dt;
    if (this.cameraShake > 0) this.cameraShake = Math.max(0, this.cameraShake - dt * 1.8);

    // Boost timers
    for (const key of ['kumys', 'magnet', 'board']) {
      if (this.boosts[key] > 0) {
        this.boosts[key] = Math.max(0, this.boosts[key] - dt);
        if (key === 'kumys' && this.boosts[key] === 0) {
          // Graceful safe landing after Turbo Kumys!
          this.invulnerableTimer = 1.6;
        }
      }
    }

    // Update hero attachment visibility
    this.hero.attachments.jetpack.visible = this.boosts.kumys > 0;
    this.hero.attachments.magnet.visible = this.boosts.magnet > 0;
    this.hero.attachments.board.visible = this.boosts.board > 0 && this.boosts.kumys <= 0;

    // Horizontal lane interpolation + banking tilt
    const targetX = LANE_X[this.lane];
    const prevX = this.playerX;
    this.playerX += (targetX - this.playerX) * Math.min(1, dt * 16);
    const vx = (this.playerX - prevX) / Math.max(dt, 0.001);
    this.hero.root.rotation.z = THREE.MathUtils.clamp(-vx * 0.024, -0.28, 0.28);

    // Roll timer
    if (this.isRolling) {
      this.rollTimer -= dt;
      if (this.rollTimer <= 0) {
        this.isRolling = false;
      }
    }

    // Scroll Astana world
    this.environment.update(dt, this.speed);

    // Spawn Cafe Mamyr Goal when approaching 1500m!
    if (!this.endlessMode && !this.mamyrSpawned && this.distance >= GOAL_DISTANCE - 135) {
      this.mamyrSpawned = true;
      this.mamyrGoalMesh = createCafeMamyrGoal();
      const remainingZ = -(GOAL_DISTANCE - this.distance);
      this.mamyrGoalMesh.position.set(0, 0, remainingZ);
      this.scene.add(this.mamyrGoalMesh);
      this._emitToast('🍜 КАФЕ «МАМЫР» УЖЕ ВИДНО ВПЕРЕДИ!');
    }

    // Move Cafe Mamyr toward player
    if (this.mamyrGoalMesh) {
      this.mamyrGoalMesh.position.z += dz;
      if (!this.endlessMode && this.mamyrGoalMesh.position.z >= -1.2) {
        this._triggerVictory();
        return;
      }
    }

    // Spawn new obstacle waves (stop spawning inside Cafe Mamyr finish approach!)
    this.nextSpawnZ += dz;
    const allowSpawn = this.endlessMode || !this.mamyrSpawned;
    while (allowSpawn && this.nextSpawnZ > -135) {
      this._spawnWave(this.nextSpawnZ - 21);
      this.nextSpawnZ -= Math.max(16.5, 22 - this.distance * 0.003);
    }

    // Move obstacles & compute dynamic groundY (for Alphard ramps & rooftops!)
    let currentGroundY = 0;

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      const obsDz = dz + (o.extraSpeed || 0) * dt;
      o.z += obsDz;
      o.mesh.position.z = o.z;

      // Spin oncoming Toyota Alphard wheels + honk when close!
      if (o.type === 'alphard' && o.moving) {
        if (o.wheels) {
          for (const w of o.wheels) w.rotation.x += obsDz * 0.8;
        }
        if (!o.honked && o.z > -22 && o.z < -10 && o.lane === this.lane) {
          o.honked = true;
          this.sound.playAlphardHorn();
        }
      }

      // Cleanup passed obstacles
      if (o.z > 20) {
        this.scene.remove(o.mesh);
        this.obstacles.splice(i, 1);
        continue;
      }

      // Skip collision during Turbo Kumys flight
      if (this.boosts.kumys > 0) continue;

      const dx = Math.abs(this.playerX - LANE_X[o.lane]);
      if (dx > 1.12) continue;

      if (o.type === 'alphard') {
        const zFront = o.z + o.halfLen; // Front bumper facing player (+Z)
        const zBack = o.z - o.halfLen;  // Rear bumper (-Z)

        // Check ramp climb first!
        if (o.rampLength > 0 && 0 >= zFront - 0.2 && 0 <= zFront + o.rampLength) {
          const t = 1 - Math.max(0, Math.min(1, (0 - zFront) / o.rampLength));
          const rampHeight = t * o.height;
          if (rampHeight > currentGroundY) currentGroundY = rampHeight;
          continue;
        }

        // Over or inside Alphard body
        if (0 >= zBack - 0.35 && 0 <= zFront + 0.35) {
          if (this.playerY >= o.height - 0.58) {
            // Running safely on top of the Toyota Alphard roof!
            if (o.height > currentGroundY) currentGroundY = o.height;
          } else if (this.invulnerableTimer <= 0) {
            if (this.boosts.board > 0) {
              this._triggerShieldSmash();
              return;
            }
            // Did player just swipe sideways into the side of the Alphard?
            const justSwiped = performance.now() - this.lastLaneSwitchTime < 260;
            if (justSwiped && 0 < zFront - 0.35) {
              this._triggerStumble(this.prevLane);
            } else {
              this._triggerGameOver('Влетел в Тойота Альфард! Преследователь тут как тут!');
              return;
            }
          }
        }
      } else if (o.type === 'low') {
        if (Math.abs(o.z) < o.halfLen + 0.42) {
          if (this.playerY < o.height - 0.15 && this.invulnerableTimer <= 0) {
            if (this.boosts.board > 0) {
              this._triggerShieldSmash();
              return;
            }
            this._triggerGameOver('Споткнулся об ограждение «Астана Жол»!');
            return;
          }
        }
      } else if (o.type === 'high') {
        if (Math.abs(o.z) < o.halfLen + 0.38) {
          const hitStanding = !this.isRolling && this.playerY < 2.25;
          if (hitStanding && this.invulnerableTimer <= 0) {
            if (this.boosts.board > 0) {
              this._triggerShieldSmash();
              return;
            }
            this._triggerGameOver('Ударился о дорожный знак! Надо было катиться вниз!');
            return;
          }
        }
      }
    }

    this.groundY = currentGroundY;

    // Vertical Physics (Jetpack flight vs normal gravity)
    if (this.boosts.kumys > 0) {
      this.playerY += (6.2 - this.playerY) * Math.min(1, dt * 6);
      this.vy = 0;
    } else {
      this.vy -= 38 * dt;
      this.playerY += this.vy * dt;
      if (this.playerY <= this.groundY) {
        this.playerY = this.groundY;
        this.vy = 0;
      }
    }

    // Apply hero position & blink when invulnerable
    this.hero.root.position.set(this.playerX, this.playerY, 0);
    if (this.invulnerableTimer > 0) {
      this.hero.root.visible = Math.floor(this.invulnerableTimer * 18) % 2 === 0;
    } else {
      this.hero.root.visible = true;
    }

    // Animate hero state
    let heroState = 'run';
    if (this.boosts.kumys > 0) heroState = 'fly';
    else if (this.isRolling) heroState = 'roll';
    else if (this.playerY > this.groundY + 0.25) heroState = 'jump';
    else if (this.boosts.board > 0) heroState = 'board';
    this.hero.updateAnimation(dt, heroState);

    // Update Photo 2 Chaser behind player!
    const chaserTargetZ = this.chaserCloseTimer > 0 ? 2.8 : 11.5;
    this.chaserZ += (chaserTargetZ - this.chaserZ) * Math.min(1, dt * 3.5);
    this.chaser.root.position.x += (this.playerX - this.chaser.root.position.x) * Math.min(1, dt * 7);
    this.chaser.root.position.y += (Math.min(this.playerY, 2.4) - this.chaser.root.position.y) * Math.min(1, dt * 6);
    this.chaser.root.position.z = this.chaserZ;
    this.chaser.root.visible = this.chaserZ < 10.5 && this.boosts.kumys <= 0;
    this.chaser.updateAnimation(dt, 'run');

    // Update Pindosh Coins (rotation, Baiterek Magnet pull, pickup!)
    const magnetOn = this.boosts.magnet > 0;
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.z += dz;
      c.mesh.rotation.y += dt * 3.5;

      if (magnetOn && c.z > -20 && c.z < 4) {
        c.x += (this.playerX - c.x) * Math.min(1, dt * 13);
        c.y += (this.playerY + 1.15 - c.y) * Math.min(1, dt * 13);
        c.z += (0 - c.z) * Math.min(1, dt * 10);
      }

      c.mesh.position.set(c.x, c.y, c.z);

      // Pickup check
      const distSq =
        (c.x - this.playerX) ** 2 +
        (c.y - (this.playerY + 1.0)) ** 2 +
        (c.z - 0) ** 2;

      if (distSq < (magnetOn ? 2.3 : 1.55)) {
        this.runCoins += 1;
        this.score += 10 * scoreMult;
        this.sound.playCoin();
        this._spawnParticles(c.x, c.y, c.z, '#ffd600', 5);
        this.scene.remove(c.mesh);
        this.coins.splice(i, 1);
        continue;
      }

      if (c.z > 12) {
        this.scene.remove(c.mesh);
        this.coins.splice(i, 1);
      }
    }

    // Update 3D Boost Pickups on road
    for (let i = this.boostPickups.length - 1; i >= 0; i--) {
      const bp = this.boostPickups[i];
      bp.z += dz;
      bp.mesh.position.set(
        LANE_X[bp.lane],
        bp.y + Math.sin(performance.now() * 0.005) * 0.22,
        bp.z
      );
      bp.mesh.rotation.y += dt * 2.4;

      const distSq =
        (LANE_X[bp.lane] - this.playerX) ** 2 +
        (bp.y - (this.playerY + 1.0)) ** 2 +
        (bp.z - 0) ** 2;

      if (distSq < 2.2) {
        this._applyBoost(bp.type);
        this.scene.remove(bp.mesh);
        this.boostPickups.splice(i, 1);
        continue;
      }

      if (bp.z > 12) {
        this.scene.remove(bp.mesh);
        this.boostPickups.splice(i, 1);
      }
    }

    // Dynamic Subway Surfers chase camera
    const shakeX = this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShake : 0;
    const shakeY = this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShake : 0;
    const camTargetX = this.playerX * 0.62 + shakeX;
    const camTargetY = 4.55 + this.playerY * 0.72 + (this.boosts.kumys > 0 ? 1.4 : 0) + shakeY;
    const camTargetZ = 7.6 + (this.boosts.kumys > 0 ? 1.2 : 0);

    this.camera.position.x += (camTargetX - this.camera.position.x) * Math.min(1, dt * 8);
    this.camera.position.y += (camTargetY - this.camera.position.y) * Math.min(1, dt * 7);
    this.camera.position.z += (camTargetZ - this.camera.position.z) * Math.min(1, dt * 6);
    this.camera.lookAt(this.playerX * 0.35, 1.55 + this.playerY * 0.65, -13);

    this._emitHUD();
  }

  _checkMilestones() {
    if (this.endlessMode) return;
    const marks = [
      [300, '🗼 Пролетаем Байтерек!'],
      [750, '🍲 Половина пути! Уже пахнет пловом из Мамыра!'],
      [1150, '🔥 Мкр. Шубар близко! Жми на газ!']
    ];
    for (const [m, text] of marks) {
      if (this.distance >= m && !this.milestonesHit.has(m)) {
        this.milestonesHit.add(m);
        this._emitToast(text);
      }
    }
  }

  _updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vy -= (p.spin ? 3.5 : 16) * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      if (p.spin) {
        p.mesh.rotation.x += dt * 7;
        p.mesh.rotation.y += dt * 6;
      } else {
        p.mesh.scale.setScalar(Math.max(0.01, p.life * 1.4));
      }
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }
  }

  _emitHUD() {
    if (this.callbacks.onHUD) {
      this.callbacks.onHUD({
        score: Math.floor(this.score),
        runCoins: this.runCoins,
        distance: Math.floor(this.distance),
        goalDistance: GOAL_DISTANCE,
        endlessMode: this.endlessMode,
        chaserDanger: this.chaserCloseTimer > 0.25 && this.boosts.kumys <= 0,
        boosts: { ...this.boosts }
      });
    }
  }

  _emitToast(text) {
    if (this.callbacks.onToast) this.callbacks.onToast(text);
  }

  _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  _loop(now) {
    requestAnimationFrame(this._loop);
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    if (this.state === 'menu') {
      this.hero.updateAnimation(dt, 'idle');
      this.chaser.updateAnimation(dt, 'idle');
      const t = now * 0.0007;
      this.camera.position.set(1.45 + Math.sin(t) * 0.45, 2.3 + Math.cos(t * 1.3) * 0.1, 5.05);
      this.camera.lookAt(0, 1.5, -0.3);
    } else if (this.state === 'playing') {
      this._updatePlaying(dt);
    } else if (this.state === 'gameover') {
      this.hero.updateAnimation(dt, 'caught');
      this.chaser.updateAnimation(dt, 'celebrate');
      const targetX = this.playerX + 0.55;
      this.camera.position.x += (targetX - this.camera.position.x) * Math.min(1, dt * 4);
      this.camera.position.y += (2.35 + this.groundY - this.camera.position.y) * Math.min(1, dt * 4);
      this.camera.position.z += (4.8 - this.camera.position.z) * Math.min(1, dt * 4);
      this.camera.lookAt(this.playerX + 0.45, 1.5 + this.groundY, 0.15);
    } else if (this.state === 'victory') {
      this.hero.updateAnimation(dt, 'celebrate');
      this.chaser.updateAnimation(dt, 'caught');
      const t = now * 0.0008;
      this.camera.position.x += (Math.sin(t) * 2.2 - this.camera.position.x) * Math.min(1, dt * 4);
      this.camera.position.y += (2.8 - this.camera.position.y) * Math.min(1, dt * 4);
      this.camera.position.z += (6.2 - this.camera.position.z) * Math.min(1, dt * 4);
      this.camera.lookAt(0, 2.0, -2.5);
    }

    this._updateParticles(dt);
    this.renderer.render(this.scene, this.camera);
  }
}
