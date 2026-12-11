import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CurvedWorldController } from './CurvedWorld.js';
import { InputManager } from './InputManager.js';
import { BOOST_CONFIG } from './SaveSystem.js';
import { AstanaTrack, createCafeMamyrGoal } from '../world/AstanaTrack.js';
import { AlphardBuilder } from '../world/AlphardBuilder.js';
import { ParticleSystem } from '../world/ParticleSystem.js';
import { PlayerController, LANE_X } from '../gameplay/PlayerController.js';
import { ChaserController } from '../gameplay/ChaserController.js';
import { TrackChunkManager } from '../gameplay/TrackChunkManager.js';
import { CameraRig } from '../gameplay/CameraRig.js';

export const GOAL_DISTANCE = 1500;

/**
 * Main Subway Surfers-architected 3D Game Engine:
 * - Real Mixamo rigged SkinnedMesh characters + AnimationMixer
 * - Real CC0 sculpted 3D vehicles (dressed as VIP Toyota Alphards with clearcoat PBR)
 * - PMREM RoomEnvironment IBL reflections + PCFSoftShadowMap real shadows
 * - CurvedWorld GPU vertex shader + Zero-GC pooled coins & particles + 185ms input buffer
 */
export class ZhanarysEngine {
  constructor({ canvas, assets, storage, audio, callbacks }) {
    this.canvas = canvas;
    this.assets = assets;
    this.storage = storage;
    this.audio = audio;
    this.callbacks = callbacks || {};

    this.state = 'menu';
    this.endlessMode = false;

    const isMobile = Math.min(window.innerWidth, window.innerHeight) < 600;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Scene & sunlit Astana sky haze
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xc0edff, 62, 175);

