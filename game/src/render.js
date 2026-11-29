// Ember Clash — everything the player sees: fighters, HUD, banners, title screen.
// One job: draw the current match state onto the canvas.

import { FLOOR_Y, VIEW } from './config.js';

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// Pose = joint offsets in fighter-local space, facing +x. Feet at (0, 0).
function poseFor(f, time) {
  const t = time * 0.06;
  const idleBob = Math.sin(t + (f.side === 'p1' ? 0 : 1.3)) * 2.5;
  const p = {
    hipY: -96, lean: 4, headX: 8, headY: -180,
    footF: [26, 0], footB: [-26, 0], kneeF: [16, -48], kneeB: [-14, -48],
    handF: [34, -118], handB: [6, -112], elbowF: [26, -138], elbowB: [-2, -132],
  };
  switch (f.state) {
    case 'idle':
      p.hipY = -96 + idleBob;
      p.headY = -180 + idleBob;
      p.handF = [34 + Math.sin(t) * 2, -118 + idleBob];
      p.handB = [6, -112 + idleBob];
      break;
    case 'walk': {
      const s = Math.sin(f.walkPhase);
      const c = Math.cos(f.walkPhase);
      p.footF = [26 + s * 16, -Math.max(0, c) * 7];
      p.footB = [-26 - s * 16, -Math.max(0, -c) * 7];
      p.kneeF = [16 + s * 8, -48];
      p.kneeB = [-14 - s * 8, -48];
      p.hipY = -96 + Math.abs(s) * 2;
      p.handF = [34 - s * 6, -118];
      p.handB = [6 + s * 6, -112];
      break;
    }
    case 'jump':
      p.footF = [24, -42]; p.footB = [-16, -30];
      p.kneeF = [20, -58]; p.kneeB = [-12, -52];
      p.hipY = -88; p.headY = -172;
      p.handF = [30, -158]; p.handB = [-4, -152];
      p.elbowF = [24, -142]; p.elbowB = [-2, -138];
      break;
    case 'block':
      p.hipY = -84; p.headY = -168; p.lean = 8;
      p.handF = [46, -132]; p.handB = [42, -104];
      p.elbowF = [30, -138]; p.elbowB = [26, -118];
      p.footF = [30, 0]; p.footB = [-30, 0];
      break;
    case 'punch': {
      const move = f.move;
      const k = move ? Math.min(1, Math.max(0, (f.stateFrame - move.startup + 1) / Math.max(1, move.active))) : 0;
      const ext = f.stateFrame < move.startup ? (f.stateFrame / move.startup) * 0.35 : (k < 1 ? 0.35 + k * 0.65 : 1 - (f.stateFrame - move.startup - move.active) / move.recovery * 0.6);
      p.lean = 16; p.headX = 14;
      p.handF = [34 + ext * 62, -126];
      p.elbowF = [30 + ext * 30, -132];
      p.handB = [2, -108]; p.elbowB = [-8, -124];
      p.footF = [32, 0]; p.footB = [-30, 0];
      break;
    }
    case 'kick': {
      const move = f.move;
      const k = move ? Math.min(1, Math.max(0, (f.stateFrame - move.startup + 1) / Math.max(1, move.active))) : 0;
      const ext = f.stateFrame < move.startup ? (f.stateFrame / move.startup) * 0.3 : (k < 1 ? 0.3 + k * 0.7 : 1 - (f.stateFrame - move.startup - move.active) / move.recovery * 0.6);
      p.lean = 10; p.headX = 12; p.hipY = -94;
      p.footF = [26 + ext * 84, -58 - ext * 8];
      p.kneeF = [18 + ext * 42, -62];
      p.footB = [-20, 0]; p.kneeB = [-12, -48];
      p.handF = [10, -140]; p.handB = [-14, -120];
      p.elbowF = [16, -132]; p.elbowB = [-6, -128];
      break;
    }
    case 'sweep': {
      const move = f.move;
      const k = move ? Math.min(1, Math.max(0, (f.stateFrame - move.startup + 1) / Math.max(1, move.active))) : 0;
      const ext = f.stateFrame < move.startup ? (f.stateFrame / move.startup) * 0.3 : (k < 1 ? 0.3 + k * 0.7 : 1 - (f.stateFrame - move.startup - move.active) / move.recovery * 0.6);
      p.hipY = -58; p.headY = -142; p.lean = 18; p.headX = 16;
      p.footF = [20 + ext * 82, -4];
      p.kneeF = [16 + ext * 40, -26];
      p.footB = [-34, 0]; p.kneeB = [-20, -28];
      p.handF = [30, -84]; p.handB = [-6, -70];
      p.elbowF = [20, -96]; p.elbowB = [-10, -84];
      break;
    }
    case 'special': {
      const move = f.move;
      const windup = move ? Math.min(1, f.stateFrame / move.startup) : 1;
      if (f.def.specialKind === 'dash') {
        p.lean = 8 + windup * 16; p.headX = 12 + windup * 6; p.hipY = -92;
        p.handF = [34 + windup * 44, -128]; p.handB = [26 + windup * 36, -104];
        p.elbowF = [30 + windup * 18, -134]; p.elbowB = [22 + windup * 14, -116];
        p.footF = [44, 0]; p.footB = [-40, 0];
        p.kneeF = [28, -46]; p.kneeB = [-26, -46];
      } else {
        p.lean = 10; p.headX = 12;
        p.handF = [40 + windup * 26, -134]; p.handB = [36 + windup * 26, -110];
        p.elbowF = [28 + windup * 12, -136]; p.elbowB = [24 + windup * 10, -118];
        p.footF = [30, 0]; p.footB = [-28, 0];
      }
      break;
    }
    case 'hit':
      p.lean = -20; p.headX = -6; p.headY = -176;
      p.hipY = -94;
      p.handF = [26, -168]; p.handB = [-8, -164];
      p.elbowF = [22, -148]; p.elbowB = [-4, -146];
      p.footF = [34, 0]; p.footB = [-30, 0];
      break;
    case 'win': {
      const bounce = Math.abs(Math.sin(time * 0.09)) * -8;
      p.hipY = -96 + bounce; p.headY = -180 + bounce;
      p.handF = [22, -214 + bounce]; p.handB = [-12, -210 + bounce];
      p.elbowF = [26, -176]; p.elbowB = [-8, -172];
      break;
    }
    default:
      break;
  }
  return p;
}

