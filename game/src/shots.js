// Ember Clash — staged scenes for screenshots (?shot=title|fight|special|ko).
// One job: put the match in a photogenic state, then freeze the simulation
// so the screenshot catches the exact frame. Real renders of the game's own code.

import { STATES } from './fighter.js';

export function stageShot(match, name) {
  const R = match.renderer;
  if (name === 'title') {
    match.phase = 'title';
    match.frozen = true;
    return;
  }
  if (name === 'fight') {
    match.startMatch('versus');
    match.phase = 'fight';
    match.phaseFrame = 30;
    match.timer = 52 * 60;
    match.round = 2; // Kaze took round 1, shown by the gold pip
    match.p1.x = 560; match.p2.x = 700;
    match.p1.hp = 78; match.p2.hp = 64;
    match.p1.meter = 62; match.p2.meter = 41;
    match.p1.wins = 1; match.p2.wins = 0;
    // Kaze's punch lands on Rongo: arm extended, sparks flying.
    match.p1.state = STATES.PUNCH;
    match.p1.stateFrame = 6;
    match.p1.facing = 1;
    match.p2.state = STATES.HIT;
    match.p2.stateFrame = 3;
    match.p2.hitstunLeft = 13;
    match.p2.facing = -1;
    match.particles.sparks(668, 470, '#ffd94d', 18, 8);
    match.particles.ring(668, 470, '#ffffff');
    match.particles.damageText(668, 420, '-6', '#ffd94d');
    match.particles.dust(700, 612, 6);
    match.frozen = true;
    return;
  }
  if (name === 'special') {
    match.startMatch('versus');
    match.phase = 'fight';
    match.phaseFrame = 40;
    match.timer = 44 * 60;
    match.round = 2; // Rongo took round 1, shown by the gold pip
    match.p1.x = 430; match.p2.x = 860;
    match.p1.hp = 66; match.p2.hp = 82;
    match.p1.meter = 50; match.p2.meter = 74;
    match.p1.wins = 0; match.p2.wins = 1;
    // Rongo hurls the Ember Burst; the fireball is mid-flight, embers trailing.
    match.p2.state = STATES.SPECIAL;
    match.p2.stateFrame = 13;
    match.p2.facing = -1;
    match.projectiles.push({ x: 700, y: 482, vx: -11, owner: match.p2, damage: 14, life: 80 });
    match.particles.embers(700, 482, '#ff8c2e', 16);
    match.particles.embers(790, 482, '#ff9a3c', 10);
    match.p1.state = STATES.BLOCK;
    match.p1.blocking = true;
    match.p1.facing = 1;
    match.frozen = true;
    return;
  }
  if (name === 'ko') {
    match.startMatch('versus');
    match.phase = 'matchEnd';
    match.phaseFrame = 10;
    match.p1.wins = 2; match.p2.wins = 1;
    match.p1.hp = 34; match.p2.hp = 0;
    match.p1.meter = 88; match.p2.meter = 20;
    match.round = 3;
    match.timer = 31 * 60;
    match.winner = match.p1;
    match.p1.state = STATES.WIN;
    match.p1.stateFrame = 20;
    match.p1.x = 520;
    match.p2.state = STATES.KO;
    match.p2.stateFrame = 40;
    match.p2.x = 780;
    match.particles.embers(780, 540, '#ff7b2e', 10);
    match.particles.ring(780, 552, '#ff5a3c');
    match.frozen = true;
    return;
  }
  void R;
}
