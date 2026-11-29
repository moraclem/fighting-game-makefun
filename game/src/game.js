// game.js — the match: phases, hit detection, hitstop, screen shake,
// KO slow motion, sparks and shockwaves, and the staged screenshot modes.
// Phases: title → intro ("ROUND n / FIGHT!") → fight → roundEnd → next
// intro (or matchEnd). The loop runs at a fixed 60 fps step.

import { STAGE, MATCH } from './config.js';
import { Fighter } from './fighter.js';
import { Stage } from './stage.js';
import { Renderer } from './render.js';
import { Audio } from './audio.js';
import { Input } from './input.js';

const SHOT = new URLSearchParams(location.search).get('shot');

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.renderer.fit();
    this.stage = new Stage();
    this.audio = new Audio();
    this.input = new Input();
    this.p1 = new Fighter('kira', 'p1', 420);
    this.p2 = new Fighter('bram', 'p2', 860);
    this.phase = 'title';
    this.phaseFrame = 0;
    this.round = 1;
    this.timeLeft = MATCH.roundTimeSeconds;
    this.timerAcc = 0;
    this.hitstop = 0;
    this.shake = 0;
    this.timeScale = 1;
    this.sparks = [];
    this.waves = []; // travelling shockwaves (Bram's special)
    this.announce = '';
    this.announceSub = '';
    this.time = 0;
    this.winner = null;
    this.frozen = !!SHOT; // staged screenshot: render the scene, never simulate
    window.addEventListener('resize', () => this.renderer.fit());
    if (SHOT) this.setupShot(SHOT);
  }

  // ---- screenshot staging: real renders of the game's own code ---------
  // ?shot=title | fight | clash | ko — each poses the same live scene the
  // player would see, frozen at its most readable moment.
  setupShot(shot) {
    if (shot === 'title') {
      this.phase = 'title';
    } else if (shot === 'fight') {
      this.phase = 'fight';
      this.round = 1;
      this.timeLeft = 41;
      this.p1.health = 62;
      this.p2.health = 78;
      this.p1.x = 560; this.p2.x = 700;
      this.p1.facing = 1; this.p2.facing = -1;
      this.p1.startAttack('heavy');
      this.p1.attack.frame = 15; // active frames: fist out
      this.p2.startAttack('jab');
      this.p2.attack.frame = 5;
      this.spawnSparks(632, 470, '#ffd23f', 10);
      this.spawnSparks(640, 500, '#fff6d8', 6);
    } else if (shot === 'clash') {
      this.phase = 'fight';
      this.round = 2;
      this.timeLeft = 23;
      this.p1.health = 34;
      this.p2.health = 41;
      this.p1.x = 520; this.p2.x = 640;
      this.p1.y = STAGE.groundY - 90; // mid-air diving claw
      this.p1.onGround = false;
      this.p1.facing = 1; this.p2.facing = -1;
      this.p1.startAttack('jump');
      this.p1.attack.frame = 5;
      this.p2.startAttack('special');
      this.p2.attack.frame = 16;
      this.waves.push({ x: 580, dir: -1, speed: 6, damage: 10, owner: this.p2 });
      this.spawnSparks(600, 440, '#ffd23f', 12);
    } else if (shot === 'ko') {
      this.phase = 'roundEnd';
      this.round = 3;
      this.p1.health = 0;
      this.p2.health = 38;
      this.p1.roundsWon = 1;
      this.p2.roundsWon = 2;
      this.p1.setKO();
      this.p2.setWin();
      this.announce = 'K.O.!';
      this.announceSub = 'BRAM wins the match';
      this.winner = this.p2;
      this.phase = 'matchEnd';
    }
  }

  startMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.startRound();
  }

  startRound() {
    this.p1.reset(420);
    this.p2.reset(860);
    this.timeLeft = MATCH.roundTimeSeconds;
    this.timerAcc = 0;
    this.sparks = [];
    this.waves = [];
    this.hitstop = 0;
    this.shake = 0;
    this.timeScale = 1;
    this.phase = 'intro';
    this.phaseFrame = 0;
    this.announce = 'ROUND ' + this.round;
    this.announceSub = 'KIRA vs BRAM — first to ' + MATCH.roundsToWin + ' rounds';
    this.audio.bell();
  }

  endRound(winner, loser, byTimeout) {
    winner.roundsWon++;
    loser.setKO();
    winner.setWin();
    this.phase = 'roundEnd';
    this.phaseFrame = 0;
    this.announce = byTimeout ? 'TIME!' : 'K.O.!';
    this.announceSub = winner.def.name + ' takes round ' + this.round;
    this.audio.ko();
    this.shake = 14;
    this.timeScale = 0.25; // KO slow motion
    if (winner.roundsWon >= MATCH.roundsToWin) {
      this.winner = winner;
    }
  }

  spawnSparks(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 4 + Math.random() * 7;
      this.sparks.push({
        x, y,
        dx: Math.cos(a) * sp, dy: Math.sin(a) * sp,
        life: 10 + Math.floor(Math.random() * 8), maxLife: 18,
        color,
      });
    }
  }

  // ---- combat -----------------------------------------------------------

  // Hitboxes: an attack lands when the fighters' bodies are within the
  // attack's reach plus half their widths, and their heights overlap.
  tryHit(attacker, defender) {
    const a = attacker.attack;
    if (!a || a.phase !== 'active' || a.didHit) return;
    const reach = a.def.range;
    const gap = Math.abs(defender.x - attacker.x) - (attacker.width / 2 + defender.width / 2);
    const verticalOverlap = Math.abs((attacker.y - attacker.def.height / 2) - (defender.y - defender.def.height / 2)) < 130;
    const inFront = Math.sign(defender.x - attacker.x) === attacker.facing || gap < 0;
    if (gap > reach || !verticalOverlap || !inFront) return;
    a.didHit = true;
    const blocked = defender.blocking && defender.onGround && defender.facing === -attacker.facing;
    const dmg = defender.takeHit(a.def, attacker, blocked);
    const hx = defender.x - attacker.facing * (defender.width / 2);
    const hy = defender.y - defender.def.height * 0.6;
    if (blocked) {
      this.spawnSparks(hx, hy, '#9adcff', 8);
      this.audio.block();
      this.hitstop = 3;
    } else {
      this.spawnSparks(hx, hy, '#ffd23f', 14);
      this.audio[a.key === 'jab' ? 'jab' : 'heavy']();
      this.hitstop = a.def.hitstop;
      this.shake = Math.max(this.shake, a.def.damage >= 11 ? 9 : 4);
      if (a.def.damage >= 12) defender.knockDown();
    }
    // Bram's shockwave spawns when his special starts (see maybeSpawnWave),
    // never on contact: the slam itself has no reach.
    if (a.key === 'special' && a.def.kind === 'dash') this.audio.special();
    if (defender.health <= 0) {
      this.endRound(attacker, defender, false);
    }
  }

  // Bram's Quake Slam throws its shockwave the moment the slam's active
  // frames begin — it is a ranged special, not a contact hit, so the wave
  // spawns here, not in tryHit.
  maybeSpawnWave(f) {
    const a = f.attack;
    if (!a || a.key !== 'special' || a.def.kind !== 'projectile') return;
    if (a.phase !== 'active' || a.waveSpawned) return;
    a.waveSpawned = true;
    this.waves.push({ x: f.x + f.facing * 60, dir: f.facing, speed: 6.5, damage: a.def.damage, owner: f });
    this.audio.special();
  }

  updateWaves() {
    for (const w of this.waves) {
      w.x += w.dir * w.speed;
      const target = w.owner === this.p1 ? this.p2 : this.p1;
      if (target.state !== 'ko' && Math.abs(target.x - w.x) < target.width / 2 + 20 && target.onGround) {
        const blocked = target.blocking && target.facing === -w.dir;
        target.takeHit({ damage: w.damage, knockback: 7 }, w.owner, blocked);
        this.spawnSparks(target.x, target.y - 40, blocked ? '#9adcff' : '#bfe8ff', 10);
        this.hitstop = 5;
        w.dead = true;
        if (target.health <= 0) this.endRound(w.owner, target, false);
      }
      if (w.x < STAGE.leftWall || w.x > STAGE.rightWall) w.dead = true;
    }
    this.waves = this.waves.filter((w) => !w.dead);
  }

  updateSparks() {
    for (const s of this.sparks) {
      s.x += s.dx; s.y += s.dy;
      s.dy += 0.4; s.dx *= 0.96;
      s.life--;
    }
    this.sparks = this.sparks.filter((s) => s.life > 0);
  }

  // ---- main loop --------------------------------------------------------

  frame() {
    this.time++;
    // A staged screenshot (?shot=...) renders one frozen moment: the poses,
    // sparks and health bars the setup arranged, with no simulation.
    if (this.frozen) {
      this.draw();
      return;
    }
    this.phaseFrame++;

    // Title screen: any key starts the match.
    if (this.phase === 'title') {
      if (this.input.anyKey) {
        this.audio.unlock();
        this.startMatch();
      }
      this.stage.update();
      this.input.endFrame();
      this.draw();
      return;
    }

    if (this.phase === 'matchEnd') {
      if (this.input.pressed.has('KeyR')) this.startMatch();
      this.stage.update();
      this.p1.update({ left: false, right: false, jump: false, block: false, jab: false, heavy: false, sweep: false, special: false }, false);
      this.p2.update({ left: false, right: false, jump: false, block: false, jab: false, heavy: false, sweep: false, special: false }, false);
      this.updateSparks();
      this.input.endFrame();
      this.draw();
      return;
    }

    // Hitstop freezes the action for a few frames on every landed hit.
    if (this.hitstop > 0) {
      this.hitstop--;
      this.input.endFrame();
      this.draw();
      return;
    }

    const dt = this.timeScale;
    if (this.timeScale < 1) this.timeScale = Math.min(1, this.timeScale + 0.02);

    if (this.phase === 'intro') {
      if (this.phaseFrame === 50) {
        this.phase = 'fight';
        this.announce = 'FIGHT!';
        this.announceSub = '';
        this.audio.bell();
      }
    } else if (this.phase === 'fight') {
      // Round timer ticks once a second.
      this.timerAcc += dt;
      if (this.timerAcc >= 60) {
        this.timerAcc -= 60;
        this.timeLeft--;
        if (this.timeLeft <= 0) {
          const winner = this.p1.health >= this.p2.health ? this.p1 : this.p2;
          const loser = winner === this.p1 ? this.p2 : this.p1;
          this.endRound(winner, loser, true);
        }
      }
      const i1 = this.input.readPlayer('p1');
      const i2 = this.input.readPlayer('p2');
      // Face each other when free.
      if (!this.p1.busy) this.p1.facing = this.p2.x >= this.p1.x ? 1 : -1;
      if (!this.p2.busy) this.p2.facing = this.p1.x >= this.p2.x ? 1 : -1;
      this.p1.update(i1, true);
      this.p2.update(i2, true);
      this.maybeSpawnWave(this.p1);
      this.maybeSpawnWave(this.p2);
      // Bodies cannot pass through each other (except Kira's dash, which
      // lunges through): push them apart to edge-to-edge contact.
      const dashing = (f) => f.attack && f.attack.def.kind === 'dash';
      const minGap = (this.p1.width + this.p2.width) / 2;
      const dx = this.p2.x - this.p1.x;
      if (Math.abs(dx) < minGap && Math.abs(this.p1.y - this.p2.y) < 120
          && !dashing(this.p1) && !dashing(this.p2)) {
        const push = (minGap - Math.abs(dx)) / 2;
        const dir = dx >= 0 ? 1 : -1;
        this.p1.x = Math.max(STAGE.leftWall + this.p1.width / 2, this.p1.x - dir * push);
        this.p2.x = Math.min(STAGE.rightWall - this.p2.width / 2, this.p2.x + dir * push);
      }
      this.tryHit(this.p1, this.p2);
      this.tryHit(this.p2, this.p1);
      this.updateWaves();
    } else if (this.phase === 'roundEnd') {
      this.p1.update({ left: false, right: false, jump: false, block: false, jab: false, heavy: false, sweep: false, special: false }, false);
      this.p2.update({ left: false, right: false, jump: false, block: false, jab: false, heavy: false, sweep: false, special: false }, false);
      if (this.phaseFrame > 130) {
        if (this.winner) {
          this.phase = 'matchEnd';
          this.phaseFrame = 0;
          this.audio.roundWin();
        } else {
          this.round++;
          this.startRound();
        }
      }
    }

    if (this.input.pressed.has('KeyM')) this.audio.toggleMute();
    if (this.input.pressed.has('KeyR') && (this.phase === 'fight' || this.phase === 'roundEnd')) this.startMatch();

    this.stage.update();
    this.updateSparks();
    if (this.shake > 0) this.shake--;
    this.input.endFrame();
    this.draw();
  }

  draw() {
    const ctx = this.renderer.ctx;
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake * 0.6);
    }
    this.stage.draw(ctx);
    for (const w of this.waves) this.renderer.drawShockwave(ctx, w);
    // Draw the fighter further back first so they overlap correctly.
    const order = this.p1.y <= this.p2.y ? [this.p1, this.p2] : [this.p2, this.p1];
    for (const f of order) this.renderer.drawFighter(f, this.time);
    for (const s of this.sparks) this.renderer.drawSpark(ctx, s);
    ctx.restore();

    if (this.phase !== 'title') {
      this.renderer.drawHUD(ctx, this.p1, this.p2, this.timeLeft, this.round, this.phase);
      this.renderer.drawControlsFooter(ctx);
    }
    if (this.phase === 'title') {
      this.renderer.drawTitle(ctx, this.time);
    } else if (this.phase === 'intro' && this.phaseFrame < 50) {
      this.renderer.drawBanner(ctx, this.announce, this.announceSub);
    } else if (this.phase === 'fight' && this.phaseFrame < 70 && this.announce === 'FIGHT!') {
      this.renderer.drawBanner(ctx, 'FIGHT!', '');
    } else if (this.phase === 'roundEnd') {
      this.renderer.drawBanner(ctx, this.announce, this.announceSub, '#ff5040');
    } else if (this.phase === 'matchEnd' && this.winner) {
      const loser = this.winner === this.p1 ? this.p2 : this.p1;
      this.renderer.drawWinner(ctx, this.winner, loser);
    }
  }

  start() {
    const loop = () => {
      try {
        this.frame();
      } catch (err) {
        // One bad frame must never freeze the game: log it and keep going.
        console.error(err);
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}
