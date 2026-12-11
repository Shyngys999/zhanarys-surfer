import * as THREE from 'three';
import { applyCurvedWorld, applyCurvedWorldToObject } from '../core/CurvedWorld.js';

function createSignTexture(title, subtitle = '', bg = '#0077c2', border = '#ffffff') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 46px sans-serif';
  ctx.fillText(title, 256, subtitle ? 64 : 82);

  if (subtitle) {
    ctx.fillStyle = '#ffe57f';
    ctx.font = '800 28px sans-serif';
    ctx.fillText(subtitle, 256, 118);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSunlitRoadTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Bright warm Subway Surfers sunlit slate asphalt (NOT gloomy black!)
  ctx.fillStyle = '#536074';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle brighter center lane track bed
  ctx.fillStyle = '#5c6b82';
  ctx.fillRect(176, 0, 160, 512);

  // Soft sunlight grain
  for (let i = 0; i < 1200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 74 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${v},${v + 8},${v + 18})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Crisp Astana turquoise-gold boulevard edge borders
  ctx.fillStyle = '#00d8f5';
  ctx.fillRect(12, 0, 14, 512);
  ctx.fillRect(486, 0, 14, 512);
  ctx.fillStyle = '#ffd54f';
  ctx.fillRect(28, 0, 5, 512);
  ctx.fillRect(479, 0, 5, 512);

  // Bright crisp white dashed lane dividers
  ctx.fillStyle = '#ffffff';
  for (let y = 16; y < 512; y += 96) {
    ctx.fillRect(168, y, 14, 56);
    ctx.fillRect(330, y, 14, 56);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 22);
  return tex;
}

function createSidewalkTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Warm sunlit cream-sandstone Nurzhol Boulevard paving stones!
  ctx.fillStyle = '#e8dec6';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#d4c6a8';
  ctx.lineWidth = 4;
  for (let y = 0; y < 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  for (let x = 0; x < 256; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 28);
  return tex;
}

function createAstanaFacadeTexture({ wall, trim, winSky, winSun, awning }) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Bright Subway Surfers World Tour sunlit facade!
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, 256, 512);

  // Architectural trim bands
  ctx.fillStyle = trim;
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(0, y, 256, 8);
  }

  // Sunlit sky-reflecting windows
  for (let y = 18; y < 410; y += 64) {
    for (let x = 20; x < 236; x += 58) {
      const grad = ctx.createLinearGradient(x, y, x + 38, y + 36);
      grad.addColorStop(0, winSky);
      grad.addColorStop(1, winSun);
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, 38, 36);

      // Crisp bright window frame
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, 38, 36);
    }
  }

  // Ground-floor colorful cafe/shopfront awning!
  ctx.fillStyle = awning;
  ctx.fillRect(0, 422, 256, 30);
  ctx.fillStyle = '#ffffff';
  for (let x = 0; x < 256; x += 32) {
    ctx.fillRect(x, 422, 16, 30);
  }
  ctx.fillStyle = '#3b4a62';
  ctx.fillRect(24, 456, 208, 56);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkyDomeMesh() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 512;
  const ctx = c.getContext('2d');
  // Iconic bright, cheerful Subway Surfers sunny blue sky!
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#1289e6');
  grad.addColorStop(0.28, '#38bdf8');
  grad.addColorStop(0.50, '#9be7ff');
  grad.addColorStop(0.66, '#fff4cc');
  grad.addColorStop(1.0, '#ffe19c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.SphereGeometry(225, 24, 18),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
  );
}

