import { MAX_SPEED } from '../config.js';
import { clamp, computeGear } from '../utils/math.js';

export class AudioSystem {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineGain = null;
    this.engineFilter = null;
    this.skidGain = null;
    this.windGain = null;
    this.muted = false;
  }

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0;
    this.masterGain.connect(this.ctx.destination);

    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 800;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc1.type = 'sawtooth';
    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc2.type = 'square';
    const overtone = this.ctx.createGain();
    overtone.gain.value = 0.35;
    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(overtone);
    overtone.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);
    this.engineOsc1.start();
    this.engineOsc2.start();

    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    const skidSrc = this.ctx.createBufferSource();
    skidSrc.buffer = buffer;
    skidSrc.loop = true;
    const skidFilter = this.ctx.createBiquadFilter();
    skidFilter.type = 'bandpass';
    skidFilter.frequency.value = 1800;
    skidFilter.Q.value = 0.8;
    this.skidGain = this.ctx.createGain();
    this.skidGain.gain.value = 0;
    skidSrc.connect(skidFilter);
    skidFilter.connect(this.skidGain);
    this.skidGain.connect(this.masterGain);
    skidSrc.start();

    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = buffer;
    windSrc.loop = true;
    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 500;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;
    windSrc.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    windSrc.start();
  }

  resume() {
    if (this.ctx) this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
  }

  update(state, keys, telemetry) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const active = state === 'running' && !this.muted;
    this.masterGain.gain.setTargetAtTime(active ? 0.5 : 0, now, 0.1);
    if (!active) return;
    const kmh = telemetry.speed * 3.6;
    const throttle = keys.KeyW || keys.ArrowUp;
    const info = computeGear(kmh, throttle);
    const freq = 30 + info.rpm * 0.035;
    this.engineOsc1.frequency.setTargetAtTime(freq, now, 0.05);
    this.engineOsc2.frequency.setTargetAtTime(freq * 0.5, now, 0.05);
    this.engineFilter.frequency.setTargetAtTime(400 + info.rpm * 0.25 + (throttle ? 600 : 0), now, 0.08);
    this.engineGain.gain.setTargetAtTime(0.12 + (throttle ? 0.08 : 0) + clamp(telemetry.speed / MAX_SPEED, 0, 1) * 0.05, now, 0.1);
    this.skidGain.gain.setTargetAtTime(clamp((Math.abs(telemetry.lateralSpeed) - 2) / 20, 0, 1) * 0.25, now, 0.08);
    const speedRatio = clamp(telemetry.speed / MAX_SPEED, 0, 1);
    this.windGain.gain.setTargetAtTime(speedRatio * speedRatio * 0.12, now, 0.2);
  }
}