    // Real PBR Environment Map Reflections (makes car clearcoat, chrome grilles, & gold coins gleam!)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.2,
      280
    );

    this._setupStylizedLighting(isMobile);

    // Core subsystems
    this.curvedWorld = new CurvedWorldController();
    this.cameraRig = new CameraRig(this.camera);
    this.track = new AstanaTrack(this.scene);
    this.particles = new ParticleSystem(this.scene);
    this.alphardBuilder = new AlphardBuilder(assets);
    this.chunks = new TrackChunkManager(this.scene, this.alphardBuilder);
    this.player = new PlayerController(this.scene, assets.runner, this.particles, this.audio);
    this.chaser = new ChaserController(this.scene, assets.runner);

    this.mamyrGoalMesh = null;
    this.mamyrSpawned = false;
    this.milestonesHit = new Set();

    // Input Manager with Subway Surfers 185ms Action Buffering!
    this.input = new InputManager(canvas, {
      onAction: (action) => this._handleAction(action),
      onTapCanvas: () => {
        if (this.state === 'menu' && this.callbacks.onCanvasTapInMenu) {
          this.callbacks.onCanvasTapInMenu();
        }
      }
    });

    this._resetRunStats();
    this._enterMenuState();

    this._onResize = this._onResize.bind(this);
    window.addEventListener('resize', this._onResize);

    this.lastTime = performance.now();
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  _setupStylizedLighting(isMobile) {
    // Exact Subway Surfers Three.js sunny lighting + crisp PCFSoftShadowMap!
    const hemi = new THREE.HemisphereLight(0xdcecff, 0x8a7a62, 1.25);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff1dc, 2.0);
    sun.position.set(10, 24, 14);
    sun.target.position.set(0, 0, -14);
    sun.castShadow = true;
    const sz = isMobile ? 1024 : 2048;
    sun.shadow.mapSize.set(sz, sz);
    Object.assign(sun.shadow.camera, {
      left: -16,
      right: 16,
      top: 32,
      bottom: -32,
      near: 2,
      far: 80
    });
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.03;
    this.scene.add(sun, sun.target);

    const rimLight = new THREE.DirectionalLight(0x80e8ff, 0.45);
    rimLight.position.set(-16, 14, -14);
    this.scene.add(rimLight);
  }

  _resetRunStats() {
    this.speed = 21.0;
    this.distance = 0;
    this.score = 0;
    this.runCoins = 0;
    this.nextChunkZ = -26;
    this.mamyrSpawned = false;
    this.milestonesHit.clear();
  }

  _clearGoalMesh() {
    if (this.mamyrGoalMesh) {
      this.scene.remove(this.mamyrGoalMesh);
      this.mamyrGoalMesh = null;
    }
  }

  _enterMenuState() {
    this.state = 'menu';
    this.chunks.clear();
    this.particles.clear();
    this._clearGoalMesh();
    this.player.reset();
    this.chaser.setupMenuPose();
    this.chunks.spawnShowcaseAlphards();
    this.curvedWorld.reset(true);
  }

  startGame() {
    this.audio.unlock();
    this.audio.playWhistleStart();
    this.chunks.clear();
    this.particles.clear();
    this._clearGoalMesh();
    this._resetRunStats();
    this.input.clearQueue();

    this.endlessMode = false;
    this.state = 'playing';

    this.player.startRun();
    this.chaser.startRun();
    this.cameraRig.startLaunchSweep();
    this.curvedWorld.reset(false);

    // Pre-generate smooth rhythmic Astana track ahead
    this.nextChunkZ = -26;
    while (this.nextChunkZ > -150) {
      const depth = this.chunks.spawnNextChunk(this.nextChunkZ, 0);
      this.nextChunkZ -= depth;
    }

    this.audio.startMusic();
    this._emitToast('🏃‍♂️ Беги в Кафе «Мамыр»! Уходи от погони!');
    this._emitHUD();
  }

  continueEndless() {
    if (this.state !== 'victory') return;
    this.endlessMode = true;
    this.state = 'playing';
    this._clearGoalMesh();
    this.input.clearQueue();

    this.player.char.root.rotation.set(0, Math.PI, 0);
    this.player.invulnerableTimer = 2.0;
    this.chaser.startRun();
    this.chaser.closeTimer = 0;

    this.nextChunkZ = -34;
    while (this.nextChunkZ > -150) {
      const depth = this.chunks.spawnNextChunk(this.nextChunkZ, this.distance);
      this.nextChunkZ -= depth;
    }

    this.audio.startMusic();
    this._emitToast('🔥 БЕСКОНЕЧНЫЙ ЗАБЕГ ПО АСТАНЕ!');
  }

  returnToMenu() {
    this.audio.stopMusic();
    this._enterMenuState();
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.audio.stopMusic();
      return true;
    }
    if (this.state === 'paused') {
      this.state = 'playing';
      this.lastTime = performance.now();
      this.audio.startMusic();
      return false;
    }
    return false;
  }

  _handleAction(action) {
    if (action === 'pause') {
      if (this.state === 'playing' || this.state === 'paused') {
        if (this.callbacks.onTogglePauseKey) this.callbacks.onTogglePauseKey();
      }
      return;
    }
    if (this.state !== 'playing') return;

    this.audio.unlock();
    if (action === 'left') {
      this.player.moveLeft();
    } else if (action === 'right') {
      this.player.moveRight();
    } else if (action === 'up') {
      if (this.player.jump()) {
        // Consumed immediately; remove duplicate queued 'up'
        this.input.consumeBuffered((a) => a === 'up');
      }
    } else if (action === 'down') {
      this.player.roll();
    } else if (action === 'kumys' || action === 'magnet' || action === 'board') {
      this.activateOwnedBoost(action);
    }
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
    const dur = this.storage.getBoostDuration(type);
    this.player.boosts[type] = Math.max(this.player.boosts[type], dur);
    this.audio.playBoost(type);
    this.particles.emitBurst(this.player.x, this.player.y + 1.2, 0, BOOST_CONFIG[type].color, 18, 9);

    if (type === 'kumys') {
      this.player.isRolling = false;
      this.player.vy = 0;
      this.chunks.spawnSkyCoinTrail(this.player.lane);
      this._emitToast('🥛 ТУРБО КУМЫС! Полетели над Альфардами!');
    } else if (type === 'magnet') {
      this._emitToast('🌐 МАГНИТ БАЙТЕРЕКА! Все Пиндош Коины + x2 очки!');
    } else if (type === 'board') {
      this._emitToast('🛹 БРОНЕ-БОРД «АСТАНА»! Щит + Супер-Прыжок 360°!');
    }
  }

  _triggerShieldSmash() {
    this.player.boosts.board = 0;
    this.player.invulnerableTimer = 1.65;
    this.cameraRig.addShake(0.6);
    this.audio.playShieldBreak();
    this.particles.emitBurst(this.player.x, this.player.y + 1.0, 0, '#00e5ff', 26, 12);
    this.particles.emitBurst(this.player.x, this.player.y + 1.0, 0, '#ffd600', 18, 10);
    this.chunks.clearObstaclesNearPlayer(17);
    this._emitToast('💥 Броне-Борд спас от Альфарда!');
  }

  _triggerStumble(pushBackLane) {
    if (this.player.invulnerableTimer > 0) return;
    if (this.chaser.isDangerClose) {
      this._triggerGameOver('Он догнал тебя после спотыкания!');
      return;
    }
    this.player.triggerStumble(pushBackLane);
    this.chaser.alertStumble();
    this.cameraRig.addShake(0.36);
    this.audio.playStumble();
    this._emitToast('⚠️ Задел Альфард! Преследователь прямо за спиной!');
  }

  _triggerGameOver(reason) {
    this.state = 'gameover';
    this.audio.stopMusic();
    this.audio.playCaught();
    this.cameraRig.addShake(0.48);

    this.player.char.root.visible = true;
    this.player.char.root.rotation.set(0, 0.25, 0);
    this.chaser.positionCaught(this.player.x, this.player.groundY);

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
    this.audio.stopMusic();
    this.audio.playVictory();
    this.particles.emitConfetti(0);

    this.player.y = 0;
    this.player.char.root.visible = true;
    this.player.char.root.position.set(0, 0, 0);
    this.player.char.root.rotation.set(0, 0, 0);
    this.chaser.positionDefeatedAtMamyr();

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
    // Escalating Subway Surfers velocity curve
    const baseTarget = Math.min(36, 21.0 + this.distance * 0.0098);
    const boostMult = this.player.boosts.kumys > 0 ? 1.55 : (this.player.boosts.board > 0 ? 1.12 : 1.0);
    this.speed += (baseTarget * boostMult - this.speed) * Math.min(1, dt * 4.2);

    const dz = this.speed * dt;
    this.distance += dz;
    const scoreMult = this.player.boosts.magnet > 0 ? 2 : 1;
    this.score += dz * 2.6 * scoreMult;

    this._checkMilestones();
    this.curvedWorld.update(dt, 'playing', this.player.boosts.kumys > 0);
    this.track.update(dt, this.speed);

    // Spawn Cafe Mamyr Goal on final stretch!
    if (!this.endlessMode && !this.mamyrSpawned && this.distance >= GOAL_DISTANCE - 135) {
      this.mamyrSpawned = true;
      this.mamyrGoalMesh = createCafeMamyrGoal();
      this.mamyrGoalMesh.position.set(0, 0, -(GOAL_DISTANCE - this.distance));
      this.scene.add(this.mamyrGoalMesh);
      this._emitToast('🍜 КАФЕ «МАМЫР» УЖЕ ВИДНО ВПЕРЕДИ!');
    }

    if (this.mamyrGoalMesh) {
      this.mamyrGoalMesh.position.z += dz;
      if (!this.endlessMode && this.mamyrGoalMesh.position.z >= -1.2) {
        this._triggerVictory();
        return;
      }
    }

    // Spawn rhythmic Subway Surfers track chunks ahead
    this.nextChunkZ += dz;
    const allowSpawn = this.endlessMode || !this.mamyrSpawned;
    while (allowSpawn && this.nextChunkZ > -145) {
      const depth = this.chunks.spawnNextChunk(this.nextChunkZ, this.distance);
      this.nextChunkZ -= depth;
    }

    // Update obstacles + compute exact surface height under player (road / Alphard ramp / Alphard roof!)
    let currentGroundY = 0;
    const isFlying = this.player.boosts.kumys > 0;

    for (let i = this.chunks.obstacles.length - 1; i >= 0; i--) {
      const o = this.chunks.obstacles[i];
      const obsDz = dz + (o.extraSpeed || 0) * dt;
      o.z += obsDz;
      o.mesh.position.z = o.z;

      if (o.type === 'alphard' && o.moving) {
        if (o.wheels) for (const w of o.wheels) w.rotation.x += obsDz * 0.85;
        if (!o.honked && o.z > -22 && o.z < -10 && o.lane === this.player.lane) {
          o.honked = true;
          this.audio.playAlphardHorn();
        }
      }

      if (o.z > 20) {
        this.scene.remove(o.mesh);
        this.chunks.obstacles.splice(i, 1);
        continue;
      }

      if (isFlying) continue;
      if (Math.abs(this.player.x - LANE_X[o.lane]) > 1.08) continue;

      if (o.type === 'alphard') {
        const zFront = o.z + o.halfLen;
        const zBack = o.z - o.halfLen;

        // Smooth ramp climb onto Toyota Alphard roof!
        if (o.rampLength > 0 && 0 >= zFront - 0.25 && 0 <= zFront + o.rampLength) {
          const t = 1 - Math.max(0, Math.min(1, (0 - zFront) / o.rampLength));
          const rampH = t * o.height;
          if (rampH > currentGroundY) currentGroundY = rampH;
          continue;
        }

        // Over or colliding with Alphard body
        if (0 >= zBack - 0.35 && 0 <= zFront + 0.35) {
          // Generous Subway Surfers rooftop ledge-snap forgiveness!
          if (this.player.y >= o.height - 0.72) {
            if (o.height > currentGroundY) currentGroundY = o.height;
          } else if (this.player.invulnerableTimer <= 0) {
            if (this.player.boosts.board > 0) {
              this._triggerShieldSmash();
              return;
            }
            const justSwiped = performance.now() - this.player.lastLaneSwitchTime < 300;
            if (justSwiped && 0 < zFront - 0.32) {
              this._triggerStumble(this.player.prevLane);
            } else {
              this._triggerGameOver('Влетел в Тойота Альфард! Преследователь тут как тут!');
              return;
            }
          }
        }
      } else if (o.type === 'low') {
        if (Math.abs(o.z) < o.halfLen + 0.4) {
          if (this.player.y < o.height - 0.18 && this.player.invulnerableTimer <= 0) {
            if (this.player.boosts.board > 0) {
              this._triggerShieldSmash();
              return;
            }
            this._triggerGameOver('Споткнулся об ограждение «Астана Жол»!');
            return;
          }
        }
      } else if (o.type === 'high') {
        if (Math.abs(o.z) < o.halfLen + 0.36) {
          if (!this.player.isRolling && this.player.y < 2.25 && this.player.invulnerableTimer <= 0) {
            if (this.player.boosts.board > 0) {
              this._triggerShieldSmash();
              return;
            }
            this._triggerGameOver('Задел дорожный знак! Делай подкат свайпом вниз!');
            return;
          }
        }
      }
    }

    // Step player & chaser Mixamo controllers
    this.player.updatePhysics(dt, currentGroundY, this.speed, this.input);
    this.chaser.updatePlaying(dt, this.player, this.speed);

    // Update pooled Pindosh Coins (spin + Baiterek Magnet suction + golden sparkle pop!)
    const magnetOn = this.player.boosts.magnet > 0;
    for (let i = this.chunks.coins.length - 1; i >= 0; i--) {
      const c = this.chunks.coins[i];
      c.z += dz;
      c.mesh.rotation.y += dt * 3.8;

      if (magnetOn && c.z > -22 && c.z < 4) {
        c.x += (this.player.x - c.x) * Math.min(1, dt * 14);
        c.y += (this.player.y + 1.15 - c.y) * Math.min(1, dt * 14);
        c.z += (0 - c.z) * Math.min(1, dt * 11);
      }

      c.mesh.position.set(c.x, c.y, c.z);

      const distSq =
        (c.x - this.player.x) ** 2 +
        (c.y - (this.player.y + 1.0)) ** 2 +
        c.z * c.z;

      if (distSq < (magnetOn ? 2.4 : 1.65)) {
        this.runCoins += 1;
        this.score += 10 * scoreMult;
        this.audio.playCoin();
        this.particles.emitBurst(c.x, c.y, c.z, '#ffd600', 5, 5.5);
        this.chunks.coinPool.release(c.mesh);
        this.chunks.coins.splice(i, 1);
        continue;
      }

      if (c.z > 12) {
        this.chunks.coinPool.release(c.mesh);
        this.chunks.coins.splice(i, 1);
      }
    }

    // Update 3D Boost Pickups
    const bobPhase = performance.now() * 0.005;
    for (let i = this.chunks.boostPickups.length - 1; i >= 0; i--) {
      const bp = this.chunks.boostPickups[i];
      bp.z += dz;
      bp.mesh.position.set(LANE_X[bp.lane], bp.y + Math.sin(bobPhase) * 0.22, bp.z);
      bp.mesh.rotation.y += dt * 2.5;

      const distSq =
        (LANE_X[bp.lane] - this.player.x) ** 2 +
        (bp.y - (this.player.y + 1.0)) ** 2 +
        bp.z * bp.z;

      if (distSq < 2.25) {
        this._applyBoost(bp.type);
        this.scene.remove(bp.mesh);
        this.chunks.boostPickups.splice(i, 1);
        continue;
      }

      if (bp.z > 12) {
        this.scene.remove(bp.mesh);
        this.chunks.boostPickups.splice(i, 1);
      }
    }

    // Update spring-damped camera
    this.cameraRig.updatePlaying(dt, this.player, this.speed, this.curvedWorld.currentX);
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

  _emitHUD() {
    if (this.callbacks.onHUD) {
      this.callbacks.onHUD({
        score: Math.floor(this.score),
        runCoins: this.runCoins,
        distance: Math.floor(this.distance),
        goalDistance: GOAL_DISTANCE,
        endlessMode: this.endlessMode,
        chaserDanger: this.chaser.isDangerClose && this.player.boosts.kumys <= 0,
        highSpeed: this.speed > 28 || this.player.boosts.kumys > 0,
        boosts: { ...this.player.boosts }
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
    const dt = Math.max(0.001, Math.min((now - this.lastTime) / 1000, 0.05));
    this.lastTime = now;

    if (this.state === 'menu') {
      this.curvedWorld.update(dt, 'menu');
      this.player.updateMenu(dt);
      this.chaser.updateMenu(dt);
      this.cameraRig.updateMenu(dt, now);
    } else if (this.state === 'playing') {
      this._updatePlaying(dt);
    } else if (this.state === 'gameover') {
      this.curvedWorld.update(dt, 'gameover');
      this.player.updateStaticPose(dt, 'caught');
      this.chaser.updateStaticPose(dt, 'celebrate');
      this.cameraRig.updateGameOver(dt, this.player);
    } else if (this.state === 'victory') {
      this.curvedWorld.update(dt, 'victory');
      this.player.updateStaticPose(dt, 'celebrate');
      this.chaser.updateStaticPose(dt, 'exhausted');
      this.cameraRig.updateVictory(dt, now);
    }

    this.particles.update(dt);
    this.renderer.render(this.scene, this.camera);
  }
}
