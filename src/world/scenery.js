import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { terrainHeight, inLake } from './terrain.js';

function makeInstancedScatter(scene, geo, material, data, colorFn, castShadow) {
  const mesh = new THREE.InstancedMesh(geo, material, data.length);
  mesh.frustumCulled = false;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const s = new THREE.Vector3();
  data.forEach((d, i) => {
    e.set(0, d.r || 0, 0);
    q.setFromEuler(e);
    v.set(d.x, terrainHeight(d.x, d.z) + (d.y || 0), d.z);
    s.set(d.s, d.sy || d.s, d.s);
    m.compose(v, q, s);
    mesh.setMatrixAt(i, m);
    if (colorFn) mesh.setColorAt(i, colorFn(i));
  });
  if (colorFn && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  scene.add(mesh);
  return mesh;
}

function createMountains(scene) {
  const mountains = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1, 1, 5),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, flatShading: true }),
    28
  );
  mountains.frustumCulled = false;
  const m = new THREE.Matrix4();
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2 + Math.random() * 0.12;
    const r = 850 + Math.random() * 100;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const h = 100 + Math.random() * 140;
    const w = 100 + Math.random() * 100;
    m.compose(
      new THREE.Vector3(x, terrainHeight(x, z) + h / 2 - 10, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.random() * Math.PI, 0)),
      new THREE.Vector3(w, h, w)
    );
    mountains.setMatrixAt(i, m);
    mountains.setColorAt(i, new THREE.Color().setHSL(0.32, 0.18, 0.35 + Math.random() * 0.1));
  }
  mountains.instanceColor.needsUpdate = true;
  scene.add(mountains);
}

function createPines(scene, distToRoad, colliders) {
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 2.4, 7);
  trunkGeo.translate(0, 1.2, 0);
  const cone1 = new THREE.ConeGeometry(1.6, 3.2, 9);
  cone1.translate(0, 3.4, 0);
  const cone2 = new THREE.ConeGeometry(1.25, 2.8, 9);
  cone2.translate(0, 5.0, 0);
  const cone3 = new THREE.ConeGeometry(0.9, 2.4, 9);
  cone3.translate(0, 6.5, 0);
  const foliageGeo = mergeGeometries([cone1, cone2, cone3]);
  const data = [];
  let attempts = 0;
  while (data.length < 480 && attempts < 5000) {
    attempts++;
    const x = (Math.random() - 0.5) * 1500;
    const z = (Math.random() - 0.5) * 1500;
    if (Math.hypot(x, z) > 720) continue;
    if (distToRoad(x, z) < 15 || inLake(x, z)) continue;
    data.push({ x, z, s: 0.8 + Math.random() * 0.9, r: Math.random() * Math.PI * 2 });
  }
  makeInstancedScatter(scene, trunkGeo, new THREE.MeshStandardMaterial({ color: '#5a4632', roughness: 1 }), data, null, false);
  makeInstancedScatter(
    scene,
    foliageGeo,
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }),
    data,
    () => new THREE.Color().setHSL(0.3 + (Math.random() - 0.5) * 0.03, 0.5, 0.2 + Math.random() * 0.08),
    true
  );
  for (const d of data) colliders.push({ x: d.x, z: d.z, r: 0.7 * d.s });
}

