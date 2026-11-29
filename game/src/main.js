// Ember Clash — bootstrap: build the match, run the 60fps loop.
// One job: wire the canvas, the input and the match together, and expose a
// small handle for automated testing (window.__emberClash).

import { Match } from './game.js';
import { Input } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const match = new Match(canvas);
const input = new Input();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const demo = params.get('demo') === '1';

if (shot) {
  stageShot(match, shot);
} else if (demo) {
  match.demo = true;
  match.startMatch('demo');
}

let last = performance.now();
let acc = 0;
const STEP = 1000 / 60;

function frame(now) {
  acc += Math.min(100, now - last);
  last = now;
  while (acc >= STEP) {
    acc -= STEP;
    match.update(input);
  }
  match.render();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// Test / automation handle: lets a headless run start a match, press keys and
// read the match state without touching the game's own code paths.
window.__emberClash = {
  match,
  input,
  startVersus() { match.startMatch('versus'); },
  startCPU() { match.startMatch('cpu'); },
  startDemo() { match.demo = true; match.startMatch('demo'); },
};
