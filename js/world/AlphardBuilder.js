import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { applyCurvedWorldToObject } from '../core/CurvedWorld.js';

const ALPHARD_PLATES = [
  '777 VIP 01',
  '001 AST 01',
  '707 KZN 01',
  '555 ZHN 01',
  '010 MMR 01',
  '888 VIP 01'
];

// Bright, punchy Subway Surfers-grade executive paint palettes!
const ALPHARD_COLORS = [
  { name: 'Pearl White', body: 0xffffff, rough: 0.16, metal: 0.18 },
  { name: 'Midnight Navy', body: 0x1e2c44, rough: 0.14, metal: 0.42 },
  { name: 'Champagne Silver', body: 0xdce4ee, rough: 0.18, metal: 0.48 }
];

let grilleTexCache = null;
let rearTexCache = null;
let rampTexCache = null;
let carShadowTexCache = null;
let glassTexCache = null;
const plateTexCache = new Map();

function getReflectiveGlassTexture() {
  if (glassTexCache) return glassTexCache;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  // Glossy VIP tinted glass with diagonal sunlit Astana sky reflection!
  const grad = ctx.createLinearGradient(0, 0, 256, 128);
  grad.addColorStop(0.0, '#102036');
  grad.addColorStop(0.32, '#1d3c63');
  grad.addColorStop(0.46, '#64c8f0');
  grad.addColorStop(0.55, '#193457');
  grad.addColorStop(0.75, '#42a5d9');
  grad.addColorStop(1.0, '#0e1b2e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);
  glassTexCache = new THREE.CanvasTexture(c);
  glassTexCache.colorSpace = THREE.SRGBColorSpace;
  return glassTexCache;
}

function getGrilleTexture() {
  if (grilleTexCache) return grilleTexCache;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#0e131c';
  ctx.fillRect(0, 0, 512, 384);

  const surroundGrad = ctx.createLinearGradient(0, 0, 512, 384);
  surroundGrad.addColorStop(0, '#ffffff');
  surroundGrad.addColorStop(0.5, '#c7d6e8');
  surroundGrad.addColorStop(1, '#ffffff');
  ctx.strokeStyle = surroundGrad;
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(38, 22);
  ctx.lineTo(474, 22);
  ctx.lineTo(436, 358);
  ctx.lineTo(76, 358);
  ctx.closePath();
  ctx.stroke();

  const cols = 7;
  const rows = 5;
  for (let r = 0; r < rows; r++) {
    const inset = r * 7;
    const rowStartX = 66 + inset;
    const cw = (380 - inset * 2) / cols;
    const ch = 300 / rows;
    for (let col = 0; col < cols; col++) {
      const gx = rowStartX + col * cw + 5;
      const gy = 34 + r * ch + 6;
      const grad = ctx.createLinearGradient(gx, gy, gx, gy + ch - 14);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.48, '#a7b8cc');
      grad.addColorStop(1, '#eef5fc');
      ctx.fillStyle = grad;
      ctx.fillRect(gx, gy, cw - 10, ch - 14);
    }
  }

  ctx.fillStyle = '#111824';
  ctx.beginPath();
  ctx.ellipse(256, 118, 44, 33, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(256, 118, 22, 11, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(256, 118, 10, 22, 0, 0, Math.PI * 2);
  ctx.stroke();

  grilleTexCache = new THREE.CanvasTexture(c);
  grilleTexCache.colorSpace = THREE.SRGBColorSpace;
  return grilleTexCache;
}

function getRearTexture() {
  if (rearTexCache) return rearTexCache;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1f2530';
  ctx.fillRect(0, 0, 512, 160);

  const drawLamp = (x) => {
    ctx.fillStyle = '#e50019';
    ctx.fillRect(x, 16, 140, 128);
    ctx.fillStyle = '#ff6b6b';
    ctx.fillRect(x + 12, 32, 116, 26);
    ctx.fillRect(x + 12, 72, 116, 22);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 20, 106, 100, 18);
  };
  drawLamp(10);
  drawLamp(362);

  const chrome = ctx.createLinearGradient(0, 30, 0, 130);
  chrome.addColorStop(0, '#ffffff');
  chrome.addColorStop(0.5, '#a9b8ca');
  chrome.addColorStop(1, '#f0f5fb');
  ctx.fillStyle = chrome;
  ctx.fillRect(150, 34, 212, 44);

  ctx.fillStyle = '#141923';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('A L P H A R D', 256, 57);

  rearTexCache = new THREE.CanvasTexture(c);
  rearTexCache.colorSpace = THREE.SRGBColorSpace;
  return rearTexCache;
}

function getRampTexture() {
  if (rampTexCache) return rampTexCache;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Vibrant Subway Surfers ramp deck with glowing yellow-cyan chevrons!
  ctx.fillStyle = '#ffab00';
  ctx.fillRect(0, 0, 256, 512);

  // Dark hazard side stripes
  ctx.fillStyle = '#1b2230';
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(0, y, 24, 32);
    ctx.fillRect(232, y, 24, 32);
  }

  // Glowing upward chevrons pointing straight onto the Toyota Alphard roof!
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let y = 110; y <= 430; y += 110) {
    ctx.beginPath();
    ctx.moveTo(64, y + 36);
    ctx.lineTo(128, y - 24);
    ctx.lineTo(192, y + 36);
    ctx.stroke();
  }

  rampTexCache = new THREE.CanvasTexture(c);
  rampTexCache.colorSpace = THREE.SRGBColorSpace;
  return rampTexCache;
}

