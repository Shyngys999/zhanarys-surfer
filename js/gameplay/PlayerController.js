import * as THREE from 'three';
import { buildRiggedCharacter } from '../world/CharacterBuilder.js';

export const LANE_X = [-2.65, 0, 2.65];

/**
 * Real Subway Surfers SkinnedMesh Player Controller (inspired directly by SYBO & DanielLin0516/SUBWAY-SURFERS):
 * - Drives real Mixamo skeletal AnimationMixer (`idle`, `run`, `walk`)
 * - Exact Subway Surfers damped-spring lane lean + 20° yaw turn (`stiff: 700/1000, damp: 0.7/0.62`)
 * - Squash-and-stretch on landing + 360° roll flip + sideways hoverboard kickflip + Turbo Kumys superhero pose!
 */
export class PlayerController {
  constructor(scene, runnerGltf, particles, audio) {
    this.scene = scene;
    this.particles = particles;
    this.audio = audio;

    this.char = buildRiggedCharacter(runnerGltf, { isHero: true });
    this.scene.add(this.char.root);
    this.scene.add(this.char.blobShadow);

    this.reset();
  }

  reset() {
    this.lane = 1;
    this.prevLane = 1;
    this.x = 0;
    this.y = 0;
    this.vy = 0;
    this.groundY = 0;
    this.coyoteTimer = 0;

    this.isRolling = false;
    this.rollTimer = 0;
    this.rollDuration = 0.62;

    this.launchTimer = 0;
    this.stumbleTimer = 0;
    this.invulnerableTimer = 0;
    this.lastLaneSwitchTime = -999;

    // Exact Subway Surfers damped-spring lean & yaw state!
    this.lean = 0;
    this.leanV = 0;
    this.yaw = 0;
    this.yawV = 0;
    this.squash = 0;

    this.boardFlipAngle = 0;
    this.wasGrounded = true;
    this.menuT = 0;
    this.stepDustTimer = 0;
    this.jetTrailTimer = 0;

    this.boosts = { kumys: 0, magnet: 0, board: 0 };

    this.char.root.visible = true;
    this.char.root.position.set(0, 0, 0);
    this.char.root.rotation.set(0, 0, 0);
    this.char.rig.position.set(0, 0, 0);
    this.char.rig.rotation.set(0, 0, 0);
    this.char.rig.scale.set(1, 1, 1);

    if (this.char.attachments.jetpack) this.char.attachments.jetpack.visible = false;
    if (this.char.attachments.magnet) this.char.attachments.magnet.visible = false;
    if (this.char.attachments.board) this.char.attachments.board.visible = false;
    this.char.blobShadow.position.set(0, 0.04, 0);
    this.char.playClip('idle', 0, 1.0);
    this.char.mixer.update(0.05);
  }

  startRun() {
    this.reset();
    this.launchTimer = 0.34;
    this.char.playClip('run', 0.1, 1.35);
    this.particles.emitDustPuff(0, 0, 0, 8);
  }

  moveLeft() {
    if (this.lane <= 0) return false;
    this.prevLane = this.lane;
    this.lane -= 1;
    this.lastLaneSwitchTime = performance.now();
    this.audio.playSwipe();
    if (this.y <= this.groundY + 0.15 && this.boosts.kumys <= 0) {
      this.particles.emitDustPuff(this.x, this.y, 0, 4);
    }
    return true;
  }

  moveRight() {
    if (this.lane >= 2) return false;
    this.prevLane = this.lane;
    this.lane += 1;
    this.lastLaneSwitchTime = performance.now();
    this.audio.playSwipe();
    if (this.y <= this.groundY + 0.15 && this.boosts.kumys <= 0) {
      this.particles.emitDustPuff(this.x, this.y, 0, 4);
    }
    return true;
  }

  canJump() {
    if (this.boosts.kumys > 0) return false;
    return this.y <= this.groundY + 0.16 || this.coyoteTimer > 0;
  }

  jump() {
    if (!this.canJump()) return false;
    const superJump = this.boosts.board > 0;
    this.vy = superJump ? 18.8 : 16.0;
    this.coyoteTimer = 0;
    this.isRolling = false;
    this.rollTimer = 0;

    this.squash = -0.14; // Vertical stretch on takeoff!
    if (superJump) this.boardFlipAngle = Math.PI * 2;

    this.audio.playJump(superJump);
    this.particles.emitDustPuff(this.x, this.groundY, 0, 6);
    return true;
  }

