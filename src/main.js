import * as THREE from 'three';
import { WATER_Y } from './config.js';
import { createTerrain, createWater } from './world/terrain.js';
import { createTrack } from './world/track.js';
import { createScenery } from './world/scenery.js';
import { createSky } from './world/sky.js';
import { createCar } from './entities/car.js';
import { CarPhysics } from './systems/physics.js';
import { CameraRig } from './systems/camera.js';
import { AudioSystem } from './systems/audio.js';
import { RaceSystem } from './systems/race.js';
import { createInput } from './systems/input.js';
import { HUD } from './ui/hud.js';
import { Overlay } from './ui/overlay.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.getElementById('app').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2500);

createTerrain(scene);
const water = createWater(scene);
const track = createTrack(scene);
const colliders = createScenery(scene, track.distToRoad);
const sky = createSky(scene);
const car = createCar(scene);

const physics = new CarPhysics(car, track, colliders);
const cameraRig = new CameraRig(camera);
const audio = new AudioSystem();
const race = new RaceSystem();
const hud = new HUD(track);

function startRace() {
  audio.init();
  audio.resume();
  physics.reset();
  cameraRig.reset(car.group);
  race.start(overlay.getLaps());
  overlay.hide();
}

function resumeRace() {
  audio.init();
  audio.resume();
  race.resume();
  overlay.hide();
}

function pauseRace() {
  if (race.state === 'running' || race.state === 'countdown') {
    race.pause();
    overlay.showPaused();
  }
}

function goMenu() {
  race.quitToMenu();
  physics.reset();
  cameraRig.reset(car.group);
  overlay.showMenu();
}

const overlay = new Overlay({
  onStart: startRace,
  onResume: resumeRace,
  onRestart: startRace,
  onMenu: goMenu,
});

const input = createInput({
  isRunning: () => race.state === 'running' || race.state === 'countdown',
  onKey: (e) => {
    if (e.code === 'Escape') {
      if (race.state === 'running' || race.state === 'countdown') pauseRace();
      else if (race.state === 'paused') resumeRace();
    }
    if (e.code === 'KeyR' && race.state !== 'menu') startRace();
    if (e.code === 'KeyC' && (race.state === 'running' || race.state === 'countdown')) cameraRig.toggle();
    if (e.code === 'KeyM') audio.toggleMute();
  },
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

physics.reset();
cameraRig.reset(car.group);
overlay.enable();
overlay.showMenu();

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  const previousState = race.state;

  if (race.state === 'running') {
    const telemetry = physics.update(dt, input.keys);
    race.update(dt, telemetry);
  } else if (race.state === 'countdown') {
    race.update(dt, physics.telemetry);
  }

  if (previousState === 'running' && race.state === 'finished') overlay.showFinished(race);

  sky.update(dt, car.group.position, camera);
  water.position.y = WATER_Y + Math.sin(now * 0.001) * 0.05;
  if (race.state !== 'paused') cameraRig.update(dt, race.state, car.group, physics.telemetry);
  audio.update(race.state, input.keys, physics.telemetry);
  hud.update(race, physics.telemetry, input.keys, car.pos);
  renderer.render(scene, camera);
});
