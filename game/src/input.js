// Ember Clash — keyboard input for both players.
// One job: track which keys are held and which were just pressed this frame.

import { KEYS, UI_KEYS } from './config.js';

export class Input {
  constructor() {
    this.held = new Set(); // codes currently down
    this.pressed = new Set(); // codes that went down since the last frame
    this.anyKey = false; // any key pressed since last frame (for audio unlock)
    this._onDown = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) {
        this.pressed.add(e.code);
        this.anyKey = true;
      }
      this.held.add(e.code);
    };
    this._onUp = (e) => this.held.delete(e.code);
    this._onBlur = () => { this.held.clear(); };
    window.addEventListener('keydown', this._onDown);
    window.addEventListener('keyup', this._onUp);
    window.addEventListener('blur', this._onBlur);
  }

  // Read one player's controls for this frame. Returns fresh state each call.
  player(which) {
    const map = KEYS[which];
    const held = (code) => this.held.has(code);
    const pressed = (code) => this.pressed.has(code);
    return {
      left: held(map.left),
      right: held(map.right),
      jump: pressed(map.jump),
      block: held(map.block),
      punch: pressed(map.punch),
      kick: pressed(map.kick),
      sweep: held(map.block) && pressed(map.kick), // hold block + kick for a low sweep
      special: pressed(map.special),
    };
  }

  uiPressed(code) { return this.pressed.has(code); }
  get start2P() { return this.uiPressed(UI_KEYS.start2P); }
  get startCPU() { return this.uiPressed(UI_KEYS.startCPU); }
  get confirm() { return this.uiPressed(UI_KEYS.confirm); }
  get mute() { return this.uiPressed(UI_KEYS.mute); }
  get pause() { return this.uiPressed(UI_KEYS.pause); }

  // Call at the end of every frame so "pressed" only lives for one frame.
  endFrame() {
    this.pressed.clear();
    this.anyKey = false;
  }
}
