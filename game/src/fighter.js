// Ember Clash — one fighter: physics, moves and the state machine.
// One job: know where a fighter is, what they are doing, and what that does.

import { ARENA, FLOOR_Y, GRAVITY, MOVES, FIGHTERS } from './config.js';

export const STATES = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', BLOCK: 'block',
  PUNCH: 'punch', KICK: 'kick', SWEEP: 'sweep', SPECIAL: 'special',
  HIT: 'hit', KO: 'ko', WIN: 'win',
};

const ATTACK_STATE = { punch: STATES.PUNCH, kick: STATES.KICK, sweep: STATES.SWEEP, special: STATES.SPECIAL };

export class Fighter {
  constructor(id, side) {
    const def = FIGHTERS[id];
    this.id = id;
    this.def = def;
    this.name = def.name;
    this.side = side; // 'p1' | 'p2'
    this.x = side === 'p1' ? 380 : 900;
    this.y = FLOOR_Y; // feet
    this.vx = 0;
    this.vy = 0;
    this.facing = side === 'p1' ? 1 : -1;
    this.hp = 100;
    this.meter = 0;
    this.wins = 0;
    this.state = STATES.IDLE;
    this.stateFrame = 0;
    this.attackHasHit = false;
    this.pendingProjectile = false; // set when a fireball special reaches its active frame
    this.blocking = false;
    this.crouching = false;
    this.walkPhase = 0;
    this.width = 54; // body width for push-apart and hurtbox
    this.height = 196; // standing height
  }

  get onGround() { return this.y >= FLOOR_Y; }
  get busy() { return [STATES.PUNCH, STATES.KICK, STATES.SWEEP, STATES.SPECIAL, STATES.HIT].includes(this.state); }
  get attacking() { return [STATES.PUNCH, STATES.KICK, STATES.SWEEP, STATES.SPECIAL].includes(this.state); }
  get moveName() {
    return this.state === STATES.PUNCH ? 'punch'
      : this.state === STATES.KICK ? 'kick'
      : this.state === STATES.SWEEP ? 'sweep'
      : this.state === STATES.SPECIAL ? 'special' : null;
  }
  get move() { const m = this.moveName; return m ? MOVES[m] : null; }
  get inActiveFrames() {
    const move = this.move;
    if (!move) return false;
    return this.stateFrame >= move.startup && this.stateFrame < move.startup + move.active;
  }
  get attackReach() { const move = this.move; return move ? move.reach : 0; }
  get heightNow() { return this.crouching || this.state === STATES.BLOCK ? 150 : this.height; }

  resetForRound() {
    this.hp = 100;
    this.meter = Math.min(this.meter, 50); // keep at most half a meter between rounds
    this.x = this.side === 'p1' ? 380 : 900;
    this.y = FLOOR_Y;
    this.vx = 0; this.vy = 0;
    this.facing = this.side === 'p1' ? 1 : -1;
    this.state = STATES.IDLE;
    this.stateFrame = 0;
    this.attackHasHit = false;
    this.pendingProjectile = false;
    this.blocking = false;
    this.crouching = false;
  }

  startAttack(kind) {
    const move = MOVES[kind];
    if (!move) return false;
    if (kind === 'special' && this.meter < 50) return false;
    if (kind === 'special') this.meter -= 50;
    this.state = ATTACK_STATE[kind];
    this.stateFrame = 0;
    this.attackHasHit = false;
    this.pendingProjectile = false;
    this.vx = 0;
    return true;
  }

  takeHit(damage, knockback, hitstun, blocked) {
    if (this.state === STATES.KO) return;
    const taken = blocked ? 1 : Math.round(damage * this.def.damageTaken);
    this.hp = Math.max(0, this.hp - taken);
    if (blocked) {
      this.state = STATES.BLOCK;
      this.stateFrame = 0;
      this.vx = knockback * 0.4 * -this.facing;
      return taken;
    }
    this.state = STATES.HIT;
    this.stateFrame = 0;
    this.hitstunLeft = hitstun;
    this.vx = knockback * -this.facing;
    return taken;
  }

  knockOut() {
    this.state = STATES.KO;
    this.stateFrame = 0;
    this.vx = 0;
    this.vy = 0;
  }

  celebrate() {
    this.state = STATES.WIN;
    this.stateFrame = 0;
    this.vx = 0;
  }

  // Drive the fighter for one frame from a control object
  // {left, right, jump, block, punch, kick, sweep, special} (all booleans).
  update(ctrl, foe) {
    this.stateFrame++;
    this.faceFoe(foe);

    switch (this.state) {
      case STATES.KO:
      case STATES.WIN:
        this.vx = 0;
        break;

      case STATES.HIT: {
        if (this.stateFrame >= (this.hitstunLeft || 12)) {
          this.state = STATES.IDLE;
          this.stateFrame = 0;
          this.vx = 0;
        }
        break;
      }

      case STATES.PUNCH:
      case STATES.KICK:
      case STATES.SWEEP:
      case STATES.SPECIAL: {
        const move = this.move;
        if (this.state === STATES.SPECIAL && this.def.specialKind === 'dash' && this.inActiveFrames) {
          this.vx = 15 * this.facing; // Gale Dash lunges forward through the active frames
        } else if (this.state === STATES.SPECIAL && this.def.specialKind === 'fireball'
          && this.stateFrame === move.startup && !this.pendingProjectile) {
          this.pendingProjectile = true; // the match spawns the Ember Burst here
        }
        if (this.stateFrame >= move.startup + move.active + move.recovery) {
          this.state = STATES.IDLE;
          this.stateFrame = 0;
          this.vx = 0;
        }
        break;
      }

      default: { // idle / walk / jump / block: free movement
        this.blocking = false;
        this.crouching = false;
        if (this.onGround) {
          if (ctrl.block) {
            this.state = STATES.BLOCK;
            this.blocking = true;
            this.vx = 0;
          } else if (ctrl.left || ctrl.right) {
            const dir = ctrl.left ? -1 : 1;
            this.state = STATES.WALK;
            this.vx = dir * this.def.speed;
            // Walking into the foe pushes, never through: the match clamps separation.
            this.walkPhase += 0.22;
          } else {
            this.state = STATES.IDLE;
            this.vx = 0;
          }
          if (ctrl.jump) {
            this.state = STATES.JUMP;
            this.vy = this.def.jump;
            // Air physics below applies the velocity this same frame.
          } else if (ctrl.punch) this.startAttack('punch');
          else if (ctrl.sweep) this.startAttack('sweep');
          else if (ctrl.kick) this.startAttack('kick');
          else if (ctrl.special) this.startAttack('special');
        } else {
          this.state = STATES.JUMP;
        }
        break;
      }
    }

    // Air physics: gravity pulls the fighter back to the floor.
    if (!this.onGround || this.vy < 0) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= FLOOR_Y) { this.y = FLOOR_Y; this.vy = 0; if (this.state === STATES.JUMP) { this.state = STATES.IDLE; this.stateFrame = 0; } }
    }

    this.x += this.vx;
    if (this.x < ARENA.left) this.x = ARENA.left;
    if (this.x > ARENA.right) this.x = ARENA.right;
    // Friction on knockback while grounded.
    if (this.state === STATES.HIT && this.onGround) this.vx *= 0.82;
  }

  faceFoe(foe) {
    if (this.state === STATES.KO || this.state === STATES.WIN) return;
    if (!this.attacking) this.facing = foe.x >= this.x ? 1 : -1;
  }
}
