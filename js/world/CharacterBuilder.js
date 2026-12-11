import * as THREE from 'three';
import { applyCurvedWorldToObject } from '../core/CurvedWorld.js';

function createFeatheredFaceTexture(imageUrl, fallbackColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = fallbackColor;
  ctx.fillRect(0, 0, 512, 512);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    ctx.clearRect(0, 0, 512, 512);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(256, 260, 206, 232, 0, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(img, 0, 0, 512, 512);
    ctx.restore();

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

function createSweaterTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#243c6e';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let y = 0; y < 256; y += 6) ctx.fillRect(0, y, 256, 2);

  // Dark undershirt peek
  ctx.fillStyle = '#181e28';
  ctx.beginPath();
  ctx.moveTo(98, 0);
  ctx.lineTo(158, 0);
  ctx.lineTo(128, 42);
  ctx.closePath();
  ctx.fill();

  // Quarter-zip seam & metallic zipper pull
  ctx.fillStyle = '#17274a';
  ctx.fillRect(124, 38, 8, 68);
  ctx.fillStyle = '#d8e2ee';
  ctx.fillRect(126, 40, 4, 62);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(124, 96, 8, 14);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createChaserShirtTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#141518';
  ctx.fillRect(0, 0, 256, 256);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#9aa0a8';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('NOT OVERSTATED', 128, 118);
  ctx.fillStyle = '#f1f3f5';
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText('quiet luxury', 128, 145);
  ctx.fillStyle = '#9aa0a8';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('SINCE 1982', 128, 166);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBlobShadowMesh() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
  grad.addColorStop(0, 'rgba(6, 12, 24, 0.62)');
  grad.addColorStop(0.6, 'rgba(6, 12, 24, 0.28)');
  grad.addColorStop(1, 'rgba(6, 12, 24, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(c);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.55, 1.55),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.05;
  return mesh;
}

/**
 * Builds an articulated 2-bone-limb Subway Surfers-style character rig
 * (Pelvis -> Torso -> Head; Hip -> Thigh -> Knee -> Shin -> Sneaker;
 * Shoulder -> UpperArm -> Elbow -> Forearm -> Hand).
 */
export function buildArticulatedCharacter({ isHero }) {
  const root = new THREE.Group();
  const rig = new THREE.Group(); // Handles squash-stretch, roll flip, hoverboard stance
  root.add(rig);

  const skinColor = isHero ? 0xd4a684 : 0xe4c4ac;
  const hairColor = isHero ? 0x1b1715 : 0x201713;

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.68 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.88 });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: isHero ? 0x1c2638 : 0x16181f,
    roughness: 0.8
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: isHero ? 0xffffff : 0x1e222a,
    roughness: 0.4
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: isHero ? 0x00e5ff : 0xff3d57,
    emissive: isHero ? 0x00838f : 0x7f0000,
    emissiveIntensity: 0.25,
    roughness: 0.35
  });

  // Pelvis pivot (center of mass for running bob & hip twist)
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.9;
  rig.add(pelvis);

  const hipBlock = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.2, 0.34), pantsMat);
  pelvis.add(hipBlock);

  // Spine / Torso (pivots from pelvis for natural counter-rotation & forward sprint lean!)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.y = 0.1;
  pelvis.add(torsoPivot);

  let torsoMat;
  if (isHero) {
    const baseNavy = new THREE.MeshStandardMaterial({ color: 0x243c6e, roughness: 0.72 });
    const frontSweater = new THREE.MeshStandardMaterial({ map: createSweaterTexture(), roughness: 0.72 });
    torsoMat = [baseNavy, baseNavy, baseNavy, baseNavy, frontSweater, baseNavy];
  } else {
    const baseBlack = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.8 });
    const frontShirt = new THREE.MeshStandardMaterial({ map: createChaserShirtTexture(), roughness: 0.8 });
    torsoMat = [baseBlack, baseBlack, baseBlack, baseBlack, frontShirt, baseBlack];
  }
  const torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.38), torsoMat);
  torsoMesh.position.y = 0.36;
  torsoPivot.add(torsoMesh);

  if (isHero) {
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.23, 0.13, 14),
      new THREE.MeshStandardMaterial({ color: 0x1d315c, roughness: 0.75 })
    );
    collar.position.y = 0.76;
    torsoPivot.add(collar);
  }

  // Neck + Stylized Subway Surfers Head (slightly heroic proportion so Photo 1 & 2 pop!)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.16, 12), skinMat);
  neck.position.y = 0.79;
  torsoPivot.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 1.1, 0);
  torsoPivot.add(head);

  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 20), skinMat);
  headSphere.scale.set(0.95, 1.08, 0.96);
  head.add(headSphere);

  // Top & back hair cap
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.362, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.scale.set(0.96, 1.07, 0.98);
  hairCap.rotation.x = -0.24;
  hairCap.position.set(0, 0.03, -0.02);
  head.add(hairCap);

  const backHair = new THREE.Mesh(
    new THREE.SphereGeometry(0.356, 16, 14, Math.PI * 0.65, Math.PI * 1.7, Math.PI * 0.22, Math.PI * 0.52),
    hairMat
  );
  backHair.scale.set(0.95, 1.02, 0.96);
  backHair.rotation.y = Math.PI * 0.5;
  head.add(backHair);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.065, 10, 10);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(sx * 0.33, 0, 0);
    ear.scale.set(0.55, 1.15, 0.8);
    head.add(ear);
  }

  // Sculpted 3D beard for Photo 2 chaser
  if (!isHero) {
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), hairMat);
    beard.scale.set(0.96, 0.86, 0.8);
    beard.position.set(0, -0.23, 0.08);
    head.add(beard);
  }

  // Curved front portrait from Photo 1 / Photo 2
  const faceUrl = isHero ? './assets/images/hero_face.jpg' : './assets/images/chaser_face.jpg';
  const faceTex = createFeatheredFaceTexture(faceUrl, isHero ? '#d4a684' : '#e4c4ac');
  const faceMat = new THREE.MeshBasicMaterial({
    map: faceTex,
    transparent: true,
    depthWrite: false
  });
  const faceGeo = new THREE.PlaneGeometry(0.7, 0.76, 8, 8);
  const fpos = faceGeo.attributes.position;
  for (let i = 0; i < fpos.count; i++) {
    const x = fpos.getX(i);
    const y = fpos.getY(i);
    fpos.setZ(i, -(x * x * 0.85 + y * y * 0.45));
  }
  faceGeo.computeVertexNormals();
  const facePlate = new THREE.Mesh(faceGeo, faceMat);
  facePlate.position.set(0, isHero ? -0.01 : -0.04, 0.355);
  head.add(facePlate);

  // Articulated 2-segment Arms (Shoulder -> UpperArm -> Elbow -> Forearm -> Hand)
  const sleeveMat = isHero
    ? new THREE.MeshStandardMaterial({ color: 0x243c6e, roughness: 0.72 })
    : new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.8 });

  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.43, 0.64, 0);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.32, 10), sleeveMat);
    upperArm.position.y = -0.16;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.32;
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.078, 0.3, 10),
      isHero ? sleeveMat : skinMat
    );
    forearm.position.y = -0.15;
    elbow.add(forearm);

    // Wristwatch on Zhanarys's right wrist (Photo 1 detail!)
    if (isHero && side === -1) {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.092, 0.092, 0.055, 12),
        new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.35 })
      );
      band.position.y = -0.25;
      elbow.add(band);
      const dial = new THREE.Mesh(
        new THREE.CylinderGeometry(0.048, 0.048, 0.03, 12),
        new THREE.MeshStandardMaterial({ color: 0xb0bec5, metalness: 0.75, roughness: 0.2 })
      );
      dial.rotation.z = Math.PI / 2;
      dial.position.set(-0.08, -0.25, 0.01);
      elbow.add(dial);
    }

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), skinMat);
    hand.position.y = -0.32;
    elbow.add(hand);

    torsoPivot.add(shoulder);
    return { shoulder, elbow };
  }

  const leftArm = makeArm(1);
  const rightArm = makeArm(-1);

  // Articulated 2-segment Legs (Hip -> Thigh -> Knee -> Shin -> Sneaker)
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.17, -0.04, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.42, 10), pantsMat);
    thigh.position.y = -0.21;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.42;
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.09, 0.4, 10), pantsMat);
    shin.position.y = -0.2;
    knee.add(shin);

    // Chunky Subway Surfers stylized sneaker!
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.15, 0.42), shoeMat);
    shoe.position.set(0, -0.39, 0.09);
    knee.add(shoe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.255, 0.06, 0.44), soleMat);
    sole.position.set(0, -0.46, 0.09);
    knee.add(sole);

    pelvis.add(hip);
    return { hip, knee };
  }

  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);

  // Hero boost attachments (Jetpack, Baiterek Magnet, Neon Hoverboard + Shield)
  const attachments = {};
  if (isHero) {
    // 1. Turbo Kumys Jetpack
    const jetpack = new THREE.Group();
    jetpack.position.set(0, 0.38, -0.28);
    const bottleMat = new THREE.MeshStandardMaterial({
      color: 0xe0f7fa,
      emissive: 0x00acc1,
      emissiveIntensity: 0.5,
      roughness: 0.2
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd54f,
      metalness: 0.85,
      roughness: 0.18
    });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.9 });
    const flames = [];
    for (const sx of [-0.16, 0.16]) {
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.56, 12), bottleMat);
      bottle.position.x = sx;
      jetpack.add(bottle);

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 12), goldMat);
      band.position.set(sx, 0.05, 0);
      jetpack.add(band);

      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.72, 10), flameMat);
      flame.rotation.x = Math.PI;
      flame.position.set(sx, -0.62, 0);
      jetpack.add(flame);
      flames.push(flame);
    }
    jetpack.visible = false;
    torsoPivot.add(jetpack);
    attachments.jetpack = jetpack;
    attachments.jetFlames = flames;

    // 2. Baiterek Magnet Halo
    const magnet = new THREE.Group();
    magnet.position.set(0, 1.66, 0);
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 16, 14),
      new THREE.MeshStandardMaterial({
        color: 0xffd700,
        emissive: 0xffa000,
        emissiveIntensity: 0.75,
        metalness: 0.9,
        roughness: 0.12
      })
    );
    magnet.add(orb);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.028, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff })
    );
    ring.rotation.x = Math.PI * 0.45;
    magnet.add(ring);
    magnet.visible = false;
    torsoPivot.add(magnet);
    attachments.magnet = magnet;

    // 3. Armored Hoverboard «Астана Дрифт»
    const board = new THREE.Group();
    board.position.set(0, 0.1, 0);
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.1, 1.65),
      new THREE.MeshStandardMaterial({
        color: 0x00e5ff,
        emissive: 0x00acc1,
        emissiveIntensity: 0.55,
        metalness: 0.6,
        roughness: 0.2
      })
    );
    board.add(deck);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.11, 1.56),
      new THREE.MeshStandardMaterial({
        color: 0xffd54f,
        emissive: 0xffb300,
        emissiveIntensity: 0.6
      })
    );
    board.add(stripe);

    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 1.95),
      new THREE.MeshBasicMaterial({
        color: 0x00e5ff,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = -0.05;
    board.add(glow);

    const shield = new THREE.Mesh(
      new THREE.SphereGeometry(1.22, 18, 14),
      new THREE.MeshBasicMaterial({
        color: 0x00e5ff,
        transparent: true,
        opacity: 0.16,
        wireframe: true
      })
    );
    shield.position.y = 1.15;
    board.add(shield);

    board.visible = false;
    rig.add(board);
    attachments.board = board;
    attachments.shield = shield;
  }

  applyCurvedWorldToObject(root);

  const blobShadow = createBlobShadowMesh();
  applyCurvedWorldToObject(blobShadow);

  return {
    root,
    rig,
    pelvis,
    torsoPivot,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    attachments,
    blobShadow
  };
}
