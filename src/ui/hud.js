import { computeGear, formatTime } from '../utils/math.js';

const $ = (id) => document.getElementById(id);

export class HUD {
  constructor(track) {
    this.lap = $('lap');
    this.time = $('time');
    this.best = $('best');
    this.last = $('last');
    this.score = $('score');
    this.speed = $('speed');
    this.gear = $('gear');
    this.drift = $('drift');
    this.driftPoints = $('drift-points');
    this.driftCombo = $('drift-combo');
    this.centerMessage = $('center-message');
    this.centerMessageText = $('center-message-text');
    this.gauge = $('gauge');
    this.gaugeC = 2 * Math.PI * 52;
    this.gauge.style.strokeDasharray = String(this.gaugeC);
    this.mapCanvas = $('minimap');
    this.mapCtx = this.mapCanvas.getContext('2d');
    this.frame = 0;
    this.track = track;
    this.mapTransform = null;
    this.buildMapTransform();
  }

  buildMapTransform() {
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const p of this.track.roadPts) {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minZ = Math.min(minZ, p.z);
      maxZ = Math.max(maxZ, p.z);
    }
    const w = this.mapCanvas.width;
    const h = this.mapCanvas.height;
    const pad = 14;
    const scale = Math.min((w - pad * 2) / (maxX - minX), (h - pad * 2) / (maxZ - minZ));
    this.mapTransform = {
      scale,
      ox: (w - (maxX - minX) * scale) / 2 - minX * scale,
      oy: (h - (maxZ - minZ) * scale) / 2 - minZ * scale,
    };
  }

  drawMinimap(carPos) {
    if (!this.mapTransform) return;
    const w = this.mapCanvas.width;
    const h = this.mapCanvas.height;
    const ctx = this.mapCtx;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(244,247,240,0.35)';
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    this.track.roadPts.forEach((p, i) => {
      const x = this.mapTransform.ox + p.x * this.mapTransform.scale;
      const y = this.mapTransform.oy + p.z * this.mapTransform.scale;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.stroke();
    const x = this.mapTransform.ox + carPos.x * this.mapTransform.scale;
    const y = this.mapTransform.oy + carPos.z * this.mapTransform.scale;
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  update(race, telemetry, keys, carPos) {
    const s = race.getHudState();
    const kmh = Math.round(telemetry.speed * 3.6);
    this.speed.textContent = String(kmh);
    this.gear.textContent = telemetry.signedSpeed < -0.5 ? 'R' : computeGear(kmh, keys.KeyW || keys.ArrowUp).gear;
    this.gauge.style.strokeDashoffset = String(this.gaugeC * (1 - Math.max(0, Math.min(1, kmh / 250))));
    this.lap.textContent = `${s.lap}/${s.laps}`;
    this.time.textContent = formatTime(s.lapTime);
    this.best.textContent = s.best === null ? '--:--.-' : formatTime(s.best);
    this.last.textContent = s.lastLap === null ? '--:--.-' : formatTime(s.lastLap);
    this.score.textContent = String(s.totalScore + Math.round(s.driftPoints));

    if (s.driftActive || s.driftPoints > 0) {
      this.drift.classList.remove('hidden');
      this.driftPoints.textContent = `+${Math.round(s.driftPoints)}`;
      this.driftCombo.textContent = `x${s.driftCombo.toFixed(1)}`;
    } else {
      this.drift.classList.add('hidden');
    }

    if (s.state === 'countdown') {
      this.centerMessage.classList.remove('hidden', 'wrong-way');
      this.centerMessageText.textContent = String(Math.max(1, Math.ceil(s.countdown)));
    } else if (s.wrongWay) {
      this.centerMessage.classList.remove('hidden');
      this.centerMessage.classList.add('wrong-way');
      this.centerMessageText.textContent = 'WRONG WAY';
    } else {
      this.centerMessage.classList.add('hidden');
    }

    if (this.frame % 4 === 0) this.drawMinimap(carPos);
    this.frame++;
  }
}
