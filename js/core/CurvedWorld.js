import * as THREE from 'three';

/**
 * Iconic Subway Surfers GPU Curved World Shader (inspired by SYBO/Kiloo Unity CurvedWorld).
 * Bends all ahead geometry smoothly downward over the horizon and gently left/right
 * along the boulevard entirely on the GPU with zero CPU overhead.
 */
export const CurvedWorldUniforms = {
  uCurve: { value: new THREE.Vector2(0.0, 0.00145) }
};

export function applyCurvedWorld(material) {
  if (!material) return material;
  if (Array.isArray(material)) {
    material.forEach(applyCurvedWorld);
    return material;
  }
  if (material.userData._curvedWorldApplied) return material;
  material.userData._curvedWorldApplied = true;

  material.customProgramCacheKey = () => 'curved_world_v1';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCurve = CurvedWorldUniforms.uCurve;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>
      uniform vec2 uCurve;`
    );

    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `vec4 cwLocal = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
        cwLocal = instanceMatrix * cwLocal;
      #endif
      vec4 cwWorld = modelMatrix * cwLocal;
      float cwDz = min( 0.0, cwWorld.z );
      float cwDz2 = cwDz * cwDz;
      cwWorld.x += uCurve.x * cwDz2;
      cwWorld.y -= uCurve.y * cwDz2;
      vec4 mvPosition = viewMatrix * cwWorld;
      gl_Position = projectionMatrix * mvPosition;`
    );
  };
  material.needsUpdate = true;
  return material;
}

export function applyCurvedWorldToObject(object3D) {
  object3D.traverse((child) => {
    if (child.isMesh && child.material) {
      applyCurvedWorld(child.material);
    }
  });
  return object3D;
}

export class CurvedWorldController {
  constructor() {
    this.time = 0;
    this.targetX = 0;
    this.currentX = 0;
    this.targetY = 0.00145;
    this.currentY = 0.00145;
    this.phaseTimer = 0;
  }

  reset(isMenu = false) {
    this.time = 0;
    this.phaseTimer = 4;
    this.targetX = isMenu ? 0.0005 : 0;
    this.currentX = this.targetX;
    this.targetY = isMenu ? 0.0011 : 0.00145;
    this.currentY = this.targetY;
    CurvedWorldUniforms.uCurve.value.set(this.currentX, this.currentY);
  }

  update(dt, state, isFlying = false) {
    this.time += dt;
    if (state === 'menu') {
      this.targetX = Math.sin(this.time * 0.35) * 0.00055;
      this.targetY = 0.0011;
    } else if (state === 'playing') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        // Subway Surfers smooth sweeping left/straight/right track curves!
        this.phaseTimer = 7 + Math.random() * 6;
        const choices = [-0.00135, -0.00075, 0, 0.00075, 0.00135];
        this.targetX = choices[Math.floor(Math.random() * choices.length)];
      }
      this.targetY = isFlying ? 0.00105 : 0.00155;
    } else {
      // Straighten subtly on victory / gameover for clean framing
      this.targetX = 0;
      this.targetY = 0.0008;
    }

    const lerpRate = Math.min(1, dt * 0.75);
    this.currentX += (this.targetX - this.currentX) * lerpRate;
    this.currentY += (this.targetY - this.currentY) * Math.min(1, dt * 2.0);
    CurvedWorldUniforms.uCurve.value.set(this.currentX, this.currentY);
  }
}
