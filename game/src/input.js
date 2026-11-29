// input.js — keyboard state for both players on one keyboard.
// Tracks held keys and fresh presses (edge-triggered, so a tap is one attack
// even if the key is held). P1: A/D move, W jump, S block, F/G/H/J attacks.
// P2: arrows + , . / and right Shift.

import { CONTROLS } from './config.js';

export class Input {
  constructor() {
    this.held = new Set(); // codes currently down
    this.pressed = new Set(); // codes pressed since the last frame consumed them
    this.anyKey = false; // any key at all (for title screen / audio unlock)
    this._onDown = (e) => {
      if (e.repeat) return;
      this.held.add(e.code);
      this.pressed.add(e.code);
      this.anyKey = true;
      if (INPUT_KEYS.has(e.code)) e.preventDefault();
    };
    this._onUp = (e) => this.held.delete(e.code);
    this._onBlur = () => { this.held.clear(); this.pressed.clear(); };
    window.addEventListener('keydown', this._onDown);
    window.addEventListener('keyup', this._onUp);
    window.addEventListener('blur', this._onBlur);
  }

  // Read one player's controls into a plain object, then clear fresh presses.
  readPlayer(slot) {
    const map = CONTROLS[slot];
    const out = {
      left: this.held.has(map.left),
      right: this.held.has(map.right),
      jump: this.pressed.has(map.jump),
      block: this.held.has(map.block),
      jab: this.pressed.has(map.jab),
      heavy: this.pressed.has(map.heavy),
      sweep: this.pressed.has(map.sweep),
      special: this.pressed.has(map.special),
    };
    return out;
  }

  // Call once per frame after both players read: fresh presses are one-shot.
  endFrame() {
    this.pressed.clear();
    this.anyKey = false;
  }

  destroy() {
    window.removeEventListener('keydown', this._onDown);
    window.removeEventListener('keyup', this._onUp);
    window.removeEventListener('blur', this._onBlur);
  }
}

// Every game key, so the page never scrolls while fighting.
const INPUT_KEYS = new Set([
  ...Object.values(CONTROLS.p1),
  ...Object.values(CONTROLS.p2),
  'Space', 'Enter', 'KeyR', 'KeyM',
]);
