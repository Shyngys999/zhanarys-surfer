import { LANE_X } from './PlayerController.js';
import { ObjectPool } from '../core/ObjectPool.js';
import {
  createPindoshCoinMesh,
  createBoostPickupMesh,
  createLowBarrier,
  createHighBarrier
} from '../world/AstanaTrack.js';

/**
 * Authentic Subway Surfers Rhythmic Pattern Track Generator + Pooled Coins.
 * Chains hand-crafted, fair, high-adrenaline track templates:
 *   1. Alphard Rooftop Parkour (Ramp -> Roof -> Jump -> Second Alphard Roof!)
 *   2. Oncoming VIP Convoy (Flashing Alphards + Jump Barrier Arc)
 *   3. High-Low Slalom Rhythm (Jump -> Roll -> Jump)
 *   4. Twin Parked Alphards + Center Pindosh Coin Express
 *   5. S-Curve Coin Ribbon Weaving Around Alphards
 *   6. Astana Boost Bonanza (Турбо Кумыс / Магнит Байтерека / Броне-Борд)
 */
export class TrackChunkManager {
  constructor(scene, alphardBuilder) {
    this.scene = scene;
    this.alphardBuilder = alphardBuilder;

    this.obstacles = [];
    this.coins = [];
    this.boostPickups = [];
    this.patternIndex = 0;

    // Zero-GC pooled Pindosh Coins!
    this.coinPool = new ObjectPool(() => {
      const m = createPindoshCoinMesh();
      this.scene.add(m);
      return m;
    }, 110);
  }

  clear() {
    for (const o of this.obstacles) this.scene.remove(o.mesh);
    for (const c of this.coins) this.coinPool.release(c.mesh);
    for (const b of this.boostPickups) this.scene.remove(b.mesh);
    this.obstacles.length = 0;
    this.coins.length = 0;
    this.boostPickups.length = 0;
    this.patternIndex = 0;
  }

  spawnShowcaseAlphards() {
    // Prominent Pearl-White Toyota Alphard right behind Zhanarys on the sunny Astana avenue!
    const white = this.alphardBuilder.createAlphard({ colorIndex: 0, withRamp: false, moving: true });
    white.mesh.position.set(LANE_X[2], 0, -8.2);
    this.scene.add(white.mesh);
    this.obstacles.push({ type: 'showcase', mesh: white.mesh, z: -8.2 });

    const silver = this.alphardBuilder.createAlphard({ colorIndex: 2, withRamp: true });
    silver.mesh.position.set(LANE_X[0], 0, -16.5);
    this.scene.add(silver.mesh);
    this.obstacles.push({ type: 'showcase', mesh: silver.mesh, z: -16.5 });
  }

  spawnCoin(x, y, z) {
    const mesh = this.coinPool.acquire();
    mesh.position.set(x, y, z);
    mesh.rotation.y = z * 0.25;
    this.coins.push({ mesh, x, y, z });
  }

  spawnSkyCoinTrail(startLane) {
    for (let i = 0; i < 24; i++) {
      const z = -11 - i * 3.2;
      const lane = i % 12 < 6 ? startLane : (startLane === 1 ? 0 : 1);
      this.spawnCoin(LANE_X[lane], 6.35, z);
    }
  }

