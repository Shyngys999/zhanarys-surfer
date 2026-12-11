import * as THREE from 'three';
import { applyCurvedWorld, applyCurvedWorldToObject } from '../core/CurvedWorld.js';

function createSignTexture(title, subtitle = '', bg = '#0067a5', border = '#ffffff') {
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
    ctx.fillStyle = '#ffd54f';
    ctx.font = '800 28px sans-serif';
    ctx.fillText(subtitle, 256, 118);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRoadTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Rich vibrant Subway Surfers stylized asphalt
  ctx.fillStyle = '#283142';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle track lane shading (subtle contrast makes 3 lanes instantly readable!)
  ctx.fillStyle = '#2e384b';
  ctx.fillRect(178, 0, 156, 512);

  // Asphalt micro-texture
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 36 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${v},${v + 6},${v + 16})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Astana turquoise-gold boulevard edge stripes
  ctx.fillStyle = '#00d2f0';
  ctx.fillRect(16, 0, 12, 512);
  ctx.fillRect(484, 0, 12, 512);

  // Crisp bright lane dashes
  ctx.fillStyle = '#ffffff';
  for (let y = 16; y < 512; y += 96) {
    ctx.fillRect(170, y, 12, 54);
    ctx.fillRect(330, y, 12, 54);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 22);
  return tex;
}

function createBuildingTexture(baseHex, accentHex, glowHex) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 512);

  ctx.fillStyle = accentHex;
  for (let x = 0; x < 256; x += 32) ctx.fillRect(x, 0, 6, 512);

  for (let y = 18; y < 492; y += 28) {
    for (let x = 11; x < 245; x += 32) {
      ctx.fillStyle = Math.random() > 0.34 ? glowHex : 'rgba(12, 26, 48, 0.55)';
      ctx.fillRect(x, y, 17, 16);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkyDomeMesh() {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 512;
  const ctx = c.getContext('2d');
  // Vibrant Subway Surfers sunlit Astana sky gradient!
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#0c7cd5');
  grad.addColorStop(0.32, '#2bb3f3');
  grad.addColorStop(0.54, '#8de4ff');
  grad.addColorStop(0.68, '#ffefc2');
  grad.addColorStop(1.0, '#ffd699');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(220, 24, 18),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
  );
  return dome;
}

let pindoshCoinTex = null;
export function getPindoshCoinTexture() {
  if (pindoshCoinTex) return pindoshCoinTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(96, 96, 18, 128, 128, 128);
  grad.addColorStop(0, '#fff9c4');
  grad.addColorStop(0.55, '#ffc107');
  grad.addColorStop(1, '#e65100');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#fff8e1';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.arc(128, 128, 102, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#5d2900';
  ctx.font = '900 132px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('П', 129, 129);
  ctx.fillStyle = '#fffde7';
  ctx.font = '900 128px sans-serif';
  ctx.fillText('П', 125, 124);

  ctx.fillStyle = '#6d3100';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('PINDOSH', 128, 214);

  pindoshCoinTex = new THREE.CanvasTexture(c);
  pindoshCoinTex.colorSpace = THREE.SRGBColorSpace;
  return pindoshCoinTex;
}

let sharedCoinGeo = null;
let sharedCoinMats = null;
export function createPindoshCoinMesh() {
  if (!sharedCoinGeo) {
    sharedCoinGeo = new THREE.CylinderGeometry(0.47, 0.47, 0.13, 18);
    sharedCoinGeo.rotateX(Math.PI / 2);
    const faceMat = applyCurvedWorld(
      new THREE.MeshStandardMaterial({
        map: getPindoshCoinTexture(),
        metalness: 0.72,
        roughness: 0.18,
        emissive: 0xffa000,
        emissiveIntensity: 0.3
      })
    );
    const rimMat = applyCurvedWorld(
      new THREE.MeshStandardMaterial({
        color: 0xffd54f,
        metalness: 0.85,
        roughness: 0.2
      })
    );
    sharedCoinMats = [rimMat, faceMat, faceMat];
  }
  return new THREE.Mesh(sharedCoinGeo, sharedCoinMats);
}

export function createBoostPickupMesh(type) {
  const group = new THREE.Group();
  const ringColors = { kumys: 0x00e5ff, magnet: 0xffd600, board: 0xff4081 };
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.06, 8, 24),
    new THREE.MeshBasicMaterial({ color: ringColors[type] || 0x00e5ff })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.35;
  group.add(ring);

  if (type === 'kumys') {
    const bottle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.23, 0.29, 0.94, 14),
      new THREE.MeshStandardMaterial({
        color: 0xe0f7fa,
        emissive: 0x00bcd4,
        emissiveIntensity: 0.6,
        roughness: 0.18
      })
    );
    group.add(bottle);
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.16, 0.28, 12),
      new THREE.MeshStandardMaterial({ color: 0xffd54f, metalness: 0.85, roughness: 0.2 })
    );
    neck.position.y = 0.55;
    group.add(neck);
  } else if (type === 'magnet') {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 18, 16),
      new THREE.MeshStandardMaterial({
        color: 0xffd700,
        emissive: 0xffab00,
        emissiveIntensity: 0.65,
        metalness: 0.9,
        roughness: 0.15
      })
    );
    group.add(orb);
    const orbit = new THREE.Mesh(
      new THREE.TorusGeometry(0.6, 0.055, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff })
    );
    orbit.rotation.x = Math.PI / 3;
    group.add(orbit);
  } else {
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.11, 1.3),
      new THREE.MeshStandardMaterial({
        color: 0x00e5ff,
        emissive: 0xff4081,
        emissiveIntensity: 0.5,
        metalness: 0.6,
        roughness: 0.2
      })
    );
    deck.rotation.x = 0.35;
    deck.rotation.z = 0.25;
    group.add(deck);
  }

  return applyCurvedWorldToObject(group);
}

