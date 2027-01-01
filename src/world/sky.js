import * as THREE from 'three';

function makeGlowTexture(stops) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  for (const [offset, color] of stops) g.addColorStop(offset, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function createSky(scene) {
  scene.fog = new THREE.Fog('#dfe9d2', 180, 900);

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1400, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        topColor: { value: new THREE.Color('#5f96d4') },
        bottomColor: { value: new THREE.Color('#dfe9d2') },
      },
      vertexShader: 'varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec3 vPos; uniform vec3 topColor; uniform vec3 bottomColor; void main(){ float h = normalize(vPos).y; float t = pow(max(h, 0.0), 0.6); gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0); }',
    })
  );
  scene.add(sky);

  const hemi = new THREE.HemisphereLight('#d8ecff', '#3d5a2a', 0.6);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight('#fff1d6', 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -60;
  sun.shadow.camera.right = 60;
  sun.shadow.camera.top = 60;
  sun.shadow.camera.bottom = -60;
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 340;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  scene.add(sun);
  scene.add(sun.target);

  const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeGlowTexture([[0, 'rgba(255,244,214,1)'], [0.25, 'rgba(255,236,180,0.55)'], [1, 'rgba(255,236,180,0)']]),
    transparent: true,
    depthWrite: false,
    fog: false,
  }));
  sunSprite.scale.set(180, 180, 1);
  scene.add(sunSprite);

  const cloudTex = makeGlowTexture([[0, 'rgba(255,255,255,0.95)'], [0.55, 'rgba(255,255,255,0.45)'], [1, 'rgba(255,255,255,0)']]);
  const clouds = [];
  for (let i = 0; i < 18; i++) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.75, depthWrite: false }));
    const scale = 200 + Math.random() * 180;
    sprite.scale.set(scale, scale * 0.45, 1);
    sprite.position.set((Math.random() - 0.5) * 1800, 140 + Math.random() * 90, (Math.random() - 0.5) * 1800);
    clouds.push(sprite);
    scene.add(sprite);
  }

  let sunAngle = 2.2;
  const sunDir = new THREE.Vector3();

  function update(dt, carPosition, camera) {
    sunAngle += dt * 0.01;
    const elev = 0.75;
    sunDir.set(Math.cos(sunAngle) * Math.cos(elev), Math.sin(elev), Math.sin(sunAngle) * Math.cos(elev));
    sun.position.copy(carPosition).addScaledVector(sunDir, 150);
    sun.target.position.copy(carPosition);
    sun.target.updateMatrixWorld();
    sky.position.copy(camera.position);
    sunSprite.position.copy(camera.position).addScaledVector(sunDir, 1000);
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      c.position.x += dt * (2 + (i % 3));
      if (c.position.x > 950) c.position.x = -950;
    }
  }

  return { update, sun };
}
