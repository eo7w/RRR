import * as THREE from 'three';
import { LAKE_X, LAKE_Z, WATER_Y } from '../config.js';
import { fbm } from '../utils/math.js';

export function terrainHeight(x, z) {
  const rolling =
    Math.sin(x * 0.0055) * Math.cos(z * 0.0048) * 9 +
    Math.sin((x + z) * 0.009) * 4 +
    Math.cos(x * 0.021 + z * 0.013) * 1.5;
  const detail = (fbm(x * 0.012, z * 0.012) - 0.5) * 5;
  const dx = x - LAKE_X;
  const dz = z - LAKE_Z;
  const lake = -32 * Math.exp(-(dx * dx + dz * dz) / 16245);
  return rolling + detail + lake;
}

export function inLake(x, z) {
  const dx = x - LAKE_X;
  const dz = z - LAKE_Z;
  return dx * dx + dz * dz < 160 * 160 && terrainHeight(x, z) < WATER_Y + 0.5;
}

export function createTerrain(scene) {
  const geo = new THREE.PlaneGeometry(2000, 2000, 280, 280);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = terrainHeight(x, z);
    pos.setY(i, y);
    const n = Math.sin(x * 0.05) * Math.cos(z * 0.047) * 0.5 + Math.sin(x * 0.013 + z * 0.017) * 0.5;
    const lakeBed = y < WATER_Y + 1 ? 0.35 : 0;
    c.setHSL(0.28 + n * 0.015 - lakeBed * 0.03, 0.45 + n * 0.08 - lakeBed * 0.2, 0.3 + n * 0.05 + y * 0.003 - lakeBed * 0.12);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  terrain.receiveShadow = true;
  scene.add(terrain);
  return terrain;
}

export function createWater(scene) {
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(130, 64),
    new THREE.MeshPhysicalMaterial({
      color: '#2f6f8f',
      transparent: true,
      opacity: 0.86,
      roughness: 0.12,
      metalness: 0.25,
      clearcoat: 1,
      side: THREE.DoubleSide,
    })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(LAKE_X, WATER_Y, LAKE_Z);
  scene.add(water);
  return water;
}
