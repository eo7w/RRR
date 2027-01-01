import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function createCar(scene) {
  const paint = new THREE.MeshPhysicalMaterial({ color: '#a31621', metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.18 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#0d1418', metalness: 0.9, roughness: 0.08 });
  const darkTrim = new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.7 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.95 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#c9ccd1', metalness: 0.9, roughness: 0.25 });
  const headlightMat = new THREE.MeshStandardMaterial({ color: '#fff6d8', emissive: '#fff1c4', emissiveIntensity: 1.4 });
  const taillightMat = new THREE.MeshStandardMaterial({ color: '#5c0d0d', emissive: '#ff2a1a', emissiveIntensity: 1.2 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#f4f4ee', roughness: 0.4 });

  const group = new THREE.Group();
  const tiltGroup = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(tiltGroup);
  tiltGroup.add(bodyGroup);
  scene.add(group);

  function box(w, h, d, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function rbox(w, h, d, r, mat, x, y, z, parent) {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  rbox(1.94, 0.55, 4.6, 0.12, paint, 0, 0.65, 0, bodyGroup);
  box(1.98, 0.22, 4.3, darkTrim, 0, 0.36, 0, bodyGroup);
  const hood = rbox(1.82, 0.22, 1.5, 0.08, paint, 0, 0.93, 1.35, bodyGroup);
  hood.rotation.x = -0.04;
  rbox(1.45, 0.5, 1.9, 0.12, glass, 0, 1.18, -0.25, bodyGroup);
  rbox(1.38, 0.1, 1.65, 0.04, paint, 0, 1.45, -0.3, bodyGroup);
  rbox(1.86, 0.3, 0.5, 0.08, paint, 0, 0.5, 2.3, bodyGroup);
  rbox(1.86, 0.32, 0.45, 0.08, paint, 0, 0.52, -2.3, bodyGroup);
  box(0.3, 0.02, 1.4, stripeMat, 0, 1.05, 1.35, bodyGroup);
  box(0.3, 0.02, 1.6, stripeMat, 0, 1.51, -0.3, bodyGroup);
  box(0.08, 0.35, 0.12, darkTrim, -0.6, 1.0, -2.1, bodyGroup);
  box(0.08, 0.35, 0.12, darkTrim, 0.6, 1.0, -2.1, bodyGroup);
  box(1.7, 0.06, 0.4, darkTrim, 0, 1.2, -2.15, bodyGroup);
  rbox(0.42, 0.12, 0.06, 0.02, headlightMat, -0.6, 0.78, 2.56, bodyGroup);
  rbox(0.42, 0.12, 0.06, 0.02, headlightMat, 0.6, 0.78, 2.56, bodyGroup);
  rbox(0.5, 0.1, 0.06, 0.02, taillightMat, -0.55, 0.82, -2.54, bodyGroup);
  rbox(0.5, 0.1, 0.06, 0.02, taillightMat, 0.55, 0.82, -2.54, bodyGroup);
  rbox(0.22, 0.1, 0.12, 0.03, paint, -1.02, 1.05, 0.55, bodyGroup);
  rbox(0.22, 0.1, 0.12, 0.03, paint, 1.02, 1.05, 0.55, bodyGroup);
  for (const x of [-0.45, 0.45]) {
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 10), rimMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(x, 0.35, -2.4);
    bodyGroup.add(exhaust);
  }

  const wheels = [];
  for (const [x, z, front] of [[-0.92, 1.45, true], [0.92, 1.45, true], [-0.92, -1.45, false], [0.92, -1.45, false]]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.36, z);
    const spin = new THREE.Group();
    pivot.add(spin);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.3, 24), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    spin.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.32, 16), rimMat);
    rim.rotation.z = Math.PI / 2;
    spin.add(rim);
    for (let i = 0; i < 5; i++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.05), rimMat);
      spoke.rotation.x = (i / 5) * Math.PI;
      spin.add(spoke);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.36, 10), darkTrim);
    hub.rotation.z = Math.PI / 2;
    spin.add(hub);
    tiltGroup.add(pivot);
    wheels.push({ pivot, spin, front });
  }

  function setColor(color) {
    paint.color.set(color);
  }

  return { group, tiltGroup, bodyGroup, wheels, setColor };
}
