import * as THREE from 'three';
import { ROAD_W } from '../config.js';
import { terrainHeight } from './terrain.js';

function makeRoadTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#383b38';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 12000; i++) {
    const g = Math.floor(40 + Math.random() * 45);
    ctx.fillStyle = `rgba(${g},${g},${g},0.5)`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(42, 0, 30, 256);
  ctx.fillRect(184, 0, 30, 256);
  ctx.fillStyle = '#e8e8e0';
  ctx.fillRect(14, 0, 5, 256);
  ctx.fillRect(237, 0, 5, 256);
  for (let y = 0; y < 256; y += 128) ctx.fillRect(125, y, 6, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

function buildRibbon(scene, curve, width, yOffset, material, uvScale) {
  const segments = 800;
  const positions = [];
  const uvs = [];
  const indices = [];
  let dist = 0;
  let prev = null;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
    if (prev) dist += p.distanceTo(prev);
    prev = p.clone();
    for (const s of [-1, 1]) {
      const x = p.x + side.x * s * width / 2;
      const z = p.z + side.z * s * width / 2;
      positions.push(x, terrainHeight(x, z) + yOffset, z);
      uvs.push(s === -1 ? 0 : 1, dist / uvScale);
    }
    if (i < segments) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

function createStartLine(scene, curve) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 32;
  const ctx = c.getContext('2d');
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#f4f4ee' : '#1c1c1c';
      ctx.fillRect(x * 16, y * 16, 16, 16);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  const p = curve.getPointAt(0);
  const tan = curve.getTangentAt(0).normalize();
  const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
  const positions = [];
  const uvs = [];
  for (const [along, across] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    const x = p.x + tan.x * along * 1.2 + side.x * across * ROAD_W / 2;
    const z = p.z + tan.z * along * 1.2 + side.z * across * ROAD_W / 2;
    positions.push(x, terrainHeight(x, z) + 0.44, z);
  }
  uvs.push(0, 0, 0, 1, 1, 0, 1, 1);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex([0, 1, 2, 1, 3, 2]);
  geo.computeVertexNormals();
  const line = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.8 }));
  scene.add(line);
}

function createGuardPosts(scene, curve) {
  const postGeo = new THREE.BoxGeometry(0.12, 0.9, 0.12);
  postGeo.translate(0, 0.45, 0);
  const posts = new THREE.InstancedMesh(postGeo, new THREE.MeshStandardMaterial({ color: '#e8e8e0', roughness: 0.8 }), 160);
  posts.frustumCulled = false;
  const m = new THREE.Matrix4();
  let index = 0;
  for (let i = 0; i < 80; i++) {
    const t = i / 80;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
    for (const s of [-1, 1]) {
      const x = p.x + side.x * s * (ROAD_W / 2 + 1);
      const z = p.z + side.z * s * (ROAD_W / 2 + 1);
      m.compose(
        new THREE.Vector3(x, terrainHeight(x, z) + 0.34, z),
        new THREE.Quaternion(),
        new THREE.Vector3(1, 1, 1)
      );
      posts.setMatrixAt(index++, m);
    }
  }
  scene.add(posts);
}

export function createTrack(scene) {
  const trackPts = [];
  const TRACK_N = 14;
  for (let i = 0; i < TRACK_N; i++) {
    const a = (i / TRACK_N) * Math.PI * 2;
    const r = 200 + Math.sin(a * 3) * 45 + Math.cos(a * 2) * 30;
    trackPts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
  }
  const curve = new THREE.CatmullRomCurve3(trackPts, true, 'catmullrom', 0.5);
  const roadPts = [];
  for (let i = 0; i < 600; i++) roadPts.push(curve.getPointAt(i / 600));

  function distToRoad(x, z) {
    let min = Infinity;
    for (const p of roadPts) {
      const d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < min) min = d;
    }
    return Math.sqrt(min);
  }

  buildRibbon(scene, curve, ROAD_W + 2.6, 0.34, new THREE.MeshStandardMaterial({ color: '#6f6756', roughness: 1, side: THREE.DoubleSide }), 10);
  buildRibbon(scene, curve, ROAD_W, 0.4, new THREE.MeshStandardMaterial({ map: makeRoadTexture(), roughness: 0.95, side: THREE.DoubleSide }), 10);
  createStartLine(scene, curve);
  createGuardPosts(scene, curve);

  return { curve, roadPts, distToRoad };
}