export function createLowBarrier() {
  const group = new THREE.Group();
  const signTex = createSignTexture('АСТАНА ЖОЛ', 'ПРЫГАЙ ↑', '#ff9100', '#161b22');
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.84, 0.26),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 })
  );
  board.position.y = 0.7;
  group.add(board);

  const legMat = new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.65 });
  for (const sx of [-0.9, 0.9]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.96, 0.32), legMat);
    leg.position.set(sx, 0.48, 0);
    group.add(leg);
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xffea00 })
    );
    beacon.position.set(sx, 1.18, 0);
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
    color: 0xcfd8dc,
    metalness: 0.65,
    roughness: 0.3
  });
  for (const sx of [-1.06, 1.06]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, 2.8, 10), postMat);
    post.position.set(sx, 1.4, 0);
    group.add(post);
  }
  const pair = HIGH_SIGN_LABELS[Math.floor(Math.random() * HIGH_SIGN_LABELS.length)];
  const signTex = createSignTexture(pair[0], pair[1], '#00629b', '#ffffff');
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.38, 1.04, 0.24),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35 })
  );
  sign.position.y = 2.04;
  group.add(sign);
  return applyCurvedWorldToObject(group);
}

export function createCafeMamyrGoal() {
  const group = new THREE.Group();

  const plaza = new THREE.Mesh(
    new THREE.BoxGeometry(14.5, 0.18, 12, 1, 1, 4),
    new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.7 })
  );
  plaza.position.set(0, 0.06, -4);
  group.add(plaza);

  const archMat = new THREE.MeshStandardMaterial({
    color: 0x00bcd4,
    emissive: 0x006064,
    emissiveIntensity: 0.4,
    roughness: 0.25
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd54f,
    emissive: 0xff8f00,
    emissiveIntensity: 0.4,
    metalness: 0.85,
    roughness: 0.18
  });

  for (const sx of [-5.2, 5.2]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 7.3, 0.95), archMat);
    pillar.position.set(sx, 3.65, 1.5);
    group.add(pillar);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.68, 14, 12), goldMat);
    cap.position.set(sx, 7.6, 1.5);
    group.add(cap);
  }

  const finishTex = createSignTexture('ФИНИШ • КАФЕ «МАМЫР»', 'ПЛОВ • МАНТЫ • КУЫРДАК', '#00695c', '#ffd54f');
  const finishBanner = new THREE.Mesh(
    new THREE.BoxGeometry(11.4, 2.15, 0.5),
    new THREE.MeshBasicMaterial({ map: finishTex })
  );
  finishBanner.position.set(0, 6.25, 1.5);
  group.add(finishBanner);

  const building = new THREE.Mesh(
    new THREE.BoxGeometry(14.8, 6.3, 7.5),
    new THREE.MeshStandardMaterial({ color: 0xf5e6cf, roughness: 0.65 })
  );
  building.position.set(0, 3.15, -6.5);
  group.add(building);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(15.6, 0.85, 8.4),
    new THREE.MeshStandardMaterial({ color: 0x8d3b2b, roughness: 0.6 })
  );
  roof.position.set(0, 6.55, -6.5);
  group.add(roof);

  const mainSignTex = createSignTexture('КАФЕ «МАМЫР»', 'ул. Карасакал Еримбет, 37 • АСТАНА', '#b71c1c', '#ffd54f');
  const mainSign = new THREE.Mesh(
    new THREE.BoxGeometry(10.8, 2.35, 0.45),
    new THREE.MeshBasicMaterial({ map: mainSignTex })
  );
  mainSign.position.set(0, 8.15, -2.9);
  group.add(mainSign);

  const warmWin = new THREE.MeshBasicMaterial({ color: 0xffe082 });
  for (const wx of [-4.6, 4.6]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.2), warmWin);
    win.position.set(wx, 2.6, -2.72);
    group.add(win);
  }
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 3.4, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.55 })
  );
  door.position.set(0, 1.7, -2.72);
  group.add(door);

  // Checkered finish stripe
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
  finishLine.position.set(0, 0.05, 1.5);
  group.add(finishLine);

  return applyCurvedWorldToObject(group);
}