let pindoshCoinTex = null;
export function getPindoshCoinTexture() {
  if (pindoshCoinTex) return pindoshCoinTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(96, 96, 18, 128, 128, 128);
  grad.addColorStop(0, '#fffde7');
  grad.addColorStop(0.55, '#ffd54f');
  grad.addColorStop(1, '#ff8f00');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(128, 128, 102, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#8d3b00';
  ctx.font = '900 132px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('П', 130, 130);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 128px sans-serif';
  ctx.fillText('П', 125, 124);

  ctx.fillStyle = '#8d3b00';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('PINDOSH', 128, 214);

  pindoshCoinTex = new THREE.CanvasTexture(c);
  pindoshCoinTex.colorSpace = THREE.SRGBColorSpace;
  return pindoshCoinTex;
}

let sharedCoinGeo = null;
let sharedCoinMats = null;
let sharedCoinHaloMat = null;

function getCoinGlowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  g.addColorStop(0, 'rgba(255, 238, 120, 0.85)');
  g.addColorStop(0.45, 'rgba(255, 193, 7, 0.35)');
  g.addColorStop(1, 'rgba(255, 193, 7, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function createPindoshCoinMesh() {
  if (!sharedCoinGeo) {
    sharedCoinGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.14, 20);
    sharedCoinGeo.rotateX(Math.PI / 2);
    const faceMat = applyCurvedWorld(
      new THREE.MeshStandardMaterial({
        map: getPindoshCoinTexture(),
        metalness: 0.78,
        roughness: 0.16,
        emissive: 0xffa000,
        emissiveIntensity: 0.32
      })
    );
    const rimMat = applyCurvedWorld(
      new THREE.MeshStandardMaterial({
        color: 0xffe082,
        metalness: 0.88,
        roughness: 0.16
      })
    );
    sharedCoinMats = [rimMat, faceMat, faceMat];
    sharedCoinHaloMat = applyCurvedWorld(
      new THREE.MeshBasicMaterial({
        map: getCoinGlowTexture(),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
      })
    );
  }
  const group = new THREE.Group();
  const coin = new THREE.Mesh(sharedCoinGeo, sharedCoinMats);
  group.add(coin);
  // Subway Surfers signature glowing radial halo behind coin!
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45), sharedCoinHaloMat);
  group.add(halo);
  return group;
}

export function createBoostPickupMesh(type) {
  const group = new THREE.Group();
  const ringColors = { kumys: 0x00f0ff, magnet: 0xffea00, board: 0xff4081 };
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.7, 0.065, 8, 24),
    new THREE.MeshBasicMaterial({ color: ringColors[type] || 0x00f0ff })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.35;
  group.add(ring);

  if (type === 'kumys') {
    const bottle = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.24, 0.56, 8, 14),
      new THREE.MeshStandardMaterial({
        color: 0xe0f7fa,
        emissive: 0x00bcd4,
        emissiveIntensity: 0.6,
        roughness: 0.15
      })
    );
    group.add(bottle);
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.16, 0.26, 12),
      new THREE.MeshStandardMaterial({ color: 0xffd54f, metalness: 0.85, roughness: 0.18 })
    );
    neck.position.y = 0.56;
    group.add(neck);
  } else if (type === 'magnet') {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 18, 16),
      new THREE.MeshStandardMaterial({
        color: 0xffd700,
        emissive: 0xffab00,
        emissiveIntensity: 0.7,
        metalness: 0.9,
        roughness: 0.14
      })
    );
    group.add(orb);
    const orbit = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.06, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff })
    );
    orbit.rotation.x = Math.PI / 3;
    group.add(orbit);
  } else {
    const deck = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.3, 0.95, 8, 14),
      new THREE.MeshStandardMaterial({
        color: 0x00e5ff,
        emissive: 0xff4081,
        emissiveIntensity: 0.5,
        metalness: 0.55,
        roughness: 0.2
      })
    );
    deck.rotation.x = 0.45;
    deck.rotation.z = 0.28;
    deck.scale.set(1.0, 1.0, 0.22);
    group.add(deck);
  }

  return applyCurvedWorldToObject(group);
}

export function createLowBarrier() {
  const group = new THREE.Group();
  const signTex = createSignTexture('АСТАНА ЖОЛ', 'ПРЫГАЙ ↑', '#ff6d00', '#ffffff');
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(2.24, 0.86, 0.26),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  board.position.y = 0.7;
  group.add(board);

  const legMat = new THREE.MeshStandardMaterial({ color: 0x37474f, roughness: 0.5 });
  for (const sx of [-0.92, 0.92]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.98, 0.34), legMat);
    leg.position.set(sx, 0.49, 0);
    group.add(leg);
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xffea00 })
    );
    beacon.position.set(sx, 1.2, 0);
    group.add(beacon);
  }
  return applyCurvedWorldToObject(group);
}

