import { formatTime } from '../utils/math.js';

const $ = (id) => document.getElementById(id);

export class Overlay {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.mode = 'menu';
    this.overlay = $('overlay');
    this.title = $('overlay-title');
    this.sub = $('overlay-sub');
    this.primary = $('overlay-button');
    this.secondary = $('overlay-secondary');
    this.controls = $('controls-list');
    this.raceSetup = $('race-setup');
    this.lapsSelect = $('laps-select');

    this.primary.addEventListener('click', () => {
      if (this.mode === 'menu') this.callbacks.onStart();
      else if (this.mode === 'paused') this.callbacks.onResume();
      else if (this.mode === 'finished') this.callbacks.onRestart();
    });
    this.secondary.addEventListener('click', () => {
      if (this.mode !== 'menu') this.callbacks.onMenu();
    });
  }

  enable() {
    this.primary.disabled = false;
  }

  getLaps() {
    return parseInt(this.lapsSelect.value, 10) || 3;
  }

  showMenu() {
    this.mode = 'menu';
    this.title.textContent = 'Emerald Circuit';
    this.sub.textContent = 'A winding road through the pines. Arcade racing in Three.js.';
    this.controls.classList.remove('hidden');
    this.raceSetup.classList.remove('hidden');
    this.secondary.classList.add('hidden');
    this.primary.textContent = 'Start driving';
    this.overlay.classList.remove('hidden');
  }

  showPaused() {
    this.mode = 'paused';
    this.title.textContent = 'Paused';
    this.sub.textContent = 'The pines will wait.';
    this.controls.classList.add('hidden');
    this.raceSetup.classList.add('hidden');
    this.secondary.classList.remove('hidden');
    this.primary.textContent = 'Resume';
    this.overlay.classList.remove('hidden');
  }

  showFinished(race) {
    this.mode = 'finished';
    const best = race.best === null ? '--:--.-' : formatTime(race.best);
    const score = race.totalScore + Math.round(race.driftPoints);
    this.title.textContent = 'Race finished';
    this.sub.textContent = `Total ${formatTime(race.finishTime)}. Best lap ${best}. Score ${score}.`;
    this.controls.classList.add('hidden');
    this.raceSetup.classList.add('hidden');
    this.secondary.classList.remove('hidden');
    this.primary.textContent = 'Race again';
    this.overlay.classList.remove('hidden');
  }

  hide() {
    this.overlay.classList.add('hidden');
  }
}
