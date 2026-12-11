import * as THREE from 'three';
import { buildArticulatedCharacter } from '../world/CharacterBuilder.js';

export const LANE_X = [-2.65, 0, 2.65];

/**
 * Authentic Subway Surfers Player Controller:
 * - Articulated 2-joint skeletal animation state machine
 * - Squash & stretch on jump/landing
 * - True 360° forward tuck-roll somersault (instantly jump-cancellable!)
 * - Sideways hoverboard skater stance + 360° jump kickflip!
 * - Coyote time + generous Alphard rooftop ledge-snap
 * - Grounded blob shadow tracking the surface directly underneath
 */
export class PlayerController {
  constructor(scene, particles, audio) {
    this.scene = scene;
    this.particles = particles;
    this.audio = audio;

    this.char = buildArticulatedCharacter({ isHero: true });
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

    // Juice: squash & stretch + hoverboard jump flip + alternate jump styles
    this.scaleX = 1;
    this.scaleY = 1;
    this.jumpStyle = 0;
    this.boardFlipAngle = 0;
    this.wasGrounded = true;
    this.animTime = 0;
    this.stepDustTimer = 0;
    this.jetTrailTimer = 0;

    this.boosts = { kumys: 0, magnet: 0, board: 0 };

    this.char.root.visible = true;
    this.char.root.position.set(0, 0, 0);
    this.char.root.rotation.set(0, 0, 0);
    this.char.rig.position.set(0, 0, 0);
    this.char.rig.rotation.set(0, 0, 0);
    this.char.rig.scale.set(1, 1, 1);

    this.char.attachments.jetpack.visible = false;
    this.char.attachments.magnet.visible = false;
    this.char.attachments.board.visible = false;
    this.char.blobShadow.position.set(0, 0.05, 0);
  }

  startRun() {
    this.reset();
    this.launchTimer = 0.36; // Classic Subway Surfers 180° launch turn!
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

    // Instant roll-cancel!
    this.isRolling = false;
    this.rollTimer = 0;

    // Squash-stretch launch pop + alternate jump style
    this.scaleX = 0.86;
    this.scaleY = 1.2;
    this.jumpStyle = (this.jumpStyle + 1) % 2;
    if (superJump) this.boardFlipAngle = Math.PI * 2; // 360° Hoverboard Kickflip!

    this.audio.playJump(superJump);
    this.particles.emitDustPuff(this.x, this.groundY, 0, 6);
    return true;
  }

  roll() {
    if (this.boosts.kumys > 0) return false;
    // Mid-air Fast Slam straight down (signature Subway Surfers move!)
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
    this.scaleX = 1.18;
    this.scaleY = 0.84;
    this.particles.emitBurst(this.x, this.y + 1.1, 0, '#ffca28', 10, 6);
  }

  updatePhysics(dt, currentGroundY, inputManager) {
    this.groundY = currentGroundY;

    if (this.launchTimer > 0) this.launchTimer = Math.max(0, this.launchTimer - dt);
    if (this.stumbleTimer > 0) this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);
    if (this.invulnerableTimer > 0) this.invulnerableTimer = Math.max(0, this.invulnerableTimer - dt);

    // Boost timers
    for (const key of ['kumys', 'magnet', 'board']) {
      if (this.boosts[key] > 0) {
        this.boosts[key] = Math.max(0, this.boosts[key] - dt);
        if (key === 'kumys' && this.boosts[key] === 0) {
          this.invulnerableTimer = 1.65;
        }
      }
    }

    // Smooth responsive Subway Surfers lane spring
    const targetX = LANE_X[this.lane];
    const prevX = this.x;
    this.x += (targetX - this.x) * Math.min(1, dt * 18.5);
    const vx = (this.x - prevX) / Math.max(dt, 0.001);

    // Roll timer
    if (this.isRolling) {
      this.rollTimer -= dt;
      if (this.rollTimer <= 0) this.isRolling = false;
    }

    // Vertical physics (Jetpack vs high-gravity crisp Subway Surfers jump)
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
      const wasOnGround = this.y <= this.groundY + 0.1;
      if (wasOnGround) this.coyoteTimer = 0.095;
      else if (this.coyoteTimer > 0) this.coyoteTimer -= dt;

