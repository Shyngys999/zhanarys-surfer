import * as THREE from 'three';

function createFeatheredFaceTexture(imageUrl, fallbackColor = '#cfa382') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Initial fallback while image loads
  ctx.fillStyle = fallbackColor;
  ctx.fillRect(0, 0, 512, 512);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    ctx.clearRect(0, 0, 512, 512);
    // Clip to soft oval portrait so background from photo never leaks
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(256, 260, 205, 232, 0, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(img, 0, 0, 512, 512);
    ctx.restore();

    // Soft radial vignette edge transparency
    ctx.globalCompositeOperation = 'destination-in';
    const grad = ctx.createRadialGradient(256, 260, 145, 256, 260, 228);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.78, 'rgba(255,255,255,1)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    ctx.globalCompositeOperation = 'source-over';

    texture.needsUpdate = true;
  };
  img.src = imageUrl;

  return texture;
}

function createChaserShirtTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#141518';
  ctx.fillRect(0, 0, 256, 256);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#8b9099';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('NOT OVERSTATED', 128, 118);
  ctx.fillStyle = '#e5e7eb';
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText('quiet luxury', 128, 145);
  ctx.fillStyle = '#8b9099';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('SINCE 1982', 128, 166);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSweaterTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  // Navy blue knitted quarter-zip sweater matching Photo 1
  ctx.fillStyle = '#243a68';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle knit grain
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 0; y < 256; y += 6) {
    ctx.fillRect(0, y, 256, 2);
  }
  // Undershirt V-neck peek
  ctx.fillStyle = '#181d26';
  ctx.beginPath();
  ctx.moveTo(100, 0);
  ctx.lineTo(156, 0);
  ctx.lineTo(128, 42);
  ctx.closePath();
  ctx.fill();

  // Quarter-zip vertical seam & silver zipper pull
  ctx.fillStyle = '#18284a';
  ctx.fillRect(124, 38, 8, 68);
  ctx.fillStyle = '#cfd8e3';
  ctx.fillRect(126, 40, 4, 62);
  ctx.fillStyle = '#eef2f6';
  ctx.fillRect(124, 96, 8, 14);

  // Subtle embroidered crest on right chest
  ctx.strokeStyle = 'rgba(19, 31, 56, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(84, 95, 10, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildHumanoid({ isHero }) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skinColor = isHero ? 0xd2a483 : 0xe2c1aa;
  const hairColor = isHero ? 0x1c1816 : 0x201814;
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.75 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.9 });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: isHero ? 0x1b2333 : 0x15171c,
    roughness: 0.85
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: isHero ? 0xf5f7fa : 0x1e2128,
    roughness: 0.5
  });
  const accentShoeMat = new THREE.MeshStandardMaterial({
    color: isHero ? 0x00bcd4 : 0xd32f2f,
    roughness: 0.4
  });

  // Torso
  const torsoGeo = new THREE.BoxGeometry(0.68, 0.76, 0.38);
  let torsoMat;
  if (isHero) {
    const sweaterTex = createSweaterTexture();
    const baseNavy = new THREE.MeshStandardMaterial({ color: 0x243a68, roughness: 0.8 });
    const frontSweater = new THREE.MeshStandardMaterial({ map: sweaterTex, roughness: 0.8 });
    // Box faces: +x, -x, +y, -y, +z (front), -z (back)
    torsoMat = [baseNavy, baseNavy, baseNavy, baseNavy, frontSweater, baseNavy];
  } else {
    const shirtTex = createChaserShirtTexture();
    const baseBlack = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.85 });
    const frontShirt = new THREE.MeshStandardMaterial({ map: shirtTex, roughness: 0.85 });
    torsoMat = [baseBlack, baseBlack, baseBlack, baseBlack, frontShirt, baseBlack];
  }
  const torso = new THREE.Mesh(torsoGeo, torsoMat);
  torso.position.y = 1.24;
  torso.castShadow = true;
  body.add(torso);

  // Quarter-zip collar for hero
  if (isHero) {
    const collarGeo = new THREE.CylinderGeometry(0.19, 0.23, 0.14, 14);
    const collarMat = new THREE.MeshStandardMaterial({ color: 0x1e325c, roughness: 0.8 });
    const collar = new THREE.Mesh(collarGeo, collarMat);
    collar.position.set(0, 1.66, 0);
    body.add(collar);
  }

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 12), skinMat);
  neck.position.y = 1.68;
  body.add(neck);

  // Head group (slightly oversized stylized Subway Surfers proportions so face photo shines!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.98, 0);
  body.add(headGroup);

  // Base head sphere
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 20), skinMat);
  headMesh.scale.set(0.95, 1.08, 0.96);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Hair cap (back & top so character looks natural from behind during run)
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.352, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.scale.set(0.96, 1.07, 0.98);
  hairCap.rotation.x = -0.25;
  hairCap.position.set(0, 0.03, -0.02);
  headGroup.add(hairCap);

  // Extra back-of-head buzzcut / hair coverage
  const backHair = new THREE.Mesh(
    new THREE.SphereGeometry(0.345, 16, 14, Math.PI * 0.65, Math.PI * 1.7, Math.PI * 0.22, Math.PI * 0.52),
    hairMat
  );
  backHair.scale.set(0.95, 1.02, 0.96);
  backHair.rotation.y = Math.PI * 0.5;
  headGroup.add(backHair);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.065, 10, 10);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.position.set(0.32, 0, 0);
  leftEar.scale.set(0.55, 1.15, 0.8);
  headGroup.add(leftEar);
  const rightEar = leftEar.clone();
  rightEar.position.x = -0.32;
  headGroup.add(rightEar);

  // Full 3D beard volume for Photo 2 chaser
  if (!isHero) {
    const beardGeo = new THREE.SphereGeometry(0.31, 16, 14);
    const beard = new THREE.Mesh(beardGeo, hairMat);
    beard.scale.set(0.96, 0.85, 0.78);
    beard.position.set(0, -0.22, 0.08);
    headGroup.add(beard);
  }

  // Curved front face portrait mapped directly from uploaded photo!
  const faceUrl = isHero ? './assets/images/hero_face.jpg' : './assets/images/chaser_face.jpg';
  const faceTex = createFeatheredFaceTexture(faceUrl, isHero ? '#cfa382' : '#dfbfa8');
  const faceMat = new THREE.MeshBasicMaterial({
    map: faceTex,
    transparent: true,
    depthWrite: false
  });
  // Curved billboard/cap hugging the front of the head (+Z)
  const facePlateGeo = new THREE.PlaneGeometry(0.68, 0.74, 8, 8);
  const pos = facePlateGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // Curve slightly backward away from center to hug head curvature
    const zCurve = -(x * x * 0.85 + y * y * 0.45);
    pos.setZ(i, zCurve);
  }
  facePlateGeo.computeVertexNormals();
  const facePlate = new THREE.Mesh(facePlateGeo, faceMat);
  facePlate.position.set(0, isHero ? -0.01 : -0.04, 0.345);
  headGroup.add(facePlate);

  // Arms
  const armMat = isHero
    ? new THREE.MeshStandardMaterial({ color: 0x243a68, roughness: 0.8 })
    : new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.85 });

  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.44, 1.54, 0);

    const upper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.09, isHero ? 0.56 : 0.28, 10),
      armMat
    );
    upper.position.y = isHero ? -0.26 : -0.14;
    upper.castShadow = true;
    shoulder.add(upper);

    if (!isHero) {
      // Short sleeve t-shirt -> exposed forearm
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.32, 10), skinMat);
      forearm.position.y = -0.4;
      forearm.castShadow = true;
      shoulder.add(forearm);
    }

    // Watch on hero's right wrist (side = -1 in +Z forward local coords)
    if (isHero && side === -1) {
      const watchBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.096, 0.096, 0.06, 12),
        new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4 })
      );
      watchBand.position.y = -0.52;
      shoulder.add(watchBand);
      const watchFace = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 0.03, 12),
        new THREE.MeshStandardMaterial({ color: 0x90a4ae, metalness: 0.7, roughness: 0.2 })
      );
      watchFace.rotation.z = Math.PI / 2;
      watchFace.position.set(-0.08, -0.52, 0.02);
      shoulder.add(watchFace);
    }

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), skinMat);
    hand.position.y = -0.58;
    shoulder.add(hand);

    body.add(shoulder);
    return shoulder;
  }

  const leftArm = makeArm(1);
  const rightArm = makeArm(-1);

  // Legs
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.18, 0.86, 0);

    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.105, 0.72, 10), pantsMat);
    leg.position.y = -0.36;
    leg.castShadow = true;
    hip.add(leg);

    // Sneaker
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.38), shoeMat);
    shoe.position.set(0, -0.76, 0.07);
    shoe.castShadow = true;
    hip.add(shoe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.05, 0.4), accentShoeMat);
    sole.position.set(0, -0.83, 0.07);
    hip.add(sole);

    body.add(hip);
    return hip;
  }

  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);

  // Hero-specific visual attachments for the 3 boosts!
  const attachments = {};
  if (isHero) {
    // 1. Turbo Kumys Jetpack (twin Kazakh turquoise-gold bottles on back)
    const jetpack = new THREE.Group();
    jetpack.position.set(0, 1.24, -0.28);
    const bottleMat = new THREE.MeshStandardMaterial({
      color: 0xe0f7fa,
      emissive: 0x00838f,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.2
    });
    const goldBandMat = new THREE.MeshStandardMaterial({
      color: 0xffd54f,
      metalness: 0.8,
      roughness: 0.2
    });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.9 });
    const flames = [];
    for (const sx of [-0.16, 0.16]) {
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.56, 12), bottleMat);
      bottle.position.set(sx, 0, 0);
      jetpack.add(bottle);

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.1, 12), goldBandMat);
      band.position.set(sx, 0.05, 0);
      jetpack.add(band);

      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.65, 10), flameMat);
      flame.rotation.x = Math.PI;
      flame.position.set(sx, -0.58, 0);
      jetpack.add(flame);
      flames.push(flame);
    }
    jetpack.visible = false;
    body.add(jetpack);
    attachments.jetpack = jetpack;
    attachments.jetFlames = flames;

    // 2. Baiterek Magnet Halo (miniature golden Baiterek orb orbiting above head!)
    const magnetGroup = new THREE.Group();
    magnetGroup.position.set(0, 2.55, 0);
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 16, 14),
      new THREE.MeshStandardMaterial({
        color: 0xffd700,
        emissive: 0xffa000,
        emissiveIntensity: 0.7,
        metalness: 0.9,
        roughness: 0.15
      })
    );
    magnetGroup.add(orb);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.025, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff })
    );
    ring.rotation.x = Math.PI * 0.45;
    magnetGroup.add(ring);
    magnetGroup.visible = false;
    body.add(magnetGroup);
    attachments.magnet = magnetGroup;

    // 3. Armored Hoverboard «Астана Дрифт» + Shield Dome
    const boardGroup = new THREE.Group();
    boardGroup.position.set(0, 0.08, 0);
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.09, 1.55),
      new THREE.MeshStandardMaterial({
        color: 0x00bcd4,
        emissive: 0x00acc1,
        emissiveIntensity: 0.55,
        metalness: 0.6,
        roughness: 0.25
      })
    );
    boardGroup.add(deck);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.1, 1.48),
      new THREE.MeshStandardMaterial({ color: 0xffd700, emissive: 0xffb300, emissiveIntensity: 0.5 })
    );
    boardGroup.add(stripe);
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.85, 1.8),
      new THREE.MeshBasicMaterial({
        color: 0x00e5ff,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide
      })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = -0.05;
    boardGroup.add(glow);

    const shieldBubble = new THREE.Mesh(
      new THREE.SphereGeometry(1.18, 18, 14),
      new THREE.MeshBasicMaterial({
        color: 0x00e5ff,
        transparent: true,
        opacity: 0.16,
        wireframe: true
      })
    );
    shieldBubble.position.y = 1.15;
    boardGroup.add(shieldBubble);
    boardGroup.visible = false;
    root.add(boardGroup);
    attachments.board = boardGroup;
    attachments.shieldBubble = shieldBubble;
  }

  return {
    root,
    body,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    attachments,
    animTime: 0,

    updateAnimation(dt, state) {
      this.animTime += dt;
      const t = this.animTime;

      if (state === 'idle') {
        body.position.y = Math.sin(t * 2.8) * 0.04;
        body.rotation.x = 0;
        body.scale.set(1, 1, 1);
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        leftArm.rotation.x = Math.sin(t * 2.2) * 0.12;
        rightArm.rotation.x = -Math.sin(t * 2.2) * 0.12;
        leftArm.rotation.z = 0.08;
        rightArm.rotation.z = -0.08;
        headGroup.rotation.y = Math.sin(t * 1.4) * 0.14;
        return;
      }

      if (state === 'celebrate') {
        const hop = Math.abs(Math.sin(t * 6.5)) * 0.45;
        body.position.y = hop;
        body.rotation.x = 0;
        body.scale.set(1, 1, 1);
        leftArm.rotation.x = -2.6 + Math.sin(t * 10) * 0.25;
        rightArm.rotation.x = -2.6 - Math.sin(t * 10) * 0.25;
        leftLeg.rotation.x = Math.sin(t * 6.5) * 0.35;
        rightLeg.rotation.x = -Math.sin(t * 6.5) * 0.35;
        headGroup.rotation.y = Math.sin(t * 4) * 0.2;
        return;
      }

      if (state === 'caught') {
        body.position.y = 0;
        body.rotation.x = isHero ? 0.35 : -0.05;
        body.scale.set(1, 1, 1);
        leftArm.rotation.x = isHero ? -0.9 : -1.2;
        rightArm.rotation.x = isHero ? -0.9 : -1.2;
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        headGroup.rotation.y = isHero ? Math.sin(t * 8) * 0.25 : 0;
        return;
      }

      if (state === 'fly') {
        body.position.y = Math.sin(t * 9) * 0.09;
        body.rotation.x = 0.42;
        body.scale.set(1, 1, 1);
        leftArm.rotation.x = -0.35;
        rightArm.rotation.x = -0.35;
        leftArm.rotation.z = 0.35;
        rightArm.rotation.z = -0.35;
        leftLeg.rotation.x = 0.25 + Math.sin(t * 12) * 0.1;
        rightLeg.rotation.x = 0.35 - Math.sin(t * 12) * 0.1;
        if (attachments.jetFlames) {
          for (const f of attachments.jetFlames) {
            f.scale.set(1, 0.75 + Math.random() * 0.65, 1);
          }
        }
        return;
      }

      if (state === 'roll') {
        body.position.y = -0.25;
        body.scale.set(1.06, 0.52, 1.06);
        body.rotation.x = t * 14;
        return;
      }

      // Reset scale/rotation from roll
      body.scale.set(1, 1, 1);

      if (state === 'jump') {
        body.position.y = 0;
        body.rotation.x = 0.14;
        leftLeg.rotation.x = -0.65;
        rightLeg.rotation.x = 0.55;
        leftArm.rotation.x = -1.25;
        rightArm.rotation.x = -1.05;
        leftArm.rotation.z = 0.2;
        rightArm.rotation.z = -0.2;
        return;
      }

      if (state === 'board') {
        body.position.y = 0.14 + Math.sin(t * 8) * 0.04;
        body.rotation.x = 0.08;
        leftLeg.rotation.x = -0.18;
        rightLeg.rotation.x = 0.22;
        leftArm.rotation.x = 0.1;
        rightArm.rotation.x = -0.1;
        leftArm.rotation.z = 0.65 + Math.sin(t * 6) * 0.12;
        rightArm.rotation.z = -0.65 - Math.sin(t * 6) * 0.12;
        if (attachments.shieldBubble) {
          attachments.shieldBubble.rotation.y += dt * 1.4;
        }
        return;
      }

      // Default: energetic sprint run!
      const speed = isHero ? 15.5 : 14.5;
      const swing = Math.sin(t * speed);
      body.position.y = Math.abs(Math.cos(t * speed)) * 0.12;
      body.rotation.x = 0.16;
      leftLeg.rotation.x = swing * 0.95;
      rightLeg.rotation.x = -swing * 0.95;
      leftArm.rotation.x = -swing * 0.9;
      rightArm.rotation.x = swing * 0.9;
      leftArm.rotation.z = 0.12;
      rightArm.rotation.z = -0.12;
      headGroup.rotation.y = Math.sin(t * speed * 0.5) * 0.06;

      if (attachments.magnet && attachments.magnet.visible) {
        attachments.magnet.rotation.y += dt * 3.8;
      }
    }
  };
}

export function createHeroCharacter() {
  return buildHumanoid({ isHero: true });
}

export function createChaserCharacter() {
  return buildHumanoid({ isHero: false });
}
