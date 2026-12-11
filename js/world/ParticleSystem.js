import * as THREE from 'three';
import { ObjectPool } from '../core/ObjectPool.js';
import { applyCurvedWorld } from '../core/CurvedWorld.js';

/**
 * Pooled Zero-GC Particle System (Subway Surfers coin pops, landing dust puffs,
 * jetpack foam trail, shield shockwave, victory confetti).
 */
export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.active = [];

    const cubeGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const dustGeo = new THREE.SphereGeometry(0.18, 7, 6);

    this.cubePool = new ObjectPool(() => {
      const m = new THREE.Mesh(
        cubeGeo,
        applyCurvedWorld(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 }))
      );
      this.scene.add(m);
      return m;
    }, 90);

    this.dustPool = new ObjectPool(() => {
      const m = new THREE.Mesh(
        dustGeo,
        applyCurvedWorld(new THREE.MeshBasicMaterial({ color: 0xe6f7ff, transparent: true, opacity: 0.7 }))
      );
      this.scene.add(m);
      return m;
    }, 40);
  }

  emitBurst(x, y, z, colorHex, count = 10, spread = 8) {
    const col = new THREE.Color(colorHex);
    for (let i = 0; i < count; i++) {
      const mesh = this.cubePool.acquire();
      mesh.material.color.copy(col);
      mesh.material.opacity = 1;
      mesh.position.set(x, y, z);
      mesh.scale.setScalar(0.9 + Math.random() * 0.5);
      this.active.push({
        pool: this.cubePool,
        mesh,
        vx: (Math.random() - 0.5) * spread,
        vy: 2.2 + Math.random() * (spread * 0.7),
        vz: (Math.random() - 0.5) * spread,
        gravity: 16,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        spin: true
      });
    }
  }

  emitDustPuff(x, y, z, count = 6) {
    for (let i = 0; i < count; i++) {
      const mesh = this.dustPool.acquire();
      mesh.material.color.setHex(0xeef9ff);
      mesh.material.opacity = 0.65;
      mesh.position.set(x + (Math.random() - 0.5) * 0.45, y + 0.1, z + (Math.random() - 0.5) * 0.35);
      mesh.scale.setScalar(0.65 + Math.random() * 0.4);
      this.active.push({
        pool: this.dustPool,
        mesh,
        vx: (Math.random() - 0.5) * 3.4,
        vy: 0.9 + Math.random() * 1.4,
        vz: 2.5 + Math.random() * 2.5,
        gravity: 2.2,
        life: 0.32 + Math.random() * 0.18,
        maxLife: 0.5,
        grow: true
      });
    }
  }

  emitJetpackTrail(x, y, z) {
    const mesh = this.dustPool.acquire();
    mesh.material.color.setHex(Math.random() > 0.4 ? 0x00e5ff : 0xfff59d);
    mesh.material.opacity = 0.85;
    mesh.position.set(x + (Math.random() - 0.5) * 0.45, y + 0.4, z + 0.35);
    mesh.scale.setScalar(0.85);
    this.active.push({
      pool: this.dustPool,
      mesh,
      vx: (Math.random() - 0.5) * 1.6,
      vy: -2.5 - Math.random() * 2.0,
      vz: 14,
      gravity: 0,
      life: 0.28,
      maxLife: 0.28,
      grow: true
    });
  }

  emitConfetti(centerZ = 0) {
    const palette = [0x00e5ff, 0xffd600, 0xff4081, 0x69f0ae, 0xffffff];
    for (let i = 0; i < 65; i++) {
      const mesh = this.cubePool.acquire();
      mesh.material.color.setHex(palette[i % palette.length]);
      mesh.material.opacity = 1;
      mesh.position.set(
        (Math.random() - 0.5) * 9,
        2.5 + Math.random() * 5,
        centerZ + (Math.random() - 0.5) * 5
      );
      mesh.scale.set(1.5, 0.25, 1.0);
      this.active.push({
        pool: this.cubePool,
        mesh,
        vx: (Math.random() - 0.5) * 4.5,
        vy: 2 + Math.random() * 4.5,
        vz: (Math.random() - 0.5) * 4.5,
        gravity: 3.8,
        life: 2.0 + Math.random() * 1.4,
        maxLife: 3.4,
        spin: true
      });
    }
  }

  clear() {
    for (const p of this.active) p.pool.release(p.mesh);
    this.active.length = 0;
  }

  update(dt) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const p = this.active[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.pool.release(p.mesh);
        this.active.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;

      const ratio = Math.max(0, p.life / p.maxLife);
      p.mesh.material.opacity = Math.min(1, ratio * 1.25);

      if (p.spin) {
        p.mesh.rotation.x += dt * 9;
        p.mesh.rotation.y += dt * 7;
      }
      if (p.grow) {
        p.mesh.scale.addScalar(dt * 1.8);
      }
    }
  }
}
