import { buildArticulatedCharacter } from '../world/CharacterBuilder.js';

/**
 * Photo 2 Chaser (Subway Surfers Inspector AI):
 * - Lurks behind Zhanarys on Menu
 * - Lunges right behind heels at launch & on side-stumble
 * - Drops back when Zhanarys runs clean
 * - Rushes beside Zhanarys on Game Over or stops exhausted outside Cafe Mamyr
 */
export class ChaserController {
  constructor(scene) {
    this.scene = scene;
    this.char = buildArticulatedCharacter({ isHero: false });
    this.scene.add(this.char.root);
    this.scene.add(this.char.blobShadow);
    this.animTime = 0;
    this.closeTimer = 0;
    this.z = 4.5;
    this.setupMenuPose();
  }

  setupMenuPose() {
    this.closeTimer = 0;
    this.z = -2.8;
    this.char.root.visible = true;
    this.char.root.position.set(-1.75, 0, -2.8);
    this.char.root.rotation.set(0, 0.25, 0);
    this.char.blobShadow.visible = true;
    this.char.blobShadow.position.set(-1.75, 0.06, -2.8);
  }

  startRun() {
    this.closeTimer = 3.8;
    this.z = 4.2;
    this.char.root.visible = true;
    this.char.root.position.set(-0.5, 0, this.z);
    this.char.root.rotation.set(0, Math.PI, 0);
  }

  alertStumble() {
    this.closeTimer = 6.2;
  }

  get isDangerClose() {
    return this.closeTimer > 0.25;
  }

  positionCaught(heroX, heroGroundY) {
    this.char.root.visible = true;
    this.char.root.position.set(heroX + 1.02, Math.max(0, heroGroundY), 0.3);
    this.char.root.rotation.set(0, -0.35, 0);
    this.char.blobShadow.visible = true;
    this.char.blobShadow.position.set(heroX + 1.02, Math.max(0, heroGroundY) + 0.05, 0.3);
  }

  positionDefeatedAtMamyr() {
    this.char.root.visible = true;
    this.char.root.position.set(-1.95, 0, 4.1);
    this.char.root.rotation.set(0, 0.28, 0);
    this.char.blobShadow.visible = true;
    this.char.blobShadow.position.set(-1.95, 0.05, 4.1);
  }

  updatePlaying(dt, player) {
    if (this.closeTimer > 0) this.closeTimer = Math.max(0, this.closeTimer - dt);

    const targetZ = this.closeTimer > 0 ? 3.8 : 11.5;
    this.z += (targetZ - this.z) * Math.min(1, dt * 3.8);

    const pos = this.char.root.position;
    const chaseOffsetX = player.lane === 0 ? 0.55 : -0.55;
    pos.x += (player.x + chaseOffsetX - pos.x) * Math.min(1, dt * 7.5);
    pos.y += (Math.min(player.y, 2.38) - pos.y) * Math.min(1, dt * 6.5);
    pos.z = this.z;

    const visible = this.z < 10.6 && player.boosts.kumys <= 0;
    this.char.root.visible = visible;
    this.char.blobShadow.visible = visible;
    this.char.blobShadow.position.set(pos.x, 0.06, pos.z);

    this.updateAnimation(dt, 'run');
  }

  updateAnimation(dt, state) {
    this.animTime += dt;
    const t = this.animTime;
    const { pelvis, torsoPivot, head, leftArm, rightArm, leftLeg, rightLeg } = this.char;

    pelvis.position.set(0, 0.9, 0);
    pelvis.rotation.set(0, 0, 0);
    torsoPivot.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);

    if (state === 'idle') {
      pelvis.position.y = 0.9 + Math.sin(t * 2.6) * 0.03;
      leftArm.shoulder.rotation.x = -0.35;
      leftArm.elbow.rotation.x = 0.9;
      rightArm.shoulder.rotation.x = -0.35 + Math.sin(t * 4) * 0.18;
      rightArm.elbow.rotation.x = 1.1;
      leftLeg.hip.rotation.x = 0.06;
      leftLeg.knee.rotation.x = -0.12;
      rightLeg.hip.rotation.x = -0.06;
      rightLeg.knee.rotation.x = -0.12;
      return;
    }

    if (state === 'celebrate') {
      pelvis.position.y = 0.9 + Math.abs(Math.sin(t * 6)) * 0.28;
      leftArm.shoulder.rotation.x = -2.4;
      leftArm.elbow.rotation.x = 0.5;
      rightArm.shoulder.rotation.x = -2.4;
      rightArm.elbow.rotation.x = 0.5;
      leftLeg.hip.rotation.x = 0;
      leftLeg.knee.rotation.x = -0.15;
      rightLeg.hip.rotation.x = 0;
      rightLeg.knee.rotation.x = -0.15;
      return;
    }

    if (state === 'exhausted') {
      // Panting hands-on-knees pose after Zhanarys reaches Cafe Mamyr!
      torsoPivot.rotation.x = 0.55 + Math.sin(t * 6) * 0.06;
      leftArm.shoulder.rotation.x = 0.45;
      leftArm.elbow.rotation.x = 0.4;
      rightArm.shoulder.rotation.x = 0.45;
      rightArm.elbow.rotation.x = 0.4;
      leftLeg.hip.rotation.x = 0.25;
      leftLeg.knee.rotation.x = -0.45;
      rightLeg.hip.rotation.x = 0.25;
      rightLeg.knee.rotation.x = -0.45;
      return;
    }

    // Intense 2-bone sprinting chase!
    const phase = t * 16.5;
    const s = Math.sin(phase);
    pelvis.position.y = 0.9 + Math.abs(Math.cos(phase)) * 0.13;
    pelvis.rotation.y = s * 0.16;
    torsoPivot.rotation.x = 0.24;
    torsoPivot.rotation.y = -s * 0.2;

    leftLeg.hip.rotation.x = s * 0.95;
    leftLeg.knee.rotation.x = -Math.max(0.15, Math.sin(phase - 0.9) * 1.1 + 0.52);
    rightLeg.hip.rotation.x = -s * 0.95;
    rightLeg.knee.rotation.x = -Math.max(0.15, Math.sin(phase + Math.PI - 0.9) * 1.1 + 0.52);

    leftArm.shoulder.rotation.x = -s * 0.95;
    leftArm.shoulder.rotation.z = 0.14;
    leftArm.elbow.rotation.x = 1.05;
    rightArm.shoulder.rotation.x = s * 0.95;
    rightArm.shoulder.rotation.z = -0.14;
    rightArm.elbow.rotation.x = 1.05;
  }
}
