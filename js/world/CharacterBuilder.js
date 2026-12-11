import * as THREE from 'three';
import { applyCurvedWorldToObject } from '../core/CurvedWorld.js';

/**
 * Generates a seamless 1024x512 equirectangular 3D Head Texture:
 * - u = 0.5 (x = 512) maps to +Z (front face) after rotateY(-PI/2)
 * - Top & back (u near 0 & 1) painted with smooth natural hair fade (NO boxy helmet, NO z-fighting!)
 * - Front center smoothly blends the real Photo 1 / Photo 2 face onto the 3D head mesh!
 */
function createUnifiedHeadTexture(imageUrl, { skinHex, hairHex, isHero }) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const paintBase = () => {
    // 1. Natural warm skin tone matched closely to portrait lighting
    ctx.fillStyle = skinHex;
    ctx.fillRect(0, 0, 1024, 512);

    // 2. Natural rounded crown & back-of-head hair (curved hairline across forehead!)
    ctx.fillStyle = hairHex;
    ctx.fillRect(0, 0, 1024, 108);

    // Back of head hair wrapping cleanly around -Z (edges of equirectangular UV)
    const drawBackHair = (startX, endX) => {
      const grad = ctx.createLinearGradient(0, 100, 0, 395);
      grad.addColorStop(0, hairHex);
      grad.addColorStop(0.75, hairHex);
      grad.addColorStop(1, skinHex);
      ctx.fillStyle = grad;
      ctx.fillRect(startX, 100, endX - startX, 295);
    };
    drawBackHair(0, 305);
    drawBackHair(719, 1024);

    // Smooth hairline arch over temples (clean solid fill, no crossing curves!)
    ctx.fillStyle = hairHex;
    ctx.beginPath();
    ctx.moveTo(295, 102);
    ctx.lineTo(729, 102);
    ctx.lineTo(729, 152);
    ctx.quadraticCurveTo(512, 106, 295, 152);
    ctx.closePath();
    ctx.fill();

    // Subtle beard wrap under chin for Photo 2 chaser
    if (!isHero) {
      const bGrad = ctx.createLinearGradient(0, 330, 0, 495);
      bGrad.addColorStop(0, 'rgba(36, 26, 20, 0)');
      bGrad.addColorStop(0.35, hairHex);
      bGrad.addColorStop(1, hairHex);
      ctx.fillStyle = bGrad;
      ctx.fillRect(300, 330, 424, 182);
    }
  };

  paintBase();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    paintBase();

    // Draw tightly masked face onto an offscreen canvas, then composite seamlessly at x=512!
    const fc = document.createElement('canvas');
    fc.width = 512;
    fc.height = 512;
    const fctx = fc.getContext('2d');

    const cx = 256;
    const cy = isHero ? 268 : 262;
    const rx = isHero ? 152 : 158;
    const ry = isHero ? 196 : 216;

    fctx.save();
    fctx.beginPath();
    fctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    fctx.closePath();
    fctx.clip();
    const zoom = isHero ? 1.24 : 1.12;
    const dw = 512 * zoom;
    const dh = 512 * zoom;
    fctx.drawImage(img, (512 - dw) * 0.5, (512 - dh) * 0.5 + (isHero ? -12 : 4), dw, dh);
    fctx.restore();

    // Soft radial feather so skin blends invisibly into the 3D head!
    fctx.globalCompositeOperation = 'destination-in';
    const mask = fctx.createRadialGradient(cx, cy, rx * 0.55, cx, cy, ry * 0.96);
    mask.addColorStop(0, 'rgba(255,255,255,1)');
    mask.addColorStop(0.72, 'rgba(255,255,255,1)');
    mask.addColorStop(1, 'rgba(255,255,255,0)');
    fctx.fillStyle = mask;
    fctx.fillRect(0, 0, 512, 512);
    fctx.globalCompositeOperation = 'source-over';

    // Composite face onto front center (u=0.5 -> x=512), seamlessly filling the front hemisphere
    const faceW = 470;
    const faceH = 385;
    ctx.drawImage(fc, 512 - faceW * 0.5, 256 - faceH * 0.5, faceW, faceH);
    texture.needsUpdate = true;
  };
  img.src = imageUrl;

  return texture;
}

function createSweaterTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  const bgGrad = ctx.createLinearGradient(0, 0, 0, 512);
  bgGrad.addColorStop(0, '#3a60a8');
  bgGrad.addColorStop(1, '#254078');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let x = 0; x < 512; x += 10) ctx.fillRect(x, 0, 3, 512);

  // Dark undershirt peek at front center
  ctx.fillStyle = '#1b2230';
  ctx.beginPath();
  ctx.moveTo(222, 0);
  ctx.lineTo(290, 0);
  ctx.lineTo(256, 78);
  ctx.closePath();
  ctx.fill();

  // Quarter-zip seam & silver zipper pull
  ctx.fillStyle = '#182b52';
  ctx.fillRect(250, 72, 12, 130);
  ctx.fillStyle = '#e6f0fa';
  ctx.fillRect(253, 74, 6, 118);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(249, 182, 14, 24);

  // Sweater hem
  ctx.fillStyle = '#1e3566';
  ctx.fillRect(0, 445, 512, 67);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createChaserShirtTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#2c313d');
  grad.addColorStop(1, '#191d25');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#b4bcc6';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('NOT OVERSTATED', 256, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 30px Georgia, serif';
  ctx.fillText('quiet luxury', 256, 244);
  ctx.fillStyle = '#b4bcc6';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('SINCE 1982', 256, 270);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBlobShadowMesh() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 58);
  grad.addColorStop(0, 'rgba(10, 20, 40, 0.56)');
  grad.addColorStop(0.55, 'rgba(10, 20, 40, 0.24)');
  grad.addColorStop(1, 'rgba(10, 20, 40, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(c);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.06;
  return mesh;
}