  _addAlphard(lane, z, opts = {}) {
    const alphard = this.alphardBuilder.createAlphard(opts);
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
      moving: !!opts.moving,
      extraSpeed: opts.moving ? 11.5 + Math.random() * 5 : 0,
      honked: false
    });
    return alphard;
  }

  _addLowBarrier(lane, z, withArc = true) {
    const mesh = createLowBarrier();
    mesh.position.set(LANE_X[lane], 0, z);
    this.scene.add(mesh);
    this.obstacles.push({ type: 'low', mesh, lane, z, halfLen: 0.45, height: 1.05 });
    if (withArc) {
      for (let i = -2; i <= 2; i++) {
        this.spawnCoin(LANE_X[lane], 2.5 - Math.abs(i) * 0.42, z + i * 1.9);
      }
    }
  }

  _addHighBarrier(lane, z, withCoins = true) {
    const mesh = createHighBarrier();
    mesh.position.set(LANE_X[lane], 0, z);
    this.scene.add(mesh);
    this.obstacles.push({ type: 'high', mesh, lane, z, halfLen: 0.48, clearanceY: 1.38 });
    if (withCoins) {
      for (let i = -1; i <= 1; i++) {
        this.spawnCoin(LANE_X[lane], 0.72, z + i * 2.1);
      }
    }
  }

  _addBoost(type, lane, y, z) {
    const mesh = createBoostPickupMesh(type);
    mesh.position.set(LANE_X[lane], y, z);
    this.scene.add(mesh);
    this.boostPickups.push({ mesh, type, lane, y, z });
  }

  /**
   * Spawns the next Subway Surfers rhythmic chunk at zStart and returns its depth length.
   */
  spawnNextChunk(zStart, distance) {
    this.patternIndex++;
    const allowMoving = distance > 90;
    const choice = this.patternIndex === 1 ? 3 : Math.floor(Math.random() * 6);

    let chunkDepth = 26;

    if (choice === 0) {
      // Pattern 1: Classic Subway Surfers Alphard Rooftop Parkour Chain!
      const lane = Math.floor(Math.random() * 3);
      const nextLane = lane === 1 ? (Math.random() > 0.5 ? 2 : 0) : 1;
      const a1 = this._addAlphard(lane, zStart, { withRamp: true });
      for (let i = -1; i <= 1; i++) this.spawnCoin(LANE_X[lane], a1.height + 0.9, zStart + i * 2.0);
      // Second Alphard ahead to leap onto!
      const a2 = this._addAlphard(nextLane, zStart - 10.5, { withRamp: false });
      for (let i = -1; i <= 1; i++) this.spawnCoin(LANE_X[nextLane], a2.height + 0.9, zStart - 10.5 + i * 2.0);
      // Fill third lane with barrier
      const third = [0, 1, 2].find((l) => l !== lane && l !== nextLane);
      this._addHighBarrier(third, zStart - 5, false);
      chunkDepth = 27;
    } else if (choice === 1) {
      // Pattern 2: Oncoming VIP Alphard Convoy + Jump/Roll Option!
      const movLane = Math.floor(Math.random() * 3);
      const jumpLane = (movLane + 1) % 3;
      const rollLane = (movLane + 2) % 3;
      this._addAlphard(movLane, zStart - 6, { moving: allowMoving, withRamp: !allowMoving });
      this._addLowBarrier(jumpLane, zStart, true);
      this._addHighBarrier(rollLane, zStart - 6, true);
      chunkDepth = 23;
    } else if (choice === 2) {
      // Pattern 3: High-Low Rhythm Slalom (Jump -> Roll!)
      const mainLane = Math.floor(Math.random() * 3);
      const side1 = (mainLane + 1) % 3;
      const side2 = (mainLane + 2) % 3;
      this._addLowBarrier(mainLane, zStart, true);
      this._addHighBarrier(mainLane, zStart - 12, true);
      this._addAlphard(side1, zStart - 5, { withRamp: false });
      this._addAlphard(side2, zStart - 9, { moving: allowMoving });
      chunkDepth = 26;
    } else if (choice === 3) {
      // Pattern 4: Twin Parked Alphards + Center Coin Express
      const openLane = Math.floor(Math.random() * 3);
      for (let l = 0; l < 3; l++) {
        if (l === openLane) {
          for (let i = 0; i < 6; i++) this.spawnCoin(LANE_X[l], 0.95, zStart + 3 - i * 2.3);
        } else {
          this._addAlphard(l, zStart - 2, { withRamp: l === 0 });
        }
      }
      chunkDepth = 22;
    } else if (choice === 4) {
      // Pattern 5: S-Curve Coin Ribbon Weaving Around Alphards
      const startL = Math.random() > 0.5 ? 0 : 2;
      const endL = startL === 0 ? 2 : 0;
      this._addAlphard(endL, zStart + 1, { withRamp: false });
      this._addAlphard(startL, zStart - 11, { moving: allowMoving });
      for (let i = 0; i < 7; i++) {
        const t = i / 6;
        const x = LANE_X[startL] + (LANE_X[endL] - LANE_X[startL]) * t;
        this.spawnCoin(x, 0.95, zStart + 3 - i * 2.4);
      }
      chunkDepth = 25;
    } else {
      // Pattern 6: Twin Ramped Alphards + Moving Middle Express!
      this._addAlphard(0, zStart, { withRamp: true });
      this._addAlphard(2, zStart, { withRamp: true });
      this._addAlphard(1, zStart - 10, { moving: allowMoving });
      for (let i = -1; i <= 1; i++) {
        this.spawnCoin(LANE_X[0], 3.28, zStart + i * 2.0);
        this.spawnCoin(LANE_X[2], 3.28, zStart + i * 2.0);
      }
      chunkDepth = 25;
    }

    // Spawn one of our 3 Astana Boosts every 4th chunk!
    if (this.patternIndex % 4 === 0) {
      const types = ['kumys', 'magnet', 'board'];
      const chosen = types[Math.floor(Math.random() * types.length)];
      const lane = Math.floor(Math.random() * 3);
      this._addBoost(chosen, lane, 1.32, zStart - chunkDepth + 7);
    }

    return chunkDepth;
  }

  clearObstaclesNearPlayer(radius = 17) {
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      if (Math.abs(this.obstacles[i].z) < radius) {
        this.scene.remove(this.obstacles[i].mesh);
        this.obstacles.splice(i, 1);
      }
    }
  }
}
