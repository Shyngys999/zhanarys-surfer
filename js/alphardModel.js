import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const ALPHARD_PLATES = [
  '777 VIP 01',
  '001 AST 01',
  '707 KZN 01',
  '555 ZHN 01',
  '010 MMR 01',
  '888 VIP 01'
];

const ALPHARD_COLORS = [
  { name: 'Pearl White', body: 0xf2f4f8, rough: 0.22, metal: 0.18 },
  { name: 'Obsidian Black', body: 0x161920, rough: 0.18, metal: 0.42 },
  { name: 'Silver Metallic', body: 0xbac3ce, rough: 0.25, metal: 0.52 }
];

// Shared cached textures for high FPS on iPhone
let grilleTextureCache = null;
let rearTailTextureCache = null;
const plateTextures = new Map();

function getAlphardGrilleTexture() {
  if (grilleTextureCache) return grilleTextureCache;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d');

  // Dark metallic background
  ctx.fillStyle = '#0d1016';
  ctx.fillRect(0, 0, 512, 384);

  // Iconic massive Alphard chrome shield/lattice grille
  const cols = 7;
  const rows = 5;
  const startX = 66;
  const startY = 34;
  const w = 380;
  const h = 300;
  const cellW = w / cols;
  const cellH = h / rows;

  // Outer V-shaped chrome surround
  const surroundGrad = ctx.createLinearGradient(0, 0, 512, 384);
  surroundGrad.addColorStop(0, '#ffffff');
  surroundGrad.addColorStop(0.5, '#b8c4d4');
  surroundGrad.addColorStop(1, '#ffffff');
  ctx.strokeStyle = surroundGrad;
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(42, 24);
  ctx.lineTo(470, 24);
  ctx.lineTo(436, 356);
  ctx.lineTo(76, 356);
  ctx.closePath();
  ctx.stroke();

  // Signature Alphard chrome armor blocks inside grille
  for (let r = 0; r < rows; r++) {
    const inset = r * 7;
    const rowStartX = startX + inset;
    const rowW = w - inset * 2;
    const cw = rowW / cols;
    for (let col = 0; col < cols; col++) {
      const gx = rowStartX + col * cw + 5;
      const gy = startY + r * cellH + 6;
      const gw = cw - 10;
      const gh = cellH - 14;
      const grad = ctx.createLinearGradient(gx, gy, gx, gy + gh);
      grad.addColorStop(0, '#eef4fa');
      grad.addColorStop(0.45, '#9aa8ba');
      grad.addColorStop(1, '#dce5f0');
      ctx.fillStyle = grad;
      ctx.fillRect(gx, gy, gw, gh);
    }
  }

  // Central shield emblem
  ctx.fillStyle = '#11161f';
  ctx.beginPath();
  ctx.ellipse(256, 118, 42, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.stroke();
  // Emblem inner mark
  ctx.beginPath();
  ctx.ellipse(256, 118, 22, 11, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(256, 118, 10, 22, 0, 0, Math.PI * 2);
  ctx.stroke();

  grilleTextureCache = new THREE.CanvasTexture(c);
  grilleTextureCache.colorSpace = THREE.SRGBColorSpace;
  return grilleTextureCache;
}

function getAlphardRearTexture() {
  if (rearTailTextureCache) return rearTailTextureCache;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#1b1e26';
  ctx.fillRect(0, 0, 512, 160);

  // Bright LED red taillights left & right
  const drawLamp = (x) => {
    ctx.fillStyle = '#d50000';
    ctx.fillRect(x, 18, 138, 124);
    ctx.fillStyle = '#ff5252';
    ctx.fillRect(x + 12, 34, 114, 24);
    ctx.fillRect(x + 12, 74, 114, 22);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 20, 108, 96, 18);
  };
  drawLamp(10);
  drawLamp(364);

  // Center chrome garnish bar with ALPHARD lettering
  const chrome = ctx.createLinearGradient(0, 30, 0, 130);
  chrome.addColorStop(0, '#f5f8fc');
  chrome.addColorStop(0.5, '#95a3b5');
  chrome.addColorStop(1, '#e6edf5');
  ctx.fillStyle = chrome;
  ctx.fillRect(148, 36, 216, 42);

  ctx.fillStyle = '#141820';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('A L P H A R D', 256, 58);

  rearTailTextureCache = new THREE.CanvasTexture(c);
  rearTailTextureCache.colorSpace = THREE.SRGBColorSpace;
  return rearTailTextureCache;
}

function getKzPlateTexture(plateText) {
  if (plateTextures.has(plateText)) return plateTextures.get(plateText);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');

  // White plate with black border
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 60);

  // Kazakhstan turquoise flag left stripe
  ctx.fillStyle = '#00afca';
  ctx.fillRect(6, 6, 36, 52);
  ctx.fillStyle = '#fec50c';
  ctx.beginPath();
  ctx.arc(24, 24, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KZ', 24, 52);

  // Plate numbers
  ctx.fillStyle = '#111111';
  ctx.font = 'bold 30px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(plateText, 146, 34);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  plateTextures.set(plateText, tex);
  return tex;
}

export class AlphardFactory {
  constructor() {
    this.externalTemplate = null;
    this._tryLoadExternalGLB();
  }

  async _tryLoadExternalGLB() {
    const url = './assets/models/toyota_alphard.glb';
    try {
      const res = await fetch(url, { method: 'HEAD' });
      if (!res.ok) return;
      const loader = new GLTFLoader();
      loader.load(url, (gltf) => {
        const model = gltf.scene;
        // Normalize external GLB to exact Subway Surfers lane dimensions
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);
        const targetW = 2.08;
        const targetH = 2.35;
        const targetL = 6.1;
        const scale = Math.min(targetW / Math.max(size.x, 0.01), targetL / Math.max(size.z, 0.01));
        model.scale.setScalar(scale);
        const scaledBox = new THREE.Box3().setFromObject(model);
        const center = new THREE.Vector3();
        scaledBox.getCenter(center);
        model.position.set(-center.x, -scaledBox.min.y, -center.z);
        // Ensure target height consistency
        if (size.y * scale > targetH + 0.5) {
          model.scale.y *= targetH / (size.y * scale);
        }
        this.externalTemplate = model;
      });
    } catch {
      // No external GLB provided — use built-in procedural 3D Toyota Alphard
    }
  }

  createAlphard({ colorIndex = null, moving = false, withRamp = false } = {}) {
    const root = new THREE.Group();
    const wheels = [];

    if (this.externalTemplate) {
      const clone = this.externalTemplate.clone(true);
      root.add(clone);
    } else {
      const palette = ALPHARD_COLORS[
        colorIndex !== null ? colorIndex % ALPHARD_COLORS.length : Math.floor(Math.random() * ALPHARD_COLORS.length)
      ];
      const plateText = ALPHARD_PLATES[Math.floor(Math.random() * ALPHARD_PLATES.length)];

      const bodyMat = new THREE.MeshStandardMaterial({
        color: palette.body,
        roughness: palette.rough,
        metalness: palette.metal
      });
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0x0b1018,
        roughness: 0.08,
        metalness: 0.85
      });
      const chromeMat = new THREE.MeshStandardMaterial({
        color: 0xe6eef6,
        roughness: 0.15,
        metalness: 0.95
      });
      const darkTrimMat = new THREE.MeshStandardMaterial({
        color: 0x1a1e26,
        roughness: 0.75
      });

      // Lower chassis skirt
      const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.92, 6.0), bodyMat);
      lowerBody.position.set(0, 0.82, 0);
      lowerBody.castShadow = true;
      lowerBody.receiveShadow = true;
      root.add(lowerBody);

      // Upper boxy VIP cabin (slightly tapered top)
      const upperCabin = new THREE.Mesh(new THREE.BoxGeometry(1.96, 1.12, 4.45), bodyMat);
      upperCabin.position.set(0, 1.78, -0.52);
      upperCabin.castShadow = true;
      upperCabin.receiveShadow = true;
      root.add(upperCabin);

      // Sloped luxury hood (+Z is the front facing oncoming player!)
      const hood = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.34, 1.48), bodyMat);
      hood.position.set(0, 1.32, 2.22);
      hood.rotation.x = 0.14;
      hood.castShadow = true;
      root.add(hood);

      // Raked panoramic windshield
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.88, 1.05, 0.12), glassMat);
      windshield.position.set(0, 1.78, 1.72);
      windshield.rotation.x = -0.44;
      root.add(windshield);

      // Side tinted VIP windows (left & right)
      const sideGlassGeo = new THREE.BoxGeometry(2.0, 0.78, 4.18);
      const sideGlass = new THREE.Mesh(sideGlassGeo, glassMat);
      sideGlass.position.set(0, 1.82, -0.52);
      root.add(sideGlass);

      // Iconic Alphard Chrome "Shark-Fin" B-pillar beltline accent!
      for (const side of [-1, 1]) {
        const beltTrim = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 4.28), chromeMat);
        beltTrim.position.set(side * 1.01, 1.44, -0.5);
        root.add(beltTrim);

        // Upward kinked chrome shark-fin pillar
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.66, 0.18), chromeMat);
        fin.position.set(side * 1.01, 1.76, 0.68);
        fin.rotation.x = -0.28;
        root.add(fin);

        // Chrome door handles
        const handle1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.28), chromeMat);
        handle1.position.set(side * 1.05, 1.18, 0.42);
        root.add(handle1);
        const handle2 = handle1.clone();
        handle2.position.z = -0.35;
        root.add(handle2);

        // Side wing mirrors
        const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.24), bodyMat);
        mirror.position.set(side * 1.14, 1.46, 1.45);
        root.add(mirror);
      }

      // Roof sunroof glass & subtle roof rails (player runs across this roof!)
      const sunroof = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.05, 1.85), glassMat);
      sunroof.position.set(0, 2.35, -0.35);
      root.add(sunroof);

      const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.14, 0.36), bodyMat);
      spoiler.position.set(0, 2.33, -2.85);
      root.add(spoiler);

      // Massive iconic Toyota Alphard front chrome grille (+Z front face)
      const grilleMat = new THREE.MeshStandardMaterial({
        map: getAlphardGrilleTexture(),
        roughness: 0.22,
        metalness: 0.72
      });
      const grille = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 1.02), grilleMat);
      grille.position.set(0, 0.88, 3.015);
      root.add(grille);

      // Split sharp LED headlights & glowing DRLs
      const headLightMat = new THREE.MeshBasicMaterial({
        color: moving ? 0xffffff : 0xdff6ff
      });
      for (const side of [-1, 1]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.12), headLightMat);
        hl.position.set(side * 0.78, 1.16, 2.98);
        root.add(hl);

        // Lower fog lamp + chrome bezel
        const fog = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.08), chromeMat);
        fog.position.set(side * 0.84, 0.56, 3.0);
        root.add(fog);
      }

      // Oncoming Alphard headlight beams on the road!
      if (moving) {
        const beamMat = new THREE.MeshBasicMaterial({
          color: 0xe6f9ff,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          depthWrite: false
        });
        for (const side of [-0.72, 0.72]) {
          const beam = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 5.2), beamMat);
          beam.rotation.x = -Math.PI / 2;
          beam.position.set(side, 0.06, 5.6);
          root.add(beam);
        }
      }

      // Rear tailgate glass + iconic Alphard LED taillight cluster + chrome garnish
      const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 0.76), glassMat);
      rearGlass.rotation.y = Math.PI;
      rearGlass.position.set(0, 1.84, -2.76);
      root.add(rearGlass);

      const tailMat = new THREE.MeshBasicMaterial({ map: getAlphardRearTexture() });
      const tailBar = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 0.52), tailMat);
      tailBar.rotation.y = Math.PI;
      tailBar.position.set(0, 1.18, -3.015);
      root.add(tailBar);

      // Kazakhstan "01" Astana License Plates (front & rear!)
      const plateMat = new THREE.MeshBasicMaterial({ map: getKzPlateTexture(plateText) });
      const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.17), plateMat);
      frontPlate.position.set(0, 0.48, 3.025);
      root.add(frontPlate);

      const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.17), plateMat);
      rearPlate.rotation.y = Math.PI;
      rearPlate.position.set(0, 0.72, -3.025);
      root.add(rearPlate);

      // 4 Chrome Multi-Spoke Alloy Wheels
      const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.26, 16);
      tireGeo.rotateZ(Math.PI / 2);
      const rimGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.28, 12);
      rimGeo.rotateZ(Math.PI / 2);
      const wheelCoords = [
        [-1.02, 0.42, 1.85],
        [1.02, 0.42, 1.85],
        [-1.02, 0.42, -1.78],
        [1.02, 0.42, -1.78]
      ];
      for (const [wx, wy, wz] of wheelCoords) {
        const wGroup = new THREE.Group();
        wGroup.position.set(wx, wy, wz);
        wGroup.add(new THREE.Mesh(tireGeo, darkTrimMat));
        wGroup.add(new THREE.Mesh(rimGeo, chromeMat));
        root.add(wGroup);
        wheels.push(wGroup);
      }
    }

    // Optional Subway Surfers-style ramp in front of parked Alphard so player runs onto its roof!
    if (withRamp) {
      const rampGroup = new THREE.Group();
      const rampLen = 4.2;
      const rampH = 2.35;
      const rampMat = new THREE.MeshStandardMaterial({
        color: 0xffc107,
        roughness: 0.55
      });
      const stripeMat = new THREE.MeshStandardMaterial({
        color: 0x1a1e24,
        roughness: 0.7
      });

      // Sloped plank
      const hyp = Math.hypot(rampLen, rampH);
      const angle = Math.atan2(rampH, rampLen);
      const plank = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.18, hyp), rampMat);
      plank.position.set(0, rampH * 0.5, 3.0 + rampLen * 0.5);
      plank.rotation.x = angle;
      plank.receiveShadow = true;
      rampGroup.add(plank);

      // Decorative chevrons / side rails
      for (const sx of [-0.96, 0.96]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, hyp), stripeMat);
        rail.position.set(sx, rampH * 0.5 + 0.08, 3.0 + rampLen * 0.5);
        rail.rotation.x = angle;
        rampGroup.add(rail);
      }

      // Support struts
      const support = new THREE.Mesh(new THREE.BoxGeometry(1.9, rampH * 0.5, 0.35), stripeMat);
      support.position.set(0, rampH * 0.25, 3.0 + rampLen * 0.25);
      rampGroup.add(support);

      root.add(rampGroup);
    }

    return {
      mesh: root,
      wheels,
      length: 6.0,
      width: 2.08,
      height: 2.38,
      rampLength: withRamp ? 4.2 : 0
    };
  }
}
