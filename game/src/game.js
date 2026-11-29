// Ember Clash — the match: rounds, timer, hits, projectiles, banners.
// One job: run one match from title screen to a declared winner.

import { FLOOR_Y, ROUND, VIEW } from './config.js';
import { Fighter, STATES } from './fighter.js';
import { AIController } from './ai.js';
import { Particles } from './particles.js';
import { Stage } from './stage.js';
import { Renderer } from './render.js';
import { SoundBank } from './audio.js';

export class Match {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stage = new Stage();
    this.renderer = new Renderer();
    this.particles = new Particles();
    this.sounds = new SoundBank();
    this.ai = new AIController();
    this.p1 = new Fighter('kaze', 'p1');
    this.p2 = new Fighter('rongo', 'p2');
    this.mode = 'versus'; // 'versus' | 'cpu' | 'demo' (attract: AI plays both sides)
    this.phase = 'title'; // title | intro | fight | roundEnd | matchEnd
    this.phaseFrame = 0;
    this.round = 1;
    this.timer = ROUND.timeSeconds * 60; // frames
    this.winner = null;
    this.roundWinner = null;
    this.projectiles = []; // {x, y, vx, owner, damage, life}
    this.hitstop = 0;
    this.shake = 0;
    this.paused = false;
    this.time = 0;
    this.frozen = false; // screenshot staging freezes the simulation
    this.demo = false;
  }

  startMatch(mode) {
    this.mode = mode;
    this.round = 1;
    this.p1.wins = 0;
    this.p2.wins = 0;
    this.p1.resetForRound();
    this.p2.resetForRound();
    this.particles.clear();
    this.projectiles = [];
    this.winner = null;
    this.phase = 'intro';
    this.phaseFrame = 0;
    this.timer = ROUND.timeSeconds * 60;
    this.ai.reset();
    this.sounds.select();
  }

  startRound() {
    this.p1.resetForRound();
    this.p2.resetForRound();
    this.particles.clear();
    this.projectiles = [];
    this.phase = 'intro';
    this.phaseFrame = 0;
    this.timer = ROUND.timeSeconds * 60;
    this.roundWinner = null;
  }

  update(input) {
    this.time++;
    this.renderer.time = this.time;
    if (this.frozen) return; // staged screenshot: render only

    if (input.anyKey) this.sounds.unlock();
    if (input.mute) this.sounds.toggleMute();
    if (input.pause && this.phase !== 'title') this.paused = !this.paused;
    if (this.paused) { input.endFrame(); return; }

    if (this.phase === 'title') {
      if (input.start2P) this.startMatch('versus');
      else if (input.startCPU) this.startMatch('cpu');
      input.endFrame();
      return;
    }

    if (this.phase === 'matchEnd') {
      this.particles.update();
      if (input.confirm) this.startMatch(this.mode);
      input.endFrame();
      return;
    }

    if (this.phase === 'intro') {
      this.phaseFrame++;
      if (this.phaseFrame === 1) this.sounds.bell();
      if (this.phaseFrame >= ROUND.introFrames) {
        this.phase = 'fight';
        this.phaseFrame = 0;
        this.sounds.bell();
      }
      input.endFrame();
      return;
    }

    if (this.phase === 'roundEnd') {
      this.phaseFrame++;
      this.particles.update();
      if (this.phaseFrame >= ROUND.endFrames) {
        if (this.winner) {
          this.phase = 'matchEnd';
          this.phaseFrame = 0;
        } else {
          this.round++;
          this.startRound();
        }
      }
      input.endFrame();
      return;
    }

    // ---- fight phase ----
    if (this.hitstop > 0) {
      this.hitstop--;
      input.endFrame();
      return;
    }
    if (this.shake > 0) this.shake--;

    this.timer--;
    if (this.timer <= 0) {
      this.endRound(this.p1.hp === this.p2.hp ? null : this.p1.hp > this.p2.hp ? this.p1 : this.p2, 'TIME UP');
      input.endFrame();
      return;
    }

    const c1 = this.mode === 'demo' ? this.ai.decide(this.p1, this.p2) : input.player('p1');
    const c2 = this.mode === 'cpu' || this.mode === 'demo' ? this.ai.decide(this.p2, this.p1) : input.player('p2');

    this.p1.update(c1, this.p2);
    this.p2.update(c2, this.p1);
    this.separateFighters();
    this.resolveHits();
    this.updateProjectiles();
    this.particles.update();
    input.endFrame();
  }

  // Fighters cannot pass through each other: push them apart to body width.
  separateFighters() {
    const minGap = 52;
    const gap = this.p2.x - this.p1.x;
    if (Math.abs(gap) < minGap && this.p1.onGround && this.p2.onGround) {
      const push = (minGap - Math.abs(gap)) / 2;
      const dir = gap >= 0 ? 1 : -1;
      this.p1.x -= push * dir;
      this.p2.x += push * dir;
      this.p1.x = Math.max(70, Math.min(1210, this.p1.x));
      this.p2.x = Math.max(70, Math.min(1210, this.p2.x));
    }
  }

  resolveHits() {
    for (const [attacker, defender] of [[this.p1, this.p2], [this.p2, this.p1]]) {
      if (!attacker.attacking || !attacker.inActiveFrames || attacker.attackHasHit) continue;
      if (defender.state === STATES.KO) continue;
      const reach = attacker.attackReach;
      const dist = Math.abs(defender.x - attacker.x);
      const facingRight = (defender.x - attacker.x) * attacker.facing > 0;
      const heightOk = attacker.moveName !== 'sweep' || defender.onGround;
      if (!facingRight || dist > reach + defender.width / 2 || !heightOk) continue;

      const move = attacker.move;
      const blocked = defender.blocking && defender.onGround && defender.facing === -attacker.facing;
      const dealt = defender.takeHit(
        attacker.moveName === 'punch' ? attacker.def.punchDamage
          : attacker.moveName === 'kick' ? attacker.def.kickDamage
          : move.damage,
        move.knockback, move.hitstun, blocked,
      );
      attacker.attackHasHit = true;
      attacker.meter = Math.min(100, attacker.meter + move.meter);
      defender.meter = Math.min(100, defender.meter + (blocked ? 3 : 9));
      const hx = defender.x - defender.facing * 20;
      const hy = defender.y - 130;
      if (blocked) {
        this.particles.sparks(hx, hy, '#9fd8ff', 8, 5);
        this.sounds.block();
        this.hitstop = 3;
      } else {
        this.particles.sparks(hx, hy, '#ffd94d', 16, 8);
        this.particles.damageText(hx, hy - 30, `-${dealt}`, '#ffd94d');
        if (attacker.moveName === 'kick' || attacker.moveName === 'special') this.particles.ring(hx, hy, '#ffffff');
        if (attacker.moveName === 'special') this.particles.embers(hx, hy, '#ff7b2e', 20);
        this.sounds[attacker.moveName === 'kick' ? 'kick' : attacker.moveName === 'special' ? 'special' : 'punch']();
        this.hitstop = attacker.moveName === 'special' ? 8 : 5;
        this.shake = attacker.moveName === 'special' ? 10 : 5;
      }
      if (defender.hp <= 0) this.endRound(attacker, 'K.O.!');
    }
  }

  updateProjectiles() {
    // Spawn a fireball the moment Rongo's special reaches its active frame.
    for (const f of [this.p1, this.p2]) {
      if (f.pendingProjectile) {
        f.pendingProjectile = false;
        this.projectiles.push({
          x: f.x + f.facing * 70, y: f.y - 130, vx: f.facing * 11,
          owner: f, damage: 14, life: 90,
        });
        this.particles.embers(f.x + f.facing * 70, f.y - 130, '#ff8c2e', 12);
        this.sounds.fireball();
      }
    }
    for (const pr of this.projectiles) {
      pr.x += pr.vx;
      pr.life--;
      if (Math.random() < 0.6) this.particles.embers(pr.x, pr.y, '#ff9a3c', 1);
      const foe = pr.owner === this.p1 ? this.p2 : this.p1;
      const blocked = foe.blocking && foe.onGround && foe.facing === -pr.vx / Math.abs(pr.vx);
      if (Math.abs(foe.x - pr.x) < 42 && pr.y > foe.y - foe.heightNow && pr.y < foe.y + 10 && foe.state !== STATES.KO) {
        const dealt = foe.takeHit(pr.damage, 8, 18, blocked);
        if (blocked) { this.particles.sparks(pr.x, pr.y, '#9fd8ff', 8, 5); this.sounds.block(); }
        else {
          this.particles.sparks(pr.x, pr.y, '#ff7b2e', 16, 8);
          this.particles.damageText(pr.x, pr.y - 30, `-${dealt}`, '#ff9a3c');
          this.sounds.kick();
          this.hitstop = 5;
          this.shake = 6;
          if (foe.hp <= 0) this.endRound(pr.owner, 'K.O.!');
        }
        pr.life = 0;
      }
    }
    this.projectiles = this.projectiles.filter((pr) => pr.life > 0 && pr.x > 20 && pr.x < 1260);
  }

  endRound(winner, reason) {
    this.roundWinner = winner;
    if (winner) {
      winner.wins++;
      const loser = winner === this.p1 ? this.p2 : this.p1;
      loser.knockOut();
      winner.celebrate();
      this.sounds.ko();
      this.particles.ring(loser.x, loser.y - 60, '#ff5a3c');
      this.particles.embers(loser.x, loser.y - 80, '#ff7b2e', 26);
      this.shake = 14;
      if (winner.wins >= ROUND.winsToTakeMatch) {
        this.winner = winner;
        this.sounds.roundWin();
      }
    } else {
      this.sounds.bell(); // a draw on time: nobody takes the round
    }
    this.endReason = reason;
    this.phase = 'roundEnd';
    this.phaseFrame = 0;
  }

  render() {
    const ctx = this.ctx;
    const midX = (this.p1.x + this.p2.x) / 2;
    const camX = (midX - 640) / 640; // gentle parallax pan toward the action
    const shakeX = this.shake > 0 ? (Math.random() - 0.5) * this.shake : 0;
    const shakeY = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 0.6 : 0;

    ctx.save();
    ctx.translate(shakeX, shakeY);
    this.stage.draw(ctx, camX, [this.p1, this.p2]);

    if (this.phase === 'title') {
      this.renderer.drawTitle(ctx, null);
      ctx.restore();
      return;
    }

    // Fighters: the one further back draws first.
    const back = this.p1.y > this.p2.y ? this.p1 : this.p2;
    const front = back === this.p1 ? this.p2 : this.p1;
    this.renderer.drawFighter(ctx, back);
    this.renderer.drawFighter(ctx, front);
    for (const pr of this.projectiles) this.renderer.drawProjectile(ctx, pr);
    this.particles.draw(ctx);
    this.renderer.drawHUD(ctx, this);

    if (this.phase === 'intro') {
      const t = this.phaseFrame;
      if (t < 55) this.renderer.banner(ctx, `ROUND ${this.round}`, `${this.p1.name}  VS  ${this.p2.name}`, '#ffffff');
      else this.renderer.banner(ctx, 'FIGHT!', '', '#ffd94d');
    } else if (this.phase === 'roundEnd') {
      const reason = this.endReason || 'K.O.!';
      if (this.roundWinner) this.renderer.banner(ctx, reason, `${this.roundWinner.name} takes Round ${this.round}`, reason === 'K.O.!' ? '#ff5a3c' : '#ffd94d');
      else this.renderer.banner(ctx, reason, 'A draw — no round awarded', '#ffd94d');
    } else if (this.phase === 'matchEnd') {
      this.renderer.drawMatchEnd(ctx, this);
    }
    if (this.paused) this.renderer.drawPaused(ctx);
    ctx.restore();
  }
}
