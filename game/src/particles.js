// Ember Clash — hit sparks, dust, embers and floating damage numbers.
// One job: spawn, move and draw the short-lived effects of a fight.

export class Particles {
  constructor() {
    this.list = []; // {x, y, vx, vy, life, maxLife, size, color, kind, gravity}
    this.texts = []; // {x, y, life, text, color, size}
  }

  _add(p) { this.list.push({ life: p.life, maxLife: p.life, gravity: 0.25, ...p }); }

  sparks(x, y, color, count = 14, power = 7) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (0.3 + Math.random() * 0.7) * power;
      this._add({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.5, life: 14 + Math.random() * 12, size: 2 + Math.random() * 3, color, kind: 'spark' });
    }
  }

  dust(x, y, count = 8) {
    for (let i = 0; i < count; i++) {
      this._add({ x: x + (Math.random() - 0.5) * 40, y: y - Math.random() * 6, vx: (Math.random() - 0.5) * 2.4, vy: -0.4 - Math.random() * 1.2, life: 22 + Math.random() * 14, size: 4 + Math.random() * 5, color: '#cbb59a', kind: 'dust', gravity: 0.02 });
    }
  }

  embers(x, y, color, count = 18) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1 + Math.random() * 5;
      this._add({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2.5, life: 26 + Math.random() * 22, size: 2.5 + Math.random() * 3.5, color, kind: 'ember', gravity: 0.12 });
    }
  }

  ring(x, y, color) {
    this._add({ x, y, vx: 0, vy: 0, life: 26, size: 8, color, kind: 'ring', gravity: 0 });
  }

  damageText(x, y, text, color = '#ffffff') {
    this.texts.push({ x, y, life: 40, text, color, size: 26 });
  }

  clear() { this.list.length = 0; this.texts.length = 0; }

  update() {
    for (const p of this.list) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.96;
      p.life--;
    }
    this.list = this.list.filter((p) => p.life > 0);
    for (const t of this.texts) { t.y -= 1.1; t.life--; }
    this.texts = this.texts.filter((t) => t.life > 0);
  }

  draw(ctx) {
    for (const p of this.list) {
      const a = Math.max(0, p.life / p.maxLife);
      if (p.kind === 'ring') {
        const r = p.size + (p.maxLife - p.life) * 9;
        ctx.globalAlpha = a * 0.9;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'dust') {
        ctx.globalAlpha = a * 0.45;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 + (1 - a) * 0.8), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a + 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    for (const t of this.texts) {
      ctx.globalAlpha = Math.min(1, t.life / 18);
      ctx.font = `900 ${t.size}px 'Trebuchet MS', Verdana, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#1a0e08';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }
}