function createBroadleaf(scene, distToRoad, colliders) {
  const trunkGeo = new THREE.CylinderGeometry(0.25, 0.4, 3.2, 7);
  trunkGeo.translate(0, 1.6, 0);
  const leaf1 = new THREE.IcosahedronGeometry(1.5, 1);
  leaf1.translate(0, 4.2, 0);
  const leaf2 = new THREE.IcosahedronGeometry(1.2, 1);
  leaf2.translate(0.9, 3.7, 0.2);
  const leaf3 = new THREE.IcosahedronGeometry(1.1, 1);
  leaf3.translate(-0.8, 3.9, -0.3);
  const foliageGeo = mergeGeometries([leaf1, leaf2, leaf3]);
  const data = [];
  let attempts = 0;
  while (data.length < 260 && attempts < 3000) {
    attempts++;
    const x = (Math.random() - 0.5) * 1400;
    const z = (Math.random() - 0.5) * 1400;
    if (Math.hypot(x, z) > 680) continue;
    if (distToRoad(x, z) < 14 || inLake(x, z)) continue;
    data.push({ x, z, s: 0.8 + Math.random() * 0.7, r: Math.random() * Math.PI * 2 });
  }
  makeInstancedScatter(scene, trunkGeo, new THREE.MeshStandardMaterial({ color: '#624a34', roughness: 1 }), data, null, false);
  makeInstancedScatter(
    scene,
    foliageGeo,
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }),
    data,
    () => new THREE.Color().setHSL(0.27 + Math.random() * 0.05, 0.55, 0.28 + Math.random() * 0.1),
    true
  );
  for (const d of data) colliders.push({ x: d.x, z: d.z, r: 0.7 * d.s });
}

function createRocks(scene, distToRoad, colliders) {
  const data = [];
  let attempts = 0;
  while (data.length < 120 && attempts < 1500) {
    attempts++;
    const x = (Math.random() - 0.5) * 1300;
    const z = (Math.random() - 0.5) * 1300;
    if (Math.hypot(x, z) > 650) continue;
    if (distToRoad(x, z) < 9 || inLake(x, z)) continue;
    data.push({ x, z, s: 0.4 + Math.random() * 1.1, r: Math.random() * Math.PI * 2, y: 0.1 });
  }
  makeInstancedScatter(
    scene,
    new THREE.DodecahedronGeometry(1, 0),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }),
    data,
    () => new THREE.Color().setHSL(0.25, 0.06, 0.45 + Math.random() * 0.15),
    true
  );
  for (const d of data) colliders.push({ x: d.x, z: d.z, r: d.s * 0.8 });
}

function createBushes(scene, distToRoad) {
  const data = [];
  let attempts = 0;
  while (data.length < 220 && attempts < 2500) {
    attempts++;
    const x = (Math.random() - 0.5) * 1300;
    const z = (Math.random() - 0.5) * 1300;
    if (Math.hypot(x, z) > 650) continue;
    const d = distToRoad(x, z);
    if (d < 7 || d > 45 || inLake(x, z)) continue;
    data.push({ x, z, s: 0.6 + Math.random() * 0.8, sy: (0.6 + Math.random() * 0.8) * 0.6, y: 0.2 });
  }
  makeInstancedScatter(
    scene,
    new THREE.IcosahedronGeometry(1, 1),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }),
    data,
    () => new THREE.Color().setHSL(0.27 + Math.random() * 0.03, 0.55, 0.32 + Math.random() * 0.08),
    false
  );
}

function createGrass(scene, distToRoad) {
  const geo = new THREE.ConeGeometry(0.18, 0.7, 4);
  geo.translate(0, 0.35, 0);
  const data = [];
  let attempts = 0;
  while (data.length < 1200 && attempts < 5000) {
    attempts++;
    const x = (Math.random() - 0.5) * 1000;
    const z = (Math.random() - 0.5) * 1000;
    if (Math.hypot(x, z) > 550) continue;
    const d = distToRoad(x, z);
    if (d < 6 || d > 70 || inLake(x, z)) continue;
    data.push({ x, z, s: 0.7 + Math.random() * 0.9, r: Math.random() * Math.PI * 2 });
  }
  makeInstancedScatter(
    scene,
    geo,
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }),
    data,
    () => new THREE.Color().setHSL(0.26 + Math.random() * 0.05, 0.5, 0.3 + Math.random() * 0.12),
    false
  );
}

export function createScenery(scene, distToRoad) {
  const colliders = [];
  createMountains(scene);
  createPines(scene, distToRoad, colliders);
  createBroadleaf(scene, distToRoad, colliders);
  createRocks(scene, distToRoad, colliders);
  createBushes(scene, distToRoad);
  createGrass(scene, distToRoad);
  return colliders;
}
