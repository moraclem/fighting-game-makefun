// stage.js — the arena: a dusk mountain shrine that stays quiet behind the
// fighters. Muted colours, a clear floor line, slow drifting clouds and
// lanterns. The stage never fights the sprites: nothing bright moves fast
// behind them.

import { STAGE } from './config.js';

export class Stage {
  constructor() {
    this.time = 0;
    // Fixed, seeded scenery so every render looks the same.
    this.mountains = [
      { x: 0, w: 420, h: 260, c: '#2a2f4a' },
      { x: 300, w: 520, h: 330, c: '#232840' },
      { x: 780, w: 500, h: 290, c: '#2a2f4a' },
      { x: 1050, w: 400, h: 240, c: '#232840' },
    ];
    this.clouds = [
      { x: 120, y: 90, s: 1.0, v: 0.12 },
      { x: 520, y: 60, s: 1.4, v: 0.08 },
      { x: 900, y: 110, s: 0.9, v: 0.15 },
      { x: 1150, y: 70, s: 1.2, v: 0.1 },
    ];
    this.lanterns = [
      { x: 150, y: 470 }, { x: 320, y: 500 }, { x: 960, y: 500 }, { x: 1130, y: 470 },
    ];
  }

  update() {
    this.time += 1;
    for (const c of this.clouds) {
      c.x += c.v;
      if (c.x > STAGE.width + 120) c.x = -120;
    }
  }

  draw(ctx) {
    const { width, height, groundY } = STAGE;
    // Dusk sky.
    const sky = ctx.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, '#1b1e33');
    sky.addColorStop(0.55, '#3a2b4d');
    sky.addColorStop(1, '#6b3a4a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, groundY + 2);

    // Low sun.
    const sun = ctx.createRadialGradient(640, 300, 10, 640, 300, 180);
    sun.addColorStop(0, 'rgba(255, 190, 110, 0.85)');
    sun.addColorStop(1, 'rgba(255, 190, 110, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(420, 80, 440, 440);

    // Clouds (slow, pale, behind everything).
    ctx.fillStyle = 'rgba(214, 196, 220, 0.16)';
    for (const c of this.clouds) {
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 70 * c.s, 18 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + 40 * c.s, c.y + 6, 46 * c.s, 14 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mountain silhouettes.
    for (const m of this.mountains) {
      ctx.fillStyle = m.c;
      ctx.beginPath();
      ctx.moveTo(m.x - 40, groundY);
      ctx.lineTo(m.x + m.w / 2, groundY - m.h);
      ctx.lineTo(m.x + m.w + 40, groundY);
      ctx.closePath();
      ctx.fill();
    }

    // Shrine gate (torii) far behind the fighters, dark and simple.
    ctx.strokeStyle = '#171a2e';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(560, 470); ctx.lineTo(560, 300);
    ctx.moveTo(720, 470); ctx.lineTo(720, 300);
    ctx.moveTo(530, 320); ctx.lineTo(750, 320);
    ctx.moveTo(545, 292); ctx.lineTo(735, 292);
    ctx.stroke();

    // Floor: stone tiles with a clear centre line.
    const floor = ctx.createLinearGradient(0, groundY, 0, height);
    floor.addColorStop(0, '#4a3f55');
    floor.addColorStop(1, '#241f2e');
    ctx.fillStyle = floor;
    ctx.fillRect(0, groundY, width, height - groundY);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    for (let x = 0; x < width; x += 96) {
      ctx.fillRect(x, groundY, 2, height - groundY);
    }
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(0, groundY - 2, width, 3);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, groundY + 1, width, 4);

    // Paper lanterns, warm and still, at the floor's edge.
    for (const l of this.lanterns) {
      const flicker = 0.85 + Math.sin(this.time / 30 + l.x) * 0.08;
      ctx.fillStyle = `rgba(255, 170, 80, ${0.25 * flicker})`;
      ctx.beginPath();
      ctx.arc(l.x, l.y - 14, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff9a3d';
      ctx.beginPath();
      ctx.ellipse(l.x, l.y - 14, 11, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2a1c12';
      ctx.fillRect(l.x - 4, l.y - 32, 8, 5);
      ctx.fillRect(l.x - 4, l.y + 2, 8, 5);
    }
  }
}
