import * as THREE from 'three';
import { GEAR_MAX } from '../config.js';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const damp = (a, b, lambda, dt) => THREE.MathUtils.damp(a, b, lambda, dt);

export function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function valueNoise(x, z) {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = x - xi;
  const zf = z - zi;
  const u = xf * xf * (3 - 2 * xf);
  const v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi);
  const b = hash2(xi + 1, zi);
  const c = hash2(xi, zi + 1);
  const d = hash2(xi + 1, zi + 1);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(a, b, u), THREE.MathUtils.lerp(c, d, u), v);
}

export function fbm(x, z) {
  let sum = 0;
  let amp = 1;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    sum += valueNoise(x * freq, z * freq) * amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum;
}

export function formatTime(t) {
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

export function computeGear(kmh, throttle) {
  if (kmh < 1) return { gear: 'N', rpm: 900 + (throttle ? 1800 : 0) };
  let gear = 0;
  while (gear < GEAR_MAX.length - 1 && kmh > GEAR_MAX[gear]) gear++;
  const prev = gear === 0 ? 0 : GEAR_MAX[gear - 1];
  const range = GEAR_MAX[gear] - prev;
  const ratio = clamp((kmh - prev) / range, 0, 1);
  return { gear: String(gear + 1), rpm: 1200 + ratio * 5200 + (throttle ? 300 : 0) };
}
