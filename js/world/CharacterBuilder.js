import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { applyCurvedWorldToObject } from '../core/CurvedWorld.js';

/**
 * Generates a realistic seamless 1024x512 equirectangular head texture from Photo 1 / Photo 2.
 * Mapped onto a sculpted head attached directly to the Mixamo `mixamorig:Head` bone!
 */
function createSeamlessHeadTexture(imageUrl, { skinHex, hairHex, isHero }) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const paintBase = () => {
    ctx.fillStyle = skinHex;
    ctx.fillRect(0, 0, 1024, 512);

    // Natural short hair crown & back
    ctx.fillStyle = hairHex;
    ctx.fillRect(0, 0, 1024, 112);

    const drawBackHair = (startX, endX) => {
      const grad = ctx.createLinearGradient(0, 100, 0, 395);
      grad.addColorStop(0, hairHex);
      grad.addColorStop(0.75, hairHex);
      grad.addColorStop(1, skinHex);
      ctx.fillStyle = grad;
      ctx.fillRect(startX, 100, endX - startX, 295);
    };
    drawBackHair(0, 308);
    drawBackHair(716, 1024);

    // Clean curved hairline arch across temples (no crossing lines)
    ctx.fillStyle = hairHex;
    ctx.beginPath();
    ctx.moveTo(295, 102);
    ctx.lineTo(729, 102);
    ctx.lineTo(729, 152);
    ctx.quadraticCurveTo(512, 106, 295, 152);
    ctx.closePath();
    ctx.fill();

    if (!isHero) {
      const bGrad = ctx.createLinearGradient(0, 325, 0, 495);
      bGrad.addColorStop(0, 'rgba(36, 26, 20, 0)');
      bGrad.addColorStop(0.35, hairHex);
      bGrad.addColorStop(1, hairHex);
      ctx.fillStyle = bGrad;
      ctx.fillRect(300, 325, 424, 187);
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
    const fc = document.createElement('canvas');
    fc.width = 512;
    fc.height = 512;
    const fctx = fc.getContext('2d');

    const cx = 256;
    const cy = isHero ? 268 : 262;
    const rx = isHero ? 154 : 160;
    const ry = isHero ? 198 : 216;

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

    fctx.globalCompositeOperation = 'destination-in';
    const mask = fctx.createRadialGradient(cx, cy, rx * 0.55, cx, cy, ry * 0.96);
    mask.addColorStop(0, 'rgba(255,255,255,1)');
    mask.addColorStop(0.72, 'rgba(255,255,255,1)');
    mask.addColorStop(1, 'rgba(255,255,255,0)');
    fctx.fillStyle = mask;
    fctx.fillRect(0, 0, 512, 512);
    fctx.globalCompositeOperation = 'source-over';

    const faceW = 470;
    const faceH = 385;
    ctx.drawImage(fc, 512 - faceW * 0.5, 256 - faceH * 0.5, faceW, faceH);
    texture.needsUpdate = true;
  };
  img.src = imageUrl;

  return texture;
}

function createBlobShadowMesh() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 58);
  grad.addColorStop(0, 'rgba(8, 16, 32, 0.52)');
  grad.addColorStop(0.55, 'rgba(8, 16, 32, 0.2)');
  grad.addColorStop(1, 'rgba(8, 16, 32, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 1.45),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.04;
  return mesh;
}

/**
 * Builds a REAL Mixamo-rigged 3D human runner (SkinnedMesh + THREE.AnimationMixer)
 * from runner.glb (official Three.js MIT model), customized with:
 * - Navy athletic outfit for Zhanarys / Stealth black outfit for Chaser
 * - Photo 1 / Photo 2 sculpted head attached cleanly to `mixamorig:Head` bone!
 * - Turbo Kumys Jetpack on `mixamorig:Spine2`, Baiterek Magnet above `mixamorig:Head`,
 *   and Armored Hoverboard under feet!
 */
