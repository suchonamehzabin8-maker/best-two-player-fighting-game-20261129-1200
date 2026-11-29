// Ember Clash — the CPU opponent.
// One job: decide what player 2 does each frame when nobody is holding their keys.

export class AIController {
  constructor() {
    this.thinkCooldown = 0; // frames until the next decision
    this.plan = null; // {kind: 'approach'|'retreat'|'attack'|'block'|'jump'|'special', frames}
    this.reaction = 0;
  }

  reset() {
    this.thinkCooldown = 0;
    this.plan = null;
  }

  // Returns a control object in the same shape Input.player() returns.
  decide(me, foe) {
    const ctrl = { left: false, right: false, jump: false, block: false, punch: false, kick: false, sweep: false, special: false };
    if (me.state === 'ko' || me.state === 'win') return ctrl;

    const dist = Math.abs(foe.x - me.x);
    const toward = foe.x > me.x ? 'right' : 'left';
    const away = foe.x > me.x ? 'left' : 'right';
    const foeAttacking = foe.attacking;
    const foeInRange = foe.attacking && dist < foe.attackReach + 60;

    this.thinkCooldown--;
    if (this.thinkCooldown <= 0) {
      this.thinkCooldown = 14 + Math.floor(Math.random() * 18);
      const roll = Math.random();
      if (foeAttacking && foeInRange && roll < 0.45) {
        this.plan = { kind: 'block', frames: 20 + Math.floor(Math.random() * 15) };
      } else if (dist > 260 && roll < 0.3) {
        this.plan = { kind: 'jump', frames: 6 };
      } else if (dist < 95 && roll < 0.55) {
        this.plan = { kind: Math.random() < 0.55 ? 'punch' : 'kick', frames: 1 };
      } else if (dist < 130 && roll < 0.7) {
        this.plan = { kind: 'kick', frames: 1 };
      } else if (dist > 130 && dist < 240 && roll < 0.45) {
        this.plan = { kind: 'approach', frames: 25 };
      } else if (me.meter >= 50 && dist > 150 && roll < 0.5) {
        this.plan = { kind: 'special', frames: 1 };
      } else if (dist > 300) {
        this.plan = { kind: 'approach', frames: 30 };
      } else if (roll < 0.12) {
        this.plan = { kind: 'retreat', frames: 18 };
      } else {
        this.plan = { kind: 'approach', frames: 20 };
      }
    }

    if (!this.plan) return ctrl;
    const kind = this.plan.kind;
    this.plan.frames--;
    if (this.plan.frames <= 0) this.plan = null;

    switch (kind) {
      case 'approach': ctrl[toward] = true; break;
      case 'retreat': ctrl[away] = true; break;
      case 'block': ctrl.block = true; break;
      case 'jump': ctrl.jump = true; break;
      case 'punch': ctrl.punch = true; break;
      case 'kick': ctrl.kick = true; break;
      case 'special': ctrl.special = true; break;
      default: break;
    }
    return ctrl;
  }
}