export class Renderer {
  constructor() {
    this.time = 0;
  }

  drawFighter(ctx, f) {
    const def = f.def;
    const bob = f.state === 'ko' ? 0 : Math.sin(this.time * 0.06) * 0;
    void bob;
    // Ground shadow.
    const shadowW = f.state === 'ko' ? 95 : 62;
    const squash = f.onGround ? 1 : Math.max(0.4, 1 - (FLOOR_Y - f.y) / 420);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(f.x, FLOOR_Y + 8, shadowW * squash, 9 * squash, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.facing, 1);

    if (f.state === 'ko') {
      this._drawKO(ctx, f);
      ctx.restore();
      return;
    }

    const p = poseFor(f, this.time);
    const hip = [0, p.hipY];
    const shoulder = [p.lean, p.hipY - 62];

    // Back leg, back arm (darker shade).
    limb(ctx, hip[0], hip[1], p.kneeB[0], p.kneeB[1], 15, def.dark);
    limb(ctx, p.kneeB[0], p.kneeB[1], p.footB[0], p.footB[1], 13, def.dark);
    limb(ctx, shoulder[0], shoulder[1], p.elbowB[0], p.elbowB[1], 12, def.dark);
    limb(ctx, p.elbowB[0], p.elbowB[1], p.handB[0], p.handB[1], 11, def.skin);

    // Torso: gi top.
    limb(ctx, hip[0], hip[1], shoulder[0], shoulder[1], 34, def.color);
    // Belt.
    ctx.strokeStyle = def.dark;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(hip[0] - 16, hip[1] - 2);
    ctx.lineTo(hip[0] + 16, hip[1] - 2);
    ctx.stroke();
    // Chest emblem.
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(shoulder[0] - 2, shoulder[1] + 16, 7, 0, Math.PI * 2);
    ctx.fill();

    // Front leg, front arm.
    limb(ctx, hip[0], hip[1], p.kneeF[0], p.kneeF[1], 16, def.color);
    limb(ctx, p.kneeF[0], p.kneeF[1], p.footF[0], p.footF[1], 14, def.color);
    // Feet.
    ctx.fillStyle = '#1d1410';
    ctx.beginPath();
    ctx.ellipse(p.footF[0] + 4, p.footF[1] - 2, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(p.footB[0] - 2, p.footB[1] - 2, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, shoulder[0], shoulder[1], p.elbowF[0], p.elbowF[1], 13, def.color);
    limb(ctx, p.elbowF[0], p.elbowF[1], p.handF[0], p.handF[1], 12, def.skin);
    // Fist wrap.
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(p.handF[0], p.handF[1], 8, 0, Math.PI * 2);
    ctx.fill();

    // Head.
    const hx = shoulder[0] + p.headX - p.lean;
    const hy = shoulder[1] + (p.headY - (p.hipY - 62));
    ctx.fillStyle = def.skin;
    ctx.beginPath();
    ctx.arc(hx, hy, 17, 0, Math.PI * 2);
    ctx.fill();
    // Hair.
    ctx.fillStyle = def.hair;
    ctx.beginPath();
    ctx.arc(hx - 2, hy - 5, 16, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    ctx.fillRect(hx - 18, hy - 10, 10, 14);
    // Eye.
    ctx.fillStyle = '#14100c';
    ctx.fillRect(hx + 8, hy - 4, 4, 4);
    // Kaze's headband with trailing ribbons; Rongo's shoulder pads.
    if (f.id === 'kaze') {
      ctx.fillStyle = def.accent;
      ctx.fillRect(hx - 17, hy - 12, 34, 6);
      const wave = Math.sin(this.time * 0.12) * 4;
      ctx.strokeStyle = def.accent;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(hx - 16, hy - 9);
      ctx.quadraticCurveTo(hx - 34, hy - 6 + wave, hx - 46, hy + 2 + wave);
      ctx.stroke();
    } else {
      ctx.fillStyle = def.dark;
      ctx.beginPath();
      ctx.arc(shoulder[0] + 2, shoulder[1] + 2, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(shoulder[0] + 2, shoulder[1] + 2, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Special glow in the hands while casting a fireball.
    if (f.state === 'special' && f.def.specialKind === 'fireball') {
      const glowR = 10 + Math.min(1, f.stateFrame / 12) * 16;
      const g = ctx.createRadialGradient(p.handF[0], p.handF[1], 2, p.handF[0], p.handF[1], glowR * 2);
      g.addColorStop(0, 'rgba(255, 230, 120, 0.95)');
      g.addColorStop(0.5, 'rgba(255, 120, 40, 0.6)');
      g.addColorStop(1, 'rgba(255, 80, 20, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.handF[0], p.handF[1], glowR * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Wind streaks on a Gale Dash.
    if (f.state === 'special' && f.def.specialKind === 'dash' && f.inActiveFrames) {
      ctx.strokeStyle = 'rgba(180, 255, 240, 0.7)';
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        const yy = p.hipY - 20 - i * 22;
        ctx.beginPath();
        ctx.moveTo(-30 - i * 14, yy);
        ctx.lineTo(-95 - i * 18, yy + 4);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _drawKO(ctx, f) {
    const def = f.def;
    // Lying flat on the floor, head away from the foe.
    const dir = -1; // body extends backwards from the feet
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.ellipse(dir * 62, -14, 62, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs sprawled.
    limb(ctx, dir * 8, -12, dir * 34, -4, 14, def.color);
    limb(ctx, dir * 8, -16, dir * 30, -22, 13, def.dark);
    // Head.
    ctx.fillStyle = def.skin;
    ctx.beginPath();
    ctx.arc(dir * 128, -16, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.hair;
    ctx.beginPath();
    ctx.arc(dir * 128 - 2, -22, 15, Math.PI * 0.9, Math.PI * 2.1);
    ctx.fill();
    // Dazed swirl above the head.
    const swirl = this.time * 0.08;
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const a = swirl + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(dir * 128 + Math.cos(a) * 12, -44 + Math.sin(a) * 5, 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Arm flung out.
    limb(ctx, dir * 40, -18, dir * 66, -34, 11, def.skin);
  }

  drawProjectile(ctx, pr) {
    const g = ctx.createRadialGradient(pr.x, pr.y, 2, pr.x, pr.y, 30);
    g.addColorStop(0, 'rgba(255, 240, 160, 1)');
    g.addColorStop(0.4, 'rgba(255, 140, 40, 0.85)');
    g.addColorStop(1, 'rgba(255, 60, 10, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c2';
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  drawHUD(ctx, game) {
    const { p1, p2, timer, round } = game;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    this._healthBar(ctx, 40, 26, 520, 30, p1.hp, '#2ec4b6', false, p1);
    this._healthBar(ctx, 720, 26, 520, 30, p2.hp, '#e4572e', true, p2);

    // Names and round pips.
    ctx.font = "900 26px 'Trebuchet MS', Verdana, sans-serif";
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 6;
    ctx.fillText('KAZE', 44, 92);
    ctx.textAlign = 'right';
    ctx.fillText('RONGO', 1236, 92);
    ctx.textAlign = 'left';
    this._pips(ctx, 44, 102, p1.wins);
    this._pips(ctx, 1196, 102, p2.wins, true);

    // Timer disc.
    ctx.fillStyle = '#1d1420';
    ctx.beginPath();
    ctx.arc(640, 56, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd98a';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#ffd98a';
    ctx.font = "900 34px 'Trebuchet MS', Verdana, sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, Math.ceil(timer / 60))), 640, 68);

    // Round label under the timer.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = "700 15px 'Trebuchet MS', Verdana, sans-serif";
    ctx.fillText(`ROUND ${round}`, 640, 116);
    ctx.shadowBlur = 0;

    // Meters.
    this._meterBar(ctx, 40, 62, 240, 10, p1.meter, '#2ec4b6', false);
    this._meterBar(ctx, 1000, 62, 240, 10, p2.meter, '#e4572e', true);
    // Player tags.
    ctx.fillStyle = '#2ec4b6';
    ctx.font = "900 15px 'Trebuchet MS', Verdana, sans-serif";
    ctx.fillText('P1', 44, 128);
    ctx.fillStyle = '#e4572e';
    ctx.textAlign = 'right';
    ctx.fillText(game.mode === 'cpu' ? 'CPU' : 'P2', 1236, 128);
    ctx.textAlign = 'left';

    // Controls footer during a fight.
    if (game.phase === 'fight' || game.phase === 'intro' || game.phase === 'roundEnd') {
      ctx.fillStyle = 'rgba(10, 8, 16, 0.55)';
      ctx.fillRect(0, 684, VIEW.width, 36);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = "700 14px 'Trebuchet MS', Verdana, sans-serif";
      ctx.textAlign = 'center';
      ctx.fillText('P1 — A/D move · W jump · S block · F punch · G kick · H special      |      P2 — ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special      |      M mute · P pause', 640, 707);
      ctx.textAlign = 'left';
    }
  }

  _healthBar(ctx, x, y, w, h, hp, color, flip, fighter) {
    ctx.fillStyle = 'rgba(10, 8, 16, 0.72)';
    ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    ctx.fillStyle = '#3a1520';
    ctx.fillRect(x, y, w, h);
    const frac = Math.max(0, hp / 100);
    const fw = w * frac;
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, color);
    grad.addColorStop(1, '#ffe9a8');
    ctx.fillStyle = grad;
    if (flip) ctx.fillRect(x + w - fw, y, fw, h);
    else ctx.fillRect(x, y, fw, h);
    // Low-health pulse.
    if (hp <= 25 && hp > 0) {
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(this.time * 0.25);
      ctx.fillStyle = '#ff2e2e';
      ctx.fillRect(flip ? x + w - fw : x, y, fw, h);
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
    // Damage flash number near the bar is drawn by particles instead.
    void fighter;
  }

  _meterBar(ctx, x, y, w, h, meter, color, flip) {
    ctx.fillStyle = 'rgba(10, 8, 16, 0.6)';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#241a2e';
    ctx.fillRect(x, y, w, h);
    const fw = (w * Math.min(100, meter)) / 100;
    ctx.fillStyle = meter >= 50 ? '#ffd94d' : color;
    if (flip) ctx.fillRect(x + w - fw, y, fw, h);
    else ctx.fillRect(x, y, fw, h);
    if (meter >= 50) {
      ctx.font = "900 13px 'Trebuchet MS', Verdana, sans-serif";
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1d1420';
      const label = '★ SPECIAL READY';
      if (flip) {
        ctx.textAlign = 'right';
        ctx.strokeText(label, x - 10, y + h);
        ctx.fillStyle = '#ffd94d';
        ctx.fillText(label, x - 10, y + h);
      } else {
        ctx.textAlign = 'left';
        ctx.strokeText(label, x + w + 10, y + h);
        ctx.fillStyle = '#ffd94d';
        ctx.fillText(label, x + w + 10, y + h);
      }
      ctx.textAlign = 'left';
    }
  }

  _pips(ctx, x, y, wins, rightAlign = false) {
    for (let i = 0; i < 2; i++) {
      const px = rightAlign ? x - i * 26 : x + i * 26;
      ctx.fillStyle = i < wins ? '#ffd94d' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(px, y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  banner(ctx, text, sub, color = '#ffd94d') {
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 18;
    ctx.font = "900 92px 'Trebuchet MS', Verdana, sans-serif";
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#1a0e08';
    ctx.strokeText(text, 640, 330);
    ctx.fillStyle = color;
    ctx.fillText(text, 640, 330);
    if (sub) {
      ctx.font = "700 28px 'Trebuchet MS', Verdana, sans-serif";
      ctx.lineWidth = 6;
      ctx.strokeText(sub, 640, 378);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(sub, 640, 378);
    }
    ctx.shadowBlur = 0;
    ctx.textAlign = 'left';
  }

  drawTitle(ctx, selected) {
    ctx.textAlign = 'center';
    // Logo.
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 22;
    ctx.font = "900 104px 'Trebuchet MS', Verdana, sans-serif";
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#1a0e08';
    ctx.strokeText('EMBER CLASH', 640, 168);
    const grad = ctx.createLinearGradient(320, 80, 960, 180);
    grad.addColorStop(0, '#2ec4b6');
    grad.addColorStop(0.5, '#ffd94d');
    grad.addColorStop(1, '#e4572e');
    ctx.fillStyle = grad;
    ctx.fillText('EMBER CLASH', 640, 168);
    ctx.font = "700 26px 'Trebuchet MS', Verdana, sans-serif";
    ctx.lineWidth = 6;
    ctx.strokeText('A TWO-PLAYER FIGHTING GAME', 640, 212);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('A TWO-PLAYER FIGHTING GAME', 640, 212);
    ctx.shadowBlur = 0;

    // Fighter cards.
    this._fighterCard(ctx, 330, 260, 'KAZE', 'the Gale Monk', '#2ec4b6', 'Fast · Gale Dash special', 'P1 — A/D/W/S · F punch · G kick · H special');
    this._fighterCard(ctx, 950, 260, 'RONGO', 'the Ember Brawler', '#e4572e', 'Heavy · Ember Burst fireball', 'P2 — Arrows · , punch · . kick · / special');

    // Mode select.
    ctx.textAlign = 'center';
    const pulse = 0.75 + 0.25 * Math.sin(this.time * 0.08);
    ctx.globalAlpha = pulse;
    ctx.font = "900 30px 'Trebuchet MS', Verdana, sans-serif";
    ctx.fillStyle = '#ffd94d';
    ctx.fillText('PRESS  1 — TWO PLAYERS      2 — VS CPU', 640, 560);
    ctx.globalAlpha = 1;
    ctx.font = "700 18px 'Trebuchet MS', Verdana, sans-serif";
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('Best of 3 rounds · 60 second timer · First to 2 round wins takes the match', 640, 596);
    ctx.fillText('Block with S / ↓ — a blocked hit only chips 1 damage · Landing hits builds meter for your special', 640, 624);
    ctx.textAlign = 'left';
    void selected;
  }

  _fighterCard(ctx, cx, y, name, title, color, perk, controls) {
    ctx.fillStyle = 'rgba(10, 8, 16, 0.62)';
    ctx.fillRect(cx - 210, y, 420, 210);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - 210, y, 420, 210);
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.font = "900 44px 'Trebuchet MS', Verdana, sans-serif";
    ctx.fillText(name, cx, y + 58);
    ctx.fillStyle = '#ffffff';
    ctx.font = "700 19px 'Trebuchet MS', Verdana, sans-serif";
    ctx.fillText(title, cx, y + 90);
    ctx.fillStyle = '#ffd94d';
    ctx.font = "700 17px 'Trebuchet MS', Verdana, sans-serif";
    ctx.fillText(perk, cx, y + 122);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = "700 15px 'Trebuchet MS', Verdana, sans-serif";
    ctx.fillText(controls, cx, y + 158);
    ctx.fillText('Health 100 · Punch 6 · Kick 10 · Special 16', cx, y + 184);
    ctx.textAlign = 'left';
  }

  drawMatchEnd(ctx, game) {
    ctx.fillStyle = 'rgba(10, 8, 16, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const winner = game.winner;
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 20;
    ctx.font = "900 96px 'Trebuchet MS', Verdana, sans-serif";
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#1a0e08';
    ctx.strokeText('K.O.!', 640, 250);
    ctx.fillStyle = '#ff5a3c';
    ctx.fillText('K.O.!', 640, 250);
    ctx.font = "900 64px 'Trebuchet MS', Verdana, sans-serif";
    ctx.lineWidth = 9;
    ctx.strokeText(`${winner.name} WINS`, 640, 340);
    ctx.fillStyle = winner.def.color;
    ctx.fillText(`${winner.name} WINS`, 640, 340);
    ctx.font = "700 26px 'Trebuchet MS', Verdana, sans-serif";
    ctx.lineWidth = 5;
    ctx.strokeText(`${winner.name} takes the match ${winner.wins} — ${winner === game.p1 ? game.p2.wins : game.p1.wins}`, 640, 392);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${winner.name} takes the match ${winner.wins} — ${winner === game.p1 ? game.p2.wins : game.p1.wins}`, 640, 392);
    const pulse = 0.7 + 0.3 * Math.sin(this.time * 0.09);
    ctx.globalAlpha = pulse;
    ctx.font = "900 28px 'Trebuchet MS', Verdana, sans-serif";
    ctx.fillStyle = '#ffd94d';
    ctx.fillText('PRESS ENTER — REMATCH', 640, 480);
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.textAlign = 'left';
  }

  drawPaused(ctx) {
    ctx.fillStyle = 'rgba(10, 8, 16, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    this.banner(ctx, 'PAUSED', 'Press P to resume', '#ffffff');
  }
}
