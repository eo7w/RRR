import * as THREE from 'three';
import { MAX_SPEED, MAX_REVERSE, ENGINE, BRAKE, WHEELBASE, ROAD_W } from '../config.js';
import { clamp, damp } from '../utils/math.js';
import { terrainHeight } from '../world/terrain.js';

const UP = new THREE.Vector3(0, 1, 0);

export class CarPhysics {
  constructor(car, track, colliders) {
    this.car = car;
    this.track = track;
    this.colliders = colliders;
    this.forwardV = new THREE.Vector3();
    this.rightV = new THREE.Vector3();
    this.prevFSpeed = 0;
    this.bodyRoll = 0;
    this.bodyPitch = 0;
    this.tiltX = 0;
    this.tiltZ = 0;
    this.telemetry = {
      speed: 0,
      signedSpeed: 0,
      lateralSpeed: 0,
      onRoad: true,
      u: 0,
      forwardDot: 1,
      impact: 0,
    };
    this.reset();
  }

  reset() {
    const p = this.track.curve.getPointAt(0);
    const t = this.track.curve.getTangentAt(0);
    this.car.pos.set(p.x, 0, p.z);
    this.car.yaw = Math.atan2(t.x, t.z);
    this.car.vel.set(0, 0, 0);
    this.car.steer = 0;
    this.car.spin = 0;
    this.prevFSpeed = 0;
    this.bodyRoll = 0;
    this.bodyPitch = 0;
    this.tiltX = 0;
    this.tiltZ = 0;
    this.car.group.position.set(p.x, terrainHeight(p.x, p.z) + 0.4, p.z);
    this.car.group.rotation.y = this.car.yaw;
    Object.assign(this.telemetry, { speed: 0, signedSpeed: 0, lateralSpeed: 0, onRoad: true, u: 0, forwardDot: 1, impact: 0 });
  }

  update(dt, keys) {
    const car = this.car;
    const throttle = keys.KeyW || keys.ArrowUp;
    const braking = keys.KeyS || keys.ArrowDown;
    const hand = keys.Space;
    const left = keys.KeyA || keys.ArrowLeft;
    const right = keys.KeyD || keys.ArrowRight;

    this.forwardV.set(Math.sin(car.yaw), 0, Math.cos(car.yaw));
    this.rightV.crossVectors(this.forwardV, UP);

    let fSpeed = car.vel.dot(this.forwardV);
    let lSpeed = car.vel.dot(this.rightV);

    let nearestI = 0;
    let nearestD = Infinity;
    for (let i = 0; i < this.track.roadPts.length; i++) {
      const p = this.track.roadPts[i];
      const d = (p.x - car.pos.x) ** 2 + (p.z - car.pos.z) ** 2;
      if (d < nearestD) {
        nearestD = d;
        nearestI = i;
      }
    }
    const onRoad = Math.sqrt(nearestD) < ROAD_W / 2 + 0.6;
    const u = nearestI / this.track.roadPts.length;

    const speedRatio = clamp(Math.abs(fSpeed) / MAX_SPEED, 0, 1);
    const maxSteer = THREE.MathUtils.lerp(0.55, 0.16, speedRatio);
    const steerInput = (left ? 1 : 0) - (right ? 1 : 0);
    car.steer = damp(car.steer, steerInput * maxSteer, 8, dt);

    if (throttle) fSpeed += ENGINE * (1 - 0.6 * speedRatio) * dt;
    if (braking) {
      if (fSpeed > 0.5) fSpeed -= BRAKE * dt;
      else fSpeed = Math.max(fSpeed - ENGINE * 0.7 * dt, -MAX_REVERSE);
    }
    const drag = onRoad ? 0.22 : 1.1;
    fSpeed -= fSpeed * drag * dt + Math.sign(fSpeed) * 0.4 * dt;
    fSpeed = clamp(fSpeed, -MAX_REVERSE, MAX_SPEED);

    const grip = hand ? 1.6 : onRoad ? 9 : 4;
    lSpeed *= Math.exp(-grip * dt);

    car.vel.copy(this.forwardV).multiplyScalar(fSpeed).addScaledVector(this.rightV, lSpeed);
    const yawRate = (fSpeed / WHEELBASE) * Math.tan(car.steer) * (hand ? 1.3 : 1);
    car.yaw += yawRate * dt;
    car.pos.addScaledVector(car.vel, dt);

    let impact = 0;
    for (const c of this.colliders) {
      const dx = car.pos.x - c.x;
      const dz = car.pos.z - c.z;
      const minD = c.r + 1;
      const d2 = dx * dx + dz * dz;
      if (d2 < minD * minD) {
        const d = Math.sqrt(d2) || 0.001;
        const nx = dx / d;
        const nz = dz / d;
        car.pos.x = c.x + nx * minD;
        car.pos.z = c.z + nz * minD;
        const vn = car.vel.x * nx + car.vel.z * nz;
        if (vn < 0) {
          car.vel.x -= 1.5 * vn * nx;
          car.vel.z -= 1.5 * vn * nz;
        }
        car.vel.multiplyScalar(0.7);
        impact = Math.max(impact, 0.35);
      }
    }

    const longAccel = (fSpeed - this.prevFSpeed) / Math.max(dt, 1e-4);
    this.prevFSpeed = fSpeed;
    this.bodyRoll = damp(this.bodyRoll, clamp(yawRate * fSpeed * 0.0045 + lSpeed * 0.012, -0.14, 0.14), 6, dt);
    this.bodyPitch = damp(this.bodyPitch, clamp(-longAccel * 0.006, -0.07, 0.07), 6, dt);
    car.bodyGroup.rotation.z = this.bodyRoll;
    car.bodyGroup.rotation.x = this.bodyPitch;

    const hF = terrainHeight(car.pos.x + this.forwardV.x * 1.45, car.pos.z + this.forwardV.z * 1.45);
    const hB = terrainHeight(car.pos.x - this.forwardV.x * 1.45, car.pos.z - this.forwardV.z * 1.45);
    const hL = terrainHeight(car.pos.x - this.rightV.x * 0.95, car.pos.z - this.rightV.z * 0.95);
    const hR = terrainHeight(car.pos.x + this.rightV.x * 0.95, car.pos.z + this.rightV.z * 0.95);
    this.tiltX = damp(this.tiltX, -Math.atan2(hF - hB, WHEELBASE), 10, dt);
    this.tiltZ = damp(this.tiltZ, Math.atan2(hL - hR, 1.9), 10, dt);
    car.tiltGroup.rotation.x = this.tiltX;
    car.tiltGroup.rotation.z = this.tiltZ;

    const groundY = terrainHeight(car.pos.x, car.pos.z) + (onRoad ? 0.4 : 0.05);
    car.group.position.x = car.pos.x;
    car.group.position.z = car.pos.z;
    car.group.position.y = damp(car.group.position.y, groundY, 10, dt);
    car.group.rotation.y = car.yaw;

    car.spin += (fSpeed / 0.36) * dt;
    for (const w of car.wheels) {
      w.spin.rotation.x = car.spin;
      if (w.front) w.pivot.rotation.y = car.steer;
    }

    const tan = this.track.curve.getTangentAt(u);
    const forwardDot = this.forwardV.x * tan.x + this.forwardV.z * tan.z;

    Object.assign(this.telemetry, {
      speed: Math.abs(fSpeed),
      signedSpeed: fSpeed,
      lateralSpeed: lSpeed,
      onRoad,
      u,
      forwardDot,
      impact,
    });
    return this.telemetry;
  }
}
