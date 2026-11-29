// config.js — one place for every number that tunes the fight.
// Stage size, timer, round rules and the two fighters' base stats live here
// so the rest of the game reads them instead of hard-coding magic numbers.

export const STAGE = {
  width: 1280,
  height: 720,
  groundY: 592, // y of the floor line; fighters stand on it
  leftWall: 70,
  rightWall: 1210,
};

export const MATCH = {
  roundTimeSeconds: 60,
  roundsToWin: 2, // best of 3
  maxHealth: 100,
  walkSpeedKira: 4.6,
  walkSpeedBram: 3.1,
  jumpVelocity: -13.5,
  gravity: 0.75,
};

// Fighter base stats: reach and weight change how each one plays.
export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'the Ember Fox',
    color: '#ff7a2f',
    dark: '#c24e12',
    accent: '#ffd23f',
    height: 191,
    width: 78,
    speed: MATCH.walkSpeedKira,
    jump: MATCH.jumpVelocity,
    weight: 1.0, // knockback multiplier
  },
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'the Stone Golem',
    color: '#5fb8a6',
    dark: '#2e6f63',
    accent: '#bfe8ff',
    height: 229,
    width: 113,
    speed: MATCH.walkSpeedBram,
    jump: MATCH.jumpVelocity * 0.88,
    weight: 0.55,
  },
};

// All times are in frames at 60 fps.
export const MOVES = {
  jab:   { startup: 4,  active: 3, recovery: 9,  range: 78,  damage: 5,  knockback: 3.5, hitstop: 4,  cooldown: 0 },
  heavy: { startup: 12, active: 4, recovery: 19, range: 102, damage: 12, knockback: 8,   hitstop: 7,  cooldown: 0 },
  sweep: { startup: 9,  active: 4, recovery: 17, range: 88,  damage: 8,  knockback: 6,   hitstop: 5,  cooldown: 0 },
  jump:  { startup: 3,  active: 8, recovery: 0,  range: 84,  damage: 8,  knockback: 5,   hitstop: 5,  cooldown: 0 },
  // Specials: one per fighter, defined in moves.js (different reach and effect).
  special: { startup: 14, active: 6, recovery: 22, range: 0, damage: 0, knockback: 0, hitstop: 8, cooldown: 240 },
};

export const CONTROLS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', jab: 'KeyF', heavy: 'KeyG', sweep: 'KeyH', special: 'KeyJ' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'Comma', heavy: 'Period', sweep: 'Slash', special: 'ShiftRight' },
};
