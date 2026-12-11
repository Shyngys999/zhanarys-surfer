import { buildRiggedCharacter } from '../world/CharacterBuilder.js';

/**
 * Photo 2 Chaser powered by real Mixamo skeletal AnimationMixer (`idle` & `run`).
 */
export class ChaserController {
  constructor(scene, runnerGltf) {
    this.scene = scene;
    this.char = buildRiggedCharacter(runnerGltf, { isHero: false });
    this.scene.add(this.char.root);
    this.scene.add(this.char.blobShadow);

    this.closeTimer = 0;
    this.z = 4.2;
    this.animT = 0;
    this.setupMenuPose();
  }

  setupMenuPose() {
    this.closeTimer = 0;
    this.z = -2.6;
    this.char.root.visible = true;
    this.char.root.position.set(-1.7, 0, -2.6);
    this.char.root.rotation.set(0, 0.22, 0);
    this.char.rig.position.set(0, 0, 0);
    this.char.rig.rotation.set(0, 0, 0);
    this.char.blobShadow.visible = true;
    this.char.blobShadow.position.set(-1.7, 0.04, -2.6);
    this.char.playClip('idle', 0, 0.9);
    this.char.mixer.update(0.05);
  }

  startRun() {
    this.closeTimer = 3.8;
    this.z = 4.2;
    this.char.root.visible = true;
    this.char.root.position.set(-0.55, 0, this.z);
    this.char.root.rotation.set(0, Math.PI, 0);
    this.char.playClip('run', 0.1, 1.3);
  }

  alertStumble() {
    this.closeTimer = 6.2;
  }

  get isDangerClose() {
    return this.closeTimer > 0.25;
  }

  positionCaught(heroX, heroGroundY) {
    this.char.root.visible = true;
    this.char.root.position.set(heroX + 1.05, Math.max(0, heroGroundY), 0.3);
    this.char.root.rotation.set(0, -0.35, 0);
    this.char.blobShadow.visible = true;
    this.char.blobShadow.position.set(heroX + 1.05, Math.max(0, heroGroundY) + 0.04, 0.3);
    this.char.playClip('idle', 0.15, 1.1);
  }

  positionDefeatedAtMamyr() {
    this.char.root.visible = true;
    this.char.root.position.set(-1.95, 0, 4.1);
    this.char.root.rotation.set(0, 0.28, 0);
    this.char.blobShadow.visible = true;
    this.char.blobShadow.position.set(-1.95, 0.04, 4.1);
    this.char.playClip('idle', 0.2, 0.6);
  }

  updateMenu(dt) {
    this.char.playClip('idle', 0.25, 0.9);
    this.char.mixer.update(dt);
  }

  updateStaticPose(dt, mode) {
    this.animT += dt;
    if (mode === 'celebrate') {
      this.char.playClip('idle', 0.15, 1.3);
      this.char.rig.position.y = Math.abs(Math.sin(this.animT * 6)) * 0.25;
      this.char.rig.rotation.x = 0;
    } else {
      // Exhausted panting at Cafe Mamyr finish line!
      this.char.playClip('idle', 0.2, 0.5);
      this.char.rig.position.y = 0;
      this.char.rig.rotation.x = 0.35 + Math.sin(this.animT * 5) * 0.05;
    }
    this.char.mixer.update(dt);
  }

  updatePlaying(dt, player, speed) {
    if (this.closeTimer > 0) this.closeTimer = Math.max(0, this.closeTimer - dt);

    const targetZ = this.closeTimer > 0 ? 3.85 : 11.5;
    this.z += (targetZ - this.z) * Math.min(1, dt * 3.8);

    const pos = this.char.root.position;
    const chaseOffsetX = player.lane === 0 ? 0.55 : -0.55;
    pos.x += (player.x + chaseOffsetX - pos.x) * Math.min(1, dt * 7.5);
    pos.y += (Math.min(player.y, 2.34) - pos.y) * Math.min(1, dt * 6.5);
    pos.z = this.z;

    const visible = this.z < 10.6 && player.boosts.kumys <= 0;
    this.char.root.visible = visible;
    this.char.blobShadow.visible = visible;
    this.char.blobShadow.position.set(pos.x, 0.04, pos.z);

    if (visible) {
      this.char.playClip('run', 0.12, 0.9 + speed / 22);
      this.char.mixer.update(dt);
    }
  }
}
