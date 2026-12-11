import * as THREE from 'three';

/**
 * Authentic Subway Surfers Spring-Damped Camera Rig:
 * - Front 3/4 showcase on Menu
 * - Sweeping cinematic arc behind Zhanarys at run start
 * - Dynamic FOV kick at high speeds & Turbo Kumys flight
 * - Subtle Dutch-angle roll matching CurvedWorld & lane banking
 * - Smooth damped screen shake on stumble & shield smash
 */
export class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this.shake = 0;
    this.launchBlend = 1;
    this.currentLookAt = new THREE.Vector3(0, 1.5, -0.3);
    this.baseFov = 61;
  }

  addShake(amount) {
    this.shake = Math.max(this.shake, amount);
  }

  startLaunchSweep() {
    this.launchBlend = 0;
  }

  updateMenu(dt, now) {
    const t = now * 0.00075;
    // Frame Zhanarys & Chaser cleanly in lower-center while showcasing Pearl White Alphard + Baiterek + open sky for title!
    this.camera.position.set(0.55 + Math.sin(t) * 0.35, 2.05 + Math.cos(t * 1.1) * 0.06, 5.75);
    this.camera.fov += (55 - this.camera.fov) * Math.min(1, dt * 6);
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(0.15, 1.72, -2.8);
  }

  updatePlaying(dt, player, speed, curveX) {
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.1);
    if (this.launchBlend < 1) this.launchBlend = Math.min(1, this.launchBlend + dt * 2.3);

    const isFlying = player.boosts.kumys > 0;
    const sx = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    const sy = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;

    // Classic Subway Surfers high-visibility chase framing (full hero body + sneakers + Alphards ahead!)
    const targetX = player.x * 0.62 + sx;
    const targetY = 5.35 + player.y * 0.74 + (isFlying ? 1.55 : 0) + sy;
    const targetZ = 8.95 + (isFlying ? 1.2 : 0);

    const followLerp = Math.min(1, dt * (this.launchBlend < 1 ? 6.5 : 9.5));
    this.camera.position.x += (targetX - this.camera.position.x) * followLerp;
    this.camera.position.y += (targetY - this.camera.position.y) * Math.min(1, dt * 7.5);
    this.camera.position.z += (targetZ - this.camera.position.z) * followLerp;

    // Dynamic FOV kick with speed / Turbo Kumys
    const targetFov = this.baseFov + Math.max(0, (speed - 20) * 0.42) + (isFlying ? 6 : 0);
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 4);
    this.camera.updateProjectionMatrix();

    const lookTarget = new THREE.Vector3(
      player.x * 0.36 + curveX * 140,
      1.6 + player.y * 0.65,
      -13.5
    );
    this.currentLookAt.lerp(lookTarget, Math.min(1, dt * 11));
    this.camera.lookAt(this.currentLookAt);

    // Subtle dynamic roll into lane turns & world curve
    this.camera.rotation.z += THREE.MathUtils.clamp(-curveX * 22, -0.04, 0.04);
  }

  updateGameOver(dt, player) {
    const tx = player.x + 0.55;
    const ty = 2.3 + Math.max(0, player.groundY);
    const tz = 4.75;
    this.camera.position.x += (tx - this.camera.position.x) * Math.min(1, dt * 4.5);
    this.camera.position.y += (ty - this.camera.position.y) * Math.min(1, dt * 4.5);
    this.camera.position.z += (tz - this.camera.position.z) * Math.min(1, dt * 4.5);
    this.camera.lookAt(player.x + 0.45, 1.48 + Math.max(0, player.groundY), 0.15);
  }

  updateVictory(dt, now) {
    const t = now * 0.00085;
    this.camera.position.x += (Math.sin(t) * 2.2 - this.camera.position.x) * Math.min(1, dt * 4);
    this.camera.position.y += (2.75 - this.camera.position.y) * Math.min(1, dt * 4);
    this.camera.position.z += (6.2 - this.camera.position.z) * Math.min(1, dt * 4);
    this.camera.lookAt(0, 2.0, -2.5);
  }
}
