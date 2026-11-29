// Ember Clash — shared constants for the arena, the fighters and the match.
// One job: hold the numbers every other module reads, so tuning lives here.

export const VIEW = { width: 1280, height: 720 };
export const FLOOR_Y = 612; // y of the arena floor (fighters' feet rest here)
export const ARENA = { left: 70, right: 1210 }; // walkable x range
export const GRAVITY = 0.9;
export const JUMP_VELOCITY = -16.5;
export const WALK_SPEED = 4.4;

export const ROUND = {
  timeSeconds: 60,
  winsToTakeMatch: 2,
  introFrames: 100, // "ROUND 1 ... FIGHT!" banner time
  endFrames: 110, // time the K.O. / TIME UP banner stays up
  koSlowFrames: 45, // slow-motion frames after a KO before the banner
};

export const METER = { max: 100, gainOnHit: 9, gainOnDeal: 7, gainOnBlock: 3, specialCost: 50 };

// Move table: startup / active / recovery in frames at 60fps, reach in px, damage, knockback.
export const MOVES = {
  punch: { startup: 5, active: 4, recovery: 9, reach: 78, damage: 6, knockback: 4, hitstun: 13, meter: 7, height: 'mid' },
  kick: { startup: 10, active: 5, recovery: 15, reach: 112, damage: 10, knockback: 8, hitstun: 18, meter: 9, height: 'mid' },
  sweep: { startup: 13, active: 5, recovery: 19, reach: 100, damage: 8, knockback: 6, hitstun: 22, meter: 8, height: 'low' },
  special: { startup: 12, active: 6, recovery: 22, reach: 150, damage: 16, knockback: 14, hitstun: 26, meter: 0, height: 'mid' },
};

export const FIGHTERS = {
  kaze: {
    id: 'kaze',
    name: 'KAZE',
    title: 'the Gale Monk',
    color: '#2ec4b6', // teal gi
    dark: '#147a70',
    accent: '#e9f5ec',
    skin: '#e8b98a',
    hair: '#20242e',
    speed: 4.9,
    jump: -17.5,
    damageTaken: 1.0, // takes full damage
    punchDamage: 6,
    kickDamage: 10,
    specialName: 'GALE DASH',
    specialKind: 'dash', // lunges forward with a wind strike
    blurb: 'Fast hands, faster feet. His Gale Dash crosses the arena in a blink.',
  },
  rongo: {
    id: 'rongo',
    name: 'RONGO',
    title: 'the Ember Brawler',
    color: '#e4572e', // ember orange gi
    dark: '#8f2f14',
    accent: '#ffe8c2',
    skin: '#c98d5f',
    hair: '#3a1f16',
    speed: 3.9,
    jump: -15.5,
    damageTaken: 0.9, // heavy frame shrugs off a tenth of every hit
    punchDamage: 7,
    kickDamage: 12,
    specialName: 'EMBER BURST',
    specialKind: 'fireball', // hurls a burning projectile across the stage
    blurb: 'Slow to move, impossible to stop. His Ember Burst burns from range.',
  },
};

// Keyboard map: player 1 on the left hand, player 2 on the arrows.
export const KEYS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', punch: 'KeyF', kick: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', punch: 'Comma', kick: 'Period', special: 'Slash' },
};
export const UI_KEYS = { start2P: 'Digit1', startCPU: 'Digit2', confirm: 'Enter', mute: 'KeyM', pause: 'KeyP' };
