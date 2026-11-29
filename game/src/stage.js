// Ember Clash — the arena backdrop: dusk sky, mountains, gate and floor.
// One job: paint the stage behind the fighters, with a gentle parallax pan.

import { FLOOR_Y, VIEW } from './config.js';

function ridge(ctx, baseY, points, color, pan) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-40, VIEW.height);
  ctx.lineTo(-40, baseY + points[0]);
  for (let i = 0; i < points.length; i++) {
    ctx.lineTo(((i + 0.5) / points.length) * (VIEW.width + 80) - 40 + pan, baseY + points[i]);
  }
  ctx.lineTo(VIEW.width + 40, VIEW.height);
  ctx.closePath();
  ctx.fill();
}

export class Stage {
  constructor() {
    this.time = 0;
  }

  draw(ctx, camX, fighters) {
    this.time += 1;
    const w = VIEW.width;
    const h = VIEW.height;

    // Dusk sky.
    const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
    sky.addColorStop(0, '#241a3d');
    sky.addColorStop(0.45, '#5b2a52');
    sky.addColorStop(0.75, '#c65a3c');
    sky.addColorStop(1, '#f2a65a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, FLOOR_Y + 4);

    // Low sun and its glow.
    const sunX = 640 - camX * 6;
    const sunY = 330;
    const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 260);
    glow.addColorStop(0, 'rgba(255, 214, 130, 0.85)');
    glow.addColorStop(0.4, 'rgba(255, 150, 80, 0.35)');
    glow.addColorStop(1, 'rgba(255, 150, 80, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 260, sunY - 260, 520, 520);
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 58, 0, Math.PI * 2);
    ctx.fill();

    // Stars fading in at the top.
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    const stars = [[80, 60], [200, 30], [340, 80], [520, 44], [760, 70], [900, 34], [1060, 66], [1180, 40], [440, 110], [980, 110]];
    for (const [sx, sy] of stars) {
      const tw = 0.4 + 0.3 * Math.sin(this.time * 0.02 + sx);
      ctx.globalAlpha = tw;
      ctx.fillRect(sx, sy, 3, 3);
    }
    ctx.globalAlpha = 1;

    // Mountain ridges, far then near (parallax).
    ridge(ctx, 300, [0, -70, -20, -90, -40, -75, -10, -60, 0], '#4a2b52', -camX * 10);
    ridge(ctx, 380, [0, -50, -90, -30, -70, -20, -60, -10, 0], '#38203f', -camX * 18);

    // The great gate, silhouetted against the sun.
    const gx = 640 - camX * 26;
    ctx.fillStyle = '#2a1420';
    ctx.fillRect(gx - 150, 330, 300, 26); // top beam
    ctx.fillRect(gx - 130, 362, 260, 16); // second beam
    ctx.fillRect(gx - 118, 378, 20, 160); // left pillar
    ctx.fillRect(gx + 98, 378, 20, 160); // right pillar
    ctx.fillRect(gx - 150, 322, 300, 8);
    // Rope with hanging paper charms between the pillars.
    ctx.strokeStyle = '#2a1420';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(gx - 98, 388);
    ctx.quadraticCurveTo(gx, 420, gx + 98, 388);
    ctx.stroke();
    ctx.fillStyle = '#f5ead2';
    for (let i = -2; i <= 2; i++) {
      const cx = gx + i * 38;
      const cy = 388 + (1 - Math.abs(i) / 3) * 26;
      ctx.fillRect(cx - 4, cy, 8, 22);
    }

    // Paper lanterns on posts at the arena edges.
    this._lantern(ctx, 96 - camX * 30, 470, '#ffb347');
    this._lantern(ctx, 1184 - camX * 30, 470, '#ff7b54');

    // Wooden floor.
    const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, h);
    floor.addColorStop(0, '#7a5233');
    floor.addColorStop(0.12, '#5d3d24');
    floor.addColorStop(1, '#3a2415');
    ctx.fillStyle = floor;
    ctx.fillRect(0, FLOOR_Y, w, h - FLOOR_Y);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    for (let x = 40; x < w; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, FLOOR_Y);
      ctx.lineTo(x - 24, h);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 220, 160, 0.16)';
    ctx.beginPath();
    ctx.moveTo(0, FLOOR_Y + 2);
    ctx.lineTo(w, FLOOR_Y + 2);
    ctx.stroke();

    // Warm light pooling where the fighters stand.
    const pool = ctx.createRadialGradient(640, FLOOR_Y + 30, 20, 640, FLOOR_Y + 30, 560);
    pool.addColorStop(0, 'rgba(255, 190, 110, 0.14)');
    pool.addColorStop(1, 'rgba(255, 190, 110, 0)');
    ctx.fillStyle = pool;
    ctx.fillRect(0, FLOOR_Y, w, h - FLOOR_Y);
  }

  _lantern(ctx, x, y, color) {
    // Post.
    ctx.fillStyle = '#241408';
    ctx.fillRect(x - 5, y - 90, 10, 150);
    // Glowing paper lantern, gently swaying.
    const sway = Math.sin(this.time * 0.015 + x) * 3;
    const lx = x + sway;
    const glow = ctx.createRadialGradient(lx, y - 96, 4, lx, y - 96, 46);
    glow.addColorStop(0, 'rgba(255, 180, 90, 0.55)');
    glow.addColorStop(1, 'rgba(255, 180, 90, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 46, y - 142, 92, 92);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(lx, y - 96, 20, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(90, 30, 10, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(lx, y - 104, 20, 8, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(lx, y - 88, 20, 8, 0, 0, Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#241408';
    ctx.fillRect(lx - 8, y - 128, 16, 6);
    ctx.fillRect(lx - 8, y - 70, 16, 6);
  }
}