export function buildArticulatedCharacter({ isHero }) {
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);

  const skinHex = isHero ? '#c99b7a' : '#dfb99f';
  const hairHex = isHero ? '#211c19' : '#261c16';

  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.55, metalness: 0.03 });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: isHero ? 0x283854 : 0x222631,
    roughness: 0.65
  });
  const shoeUpperMat = new THREE.MeshStandardMaterial({
    color: isHero ? 0xffffff : 0x2b303c,
    roughness: 0.35
  });
  const shoeAccentMat = new THREE.MeshStandardMaterial({
    color: isHero ? 0x00d8f5 : 0xff3b5c,
    emissive: isHero ? 0x007c91 : 0x800018,
    emissiveIntensity: 0.22,
    roughness: 0.3
  });
  const shoeMidsoleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });

  // Pelvis pivot
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.92;
  rig.add(pelvis);

  const hipMesh = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), pantsMat);
  hipMesh.scale.set(1.1, 0.72, 0.78);
  pelvis.add(hipMesh);

  // Spine / Tapered Torso
  const torsoPivot = new THREE.Group();
  torsoPivot.position.y = 0.08;
  pelvis.add(torsoPivot);

  const torsoTex = isHero ? createSweaterTexture() : createChaserShirtTexture();
  const torsoMat = new THREE.MeshStandardMaterial({ map: torsoTex, roughness: 0.6, metalness: 0.05 });
  const torsoGeo = new THREE.CylinderGeometry(0.32, 0.26, 0.72, 22);
  torsoGeo.rotateY(Math.PI);
  const torsoMesh = new THREE.Mesh(torsoGeo, torsoMat);
  torsoMesh.scale.set(1.15, 1.0, 0.72);
  torsoMesh.position.y = 0.38;
  torsoPivot.add(torsoMesh);

  const sleeveMat = new THREE.MeshStandardMaterial({
    color: isHero ? 0x35589c : 0x262b36,
    roughness: 0.6
  });
  const chestTop = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 12), sleeveMat);
  chestTop.scale.set(1.15, 0.46, 0.72);
  chestTop.position.y = 0.71;
  torsoPivot.add(chestTop);

  if (isHero) {
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.065, 10, 20),
      new THREE.MeshStandardMaterial({ color: 0x2c4b87, roughness: 0.62 })
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.79;
    torsoPivot.add(collar);
  }

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.16, 14), skinMat);
  neck.position.y = 0.84;
  torsoPivot.add(neck);

  // Unified Seamless Textured 3D Head (NO helmet ring, NO z-fighting!)
  const head = new THREE.Group();
  head.position.set(0, 1.16, 0);
  torsoPivot.add(head);

  const faceUrl = isHero ? './assets/images/hero_face.jpg' : './assets/images/chaser_face.jpg';
  const headTex = createUnifiedHeadTexture(faceUrl, { skinHex, hairHex, isHero });
  const headGeo = new THREE.SphereGeometry(0.355, 32, 24);
  headGeo.rotateY(-Math.PI / 2); // Aligns UV u=0.5 directly onto +Z front!
  const headMesh = new THREE.Mesh(
    headGeo,
    new THREE.MeshStandardMaterial({
      map: headTex,
      roughness: 0.58,
      metalness: 0.02
    })
  );
  headMesh.scale.set(0.95, 1.08, 0.96);
  head.add(headMesh);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.062, 10, 10);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(sx * 0.33, -0.01, -0.02);
    ear.scale.set(0.55, 1.15, 0.8);
    head.add(ear);
  }

  // Smooth Seamless 2-Bone Arms (overlapping capsules + spherical elbow/shoulder!)
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.4, 0.66, 0);

    const shoulderBall = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), sleeveMat);
    shoulder.add(shoulderBall);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.088, 0.32, 14), sleeveMat);
    upperArm.position.y = -0.15;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.3;
    shoulder.add(elbow);

    const forearmMat = isHero ? sleeveMat : skinMat;
    const elbowBall = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), forearmMat);
    elbow.add(elbowBall);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.075, 0.3, 14), forearmMat);
    forearm.position.y = -0.15;
    elbow.add(forearm);

    if (isHero && side === -1) {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.084, 0.084, 0.055, 14),
        new THREE.MeshStandardMaterial({ color: 0x151820, roughness: 0.35 })
      );
      band.position.y = -0.25;
      elbow.add(band);
      const dial = new THREE.Mesh(
        new THREE.CylinderGeometry(0.046, 0.046, 0.03, 14),
        new THREE.MeshStandardMaterial({ color: 0xdce4ee, metalness: 0.8, roughness: 0.18 })
      );
      dial.rotation.z = Math.PI / 2;
      dial.position.set(-0.078, -0.25, 0.01);
      elbow.add(dial);
    }

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), skinMat);
    hand.scale.set(0.9, 1.05, 0.85);
    hand.position.y = -0.31;
    elbow.add(hand);

    torsoPivot.add(shoulder);
    return { shoulder, elbow };
  }

  const leftArm = makeArm(1);
  const rightArm = makeArm(-1);

  // Smooth Seamless 2-Bone Legs + Chunky Rounded Subway Surfers Sneakers!
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.175, -0.04, 0);

    const hipBall = new THREE.Mesh(new THREE.SphereGeometry(0.122, 12, 10), pantsMat);
    hip.add(hipBall);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.105, 0.42, 14), pantsMat);
    thigh.position.y = -0.2;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.4;
    hip.add(knee);

    const kneeBall = new THREE.Mesh(new THREE.SphereGeometry(0.104, 12, 10), pantsMat);
    knee.add(kneeBall);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.088, 0.42, 14), pantsMat);
    shin.position.y = -0.2;
    knee.add(shin);

    // Chunky sculpted sneaker
    const sneakerGroup = new THREE.Group();
    sneakerGroup.position.set(0, -0.42, 0.07);

    const shoeBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.18, 8, 12), shoeUpperMat);
    shoeBody.rotation.x = Math.PI / 2;
    shoeBody.scale.set(1.05, 1.0, 0.72);
    shoeBody.position.set(0, 0.03, 0.04);
    sneakerGroup.add(shoeBody);

    const midsole = new THREE.Mesh(new THREE.CapsuleGeometry(0.122, 0.2, 8, 12), shoeMidsoleMat);
    midsole.rotation.x = Math.PI / 2;
    midsole.scale.set(1.08, 1.0, 0.32);
    midsole.position.set(0, -0.025, 0.04);
    sneakerGroup.add(midsole);

    const outsole = new THREE.Mesh(new THREE.CapsuleGeometry(0.124, 0.2, 8, 12), shoeAccentMat);
    outsole.rotation.x = Math.PI / 2;
    outsole.scale.set(1.08, 1.0, 0.18);
    outsole.position.set(0, -0.055, 0.04);
    sneakerGroup.add(outsole);

    knee.add(sneakerGroup);
    pelvis.add(hip);
    return { hip, knee };
  }

  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);

  // Hero boost attachments
  const attachments = {};
  if (isHero) {
    const jetpack = new THREE.Group();
    jetpack.position.set(0, 0.4, -0.26);
    const bottleMat = new THREE.MeshStandardMaterial({
      color: 0xe0f7fa,
      emissive: 0x00bcd4,
      emissiveIntensity: 0.55,
      roughness: 0.18
    });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd54f, metalness: 0.85, roughness: 0.18 });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.92 });
    const flames = [];
    for (const sx of [-0.16, 0.16]) {
      const bottle = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.34, 8, 12), bottleMat);
      bottle.position.x = sx;
      jetpack.add(bottle);

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.09, 12), goldMat);
      band.position.set(sx, 0.05, 0);
      jetpack.add(band);

      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.78, 10), flameMat);
      flame.rotation.x = Math.PI;
      flame.position.set(sx, -0.62, 0);
      jetpack.add(flame);
      flames.push(flame);
    }
    jetpack.visible = false;
    torsoPivot.add(jetpack);
    attachments.jetpack = jetpack;
    attachments.jetFlames = flames;

    const magnet = new THREE.Group();
    magnet.position.set(0, 1.72, 0);
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 18, 14),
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
      new THREE.TorusGeometry(0.35, 0.03, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff })
    );
    ring.rotation.x = Math.PI * 0.45;
    magnet.add(ring);
    magnet.visible = false;
    torsoPivot.add(magnet);
    attachments.magnet = magnet;

    const board = new THREE.Group();
    board.position.set(0, 0.1, 0);
    const deck = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.34, 1.15, 8, 14),
      new THREE.MeshStandardMaterial({
        color: 0x00e5ff,
        emissive: 0x00acc1,
        emissiveIntensity: 0.55,
        metalness: 0.55,
        roughness: 0.2
      })
    );
    deck.rotation.x = Math.PI / 2;
    deck.scale.set(1.0, 1.0, 0.16);
    board.add(deck);

    const stripe = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.12, 1.1, 6, 10),
      new THREE.MeshStandardMaterial({ color: 0xffd54f, emissive: 0xffb300, emissiveIntensity: 0.65 })
    );
    stripe.rotation.x = Math.PI / 2;
    stripe.scale.set(1.0, 1.0, 0.22);
    stripe.position.y = 0.02;
    board.add(stripe);

    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.05, 2.05),
      new THREE.MeshBasicMaterial({
        color: 0x00e5ff,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = -0.05;
    board.add(glow);

    const shield = new THREE.Mesh(
      new THREE.SphereGeometry(1.24, 18, 14),
      new THREE.MeshBasicMaterial({
        color: 0x00e5ff,
        transparent: true,
        opacity: 0.18,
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