      this.vy -= 44 * dt;
      this.y += this.vy * dt;

      if (this.y <= this.groundY) {
        this.y = this.groundY;
        if (!this.wasGrounded && this.vy < -6) {
          // Juicy landing squash & dust burst!
          this.scaleX = 1.18;
          this.scaleY = 0.78;
          this.audio.playLand();
          this.particles.emitDustPuff(this.x, this.groundY, 0, 7);
        }
        this.vy = 0;
        this.wasGrounded = true;

        // Consume buffered Jump swipe from InputManager on the EXACT landing frame!
        if (inputManager) {
          const bufferedUp = inputManager.consumeBuffered((a) => a === 'up');
          if (bufferedUp) this.jump();
        }
      } else {
        this.wasGrounded = false;
      }
    }

    // Smooth squash & stretch recovery
    this.scaleX += (1 - this.scaleX) * Math.min(1, dt * 14);
    this.scaleY += (1 - this.scaleY) * Math.min(1, dt * 14);

    // Apply transform & invulnerability blink
    this.char.root.position.set(this.x, this.y, 0);
    if (this.launchTimer > 0) {
      const p = 1 - this.launchTimer / 0.36;
      this.char.root.rotation.y = p * Math.PI;
    } else {
      this.char.root.rotation.y = Math.PI;
    }
    this.char.root.rotation.z = THREE.MathUtils.clamp(-vx * 0.025, -0.32, 0.32);

    this.char.root.visible =
      this.invulnerableTimer <= 0 || Math.floor(this.invulnerableTimer * 18) % 2 === 0;

    // Grounded blob shadow tracks the exact ground/Alphard roof below player!
    this.char.blobShadow.position.set(this.x, this.groundY + 0.05, 0);
    const heightAbove = Math.max(0, this.y - this.groundY);
    const shadowScale = Math.max(0.32, 1.0 - heightAbove * 0.11);
    this.char.blobShadow.scale.setScalar(shadowScale);
    this.char.blobShadow.visible = this.boosts.kumys <= 0;

    // Boost attachments
    this.char.attachments.jetpack.visible = this.boosts.kumys > 0;
    this.char.attachments.magnet.visible = this.boosts.magnet > 0;
    this.char.attachments.board.visible = this.boosts.board > 0 && this.boosts.kumys <= 0;

    // Footstep micro-dust when sprinting on ground
    if (this.wasGrounded && !this.isRolling && this.boosts.kumys <= 0 && this.boosts.board <= 0) {
      this.stepDustTimer -= dt;
      if (this.stepDustTimer <= 0) {
        this.stepDustTimer = 0.22;
        this.particles.emitDustPuff(this.x, this.groundY, 0.2, 2);
      }
    }

    // Update articulated 2-bone animation
    this.updateAnimation(dt, this._getActiveAnimState());
  }

  _getActiveAnimState() {
    if (this.boosts.kumys > 0) return 'fly';
    if (this.isRolling) return 'roll';
    if (this.stumbleTimer > 0) return 'stumble';
    if (this.y > this.groundY + 0.22) return this.boosts.board > 0 ? 'board_jump' : 'jump';
    if (this.boosts.board > 0) return 'board';
    return 'run';
  }

  updateAnimation(dt, state) {
    this.animTime += dt;
    const t = this.animTime;
    const { rig, pelvis, torsoPivot, head, leftArm, rightArm, leftLeg, rightLeg, attachments } = this.char;

    rig.scale.set(this.scaleX, this.scaleY, this.scaleX);
    rig.position.set(0, 0, 0);
    rig.rotation.set(0, 0, 0);
    pelvis.position.set(0, 0.9, 0);
    pelvis.rotation.set(0, 0, 0);
    torsoPivot.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);

    if (attachments.magnet && attachments.magnet.visible) {
      attachments.magnet.rotation.y += dt * 4.2;
    }

    if (state === 'idle') {
      pelvis.position.y = 0.9 + Math.sin(t * 3.0) * 0.035;
      leftLeg.hip.rotation.x = 0.06;
      leftLeg.knee.rotation.x = -0.12;
      rightLeg.hip.rotation.x = -0.06;
      rightLeg.knee.rotation.x = -0.12;
      leftArm.shoulder.rotation.x = Math.sin(t * 2.4) * 0.14;
      leftArm.shoulder.rotation.z = 0.14;
      leftArm.elbow.rotation.x = 0.35;
      rightArm.shoulder.rotation.x = -Math.sin(t * 2.4) * 0.14;
      rightArm.shoulder.rotation.z = -0.14;
      rightArm.elbow.rotation.x = 0.35;
      // Glance playfully left/right like Jake in Subway Surfers menu!
      head.rotation.y = Math.sin(t * 1.5) * 0.24;
      return;
    }

    if (state === 'celebrate') {
      const hop = Math.abs(Math.sin(t * 7)) * 0.48;
      pelvis.position.y = 0.9 + hop;
      leftArm.shoulder.rotation.x = -2.7 + Math.sin(t * 12) * 0.22;
      leftArm.elbow.rotation.x = 0.3;
      rightArm.shoulder.rotation.x = -2.7 - Math.sin(t * 12) * 0.22;
      rightArm.elbow.rotation.x = 0.3;
      leftLeg.hip.rotation.x = Math.sin(t * 7) * 0.35;
      leftLeg.knee.rotation.x = -0.45;
      rightLeg.hip.rotation.x = -Math.sin(t * 7) * 0.35;
      rightLeg.knee.rotation.x = -0.45;
      head.rotation.y = Math.sin(t * 4) * 0.2;
      return;
    }

    if (state === 'caught') {
      torsoPivot.rotation.x = 0.35;
      leftArm.shoulder.rotation.x = -1.1;
      leftArm.elbow.rotation.x = 0.7;
      rightArm.shoulder.rotation.x = -1.1;
      rightArm.elbow.rotation.x = 0.7;
      leftLeg.hip.rotation.x = 0.12;
      leftLeg.knee.rotation.x = -0.24;
      rightLeg.hip.rotation.x = -0.12;
      rightLeg.knee.rotation.x = -0.24;
      head.rotation.y = Math.sin(t * 9) * 0.28;
      return;
    }

    if (state === 'fly') {
      // Superhero horizontal jetpack pose!
      rig.position.y = Math.sin(t * 10) * 0.08;
      pelvis.rotation.x = 0.72;
      torsoPivot.rotation.x = 0.25;
      head.rotation.x = -0.55;
      leftArm.shoulder.rotation.x = -2.1;
      leftArm.shoulder.rotation.z = 0.22;
      leftArm.elbow.rotation.x = 0.2;
      rightArm.shoulder.rotation.x = -2.1;
      rightArm.shoulder.rotation.z = -0.22;
      rightArm.elbow.rotation.x = 0.2;
      leftLeg.hip.rotation.x = 0.25 + Math.sin(t * 14) * 0.1;
      leftLeg.knee.rotation.x = -0.3;
      rightLeg.hip.rotation.x = 0.35 - Math.sin(t * 14) * 0.1;
      rightLeg.knee.rotation.x = -0.35;
      for (const f of attachments.jetFlames) {
        f.scale.set(1, 0.75 + Math.random() * 0.75, 1);
      }
      return;
    }

    if (state === 'roll') {
      // True Subway Surfers 360° tucked forward somersault!
      const p = 1 - Math.max(0, this.rollTimer / this.rollDuration);
      rig.position.y = 0.55;
      rig.rotation.x = p * Math.PI * 2;
      pelvis.position.y = 0;
      torsoPivot.rotation.x = 0.65;
      leftLeg.hip.rotation.x = 1.35;
      leftLeg.knee.rotation.x = -1.75;
      rightLeg.hip.rotation.x = 1.35;
      rightLeg.knee.rotation.x = -1.75;
      leftArm.shoulder.rotation.x = 0.9;
      leftArm.elbow.rotation.x = 1.4;
      rightArm.shoulder.rotation.x = 0.9;
      rightArm.elbow.rotation.x = 1.4;
      return;
    }

    if (state === 'stumble') {
      torsoPivot.rotation.x = -0.28;
      torsoPivot.rotation.z = Math.sin(t * 28) * 0.22;
      leftArm.shoulder.rotation.z = 0.85;
      rightArm.shoulder.rotation.z = -0.85;
      leftArm.elbow.rotation.x = 0.5;
      rightArm.elbow.rotation.x = 0.5;
      return;
    }

    if (state === 'board' || state === 'board_jump') {
      // Iconic Subway Surfers sideways skater stance!
      rig.position.y = 0.18 + Math.sin(t * 9) * 0.04;
      pelvis.rotation.y = 0.95; // Sideways board stance!
      head.rotation.y = -0.85;  // Looks straight ahead!
      torsoPivot.rotation.x = 0.12;
      leftLeg.hip.rotation.x = 0.26;
      leftLeg.knee.rotation.x = -0.45;
      rightLeg.hip.rotation.x = -0.28;
      rightLeg.knee.rotation.x = -0.45;
      leftArm.shoulder.rotation.z = 0.75 + Math.sin(t * 7) * 0.14;
      leftArm.elbow.rotation.x = 0.35;
      rightArm.shoulder.rotation.z = -0.75 - Math.sin(t * 7) * 0.14;
      rightArm.elbow.rotation.x = 0.35;

      if (attachments.shield) attachments.shield.rotation.y += dt * 1.8;

      if (state === 'board_jump' && this.boardFlipAngle > 0.02) {
        this.boardFlipAngle = Math.max(0, this.boardFlipAngle - dt * 11);
        attachments.board.rotation.y = this.boardFlipAngle;
        rig.rotation.y = this.boardFlipAngle * 0.5;
      } else {
        attachments.board.rotation.y = 0;
      }
      return;
    }

    if (state === 'jump') {
      torsoPivot.rotation.x = 0.18;
      if (this.jumpStyle === 0) {
        // Athletic Subway Surfers hurdle jump!
        leftLeg.hip.rotation.x = 1.05;
        leftLeg.knee.rotation.x = -1.25;
        rightLeg.hip.rotation.x = -0.55;
        rightLeg.knee.rotation.x = -0.85;
        leftArm.shoulder.rotation.x = -1.35;
        leftArm.elbow.rotation.x = 0.7;
        rightArm.shoulder.rotation.x = 0.85;
        rightArm.elbow.rotation.x = 0.7;
      } else {
        // Stylish tucked knee-up jump!
        leftLeg.hip.rotation.x = 1.15;
        leftLeg.knee.rotation.x = -1.55;
        rightLeg.hip.rotation.x = 0.95;
        rightLeg.knee.rotation.x = -1.45;
        leftArm.shoulder.rotation.z = 0.95;
        leftArm.elbow.rotation.x = 0.45;
        rightArm.shoulder.rotation.z = -0.95;
        rightArm.elbow.rotation.x = 0.45;
      }
      return;
    }

    // Default: Snappy 2-bone Subway Surfers Sprint!
    const cadence = 17.5;
    const phase = t * cadence;
    const s = Math.sin(phase);
    const c = Math.cos(phase);

    pelvis.position.y = 0.9 + Math.abs(c) * 0.14;
    pelvis.rotation.y = s * 0.16;
    torsoPivot.rotation.x = 0.22;
    torsoPivot.rotation.y = -s * 0.22; // Natural counter-rotation!
    head.rotation.y = s * 0.08;

    // Legs with realistic knee bend on forward swing & trailing kick!
    leftLeg.hip.rotation.x = s * 0.98;
    leftLeg.knee.rotation.x = -Math.max(0.15, Math.sin(phase - 0.9) * 1.15 + 0.55);

    rightLeg.hip.rotation.x = -s * 0.98;
    rightLeg.knee.rotation.x = -Math.max(0.15, Math.sin(phase + Math.PI - 0.9) * 1.15 + 0.55);

    // Bent-elbow athletic arm pump!
    leftArm.shoulder.rotation.x = -s * 0.95;
    leftArm.shoulder.rotation.z = 0.14;
    leftArm.elbow.rotation.x = 1.05 + Math.max(0, -s * 0.45);

    rightArm.shoulder.rotation.x = s * 0.95;
    rightArm.shoulder.rotation.z = -0.14;
    rightArm.elbow.rotation.x = 1.05 + Math.max(0, s * 0.45);
  }
}
