import * as THREE from 'three';
import { MAX_SPEED } from '../config.js';
import { clamp, damp } from '../utils/math.js';
import { terrainHeight } from '../world/terrain.js';

export class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this.mode = 0;
    this.camLook = new THREE.Vector3();
    this.camDesired = new THREE.Vector3();
    this.forwardV = new THREE.Vector3();
    this.shake = 0;
  }

  reset(carGroup) {
    this.camLook.set(carGroup.position.x, carGroup.position.y + 1, carGroup.position.z);
    this.shake = 0;
  }

  toggle() {
    this.mode = this.mode === 0 ? 1 : 0;
  }

  update(dt, state, carGroup, telemetry) {
    if (state === 'menu') {
      const a = performance.now() * 0.0002;
      this.camera.position.set(
        carGroup.position.x + Math.cos(a) * 9,
        carGroup.position.y + 3.2,
        carGroup.position.z + Math.sin(a) * 9
      );
      this.camera.lookAt(carGroup.position.x, carGroup.position.y + 0.8, carGroup.position.z);
      return;
    }

    this.forwardV.set(Math.sin(carGroup.rotation.y), 0, Math.cos(carGroup.rotation.y));
    if (this.mode === 1) {
      this.camera.position.set(
        carGroup.position.x + this.forwardV.x * 0.6,
        carGroup.position.y + 1.35,
        carGroup.position.z + this.forwardV.z * 0.6
      );
      this.camLook.set(
        carGroup.position.x + this.forwardV.x * 30,
        carGroup.position.y + 1.1,
        carGroup.position.z + this.forwardV.z * 30
      );
    } else {
      this.camDesired.copy(carGroup.position).addScaledVector(this.forwardV, -8.5);
      this.camDesired.y += 3.6;
      const minY = terrainHeight(this.camDesired.x, this.camDesired.z) + 1.4;
      if (this.camDesired.y < minY) this.camDesired.y = minY;
      this.camera.position.x = damp(this.camera.position.x, this.camDesired.x, 4, dt);
      this.camera.position.y = damp(this.camera.position.y, this.camDesired.y, 4, dt);
      this.camera.position.z = damp(this.camera.position.z, this.camDesired.z, 4, dt);
      this.camLook.x = damp(this.camLook.x, carGroup.position.x + this.forwardV.x * 5, 6, dt);
      this.camLook.y = damp(this.camLook.y, carGroup.position.y + 1.2, 6, dt);
      this.camLook.z = damp(this.camLook.z, carGroup.position.z + this.forwardV.z * 5, 6, dt);
    }

    this.shake = damp(this.shake, 0, 5, dt);
    if (telemetry.impact > 0) this.shake = Math.max(this.shake, telemetry.impact);
    if (!telemetry.onRoad && telemetry.speed > 5) {
      this.shake = Math.max(this.shake, clamp(telemetry.speed / MAX_SPEED, 0, 1) * 0.12);
    }
    const t = performance.now() * 0.02;
    this.camera.position.x += Math.sin(t * 1.7) * this.shake;
    this.camera.position.y += Math.sin(t * 2.3) * this.shake * 0.6;
    this.camera.lookAt(this.camLook);
    this.camera.fov = damp(this.camera.fov, 60 + clamp(telemetry.speed / MAX_SPEED, 0, 1) * 12, 3, dt);
    this.camera.updateProjectionMatrix();
  }
}
