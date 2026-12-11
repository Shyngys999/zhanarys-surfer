import * as THREE from 'three';
import { applyCurvedWorldToObject } from '../core/CurvedWorld.js';

const ALPHARD_PLATES = [
  '777 VIP 01',
  '001 AST 01',
  '707 KZN 01',
  '555 ZHN 01',
  '010 MMR 01',
  '888 VIP 01'
];

// Glossy clearcoat VIP Toyota Alphard paint tints applied cleanly onto real sculpted 3D GLB van!
const ALPHARD_TINTS = [
  { name: 'Pearl White', color: 0xffffff, rough: 0.14, metal: 0.12, clearcoat: 1.0 },
  { name: 'Obsidian Black', color: 0x262d3d, rough: 0.12, metal: 0.35, clearcoat: 1.0 },
  { name: 'Champagne Silver', color: 0xd6dfe8, rough: 0.16, metal: 0.45, clearcoat: 0.9 }
];

let grilleTexCache = null;
let rearTexCache = null;
let rampTexCache = null;
let headlightGlowTex = null;
const plateTexCache = new Map();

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

  for (let r = 0; r < 5; r++) {
    const inset = r * 7;
    const rowStartX = 66 + inset;
    const cw = (380 - inset * 2) / 7;
    const ch = 60;
    for (let col = 0; col < 7; col++) {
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
  ctx.fillStyle = '#ffab00';
  ctx.fillRect(0, 0, 256, 512);

  ctx.fillStyle = '#1b2230';
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(0, y, 24, 32);
    ctx.fillRect(232, y, 24, 32);
  }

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

function getHeadlightFlareTexture() {
  if (headlightGlowTex) return headlightGlowTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(255, 255, 240, 1)');
  g.addColorStop(0.35, 'rgba(200, 245, 255, 0.75)');
  g.addColorStop(1, 'rgba(180, 235, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  headlightGlowTex = new THREE.CanvasTexture(c);
  return headlightGlowTex;
}

/**
 * Real sculpted 3D Toyota Alphard builder powered by Kenney CC0 3D minivan GLB (`van.glb`)
 * (or optional custom `toyota_alphard.glb`), upgraded with Clearcoat PBR metallic paint,
 * massive chrome Alphard spindle grille, glowing LED DRL flares, spinning 3D wheels & KZ "01" plates!
 */
export class AlphardBuilder {
  constructor(assets) {
    this.vanScene = assets?.van?.scene || null;
    this.customScene = assets?.customAlphard?.scene || null;
  }

  createAlphard({ colorIndex = null, moving = false, withRamp = false } = {}) {
    const root = new THREE.Group();
    const wheels = [];

    if (this.customScene) {
      const model = this.customScene.clone(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);
      const scale = Math.min(2.14 / Math.max(size.x, 0.01), 6.0 / Math.max(size.z, 0.01));
      model.scale.setScalar(scale);
      const sb = new THREE.Box3().setFromObject(model);
      const center = new THREE.Vector3();
      sb.getCenter(center);
      model.position.set(-center.x, -sb.min.y, -center.z);
      model.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      root.add(model);
    } else if (this.vanScene) {
      const tint = ALPHARD_TINTS[
        colorIndex !== null ? colorIndex % ALPHARD_TINTS.length : Math.floor(Math.random() * ALPHARD_TINTS.length)
      ];
      const plateText = ALPHARD_PLATES[Math.floor(Math.random() * ALPHARD_PLATES.length)];

      // Clone real sculpted 3D GLB van (curved fenders, real wheel wells, beveled roof, 4 separate 3D wheels!)
      const van = this.vanScene.clone(true);
      // Scale van.glb (1.5 x 1.35 x 2.75) to sleek VIP Toyota Alphard proportions (2.15 x 2.38 x 5.85)!
      van.scale.set(1.43, 1.76, 2.12);
      // Center longitudinally around z=0 (van body runs z=-1.5..+1.25 -> offset +0.125*2.12 = +0.26)
      van.position.set(0, 0.02, 0.26);

      van.traverse((obj) => {
        if (!obj.isMesh) return;
        obj.castShadow = true;
        obj.receiveShadow = true;

        if (obj.name.startsWith('wheel-')) {
          wheels.push(obj);
          const wMat = obj.material.clone();
          wMat.roughness = 0.45;
          wMat.metalness = 0.35;
          obj.material = wMat;
        } else {
          // Upgrade sculpted minivan body to glossy automotive Clearcoat PBR!
          const origMap = obj.material?.map || null;
          obj.material = new THREE.MeshPhysicalMaterial({
            map: origMap,
            color: new THREE.Color(tint.color),
            roughness: tint.rough,
            metalness: tint.metal,
            clearcoat: tint.clearcoat,
            clearcoatRoughness: 0.1
          });
        }
      });
      root.add(van);

      // Exact front nose Z of scaled van.glb cleanly flush with bumper!
      const frontZ = 3.12;
      const rearZ = -2.96;

      // Glossy VIP tinted windshield overlay (makes white/silver Alphards look unmistakable!)
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0x0c1c30,
        roughness: 0.06,
        metalness: 0.65,
        clearcoat: 1.0
      });
      const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 1.05), glassMat);
      windshield.position.set(0, 1.72, 2.24);
      windshield.rotation.x = -0.34;
      root.add(windshield);

      // Iconic Toyota Alphard Giant Chrome Armor Grille mounted flush on front fascia!
      const grille = new THREE.Mesh(
        new THREE.PlaneGeometry(1.48, 0.88),
        new THREE.MeshStandardMaterial({
          map: getGrilleTexture(),
          roughness: 0.16,
          metalness: 0.85
        })
      );
      grille.position.set(0, 0.86, frontZ);
      root.add(grille);

      // Glowing Split LED Headlights + Additive Headlight Flare Sprites!
      const flareMat = new THREE.MeshBasicMaterial({
        map: getHeadlightFlareTexture(),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const hlMat = new THREE.MeshBasicMaterial({ color: moving ? 0xffffff : 0xdff8ff });
      for (const side of [-1, 1]) {
        const drl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.08), hlMat);
        drl.position.set(side * 0.78, 1.15, frontZ - 0.02);
        root.add(drl);

        if (moving) {
          const flare = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), flareMat);
          flare.position.set(side * 0.78, 1.15, frontZ + 0.06);
          root.add(flare);
        }
      }

      // Oncoming moving Alphard headlight beam cones on road!
      if (moving) {
        const beamMat = new THREE.MeshBasicMaterial({
          color: 0xfffde7,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        });
        for (const sx of [-0.72, 0.72]) {
          const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 6.2, 1, 4), beamMat);
          beam.rotation.x = -Math.PI / 2;
          beam.position.set(sx, 0.07, frontZ + 3.1);
          root.add(beam);
        }
      }

      // Rear ALPHARD LED Taillight Bar + Chrome Garnish
      const tailBar = new THREE.Mesh(
        new THREE.PlaneGeometry(1.86, 0.44),
        new THREE.MeshBasicMaterial({ map: getRearTexture() })
      );
      tailBar.rotation.y = Math.PI;
      tailBar.position.set(0, 1.15, rearZ);
      root.add(tailBar);

      // Astana "01" Kazakhstan License Plates (Front & Rear — cleanly clear of sculpted bumper!)
      const plateMat = new THREE.MeshBasicMaterial({ map: getPlateTexture(plateText) });
      const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.19), plateMat);
      frontPlate.position.set(0, 0.48, frontZ + 0.09);
      root.add(frontPlate);

      const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.19), plateMat);
      rearPlate.rotation.y = Math.PI;
      rearPlate.position.set(0, 0.72, rearZ - 0.08);
      root.add(rearPlate);
    }

    // Subway Surfers Chevron Roof Ramp!
    if (withRamp) {
      const rampLen = 4.4;
      const rampH = 2.32;
      const hyp = Math.hypot(rampLen, rampH);
      const angle = Math.atan2(rampH, rampLen);

      const rampMat = new THREE.MeshStandardMaterial({ map: getRampTexture(), roughness: 0.55 });
      const railMat = new THREE.MeshStandardMaterial({ color: 0x1b2230, roughness: 0.65 });

      const plank = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.18, hyp, 1, 1, 3), rampMat);
      plank.position.set(0, rampH * 0.5, 3.05 + rampLen * 0.5);
      plank.rotation.x = angle;
      plank.castShadow = true;
      plank.receiveShadow = true;
      root.add(plank);

      for (const sx of [-0.99, 0.99]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, hyp, 1, 1, 3), railMat);
        rail.position.set(sx, rampH * 0.5 + 0.08, 3.05 + rampLen * 0.5);
        rail.rotation.x = angle;
        root.add(rail);
      }

      const strut = new THREE.Mesh(new THREE.BoxGeometry(1.92, rampH * 0.5, 0.35), railMat);
      strut.position.set(0, rampH * 0.25, 3.05 + rampLen * 0.25);
      root.add(strut);
    }

    applyCurvedWorldToObject(root);

    return {
      mesh: root,
      wheels,
      length: 5.95,
      width: 2.15,
      height: 2.34,
      rampLength: withRamp ? 4.4 : 0
    };
  }
}
