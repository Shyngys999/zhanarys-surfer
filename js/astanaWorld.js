import * as THREE from 'three';

function createSignTexture(title, subtitle = '', bg = '#00629b', border = '#ffffff') {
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
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText(title, 256, subtitle ? 64 : 82);

  if (subtitle) {
    ctx.fillStyle = '#ffd54f';
    ctx.font = 'bold 28px sans-serif';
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

  // Fresh Astana dark asphalt
  ctx.fillStyle = '#252932';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle asphalt grain
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 30 + Math.floor(Math.random() * 25);
    ctx.fillStyle = `rgb(${v},${v + 3},${v + 8})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Outer turquoise-gold Astana edge lines
  ctx.fillStyle = '#00bcd4';
  ctx.fillRect(18, 0, 12, 512);
  ctx.fillRect(482, 0, 12, 512);

  // Dashed lane dividers separating 3 lanes (approx 1/3 and 2/3)
  ctx.fillStyle = '#f5f7fa';
  for (let y = 16; y < 512; y += 96) {
    ctx.fillRect(172, y, 10, 52);
    ctx.fillRect(330, y, 10, 52);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 20);
  return tex;
}

function createBuildingTexture(baseHex, accentHex, glowHex) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 512);

  // Vertical glass ribs
  ctx.fillStyle = accentHex;
  for (let x = 0; x < 256; x += 32) {
    ctx.fillRect(x, 0, 5, 512);
  }

  // Window rows
  for (let y = 18; y < 492; y += 28) {
    for (let x = 10; x < 246; x += 32) {
      const lit = Math.random() > 0.38;
      ctx.fillStyle = lit ? glowHex : 'rgba(10,20,38,0.55)';
      ctx.fillRect(x, y, 18, 16);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let pindoshCoinTex = null;
export function getPindoshCoinTexture() {
  if (pindoshCoinTex) return pindoshCoinTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Gleaming gold radial gradient
  const grad = ctx.createRadialGradient(96, 96, 20, 128, 128, 128);
  grad.addColorStop(0, '#fff59d');
  grad.addColorStop(0.55, '#ffc107');
  grad.addColorStop(1, '#e65100');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Inner embossed ring
  ctx.strokeStyle = '#fff8e1';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(128, 128, 102, 0, Math.PI * 2);
  ctx.stroke();

  // Bold "П" emblem for Пиндош Коин!
  ctx.fillStyle = '#5d2900';
  ctx.font = '900 132px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('П', 128, 128);

  ctx.fillStyle = '#fffde7';
  ctx.font = '900 128px sans-serif';
  ctx.fillText('П', 125, 124);

  // Subtle rim text
  ctx.fillStyle = '#6d3100';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('PINDOSH', 128, 214);

  pindoshCoinTex = new THREE.CanvasTexture(c);
  pindoshCoinTex.colorSpace = THREE.SRGBColorSpace;
  return pindoshCoinTex;
}

export function createPindoshCoinMesh() {
  const tex = getPindoshCoinTexture();
  const faceMat = new THREE.MeshStandardMaterial({
    map: tex,
    metalness: 0.72,
    roughness: 0.2,
    emissive: 0xffa000,
    emissiveIntensity: 0.25
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xffca28,
    metalness: 0.85,
    roughness: 0.2
  });
  const geo = new THREE.CylinderGeometry(0.46, 0.46, 0.12, 18);
  geo.rotateX(Math.PI / 2);
  const mesh = new THREE.Mesh(geo, [rimMat, faceMat, faceMat]);
  return mesh;
}

export function createBoostPickupMesh(type) {
  const group = new THREE.Group();

  // Glowing halo ring underneath
  const ringColors = { kumys: 0x00e5ff, magnet: 0xffd600, board: 0xff4081 };
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.65, 0.055, 8, 24),
    new THREE.MeshBasicMaterial({ color: ringColors[type] || 0x00e5ff })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.35;
  group.add(ring);

  if (type === 'kumys') {
    const bottle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.28, 0.92, 14),
      new THREE.MeshStandardMaterial({
        color: 0xe0f7fa,
        emissive: 0x00bcd4,
        emissiveIntensity: 0.55,
        roughness: 0.2
      })
    );
    group.add(bottle);
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.16, 0.28, 12),
      new THREE.MeshStandardMaterial({ color: 0xffd54f, metalness: 0.8, roughness: 0.2 })
    );
    neck.position.y = 0.54;
    group.add(neck);
  } else if (type === 'magnet') {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 18, 16),
      new THREE.MeshStandardMaterial({
        color: 0xffd700,
        emissive: 0xffab00,
        emissiveIntensity: 0.6,
        metalness: 0.9,
        roughness: 0.15
      })
    );
    group.add(orb);
    const orbit = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.05, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff })
    );
    orbit.rotation.x = Math.PI / 3;
    group.add(orbit);
  } else {
    // Hoverboard
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.1, 1.25),
      new THREE.MeshStandardMaterial({
        color: 0x00e5ff,
        emissive: 0xff4081,
        emissiveIntensity: 0.45,
        metalness: 0.6,
        roughness: 0.2
      })
    );
    deck.rotation.x = 0.35;
    deck.rotation.z = 0.25;
    group.add(deck);
  }

  return group;
}

export function createLowBarrier() {
  const group = new THREE.Group();
  const signTex = createSignTexture('АСТАНА ЖОЛ', 'ПРЫГАЙ ↑', '#ff9800', '#1a1a1a');
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 0.82, 0.24),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5 })
  );
  board.position.y = 0.68;
  board.castShadow = true;
  group.add(board);

  const legMat = new THREE.MeshStandardMaterial({ color: 0x263238, roughness: 0.7 });
  for (const sx of [-0.88, 0.88]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.32), legMat);
    leg.position.set(sx, 0.48, 0);
    group.add(leg);

    // Amber warning beacon on top
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xffea00 })
    );
    beacon.position.set(sx, 1.15, 0);
    group.add(beacon);
  }
  return group;
}

const HIGH_SIGN_LABELS = [
  ['МӘҢГІЛІК ЕЛ', 'КАТИСЬ ВНИЗ ↓'],
  ['КАФЕ МАМЫР →', 'ПРИГНИСЬ ↓'],
  ['АСТАНА • 01', 'ПОДКАТ ↓']
];

export function createHighBarrier() {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({
    color: 0xb0bec5,
    metalness: 0.6,
    roughness: 0.35
  });

  for (const sx of [-1.05, 1.05]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.75, 10), postMat);
    post.position.set(sx, 1.375, 0);
    post.castShadow = true;
    group.add(post);
  }

  const pair = HIGH_SIGN_LABELS[Math.floor(Math.random() * HIGH_SIGN_LABELS.length)];
  const signTex = createSignTexture(pair[0], pair[1], '#00629b', '#ffffff');
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 1.02, 0.22),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 })
  );
  // Leaves ~1.4m clearance underneath so standing player hits it, rolling player slides cleanly under!
  sign.position.y = 2.02;
  sign.castShadow = true;
  group.add(sign);

  return group;
}

export function createBaiterekTower() {
  const group = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf4f7fb,
    roughness: 0.35,
    metalness: 0.2
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd54f,
    emissive: 0xffa000,
    emissiveIntensity: 0.32,
    metalness: 0.92,
    roughness: 0.14
  });

  // Base pedestal
  const base = new THREE.Mesh(new THREE.CylinderGeometry(6, 9, 6, 12), whiteMat);
  base.position.y = 3;
  group.add(base);

  // Iconic flared Baiterek white tower shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 5.2, 42, 14), whiteMat);
  shaft.position.y = 27;
  group.add(shaft);

  // Flared crown cradling the golden egg/sphere
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 3.2, 16, 12, 1, true), new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.3,
    wireframe: true
  }));
  crown.position.y = 55;
  group.add(crown);

  // Iconic Golden Sphere of Baiterek!
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(8.5, 24, 20), goldMat);
  sphere.position.y = 58;
  group.add(sphere);

  return group;
}

export function createKhanShatyr() {
  const group = new THREE.Group();
  const tentMat = new THREE.MeshStandardMaterial({
    color: 0xdff5ff,
    emissive: 0x0288d1,
    emissiveIntensity: 0.15,
    transparent: true,
    opacity: 0.88,
    roughness: 0.25,
    metalness: 0.3
  });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(18, 36, 16), tentMat);
  cone.position.y = 18;
  cone.rotation.z = -0.18; // Iconic tilted Khan Shatyr lean!
  group.add(cone);

  const spire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.9, 14, 8),
    new THREE.MeshStandardMaterial({ color: 0xeceff1, metalness: 0.7 })
  );
  spire.position.set(4.5, 38, 0);
  spire.rotation.z = -0.18;
  group.add(spire);
  return group;
}

export function createCafeMamyrGoal() {
  const group = new THREE.Group();

  // Warm plaza carpet across all 3 lanes
  const plaza = new THREE.Mesh(
    new THREE.BoxGeometry(14, 0.18, 12),
    new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.7 })
  );
  plaza.position.set(0, 0.06, -4);
  group.add(plaza);

  // Festive turquoise-gold finish arch spanning the boulevard!
  const archMat = new THREE.MeshStandardMaterial({
    color: 0x00acc1,
    emissive: 0x006064,
    emissiveIntensity: 0.35,
    roughness: 0.3
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd54f,
    emissive: 0xff8f00,
    emissiveIntensity: 0.35,
    metalness: 0.8,
    roughness: 0.2
  });

  for (const sx of [-5.2, 5.2]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 7.2, 0.9), archMat);
    pillar.position.set(sx, 3.6, 1.5);
    group.add(pillar);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.65, 14, 12), goldMat);
    cap.position.set(sx, 7.5, 1.5);
    group.add(cap);
  }

  // Finish banner above the road
  const finishTex = createSignTexture('ФИНИШ • КАФЕ «МАМЫР»', 'ПЛОВ • МАНТЫ • КУЫРДАК', '#00695c', '#ffd54f');
  const finishBanner = new THREE.Mesh(
    new THREE.BoxGeometry(11.4, 2.1, 0.5),
    new THREE.MeshBasicMaterial({ map: finishTex })
  );
  finishBanner.position.set(0, 6.2, 1.5);
  group.add(finishBanner);

  // Actual Cafe Mamyr cozy building behind the finish arch!
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf3e5d0, roughness: 0.7 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x8d3b2b, roughness: 0.65 });
  const building = new THREE.Mesh(new THREE.BoxGeometry(14.5, 6.2, 7.5), wallMat);
  building.position.set(0, 3.1, -6.5);
  group.add(building);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.8, 8.4), roofMat);
  roof.position.set(0, 6.5, -6.5);
  group.add(roof);

  // Main illuminated rooftop sign "КАФЕ МАМЫР"
  const mainSignTex = createSignTexture('КАФЕ «МАМЫР»', 'ул. Карасакал Еримбет, 37 • АСТАНА', '#b71c1c', '#ffd54f');
  const mainSign = new THREE.Mesh(
    new THREE.BoxGeometry(10.6, 2.3, 0.45),
    new THREE.MeshBasicMaterial({ map: mainSignTex })
  );
  mainSign.position.set(0, 8.05, -2.9);
  group.add(mainSign);

  // Glowing warm inviting cafe windows & wooden entrance door
  const warmWindowMat = new THREE.MeshBasicMaterial({ color: 0xffe082 });
  for (const wx of [-4.6, 4.6]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.2), warmWindowMat);
    win.position.set(wx, 2.6, -2.72);
    group.add(win);
  }
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 3.4, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.6 })
  );
  door.position.set(0, 1.7, -2.72);
  group.add(door);

  // Checkered finish line on the asphalt
  const lineCanvas = document.createElement('canvas');
  lineCanvas.width = 512;
  lineCanvas.height = 64;
  const lctx = lineCanvas.getContext('2d');
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 2; j++) {
      lctx.fillStyle = (i + j) % 2 === 0 ? '#ffffff' : '#111111';
      lctx.fillRect(i * 32, j * 32, 32, 32);
    }
  }
  const lineTex = new THREE.CanvasTexture(lineCanvas);
  const finishLine = new THREE.Mesh(
    new THREE.PlaneGeometry(9.6, 1.4),
    new THREE.MeshBasicMaterial({ map: lineTex })
  );
  finishLine.rotation.x = -Math.PI / 2;
  finishLine.position.set(0, 0.04, 1.5);
  group.add(finishLine);

  return group;
}

export class AstanaEnvironment {
  constructor(scene) {
    this.scene = scene;
    this.roadTexture = createRoadTexture();
    this.sceneryChunks = [];
    this.chunkLength = 26;
    this.chunkCount = 7;

    this._buildRoadAndGround();
    this._buildSkylineLandmarks();
    this._buildScrollingAstanaChunks();
  }

  _buildRoadAndGround() {
    // 3-lane boulevard
    const roadGeo = new THREE.PlaneGeometry(9.6, 260);
    const roadMat = new THREE.MeshStandardMaterial({
      map: this.roadTexture,
      roughness: 0.85,
      metalness: 0.05
    });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -90);
    road.receiveShadow = true;
    this.scene.add(road);

    // Sidewalks left & right
    const walkMat = new THREE.MeshStandardMaterial({ color: 0x9aa7b8, roughness: 0.9 });
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xdce4ee, roughness: 0.7 });
    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.24, 260), curbMat);
      curb.position.set(side * 5.0, 0.12, -90);
      this.scene.add(curb);

      const walk = new THREE.Mesh(new THREE.PlaneGeometry(42, 260), walkMat);
      walk.rotation.x = -Math.PI / 2;
      walk.position.set(side * 26.2, 0.08, -90);
      walk.receiveShadow = true;
      this.scene.add(walk);
    }
  }

  _buildSkylineLandmarks() {
    // Iconic Baiterek Tower rising ahead on the Astana horizon!
    this.baiterek = createBaiterekTower();
    this.baiterek.position.set(28, 0, -148);
    this.scene.add(this.baiterek);

    // Iconic Khan Shatyr on the left horizon!
    this.khanShatyr = createKhanShatyr();
    this.khanShatyr.position.set(-46, 0, -162);
    this.scene.add(this.khanShatyr);

    // Distant Astana blue-gold skyline silhouettes
    const skyPalettes = [0x1b4f72, 0x154360, 0x0e6251, 0x2471a3];
    for (let i = 0; i < 12; i++) {
      const w = 8 + Math.random() * 10;
      const h = 24 + Math.random() * 44;
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, w),
        new THREE.MeshBasicMaterial({
          color: skyPalettes[i % skyPalettes.length],
          transparent: true,
          opacity: 0.65
        })
      );
      const x = (i - 5.5) * 18 + (Math.random() - 0.5) * 6;
      b.position.set(x, h / 2, -175 - Math.random() * 25);
      this.scene.add(b);
    }
  }

  _buildScrollingAstanaChunks() {
    const buildingMats = [
      new THREE.MeshStandardMaterial({ map: createBuildingTexture('#124e78', '#00bcd4', '#b3e5fc'), roughness: 0.35, metalness: 0.4 }),
      new THREE.MeshStandardMaterial({ map: createBuildingTexture('#1b5e5a', '#4dd0e1', '#fff59d'), roughness: 0.35, metalness: 0.4 }),
      new THREE.MeshStandardMaterial({ map: createBuildingTexture('#283c5f', '#ffd54f', '#ffe082'), roughness: 0.4, metalness: 0.45 }),
      new THREE.MeshStandardMaterial({ map: createBuildingTexture('#37474f', '#80deea', '#e0f7fa'), roughness: 0.45, metalness: 0.35 })
    ];
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x00838f, metalness: 0.6, roughness: 0.3 });
    const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xfff8e1 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.8 });
    const flagMat = new THREE.MeshBasicMaterial({ color: 0x00afca, side: THREE.DoubleSide });

    for (let i = 0; i < this.chunkCount; i++) {
      const chunk = new THREE.Group();
      chunk.position.z = 20 - i * this.chunkLength;

      for (const side of [-1, 1]) {
        // Two modern Astana towers per side per chunk
        for (let b = 0; b < 2; b++) {
          const bw = 6.5 + Math.random() * 4.5;
          const bh = 16 + Math.random() * 26;
          const bd = 7.5 + Math.random() * 4.0;
          const mat = buildingMats[(i * 3 + b + (side > 0 ? 1 : 0)) % buildingMats.length];
          const tower = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
          tower.position.set(
            side * (10.5 + bw * 0.5 + Math.random() * 1.5),
            bh * 0.5,
            -b * (this.chunkLength * 0.5)
          );
          chunk.add(tower);

          // Golden Astana crown trim on taller towers
          if (bh > 24) {
            const cap = new THREE.Mesh(
              new THREE.BoxGeometry(bw + 0.3, 0.7, bd + 0.3),
              new THREE.MeshStandardMaterial({ color: 0xffd54f, metalness: 0.85, roughness: 0.2 })
            );
            cap.position.set(tower.position.x, bh + 0.35, tower.position.z);
            chunk.add(cap);
          }
        }

        // Astana ornamental streetlight + KZ turquoise banner
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 6.2, 8), poleMat);
        pole.position.set(side * 5.6, 3.1, -4);
        chunk.add(pole);

        const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.12), poleMat);
        arm.position.set(side * 4.9, 6.1, -4);
        chunk.add(arm);

        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), lampGlowMat);
        bulb.position.set(side * 4.25, 5.95, -4);
        chunk.add(bulb);

        const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 1.5), flagMat);
        banner.position.set(side * 5.2, 4.4, -4);
        chunk.add(banner);

        // Boulevard tree
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.8, 7), trunkMat);
        trunk.position.set(side * 6.9, 0.9, -16);
        chunk.add(trunk);
        const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 0), leafMat);
        foliage.position.set(side * 6.9, 2.7, -16);
        chunk.add(foliage);
      }

      this.scene.add(chunk);
      this.sceneryChunks.push(chunk);
    }
  }

  update(dt, speed) {
    // Scroll road dashes seamlessly
    this.roadTexture.offset.y -= dt * speed * 0.077;

    // Recycle Astana building chunks
    const totalDepth = this.chunkCount * this.chunkLength;
    for (const chunk of this.sceneryChunks) {
      chunk.position.z += speed * dt;
      if (chunk.position.z > 32) {
        chunk.position.z -= totalDepth;
      }
    }
  }
}