const HIGH_SIGN_LABELS = [
  ['МӘҢГІЛІК ЕЛ', 'ПОДКАТ ВНИЗ ↓'],
  ['КАФЕ МАМЫР →', 'КАТИСЬ ↓'],
  ['АСТАНА • 01', 'ПРИГНИСЬ ↓']
];

export function createHighBarrier() {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({
    color: 0xeceff1,
    metalness: 0.55,
    roughness: 0.28
  });
  for (const sx of [-1.08, 1.08]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.85, 10), postMat);
    post.position.set(sx, 1.42, 0);
    group.add(post);
  }
  const pair = HIGH_SIGN_LABELS[Math.floor(Math.random() * HIGH_SIGN_LABELS.length)];
  const signTex = createSignTexture(pair[0], pair[1], '#0077c2', '#ffffff');
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.42, 1.06, 0.24),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  sign.position.y = 2.06;
  group.add(sign);
  return applyCurvedWorldToObject(group);
}

export function createCafeMamyrGoal() {
  const group = new THREE.Group();

  const plaza = new THREE.Mesh(
    new THREE.BoxGeometry(15, 0.2, 12, 1, 1, 4),
    new THREE.MeshStandardMaterial({ color: 0xd7b38c, roughness: 0.65 })
  );
  plaza.position.set(0, 0.06, -4);
  group.add(plaza);

  const archMat = new THREE.MeshStandardMaterial({
    color: 0x00bcd4,
    emissive: 0x00838f,
    emissiveIntensity: 0.35,
    roughness: 0.22
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd54f,
    emissive: 0xffa000,
    emissiveIntensity: 0.4,
    metalness: 0.85,
    roughness: 0.18
  });

  for (const sx of [-5.2, 5.2]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 7.3, 0.95), archMat);
    pillar.position.set(sx, 3.65, 1.5);
    group.add(pillar);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 12), goldMat);
    cap.position.set(sx, 7.65, 1.5);
    group.add(cap);
  }

  const finishTex = createSignTexture('ФИНИШ • КАФЕ «МАМЫР»', 'ПЛОВ • МАНТЫ • КУЫРДАК', '#00796b', '#ffd54f');
  const finishBanner = new THREE.Mesh(
    new THREE.BoxGeometry(11.4, 2.2, 0.5),
    new THREE.MeshBasicMaterial({ map: finishTex })
  );
  finishBanner.position.set(0, 6.25, 1.5);
  group.add(finishBanner);

  const building = new THREE.Mesh(
    new THREE.BoxGeometry(14.8, 6.3, 7.5),
    new THREE.MeshStandardMaterial({ color: 0xfff3dc, roughness: 0.6 })
  );
  building.position.set(0, 3.15, -6.5);
  group.add(building);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(15.6, 0.9, 8.4),
    new THREE.MeshStandardMaterial({ color: 0xc62828, roughness: 0.55 })
  );
  roof.position.set(0, 6.55, -6.5);
  group.add(roof);

  const mainSignTex = createSignTexture('КАФЕ «МАМЫР»', 'ул. Карасакал Еримбет, 37 • АСТАНА', '#c62828', '#ffd54f');
  const mainSign = new THREE.Mesh(
    new THREE.BoxGeometry(10.8, 2.35, 0.45),
    new THREE.MeshBasicMaterial({ map: mainSignTex })
  );
  mainSign.position.set(0, 8.2, -2.9);
  group.add(mainSign);

  const warmWin = new THREE.MeshBasicMaterial({ color: 0xffe57f });
  for (const wx of [-4.6, 4.6]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.2), warmWin);
    win.position.set(wx, 2.6, -2.72);
    group.add(win);
  }
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 3.4, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.5 })
  );
  door.position.set(0, 1.7, -2.72);
  group.add(door);

  const lc = document.createElement('canvas');
  lc.width = 512;
  lc.height = 64;
  const lctx = lc.getContext('2d');
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 2; j++) {
      lctx.fillStyle = (i + j) % 2 === 0 ? '#ffffff' : '#111111';
      lctx.fillRect(i * 32, j * 32, 32, 32);
    }
  }
  const finishLine = new THREE.Mesh(
    new THREE.PlaneGeometry(9.6, 1.45),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(lc) })
  );
  finishLine.rotation.x = -Math.PI / 2;
  finishLine.position.set(0, 0.06, 1.5);
  group.add(finishLine);

  return applyCurvedWorldToObject(group);
}