  roll() {
    if (this.boosts.kumys > 0) return false;
    if (this.y > this.groundY + 0.25) {
      this.vy = -40;
    }
    this.isRolling = true;
    this.rollTimer = this.rollDuration;
    this.boardFlipAngle = 0;
    this.audio.playRoll();
    return true;
  }

  triggerStumble(pushBackLane) {
    this.lane = pushBackLane;
    this.stumbleTimer = 0.45;
    this.invulnerableTimer = 0.9;
    this.squash = 0.18;
    this.particles.emitBurst(this.x, this.y + 1.1, 0, '#ffca28', 10, 6);
  }

  _stepSpring(dt, target, k, kv, stiff, damp) {
    const c = 2 * Math.sqrt(stiff) * damp;
    let t = Math.min(dt, 0.05);
    while (t > 0) {
      const h = Math.min(t, 1 / 120);
      this[kv] += (stiff * (target - this[k]) - c * this[kv]) * h;
      this[k] += this[kv] * h;
      t -= h;
    }
  }

  updateMenu(dt) {
    this.menuT += dt;
    this.char.playClip('idle', 0.25, 1.0);
    this.char.root.position.set(0, 0, 0);
    this.char.root.rotation.set(0, Math.sin(this.menuT * 0.65) * 0.18, 0);
    this.char.rig.position.set(0, 0, 0);
    this.char.rig.rotation.set(0, 0, 0);
    this.char.rig.scale.set(1, 1, 1);
    this.char.mixer.update(dt);
  }

  updateStaticPose(dt, mode) {
    this.menuT += dt;
    if (mode === 'celebrate') {
      this.char.playClip('idle', 0.15, 1.4);
      const hop = Math.abs(Math.sin(this.menuT * 7)) * 0.42;
      this.char.rig.position.set(0, hop, 0);
      this.char.rig.rotation.set(0, Math.sin(this.menuT * 3) * 0.2, 0);
    } else {
      this.char.playClip('idle', 0.15, 0.6);
      this.char.rig.position.set(0, 0, 0);
      this.char.rig.rotation.set(0.18, 0, 0);
    }
    this.char.rig.scale.set(1, 1, 1);
    this.char.mixer.update(dt);
  }

  updatePhysics(dt, currentGroundY, speed, inputManager) {
    this.groundY = currentGroundY;

    if (this.launchTimer > 0) this.launchTimer = Math.max(0, this.launchTimer - dt);
    if (this.stumbleTimer > 0) this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);
    if (this.invulnerableTimer > 0) this.invulnerableTimer = Math.max(0, this.invulnerableTimer - dt);

    for (const key of ['kumys', 'magnet', 'board']) {
      if (this.boosts[key] > 0) {
        this.boosts[key] = Math.max(0, this.boosts[key] - dt);
        if (key === 'kumys' && this.boosts[key] === 0) {
          this.invulnerableTimer = 1.65;
        }
      }
    }

    // Smooth Subway Surfers lane movement + exact damped-spring lean & 20° yaw!
    const targetX = LANE_X[this.lane];
    const toGo = targetX - this.x;
    this.x += toGo * Math.min(1, dt * 18);

    const dir = Math.abs(toGo) > 0.28 ? Math.sign(toGo) : 0;
    const airFactor = this.y <= this.groundY + 0.15 ? 1 : 0.65;
    this._stepSpring(dt, dir * airFactor, 'lean', 'leanV', 700, 0.7);
    this._stepSpring(dt, dir * 0.4 * airFactor, 'yaw', 'yawV', 1000, 0.62);

    if (this.isRolling) {
      this.rollTimer -= dt;
      if (this.rollTimer <= 0) this.isRolling = false;
    }

    // Vertical physics
    if (this.boosts.kumys > 0) {
      this.y += (6.2 - this.y) * Math.min(1, dt * 6.5);
      this.vy = 0;
      this.wasGrounded = false;
      this.jetTrailTimer -= dt;
      if (this.jetTrailTimer <= 0) {
        this.jetTrailTimer = 0.035;
        this.particles.emitJetpackTrail(this.x, this.y, 0);
      }
    } else {
      if (this.y <= this.groundY + 0.1) this.coyoteTimer = 0.095;
      else if (this.coyoteTimer > 0) this.coyoteTimer -= dt;

      this.vy -= 44 * dt;
      this.y += this.vy * dt;

      if (this.y <= this.groundY) {
        if (!this.wasGrounded && this.vy < -6) {
          this.squash = Math.min(0.22, 0.08 + Math.abs(this.vy) * 0.005);
          this.audio.playLand();
          this.particles.emitDustPuff(this.x, this.groundY, 0, 7);
        }
        this.y = this.groundY;
        this.vy = 0;
        this.wasGrounded = true;

        if (inputManager) {
          const bufferedUp = inputManager.consumeBuffered((a) => a === 'up');
          if (bufferedUp) this.jump();
        }
      } else {
        this.wasGrounded = false;
      }
    }