export function buildRiggedCharacter(runnerGltf, { isHero }) {
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);

  // Clone SkinnedMesh & Skeleton properly with SkeletonUtils
  const model = SkeletonUtils.clone(runnerGltf.scene);
  // In Soldier.glb, the character faces -Z by default. We wrap inside modelHolder so +Z = forward facing camera on Menu!
  const modelHolder = new THREE.Group();
  modelHolder.rotation.y = Math.PI; // Now modelHolder faces +Z cleanly!
  modelHolder.scale.setScalar(1.08);
  modelHolder.add(model);
  rig.add(modelHolder);

  // Style the real sculpted 3D Mixamo human body (navy blue for Zhanarys, matte black for Chaser!)
  model.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = false;
    obj.frustumCulled = false;

    if (obj.name.toLowerCase().includes('visor')) {
      obj.visible = false;
      return;
    }

    // Physically remove ONLY Soldier's center helmet & face mask triangles (|x| < 14.5 && z > 152)
    // so BOTH shoulders & arms stay 100% intact while ZERO helmet/mask ever pokes through!
    if (obj.geometry && obj.geometry.index) {
      const geo = obj.geometry.clone();
      const pos = geo.attributes.position;
      const idx = geo.index.array;
      const isHeadVert = (v) => pos.getZ(v) > 152.0 && Math.abs(pos.getX(v)) < 14.8;
      const kept = [];
      for (let i = 0; i < idx.length; i += 3) {
        const a = idx[i], b = idx[i + 1], c = idx[i + 2];
        if (!isHeadVert(a) && !isHeadVert(b) && !isHeadVert(c)) {
          kept.push(a, b, c);
        }
      }
      geo.setIndex(kept);
      obj.geometry = geo;
    }

    // Convert body material to clean stylized matte streetwear (navy for Zhanarys, black for Chaser)
    const mat = new THREE.MeshStandardMaterial({
      color: isHero ? 0x2f5399 : 0x1c1f26,
      roughness: 0.72,
      metalness: 0.04
    });
    obj.material = mat;
  });

  // Mount realistic Photo 1 / Photo 2 head directly onto Mixamo `mixamorig:Head` bone!
  const headBone = model.getObjectByName('mixamorig:Head');
  const spine2Bone = model.getObjectByName('mixamorig:Spine2');

  const skinHex = isHero ? '#c99b7a' : '#dfb99f';
  const hairHex = isHero ? '#1e1916' : '#241a15';
  const faceUrl = isHero ? './assets/images/hero_face.jpg' : './assets/images/chaser_face.jpg';

  const headMount = new THREE.Group();
  // Clean human proportions in Mixamo cm scale (~16.5cm radius)!
  const headGeo = new THREE.SphereGeometry(16.8, 32, 24);
  // Align UV u=0.5 (front face portrait) directly along -Z (forward of Soldier's head bone!)
  headGeo.rotateY(Math.PI / 2);
  const headTex = createSeamlessHeadTexture(faceUrl, { skinHex, hairHex, isHero });
  const headMesh = new THREE.Mesh(
    headGeo,
    new THREE.MeshStandardMaterial({
      map: headTex,
      roughness: 0.56,
      metalness: 0.02
    })
  );
  headMesh.scale.set(0.95, 1.1, 0.98);
  headMesh.castShadow = true;
  headMount.add(headMesh);

  // Sculpted ears
  const earMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.55 });
  const earGeo = new THREE.SphereGeometry(2.8, 10, 10);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, earMat);
    ear.position.set(sx * 15.8, -0.5, 1.0);
    ear.scale.set(0.55, 1.15, 0.8);
    headMount.add(ear);
  }

  // Clean skin neck cylinder + clothing collar joining torso smoothly to jaw!
  const skinNeck = new THREE.Mesh(
    new THREE.CylinderGeometry(7.2, 8.8, 17, 14),
    earMat
  );
  skinNeck.position.set(0, -15.5, 0.5);
  headMount.add(skinNeck);

  const collarRing = new THREE.Mesh(
    new THREE.TorusGeometry(10.5, 4.2, 10, 18),
    new THREE.MeshStandardMaterial({
      color: isHero ? 0x264480 : 0x181a20,
      roughness: 0.7
    })
  );
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.set(0, -21.5, 1.0);
  headMount.add(collarRing);

  headMount.position.set(0, 6.2, -1.5);
  if (headBone) {
    headBone.add(headMount);
  } else {
    headMount.scale.setScalar(0.01);
    headMount.position.set(0, 1.72, 0);
    modelHolder.add(headMount);
  }

  // Real THREE.AnimationMixer with Motion-Captured Idle, Walk, Run skeletal clips!
  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const clip of runnerGltf.animations || []) {
    actions[clip.name.toLowerCase()] = mixer.clipAction(clip);
  }

  // Hero boost attachments (mounted directly onto real Mixamo bones!)
  const attachments = {};
  if (isHero) {
    // 1. Turbo Kumys Jetpack on Spine2 bone (cm scale!)
    const jetpack = new THREE.Group();
    const bottleMat = new THREE.MeshStandardMaterial({
      color: 0xe0f7fa,
      emissive: 0x00bcd4,
      emissiveIntensity: 0.55,
      roughness: 0.18
    });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd54f, metalness: 0.88, roughness: 0.16 });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.92 });
    const flames = [];
    for (const sx of [-11, 11]) {
      const bottle = new THREE.Mesh(new THREE.CapsuleGeometry(7.5, 22, 8, 12), bottleMat);
      bottle.position.set(sx, 0, -18);
      jetpack.add(bottle);

      const band = new THREE.Mesh(new THREE.CylinderGeometry(8.1, 8.1, 6, 12), goldMat);
      band.position.set(sx, 3, -18);
      jetpack.add(band);

      const flame = new THREE.Mesh(new THREE.ConeGeometry(8.2, 48, 10), flameMat);
      flame.rotation.x = Math.PI;
      flame.position.set(sx, -38, -18);
      jetpack.add(flame);
      flames.push(flame);
    }
    jetpack.visible = false;
    if (spine2Bone) spine2Bone.add(jetpack);
    attachments.jetpack = jetpack;
    attachments.jetFlames = flames;

    // 2. Baiterek Magnet Halo orbiting above Spine2/Head!
    const magnet = new THREE.Group();
    magnet.position.set(0, 62, -3);
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(12, 18, 14),
      new THREE.MeshStandardMaterial({
        color: 0xffd700,
        emissive: 0xffa000,
        emissiveIntensity: 0.75,
        metalness: 0.92,
        roughness: 0.12
      })
    );
    magnet.add(orb);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(22, 2.2, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff })
    );
    ring.rotation.x = Math.PI * 0.45;
    magnet.add(ring);
    magnet.visible = false;
    if (spine2Bone) spine2Bone.add(magnet);
    attachments.magnet = magnet;

    // 3. Armored Hoverboard «Астана Дрифт» under feet (world meter scale!)
    const board = new THREE.Group();
    board.position.set(0, 0.08, 0);
    const deck = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.35, 1.2, 8, 14),
      new THREE.MeshPhysicalMaterial({
        color: 0x00e5ff,
        emissive: 0x00acc1,
        emissiveIntensity: 0.45,
        metalness: 0.5,
        roughness: 0.15,
        clearcoat: 1.0
      })
    );
    deck.rotation.x = Math.PI / 2;
    deck.scale.set(1.0, 1.0, 0.16);
    board.add(deck);

    const stripe = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.12, 1.12, 6, 10),
      new THREE.MeshStandardMaterial({ color: 0xffd54f, emissive: 0xffb300, emissiveIntensity: 0.65 })
    );
    stripe.rotation.x = Math.PI / 2;
    stripe.scale.set(1.0, 1.0, 0.22);
    stripe.position.y = 0.02;
    board.add(stripe);

    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 2.1),
      new THREE.MeshBasicMaterial({
        color: 0x00e5ff,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = -0.04;
    board.add(glow);

    const shield = new THREE.Mesh(
      new THREE.SphereGeometry(1.26, 20, 16),
      new THREE.MeshBasicMaterial({
        color: 0x00e5ff,
        transparent: true,
        opacity: 0.16,
        wireframe: true
      })
    );
    shield.position.y = 1.1;
    board.add(shield);

    board.visible = false;
    rig.add(board);
    attachments.board = board;
    attachments.shield = shield;
  }

  // Note: Do NOT apply CurvedWorld to SkinnedMesh near z=0 (keeps skinning shader untouched & crisp!)
  const blobShadow = createBlobShadowMesh();
  applyCurvedWorldToObject(blobShadow);

  return {
    root,
    rig,
    modelHolder,
    model,
    mixer,
    actions,
    headBone,
    attachments,
    blobShadow,
    currentAction: null,

    playClip(name, fade = 0.14, timeScale = 1.0) {
      const next = actions[name];
      if (!next) return;
      next.timeScale = timeScale;
      if (this.currentAction === name && next.isRunning()) return;
      next.reset().setEffectiveWeight(1);
      if (fade > 0 && this.currentAction) {
        next.fadeIn(fade);
        const prev = actions[this.currentAction];
        if (prev && prev !== next) prev.fadeOut(fade);
      } else {
        mixer.stopAllAction();
      }
      next.play();
      this.currentAction = name;
    }
  };
}