function createBaiterekTower() {
  const group = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xbbdefb,
    emissiveIntensity: 0.22,
    roughness: 0.28
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffdf4f,
    emissive: 0xffa000,
    emissiveIntensity: 0.55,
    metalness: 0.9,
    roughness: 0.12
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 8.5, 6, 12), whiteMat);
  base.position.y = 3;
  group.add(base);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 5.0, 40, 14), whiteMat);
  shaft.position.y = 26;
  group.add(shaft);

  const crown = new THREE.Mesh(
    new THREE.CylinderGeometry(11.0, 3.0, 15, 12, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xffffff, wireframe: true })
  );
  crown.position.y = 53;
  group.add(crown);

  const sphere = new THREE.Mesh(new THREE.SphereGeometry(8.5, 24, 20), goldMat);
  sphere.position.y = 56;
  group.add(sphere);

  return applyCurvedWorldToObject(group);
}

function createKhanShatyr() {
  const group = new THREE.Group();
  const tentMat = new THREE.MeshStandardMaterial({
    color: 0xf0fbff,
    emissive: 0x29b6f6,
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.92,
    roughness: 0.2
  });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(16, 34, 16), tentMat);
  cone.position.y = 17;
  cone.rotation.z = -0.18;
  group.add(cone);

  const spire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.85, 13, 8),
    new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.7 })
  );
  spire.position.set(4.2, 36, 0);
  spire.rotation.z = -0.18;
  group.add(spire);

  return applyCurvedWorldToObject(group);
}

export class AstanaTrack {
  constructor(scene) {
    this.scene = scene;
    this.roadTexture = createSunlitRoadTexture();
    this.sidewalkTexture = createSidewalkTexture();
    this.sceneryChunks = [];
    this.clouds = [];
    this.chunkLength = 26;
    this.chunkCount = 7;

    this.scene.add(createSkyDomeMesh());
    this._buildSunAndClouds();
    this._buildRoadAndGround();
    this._buildSkylineLandmarks();
    this._buildScrollingAstanaChunks();
  }