    // Recover landing squash smoothly
    if (this.squash > 0) this.squash = Math.max(0, this.squash - dt * 1.6);
    else if (this.squash < 0) this.squash = Math.min(0, this.squash + dt * 1.4);

    // Position & orient root (faces -Z forward during run!)
    this.char.root.position.set(this.x, this.y, 0);
    if (this.launchTimer > 0) {
      const p = 1 - this.launchTimer / 0.34;
      this.char.root.rotation.y = p * Math.PI;
    } else {
      this.char.root.rotation.y = Math.PI - this.yaw;
    }
    this.char.root.rotation.z = -this.lean * 0.22;

    const sq = this.squash;
    this.char.root.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
    this.char.root.visible =
      this.invulnerableTimer <= 0 || Math.floor(this.invulnerableTimer * 18) % 2 === 0;

    // Grounded blob shadow tracking surface beneath runner
    this.char.blobShadow.position.set(this.x, this.groundY + 0.04, 0);
    const heightAbove = Math.max(0, this.y - this.groundY);
    this.char.blobShadow.scale.setScalar(Math.max(0.32, 1.0 - heightAbove * 0.11));
    this.char.blobShadow.visible = this.boosts.kumys <= 0;

    // Boost visuals
    const { jetpack, jetFlames, magnet, board, shield } = this.char.attachments;
    if (jetpack) jetpack.visible = this.boosts.kumys > 0;
    if (magnet) {
      magnet.visible = this.boosts.magnet > 0;
      if (magnet.visible) magnet.rotation.y += dt * 4.5;
    }
    if (board) board.visible = this.boosts.board > 0 && this.boosts.kumys <= 0;

    // Drive Mixamo skeletal animations + dynamic procedural overlays (roll flip, jetpack pose, hoverboard stance!)
    const rig = this.char.rig;
    rig.position.set(0, 0, 0);
    rig.rotation.set(0, 0, 0);

    if (this.boosts.kumys > 0) {
      this.char.playClip('idle', 0.12, 0.5);
      rig.position.y = Math.sin(performance.now() * 0.01) * 0.08;
      rig.rotation.x = 0.95; // Superhero flight angle!
      if (jetFlames) {
        for (const f of jetFlames) f.scale.set(1, 0.75 + Math.random() * 0.7, 1);
      }
    } else if (this.isRolling) {
      this.char.playClip('run', 0.06, 0.4);
      const p = 1 - Math.max(0, this.rollTimer / this.rollDuration);
      rig.position.y = 0.65;
      rig.rotation.x = p * Math.PI * 2;
    } else if (this.boosts.board > 0) {
      this.char.playClip('idle', 0.12, 0.8);
      rig.position.y = 0.16 + Math.sin(performance.now() * 0.009) * 0.035;
      this.char.modelHolder.rotation.y = Math.PI + 0.85; // Sideways skater stance!
      if (shield) shield.rotation.y += dt * 1.8;
      if (this.boardFlipAngle > 0.02) {
        this.boardFlipAngle = Math.max(0, this.boardFlipAngle - dt * 11);
        board.rotation.y = this.boardFlipAngle;
      } else {
        board.rotation.y = 0;
      }
    } else {
      this.char.modelHolder.rotation.y = Math.PI;
      if (this.y > this.groundY + 0.25) {
        // Mid-air athletic hurdle pose using slowed run stride!
        this.char.playClip('run', 0.08, 0.45);
        rig.rotation.x = 0.12;
      } else {
        // Full speed Mixamo motion-captured sprint scaled dynamically to track velocity!
        this.char.playClip('run', 0.1, 0.95 + speed / 22);
        this.stepDustTimer -= dt;
        if (this.stepDustTimer <= 0) {
          this.stepDustTimer = 0.22;
          this.particles.emitDustPuff(this.x, this.groundY, 0.25, 2);
        }
      }
    }

    if (this.boosts.board <= 0) {
      this.char.modelHolder.rotation.y = Math.PI;
    }

    this.char.mixer.update(dt);
  }
}
