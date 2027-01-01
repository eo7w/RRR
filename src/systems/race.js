import { DEFAULT_LAPS } from '../config.js';

export class RaceSystem {
  constructor() {
    this.best = null;
    try {
      const stored = parseFloat(localStorage.getItem('emerald-circuit-best'));
      if (stored) this.best = stored;
    } catch (e) {}
    this.state = 'menu';
    this.previousState = 'running';
    this.laps = DEFAULT_LAPS;
    this.reset();
  }

  reset() {
    this.lap = 1;
    this.lapTime = 0;
    this.raceTime = 0;
    this.lastLap = null;
    this.prevU = 0;
    this.halfway = false;
    this.totalScore = 0;
    this.driftActive = false;
    this.driftIdle = 0;
    this.driftPoints = 0;
    this.driftCombo = 1;
    this.countdown = 3;
    this.finishTime = 0;
    this.wrongWay = false;
  }

  start(laps = DEFAULT_LAPS) {
    this.laps = laps;
    this.reset();
    this.state = 'countdown';
  }

  pause() {
    if (this.state === 'running' || this.state === 'countdown') {
      this.previousState = this.state;
      this.state = 'paused';
    }
  }

  resume() {
    if (this.state === 'paused') this.state = this.previousState;
  }

  quitToMenu() {
    this.state = 'menu';
    this.reset();
  }

  update(dt, telemetry) {
    if (this.state === 'countdown') {
      this.countdown -= dt;
      if (this.countdown <= 0) {
        this.countdown = 0;
        this.state = 'running';
      }
      return;
    }
    if (this.state !== 'running') return;

    this.raceTime += dt;
    this.lapTime += dt;
    this.wrongWay = telemetry.forwardDot < -0.3 && telemetry.speed > 3;

    const slip = Math.abs(telemetry.lateralSpeed);
    if (slip > 2.5 && telemetry.speed > 8) {
      this.driftActive = true;
      this.driftIdle = 0;
      this.driftCombo = Math.min(5, this.driftCombo + dt * 0.6);
      this.driftPoints += slip * dt * 18 * this.driftCombo;
    } else if (this.driftActive) {
      this.driftIdle += dt;
      if (this.driftIdle > 1.2) {
        this.totalScore += Math.round(this.driftPoints);
        this.driftPoints = 0;
        this.driftCombo = 1;
        this.driftActive = false;
      }
    }

    const u = telemetry.u;
    if (u > 0.35 && u < 0.65) this.halfway = true;
    if (this.prevU > 0.8 && u < 0.2) {
      if (this.halfway) {
        this.lastLap = this.lapTime;
        if (this.best === null || this.lastLap < this.best) {
          this.best = this.lastLap;
          try { localStorage.setItem('emerald-circuit-best', String(this.best)); } catch (e) {}
        }
        if (this.lap >= this.laps) {
          this.state = 'finished';
          this.finishTime = this.raceTime;
        } else {
          this.lap += 1;
          this.lapTime = 0;
        }
        this.halfway = false;
      }
    } else if (this.prevU < 0.2 && u > 0.8) {
      this.halfway = false;
    }
    this.prevU = u;
  }

  getHudState() {
    return {
      state: this.state,
      laps: this.laps,
      lap: this.lap,
      lapTime: this.lapTime,
      raceTime: this.raceTime,
      lastLap: this.lastLap,
      best: this.best,
      totalScore: this.totalScore,
      driftActive: this.driftActive,
      driftPoints: this.driftPoints,
      driftCombo: this.driftCombo,
      countdown: this.countdown,
      wrongWay: this.wrongWay,
      finishTime: this.finishTime,
    };
  }
}
