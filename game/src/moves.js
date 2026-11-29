// moves.js — what each attack does, per fighter.
// A move is data: reach, damage, timing and its special effect. The fighter
// state machine in fighter.js reads this table, so adding or tuning a move
// means editing numbers here, never the combat code.

import { MOVES } from './config.js';

// Kira, the Ember Fox: fast, light, short reach — except her lunging dash.
// Ranges are edge-to-edge distances tuned to the drawn sprites, so a hit
// lands exactly when the fist or foot visibly reaches the opponent.
export const KIRA_MOVES = {
  jab:     { ...MOVES.jab,   label: 'Ember Jab',    range: 22,  damage: 5 },
  heavy:   { ...MOVES.heavy, label: 'Foxfire Palm', range: 46,  damage: 11 },
  sweep:   { ...MOVES.sweep, label: 'Tail Sweep',   range: 40,  damage: 8 },
  jump:    { ...MOVES.jump,  label: 'Diving Claw',  range: 30,  damage: 8 },
  special: {
    ...MOVES.special,
    label: 'Ember Dash',
    kind: 'dash', // lunges forward through the air, hitting on contact
    range: 12,
    damage: 13,
    knockback: 10,
    lungeSpeed: 13,
    cooldown: 230,
  },
};

// Bram, the Stone Golem: slow, heavy, long reach — his slam throws a shockwave.
export const BRAM_MOVES = {
  jab:     { ...MOVES.jab,   label: 'Stone Jab',    range: 58,  damage: 6 },
  heavy:   { ...MOVES.heavy, label: 'Boulder Fist', range: 88,  damage: 13 },
  sweep:   { ...MOVES.sweep, label: 'Quake Sweep',  range: 48,  damage: 9 },
  jump:    { ...MOVES.jump,  label: 'Meteor Drop',  range: 45,  damage: 9 },
  special: {
    ...MOVES.special,
    label: 'Quake Slam',
    kind: 'projectile', // a ground shockwave that travels along the floor
    range: 0,
    damage: 10,
    knockback: 8,
    cooldown: 300,
  },
};

export function movesFor(fighterId) {
  return fighterId === 'kira' ? KIRA_MOVES : BRAM_MOVES;
}