  _buildSunAndClouds() {
    // Glowing sunlit sky disc!
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(14, 24),
      new THREE.MeshBasicMaterial({ color: 0xfffde7, fog: false })
    );
    sunDisc.position.set(42, 62, -190);
    this.scene.add(sunDisc);

    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.88,
      fog: false
    });
    for (let i = 0; i < 12; i++) {
      const g = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(3.2 + Math.random() * 2.4, 10, 8), cloudMat);
        puff.position.set((p - 1) * 3.4, (Math.random() - 0.5) * 1.1, 0);
        puff.scale.set(1.45, 0.68, 0.9);
        g.add(puff);
      }
      g.position.set((Math.random() - 0.5) * 155, 30 + Math.random() * 24, -120 - Math.random() * 65);
      this.scene.add(g);
      this.clouds.push(g);
    }
  }

  _buildRoadAndGround() {
    // 48 Z-segments for silky smooth Subway Surfers Curved World bending!
    const roadGeo = new THREE.PlaneGeometry(9.6, 240, 4, 48);
    const roadMat = applyCurvedWorld(
      new THREE.MeshStandardMaterial({
        map: this.roadTexture,
        roughness: 0.72,
        metalness: 0.04
      })
    );
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -90);
    road.receiveShadow = true;
    this.scene.add(road);

    const curbMat = applyCurvedWorld(new THREE.MeshStandardMaterial({ color: 0xf7f9fc, roughness: 0.55 }));
    const grassMat = applyCurvedWorld(new THREE.MeshStandardMaterial({ color: 0x4caf50, roughness: 0.8 }));
    const walkMat = applyCurvedWorld(
      new THREE.MeshStandardMaterial({ map: this.sidewalkTexture, roughness: 0.78 })
    );

    for (const side of [-1, 1]) {
      // Crisp bright white-turquoise curb
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.24, 240, 1, 1, 48), curbMat);
      curb.position.set(side * 5.02, 0.12, -90);
      curb.receiveShadow = true;
      this.scene.add(curb);

      // Lush bright emerald Astana boulevard grass strip!
      const grass = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 240, 1, 48), grassMat);
      grass.rotation.x = -Math.PI / 2;
      grass.position.set(side * 6.5, 0.12, -90);
      grass.receiveShadow = true;
      this.scene.add(grass);

      // Sunlit warm cream Nurzhol Boulevard sidewalk!
      const walk = new THREE.Mesh(new THREE.PlaneGeometry(44, 240, 2, 48), walkMat);
      walk.rotation.x = -Math.PI / 2;
      walk.position.set(side * 29.8, 0.1, -90);
      walk.receiveShadow = true;
      this.scene.add(walk);
    }
  }

  _buildSkylineLandmarks() {
    // Baiterek gleaming cleanly framed in the Astana sky!
    this.baiterek = createBaiterekTower();
    this.baiterek.position.set(25, 0, -148);
    this.scene.add(this.baiterek);

    // Khan Shatyr on the left skyline!
    this.khanShatyr = createKhanShatyr();
    this.khanShatyr.position.set(-38, 0, -155);
    this.scene.add(this.khanShatyr);
  }

  _buildScrollingAstanaChunks() {
    // Vibrant sunny Subway Surfers World Tour Astana palettes!
    const facadeMats = [
      applyCurvedWorld(new THREE.MeshStandardMaterial({
        map: createAstanaFacadeTexture({ wall: '#fff8ec', trim: '#ffd54f', winSky: '#4fc3f7', winSun: '#e1f5fe', awning: '#00bcd4' }),
        roughness: 0.45
      })),
      applyCurvedWorld(new THREE.MeshStandardMaterial({
        map: createAstanaFacadeTexture({ wall: '#e0f7fa', trim: '#00acc1', winSky: '#0288d1', winSun: '#81d4fa', awning: '#ff7043' }),
        roughness: 0.35
      })),
      applyCurvedWorld(new THREE.MeshStandardMaterial({
        map: createAstanaFacadeTexture({ wall: '#ffe0b2', trim: '#ff8a65', winSky: '#29b6f6', winSun: '#fff9c4', awning: '#26a69a' }),
        roughness: 0.5
      })),
      applyCurvedWorld(new THREE.MeshStandardMaterial({
        map: createAstanaFacadeTexture({ wall: '#e8f5e9', trim: '#66bb6a', winSky: '#26c6da', winSun: '#e0f7fa', awning: '#ffca28' }),
        roughness: 0.45
      }))
    ];

    const poleMat = applyCurvedWorld(new THREE.MeshStandardMaterial({ color: 0x00acc1, metalness: 0.55, roughness: 0.28 }));
    const bulbMat = applyCurvedWorld(new THREE.MeshBasicMaterial({ color: 0xfffde7 }));
    const trunkMat = applyCurvedWorld(new THREE.MeshStandardMaterial({ color: 0x795548, roughness: 0.85 }));
    const leafMat1 = applyCurvedWorld(new THREE.MeshStandardMaterial({ color: 0x43a047, roughness: 0.72 }));
    const leafMat2 = applyCurvedWorld(new THREE.MeshStandardMaterial({ color: 0x66bb6a, roughness: 0.72 }));
    const flagMat = applyCurvedWorld(new THREE.MeshBasicMaterial({ color: 0x00bcd4, side: THREE.DoubleSide }));
    const goldMat = applyCurvedWorld(new THREE.MeshStandardMaterial({ color: 0xffd54f, metalness: 0.75, roughness: 0.22 }));
    const archSteelMat = applyCurvedWorld(new THREE.MeshStandardMaterial({ color: 0x00bcd4, roughness: 0.3, metalness: 0.5 }));

    for (let i = 0; i < this.chunkCount; i++) {
      const chunk = new THREE.Group();
      chunk.position.z = 20 - i * this.chunkLength;

      for (const side of [-1, 1]) {
        // Sculpted multi-tier Astana architecture (podium + setback tower + protruding 3D ledges + canopy + spire!)
        for (let b = 0; b < 2; b++) {
          const bw = 6.2 + Math.random() * 3.4;
          const bh = 12 + Math.random() * 14;
          const bd = 7.4 + Math.random() * 3.2;
          const mat = facadeMats[(i * 2 + b + (side > 0 ? 1 : 0)) % facadeMats.length];
          const xPos = side * (12.0 + bw * 0.5 + Math.random() * 1.2);
          const zPos = -b * (this.chunkLength * 0.5);

          // Ground-floor stepped commercial podium with overhanging awning canopy
          const podiumH = 3.8;
          const podium = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.6, podiumH, bd + 0.5), mat);
          podium.position.set(xPos - side * 0.25, podiumH * 0.5, zPos);
          chunk.add(podium);

          const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.35, bd + 0.4), archSteelMat);
          canopy.position.set(xPos - side * (bw * 0.5 + 0.8), podiumH - 0.3, zPos);
          chunk.add(canopy);

          // Main upper facade
          const bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh - podiumH, bd, 1, 1, 2), mat);
          bldg.position.set(xPos, podiumH + (bh - podiumH) * 0.5, zPos);
          chunk.add(bldg);

          // Protruding 3D horizontal floor ledges / balconies!
          for (let ly = podiumH + 3.2; ly < bh - 1.5; ly += 3.6) {
            const ledge = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.5, 0.28, bd + 0.4), goldMat);
            ledge.position.set(xPos, ly, zPos);
            chunk.add(ledge);
          }

          // Stepped penthouse crown + golden dome / spire!
          const cap = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.5, 0.72, bd + 0.5), goldMat);
          cap.position.set(xPos, bh + 0.36, zPos);
          chunk.add(cap);

          const penthouse = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.62, 2.4, bd * 0.62), mat);
          penthouse.position.set(xPos, bh + 1.8, zPos);
          chunk.add(penthouse);

          if ((i + b) % 2 === 0) {
            const dome = new THREE.Mesh(
              new THREE.SphereGeometry(bw * 0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
              goldMat
            );
            dome.position.set(xPos, bh + 3.0, zPos);
            chunk.add(dome);
          }
        }

        // Stylized multi-puff Subway Surfers boulevard trees on the green strip!
        for (const tz of [-5, -18]) {
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.9, 8), trunkMat);
          trunk.position.set(side * 6.5, 0.95, tz);
          chunk.add(trunk);

          const crown1 = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8), leafMat1);
          crown1.position.set(side * 6.5, 2.45, tz);
          chunk.add(crown1);

          const crown2 = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8), leafMat2);
          crown2.position.set(side * 6.9, 3.1, tz + 0.35);
          chunk.add(crown2);
        }

        // Astana turquoise ornamental streetlamp + Kazakh banner
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 6.2, 8), poleMat);
        pole.position.set(side * 5.45, 3.1, -11);
        chunk.add(pole);

        const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.12), poleMat);
        arm.position.set(side * 4.85, 6.1, -11);
        chunk.add(arm);

        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), bulbMat);
        bulb.position.set(side * 4.2, 5.95, -11);
        chunk.add(bulb);

        const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.5), flagMat);
        banner.position.set(side * 5.05, 4.45, -11);
        chunk.add(banner);
      }

      // Every 3rd chunk: iconic overhead Subway Surfers-style Astana avenue arch!
      if (i % 3 === 1) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.45, 0.55), archSteelMat);
        beam.position.set(0, 7.6, -11);
        chunk.add(beam);
        for (const sx of [-5.5, 5.5]) {
          const col = new THREE.Mesh(new THREE.BoxGeometry(0.42, 7.8, 0.42), archSteelMat);
          col.position.set(sx, 3.9, -11);
          chunk.add(col);
        }
      }

      this.scene.add(chunk);
      this.sceneryChunks.push(chunk);
    }
  }

  update(dt, speed) {
    this.roadTexture.offset.y -= dt * speed * 0.092;
    this.sidewalkTexture.offset.y -= dt * speed * 0.115;

    const totalDepth = this.chunkCount * this.chunkLength;
    for (const chunk of this.sceneryChunks) {
      chunk.position.z += speed * dt;
      if (chunk.position.z > 32) {
        chunk.position.z -= totalDepth;
      }
    }

    for (const cloud of this.clouds) {
      cloud.position.x += dt * 1.1;
      if (cloud.position.x > 85) cloud.position.x = -85;
    }
  }
}