function getPlateTexture(plateText) {
  if (plateTexCache.has(plateText)) return plateTexCache.get(plateText);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 60);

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

  ctx.fillStyle = '#111111';
  ctx.font = 'bold 30px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(plateText, 146, 34);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  plateTexCache.set(plateText, tex);
  return tex;
}

function getCarShadowTexture() {
  if (carShadowTexCache) return carShadowTexCache;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 128, 22, 64, 128, 122);
  grad.addColorStop(0, 'rgba(10, 20, 38, 0.62)');
  grad.addColorStop(0.72, 'rgba(10, 20, 38, 0.3)');
  grad.addColorStop(1, 'rgba(10, 20, 38, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);
  carShadowTexCache = new THREE.CanvasTexture(c);
  return carShadowTexCache;
}

export class AlphardBuilder {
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
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);
        const scale = Math.min(2.14 / Math.max(size.x, 0.01), 6.2 / Math.max(size.z, 0.01));
        model.scale.setScalar(scale);
        const scaledBox = new THREE.Box3().setFromObject(model);
        const center = new THREE.Vector3();
        scaledBox.getCenter(center);
        model.position.set(-center.x, -scaledBox.min.y, -center.z);
        applyCurvedWorldToObject(model);
        this.externalTemplate = model;
      });
    } catch {
      // Built-in sculpted 3D Toyota Alphard active
    }
  }

  createAlphard({ colorIndex = null, moving = false, withRamp = false } = {}) {
    const root = new THREE.Group();
    const wheels = [];

    // Grounded contact shadow
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.75, 7.0),
      new THREE.MeshBasicMaterial({ map: getCarShadowTexture(), transparent: true, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0, 0.05, 0);
    root.add(shadow);

    if (this.externalTemplate) {
      root.add(this.externalTemplate.clone(true));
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
        map: getReflectiveGlassTexture(),
        roughness: 0.08,
        metalness: 0.55
      });
      const chromeMat = new THREE.MeshStandardMaterial({
        color: 0xf4f9ff,
        roughness: 0.12,
        metalness: 0.92
      });
      const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x1d232e, roughness: 0.72 });

      // Lower body skirt + sculpted front/rear bumper lip
      const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.94, 6.0, 1, 1, 4), bodyMat);
      lowerBody.position.set(0, 0.84, 0);
      root.add(lowerBody);

      const lowerChromeLip = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.1, 6.06, 1, 1, 4), chromeMat);
      lowerChromeLip.position.set(0, 0.42, 0);
      root.add(lowerChromeLip);

      // Upper boxy luxury VIP cabin with glossy roof trim
      const upperCabin = new THREE.Mesh(new THREE.BoxGeometry(1.98, 1.12, 4.46, 1, 1, 4), bodyMat);
      upperCabin.position.set(0, 1.8, -0.52);
      root.add(upperCabin);

      // Sloped luxury hood (+Z facing player)
      const hood = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.34, 1.5), bodyMat);
      hood.position.set(0, 1.33, 2.22);
      hood.rotation.x = 0.14;
      root.add(hood);

      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.08, 0.12), glassMat);
      windshield.position.set(0, 1.8, 1.72);
      windshield.rotation.x = -0.44;
      root.add(windshield);

      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.8, 4.2, 1, 1, 3), glassMat);
      sideGlass.position.set(0, 1.84, -0.52);
      root.add(sideGlass);

      // Iconic Alphard Chrome "Shark-Fin" B-pillar, mirrors & handles
      for (const side of [-1, 1]) {
        const belt = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 4.32, 1, 1, 3), chromeMat);
        belt.position.set(side * 1.02, 1.46, -0.5);
        root.add(belt);

        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.68, 0.2), chromeMat);
        fin.position.set(side * 1.02, 1.78, 0.68);
        fin.rotation.x = -0.28;
        root.add(fin);

        const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.28), chromeMat);
        h1.position.set(side * 1.07, 1.19, 0.42);
        root.add(h1);
        const h2 = h1.clone();
        h2.position.z = -0.35;
        root.add(h2);

        const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.24), bodyMat);
        mirror.position.set(side * 1.16, 1.48, 1.45);
        root.add(mirror);
      }

      // Roof sunroof & bright turquoise-gold roof rails (super clear parkour landing surface!)
      const sunroof = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 2.2), glassMat);
      sunroof.position.set(0, 2.37, -0.35);
      root.add(sunroof);

      const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.14, 0.36), bodyMat);
      spoiler.position.set(0, 2.35, -2.85);
      root.add(spoiler);

      // Giant chrome Toyota Alphard grille
      const grille = new THREE.Mesh(
        new THREE.PlaneGeometry(1.62, 1.06),
        new THREE.MeshBasicMaterial({ map: getGrilleTexture() })
      );
      grille.position.set(0, 0.9, 3.015);
      root.add(grille);

      // Bright glowing split LED headlights!
      const hlMat = new THREE.MeshBasicMaterial({ color: moving ? 0xffffff : 0xe0faff });
      for (const side of [-1, 1]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.2, 0.12), hlMat);
        hl.position.set(side * 0.8, 1.18, 2.98);
        root.add(hl);
        const fog = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.08), chromeMat);
        fog.position.set(side * 0.86, 0.56, 3.0);
        root.add(fog);
      }

      // Bright headlight cones for oncoming moving Alphards!
      if (moving) {
        const beamMat = new THREE.MeshBasicMaterial({
          color: 0xfffde7,
          transparent: true,
          opacity: 0.32,
          side: THREE.DoubleSide,
          depthWrite: false
        });
        for (const sx of [-0.72, 0.72]) {
          const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 5.8, 1, 4), beamMat);
          beam.rotation.x = -Math.PI / 2;
          beam.position.set(sx, 0.08, 5.9);
          root.add(beam);
        }
      }

      // Rear glass + glowing red LED taillight cluster + ALPHARD chrome bar
      const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 0.76), glassMat);
      rearGlass.rotation.y = Math.PI;
      rearGlass.position.set(0, 1.86, -2.76);
      root.add(rearGlass);

      const tailBar = new THREE.Mesh(
        new THREE.PlaneGeometry(1.98, 0.54),
        new THREE.MeshBasicMaterial({ map: getRearTexture() })
      );
      tailBar.rotation.y = Math.PI;
      tailBar.position.set(0, 1.2, -3.015);
      root.add(tailBar);

      // Astana "01" Kazakhstan License Plates
      const plateMat = new THREE.MeshBasicMaterial({ map: getPlateTexture(plateText) });
      const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.19), plateMat);
      frontPlate.position.set(0, 0.55, 3.035);
      root.add(frontPlate);
      const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.19), plateMat);
      rearPlate.rotation.y = Math.PI;
      rearPlate.position.set(0, 0.72, -3.035);
      root.add(rearPlate);

      // 4 Chrome Alloy Wheels
      const tireGeo = new THREE.CylinderGeometry(0.43, 0.43, 0.27, 16);
      tireGeo.rotateZ(Math.PI / 2);
      const rimGeo = new THREE.CylinderGeometry(0.29, 0.29, 0.29, 12);
      rimGeo.rotateZ(Math.PI / 2);
      for (const [wx, wy, wz] of [
        [-1.04, 0.43, 1.85],
        [1.04, 0.43, 1.85],
        [-1.04, 0.43, -1.78],
        [1.04, 0.43, -1.78]
      ]) {
        const w = new THREE.Group();
        w.position.set(wx, wy, wz);
        w.add(new THREE.Mesh(tireGeo, darkTrimMat));
        w.add(new THREE.Mesh(rimGeo, chromeMat));
        root.add(w);
        wheels.push(w);
      }
    }

    // Vibrant Subway Surfers Chevron Ramp!
    if (withRamp) {
      const rampLen = 4.4;
      const rampH = 2.38;
      const hyp = Math.hypot(rampLen, rampH);
      const angle = Math.atan2(rampH, rampLen);

      const rampMat = new THREE.MeshBasicMaterial({ map: getRampTexture() });
      const railMat = new THREE.MeshStandardMaterial({ color: 0x1b2230, roughness: 0.65 });

      const plank = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.18, hyp, 1, 1, 3), rampMat);
      plank.position.set(0, rampH * 0.5, 3.0 + rampLen * 0.5);
      plank.rotation.x = angle;
      root.add(plank);

      for (const sx of [-0.99, 0.99]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, hyp, 1, 1, 3), railMat);
        rail.position.set(sx, rampH * 0.5 + 0.08, 3.0 + rampLen * 0.5);
        rail.rotation.x = angle;
        root.add(rail);
      }

      const strut = new THREE.Mesh(new THREE.BoxGeometry(1.92, rampH * 0.5, 0.35), railMat);
      strut.position.set(0, rampH * 0.25, 3.0 + rampLen * 0.25);
      root.add(strut);
    }

    applyCurvedWorldToObject(root);

    return {
      mesh: root,
      wheels,
      length: 6.0,
      width: 2.12,
      height: 2.38,
      rampLength: withRamp ? 4.4 : 0
    };
  }
}