function createBaiterekTower() {
  const group = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf7faff, roughness: 0.3, metalness: 0.15 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd54f,
    emissive: 0xffa000,
    emissiveIntensity: 0.38,
    metalness: 0.92,
    roughness: 0.12
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(6, 9, 6, 12), whiteMat);
  base.position.y = 3;
  group.add(base);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 5.2, 42, 14), whiteMat);
  shaft.position.y = 27;
  group.add(shaft);

  const crown = new THREE.Mesh(
    new THREE.CylinderGeometry(11.5, 3.2, 16, 12, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xffffff, wireframe: true })
  );
  crown.position.y = 55;
  group.add(crown);

  const sphere = new THREE.Mesh(new THREE.SphereGeometry(8.8, 24, 20), goldMat);
  sphere.position.y = 58;
  group.add(sphere);

  return applyCurvedWorldToObject(group);
}

function createKhanShatyr() {
  const group = new THREE.Group();
  const tentMat = new THREE.MeshStandardMaterial({
    color: 0xe3f7ff,
    emissive: 0x0288d1,
    emissiveIntensity: 0.18,
    transparent: true,
    opacity: 0.9,
    roughness: 0.22
  });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(18, 36, 16), tentMat);
  cone.position.y = 18;
  cone.rotation.z = -0.18;
  group.add(cone);

  const spire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.9, 14, 8),
    new THREE.MeshStandardMaterial({ color: 0xf5f7fa, metalness: 0.7 })
  );
  spire.position.set(4.5, 38, 0);
  spire.rotation.z = -0.18;
  group.add(spire);

  return applyCurvedWorldToObject(group);
}

export class AstanaTrack {
  constructor(scene) {
    this.scene = scene;
    this.roadTexture = createRoadTexture();
    this.sceneryChunks = [];
    this.clouds = [];
    this.chunkLength = 26;
    this.chunkCount = 7;

    this.scene.add(createSkyDomeMesh());
    this._buildClouds();
    this._buildRoadAndGround();
    this._buildSkylineLandmarks();
    this._buildScrollingAstanaChunks();
  }

