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

const ALPHARD_COLORS = [
  { name: 'Pearl White', body: 0xf7f9fc, rough: 0.2, metal: 0.2 },
  { name: 'Obsidian Black', body: 0x161a24, rough: 0.16, metal: 0.45 },
  { name: 'Silver Metallic', body: 0xc2ccd8, rough: 0.22, metal: 0.55 }
];

let grilleTexCache = null;
let rearTexCache = null;
let carShadowTexCache = null;
const plateTexCache = new Map();

function getGrilleTexture() {
  if (grilleTexCache) return grilleTexCache;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#0c1017';
  ctx.fillRect(0, 0, 512, 384);

  const surroundGrad = ctx.createLinearGradient(0, 0, 512, 384);
  surroundGrad.addColorStop(0, '#ffffff');
  surroundGrad.addColorStop(0.5, '#b8c8db');
  surroundGrad.addColorStop(1, '#ffffff');
  ctx.strokeStyle = surroundGrad;
  ctx.lineWidth = 20;
  ctx.beginPath();
  ctx.moveTo(40, 24);
  ctx.lineTo(472, 24);
  ctx.lineTo(436, 356);
  ctx.lineTo(76, 356);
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
      grad.addColorStop(0, '#f4f8fd');
      grad.addColorStop(0.45, '#9aa8ba');
      grad.addColorStop(1, '#e0eaf5');
      ctx.fillStyle = grad;
      ctx.fillRect(gx, gy, cw - 10, ch - 14);
    }
  }

  ctx.fillStyle = '#11161f';
  ctx.beginPath();
  ctx.ellipse(256, 118, 42, 32, 0, 0, Math.PI * 2);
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
  ctx.fillStyle = '#1b1e26';
  ctx.fillRect(0, 0, 512, 160);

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

  rearTexCache = new THREE.CanvasTexture(c);
  rearTexCache.colorSpace = THREE.SRGBColorSpace;
  return rearTexCache;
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
  const grad = ctx.createRadialGradient(64, 128, 20, 64, 128, 120);
  grad.addColorStop(0, 'rgba(6, 12, 24, 0.7)');
  grad.addColorStop(0.7, 'rgba(6, 12, 24, 0.35)');
  grad.addColorStop(1, 'rgba(6, 12, 24, 0)');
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
        const scale = Math.min(2.12 / Math.max(size.x, 0.01), 6.2 / Math.max(size.z, 0.01));
        model.scale.setScalar(scale);
        const scaledBox = new THREE.Box3().setFromObject(model);
        const center = new THREE.Vector3();
        scaledBox.getCenter(center);
        model.position.set(-center.x, -scaledBox.min.y, -center.z);
        applyCurvedWorldToObject(model);
        this.externalTemplate = model;
      });
    } catch {
      // Built-in procedural 3D Toyota Alphard active
    }
  }

  createAlphard({ colorIndex = null, moving = false, withRamp = false } = {}) {
    const root = new THREE.Group();
    const wheels = [];

    // Grounded baked contact shadow (authentic mobile Subway Surfers look!)
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.65, 6.9),
      new THREE.MeshBasicMaterial({
        map: getCarShadowTexture(),
        transparent: true,
        depthWrite: false
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0, 0.04, 0);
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
        color: 0x0b1220,
        roughness: 0.08,
        metalness: 0.85
      });
      const chromeMat = new THREE.MeshStandardMaterial({
        color: 0xeef5fc,
        roughness: 0.14,
        metalness: 0.95
      });
      const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x1a1e26, roughness: 0.78 });

      // Subdivided chassis along Z (4 segments) so long Alphard bends smoothly with CurvedWorld!
      const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.94, 6.0, 1, 1, 4), bodyMat);
      lowerBody.position.set(0, 0.83, 0);
      root.add(lowerBody);

      const upperCabin = new THREE.Mesh(new THREE.BoxGeometry(1.98, 1.12, 4.46, 1, 1, 4), bodyMat);
      upperCabin.position.set(0, 1.79, -0.52);
      root.add(upperCabin);

      // Sloped luxury hood (+Z facing player)
      const hood = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.34, 1.48), bodyMat);
      hood.position.set(0, 1.32, 2.22);
      hood.rotation.x = 0.14;
      root.add(hood);

      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.06, 0.12), glassMat);
      windshield.position.set(0, 1.79, 1.72);
      windshield.rotation.x = -0.44;
      root.add(windshield);

      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.78, 4.2, 1, 1, 3), glassMat);
      sideGlass.position.set(0, 1.83, -0.52);
      root.add(sideGlass);

      // Iconic Alphard Chrome "Shark-Fin" B-pillar & handles
      for (const side of [-1, 1]) {
        const belt = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 4.3, 1, 1, 3), chromeMat);
        belt.position.set(side * 1.02, 1.45, -0.5);
        root.add(belt);

        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.66, 0.18), chromeMat);
        fin.position.set(side * 1.02, 1.77, 0.68);
        fin.rotation.x = -0.28;
        root.add(fin);

        const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.28), chromeMat);
        h1.position.set(side * 1.06, 1.19, 0.42);
        root.add(h1);
        const h2 = h1.clone();
        h2.position.z = -0.35;
        root.add(h2);

        const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.24), bodyMat);
        mirror.position.set(side * 1.15, 1.47, 1.45);
        root.add(mirror);
      }

      // Roof sunroof (gives clear visual rooftop lane for parkour!)
      const sunroof = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.05, 2.0), glassMat);
      sunroof.position.set(0, 2.36, -0.35);
      root.add(sunroof);

      const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.14, 0.36), bodyMat);
      spoiler.position.set(0, 2.34, -2.85);
      root.add(spoiler);

      // Signature giant chrome Alphard grille
      const grille = new THREE.Mesh(
        new THREE.PlaneGeometry(1.58, 1.04),
        new THREE.MeshStandardMaterial({
          map: getGrilleTexture(),
          roughness: 0.2,
          metalness: 0.72
        })
      );
      grille.position.set(0, 0.89, 3.015);
      root.add(grille);

      // Split glowing LED headlights
      const hlMat = new THREE.MeshBasicMaterial({ color: moving ? 0xffffff : 0xdff7ff });
      for (const side of [-1, 1]) {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.12), hlMat);
        hl.position.set(side * 0.79, 1.17, 2.98);
        root.add(hl);
        const fog = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.08), chromeMat);
        fog.position.set(side * 0.85, 0.56, 3.0);
        root.add(fog);
      }

      // Oncoming moving Alphard bright headlight cones on asphalt!
      if (moving) {
        const beamMat = new THREE.MeshBasicMaterial({
          color: 0xe6fbff,
          transparent: true,
          opacity: 0.26,
          side: THREE.DoubleSide,
          depthWrite: false
        });
        for (const sx of [-0.72, 0.72]) {
          const beam = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 5.6, 1, 4), beamMat);
          beam.rotation.x = -Math.PI / 2;
          beam.position.set(sx, 0.07, 5.8);
          root.add(beam);
        }
      }

      // Rear glass + wide LED taillight cluster + ALPHARD chrome bar
      const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 0.76), glassMat);
      rearGlass.rotation.y = Math.PI;
      rearGlass.position.set(0, 1.85, -2.76);
      root.add(rearGlass);

      const tailBar = new THREE.Mesh(
        new THREE.PlaneGeometry(1.96, 0.52),
        new THREE.MeshBasicMaterial({ map: getRearTexture() })
      );
      tailBar.rotation.y = Math.PI;
      tailBar.position.set(0, 1.19, -3.015);
      root.add(tailBar);

      // Kazakhstan "01" Astana license plates
      const plateMat = new THREE.MeshBasicMaterial({ map: getPlateTexture(plateText) });
      const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.175), plateMat);
      frontPlate.position.set(0, 0.48, 3.025);
      root.add(frontPlate);
      const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.175), plateMat);
      rearPlate.rotation.y = Math.PI;
      rearPlate.position.set(0, 0.72, -3.025);
      root.add(rearPlate);

      // 4 Chrome Alloy Wheels
      const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.26, 16);
      tireGeo.rotateZ(Math.PI / 2);
      const rimGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.28, 12);
      rimGeo.rotateZ(Math.PI / 2);
      for (const [wx, wy, wz] of [
        [-1.03, 0.42, 1.85],
        [1.03, 0.42, 1.85],
        [-1.03, 0.42, -1.78],
        [1.03, 0.42, -1.78]
      ]) {
        const w = new THREE.Group();
        w.position.set(wx, wy, wz);
        w.add(new THREE.Mesh(tireGeo, darkTrimMat));
        w.add(new THREE.Mesh(rimGeo, chromeMat));
        root.add(w);
        wheels.push(w);
      }
    }

    // Subway Surfers-style yellow-chevron roof ramp!
    if (withRamp) {
      const rampLen = 4.4;
      const rampH = 2.38;
      const hyp = Math.hypot(rampLen, rampH);
      const angle = Math.atan2(rampH, rampLen);

      const rampMat = new THREE.MeshStandardMaterial({
        color: 0xffca28,
        roughness: 0.45
      });
      const railMat = new THREE.MeshStandardMaterial({ color: 0x161c24, roughness: 0.7 });

      const plank = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.18, hyp, 1, 1, 3), rampMat);
      plank.position.set(0, rampH * 0.5, 3.0 + rampLen * 0.5);
      plank.rotation.x = angle;
      root.add(plank);

      for (const sx of [-0.98, 0.98]) {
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
      width: 2.1,
      height: 2.38,
      rampLength: withRamp ? 4.4 : 0
    };
  }
}
