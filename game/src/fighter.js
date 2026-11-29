// fighter.js — one fighter: its body, its state machine, its combat.
// States: idle, walk, jump, attack (startup/active/recovery), block, hit,
// down (knocked down), ko, win. Movement, gravity and hit reactions live
// here; the match rules (rounds, timer, KO) live in game.js.

import { STAGE, FIGHTERS } from './config.js';
import { movesFor } from './moves.js';

export class Fighter {
  constructor(id, slot, x) {
    this.def = FIGHTERS[id];
    this.moves = movesFor(id);
    this.slot = slot; // 'p1' | 'p2'
    this.x = x;
    this.y = STAGE.groundY; // feet on the floor
    this.vx = 0;
    this.vy = 0;
    this.facing = slot === 'p1' ? 1 : -1; // 1 = faces right
    this.health = 100;
    this.state = 'idle';
    this.stateFrame = 0; // frames spent in the current state
    this.attack = null; // active move record {key, def, phase}
    this.attackDidHit = false;
    this.specialCooldown = 0;
    this.roundsWon = 0;
    this.blocking = false;
    this.walkCycle = 0;
    this.onGround = true;
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }
  get busy() { return this.state === 'attack' || this.state === 'hit' || this.state === 'down' || this.state === 'ko'; }

  reset(x) {
    this.x = x;
    this.y = STAGE.groundY;
    this.vx = 0; this.vy = 0;
    this.health = 100;
    this.state = 'idle';
    this.stateFrame = 0;
    this.attack = null;
    this.specialCooldown = 0;
    this.blocking = false;
    this.onGround = true;
  }

  // Start an attack. Returns the move record, or null when it cannot start.
  startAttack(key) {
    if (this.busy || (!this.onGround && key !== 'jump')) return null;
    const def = this.moves[key];
    if (!def) return null;
    if (key === 'special' && this.specialCooldown > 0) return null;
    this.attack = { key, def, phase: 'startup', frame: 0 };
    this.state = 'attack';
    this.stateFrame = 0;
    this.attackDidHit = false;
    this.blocking = false;
    if (key === 'special' && def.kind === 'dash') this.vx = this.facing * def.lungeSpeed;
    return this.attack;
  }

  // Called by game.js when the attack's active frames touch the opponent.
  // Returns damage dealt (0 when blocked).
  takeHit(move, attacker, blocked) {
    if (this.state === 'ko') return 0;
    const chip = blocked ? Math.max(1, Math.floor(move.damage * 0.15)) : move.damage;
    this.health = Math.max(0, this.health - chip);
    if (!blocked) {
      this.vx = attacker.facing * move.knockback * this.def.weight;
      if (this.onGround) this.vy = -move.knockback * 0.28;
      this.state = 'hit';
      this.stateFrame = 0;
      this.attack = null;
      this.blocking = false;
    }
    return chip;
  }

  knockDown() {
    this.state = 'down';
    this.stateFrame = 0;
    this.attack = null;
    this.vx = 0;
  }

  setKO() {
    this.state = 'ko';
    this.stateFrame = 0;
    this.attack = null;
    this.vx = 0;
  }

  setWin() {
    if (this.state !== 'ko') { this.state = 'win'; this.stateFrame = 0; }
  }

  // One frame of the fighter's own update. `input` is the player's read
  // controls; `canAct` is false during round intros and after a KO.
  update(input, canAct) {
    this.stateFrame++;
    if (this.specialCooldown > 0) this.specialCooldown--;

    if (this.state === 'ko' || this.state === 'win') {
      this.vx *= 0.8;
      this.applyPhysics();
      return;
    }

    if (this.state === 'hit') {
      this.applyPhysics();
      if (this.stateFrame >= 12) { this.state = 'idle'; this.stateFrame = 0; }
      return;
    }
    if (this.state === 'down') {
      this.applyPhysics();
      if (this.stateFrame >= 42) { this.state = 'idle'; this.stateFrame = 0; }
      return;
    }

    if (this.state === 'attack') {
      const a = this.attack;
      a.frame++;
      const { startup, active, recovery } = a.def;
      a.phase = a.frame <= startup ? 'startup' : a.frame <= startup + active ? 'active' : 'recovery';
      // The dash special keeps its lunge through the active frames.
      if (a.key === 'special' && a.def.kind === 'dash' && a.phase !== 'recovery') {
        this.vx = this.facing * a.def.lungeSpeed;
      } else if (a.phase === 'recovery') {
        this.vx *= 0.7;
      } else if (a.key !== 'special' || a.def.kind !== 'dash') {
        this.vx = 0;
      }
      this.applyPhysics();
      if (a.frame >= startup + active + recovery) {
        if (a.key === 'special') this.specialCooldown = a.def.cooldown;
        this.attack = null;
        this.state = 'idle';
        this.stateFrame = 0;
        this.vx = 0;
      }
      return;
    }

    // Free states: idle / walk / jump / block.
    if (!canAct) {
      this.vx = 0;
      this.applyPhysics();
      return;
    }
    this.blocking = input.block && this.onGround;
    if (this.blocking) {
      this.state = 'block';
      this.vx = 0;
    } else if (input.jump && this.onGround) {
      this.vy = this.def.jump;
      this.onGround = false;
      this.state = 'jump';
    } else if (input.left || input.right) {
      const dir = input.left ? -1 : 1;
      this.vx = dir * this.def.speed;
      this.facing = dir;
      if (this.onGround) this.state = 'walk';
      this.walkCycle += 1;
    } else {
      this.vx = 0;
      if (this.onGround) this.state = 'idle';
    }

    // Attacks (jump attack works in the air, on the jab or heavy key).
    if (!this.onGround && (input.jab || input.heavy)) this.startAttack('jump');
    else if (input.jab) this.startAttack('jab');
    else if (input.heavy) this.startAttack('heavy');
    else if (input.sweep && this.onGround) this.startAttack('sweep');
    else if (input.special && this.onGround) this.startAttack('special');
    this.applyPhysics();
  }

  applyPhysics() {
    this.vy += 0.75; // gravity
    this.x += this.vx;
    this.y += this.vy;
    if (this.y >= STAGE.groundY) {
      this.y = STAGE.groundY;
      this.vy = 0;
      if (!this.onGround) {
        this.onGround = true;
        if (this.state === 'jump') { this.state = 'idle'; this.stateFrame = 0; }
        if (this.state === 'attack' && this.attack && this.attack.key === 'jump') {
          this.attack = null; this.state = 'idle'; this.stateFrame = 0;
        }
      }
    } else {
      this.onGround = false;
      // Only a free fighter becomes "jump" when leaving the floor: a hit,
      // downed or KO'd fighter keeps its state while airborne.
      if (this.state === 'idle' || this.state === 'walk' || this.state === 'block') this.state = 'jump';
    }
    const half = this.width / 2;
    this.x = Math.max(STAGE.leftWall + half, Math.min(STAGE.rightWall - half, this.x));
  }

  // Horizontal reach of the current attack's active hitbox, in stage units.
  attackReach() {
    if (!this.attack || this.attack.phase !== 'active') return 0;
    return this.attack.def.range;
  }
}