  _buildClouds() {
    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.75,
      fog: false
    });
    for (let i = 0; i < 10; i++) {
      const g = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(3.2 + Math.random() * 2.5, 10, 8), cloudMat);
        puff.position.set((p - 1) * 3.4, (Math.random() - 0.5) * 1.2, 0);
        puff.scale.set(1.4, 0.72, 0.9);
        g.add(puff);
      }
      g.position.set((Math.random() - 0.5) * 150, 32 + Math.random() * 24, -120 - Math.random() * 60);
      this.scene.add(g);
      this.clouds.push(g);
    }
  }

  _buildRoadAndGround() {
    // CRITICAL FOR CURVED WORLD: 48 Z-subdivisions so the Astana road curves smoothly!
    const roadGeo = new THREE.PlaneGeometry(9.6, 240, 4, 48);
    const roadMat = applyCurvedWorld(
      new THREE.MeshStandardMaterial({
        map: this.roadTexture,
        roughness: 0.82,
        metalness: 0.05
      })
    );
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -90);
    this.scene.add(road);

    const walkMat = applyCurvedWorld(new THREE.MeshStandardMaterial({ color: 0xa2b1c4, roughness: 0.88 }));
    const curbMat = applyCurvedWorld(new THREE.MeshStandardMaterial({ color: 0xe6eef6, roughness: 0.65 }));
    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.25, 240, 1, 1, 48), curbMat);
      curb.position.set(side * 5.02, 0.12, -90);
      this.scene.add(curb);

      const walk = new THREE.Mesh(new THREE.PlaneGeometry(46, 240, 2, 48), walkMat);
      walk.rotation.x = -Math.PI / 2;
      walk.position.set(side * 28.2, 0.08, -90);
      this.scene.add(walk);
    }
  }

  _buildSkylineLandmarks() {
    this.baiterek = createBaiterekTower();
    this.baiterek.position.set(26, 0, -142);
    this.scene.add(this.baiterek);

    this.khanShatyr = createKhanShatyr();
    this.khanShatyr.position.set(-44, 0, -155);
    this.scene.add(this.khanShatyr);
  }

  _buildScrollingAstanaChunks() {
    const buildingMats = [
      applyCurvedWorld(new THREE.MeshStandardMaterial({ map: createBuildingTexture('#12578a', '#00d2f0', '#c7f0ff'), roughness: 0.32, metalness: 0.35 })),
      applyCurvedWorld(new THREE.MeshStandardMaterial({ map: createBuildingTexture('#186e68', '#4dd0e1', '#fff59d'), roughness: 0.32, metalness: 0.35 })),
      applyCurvedWorld(new THREE.MeshStandardMaterial({ map: createBuildingTexture('#2b4570', '#ffd54f', '#ffe082'), roughness: 0.36, metalness: 0.4 })),
      applyCurvedWorld(new THREE.MeshStandardMaterial({ map: createBuildingTexture('#39505e', '#80deea', '#e0f7fa'), roughness: 0.4, metalness: 0.3 }))
    ];
    const poleMat = applyCurvedWorld(new THREE.MeshStandardMaterial({ color: 0x0097a7, metalness: 0.6, roughness: 0.28 }));
    const bulbMat = applyCurvedWorld(new THREE.MeshBasicMaterial({ color: 0xfff8e1 }));
    const trunkMat = applyCurvedWorld(new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 }));
    const leafMat = applyCurvedWorld(new THREE.MeshStandardMaterial({ color: 0x2e9444, roughness: 0.78 }));
    const flagMat = applyCurvedWorld(new THREE.MeshBasicMaterial({ color: 0x00bcd4, side: THREE.DoubleSide }));
    const goldCapMat = applyCurvedWorld(new THREE.MeshStandardMaterial({ color: 0xffd54f, metalness: 0.85, roughness: 0.18 }));

    for (let i = 0; i < this.chunkCount; i++) {
      const chunk = new THREE.Group();
      chunk.position.z = 20 - i * this.chunkLength;

      for (const side of [-1, 1]) {
        for (let b = 0; b < 2; b++) {
          const bw = 6.5 + Math.random() * 4.5;
          const bh = 16 + Math.random() * 26;
          const bd = 7.5 + Math.random() * 4.0;
          const mat = buildingMats[(i * 3 + b + (side > 0 ? 1 : 0)) % buildingMats.length];
          const tower = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd, 1, 1, 2), mat);
          tower.position.set(
            side * (10.6 + bw * 0.5 + Math.random() * 1.4),
            bh * 0.5,
            -b * (this.chunkLength * 0.5)
          );
          chunk.add(tower);

          if (bh > 24) {
            const cap = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.35, 0.75, bd + 0.35), goldCapMat);
            cap.position.set(tower.position.x, bh + 0.38, tower.position.z);
            chunk.add(cap);
          }
        }

        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 6.2, 8), poleMat);
        pole.position.set(side * 5.65, 3.1, -4);
        chunk.add(pole);

        const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.12), poleMat);
        arm.position.set(side * 4.95, 6.1, -4);
        chunk.add(arm);

        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), bulbMat);
        bulb.position.set(side * 4.3, 5.95, -4);
        chunk.add(bulb);

        const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.55), flagMat);
        banner.position.set(side * 5.25, 4.4, -4);
        chunk.add(banner);

        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.8, 7), trunkMat);
        trunk.position.set(side * 6.95, 0.9, -16);
        chunk.add(trunk);
        const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 0), leafMat);
        foliage.position.set(side * 6.95, 2.75, -16);
        chunk.add(foliage);
      }

      this.scene.add(chunk);
      this.sceneryChunks.push(chunk);
    }
  }

  update(dt, speed) {
    this.roadTexture.offset.y -= dt * speed * 0.092;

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
