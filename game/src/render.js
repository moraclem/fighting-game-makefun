// render.js — everything the player sees, drawn on one canvas.
// Fighters are vector shapes with distinct silhouettes: Kira, a slim ember
// fox with ears and a tail; Bram, a broad stone golem with plates and a
// glowing core. The HUD (health bars, timer, round pips) and the screens
// (title, round call, KO, winner) are drawn here too. No images, no fonts
// loaded from anywhere: system sans-serif only.

import { STAGE, MATCH } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.arcTo(x + w, y, x, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = STAGE.width * dpr;
    this.canvas.height = STAGE.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ---- fighters ---------------------------------------------------------

  drawFighter(f, time) {
    const ctx = this.ctx;
    const dir = f.facing;
    const feet = f.y;
    const bob = f.state === 'idle' ? Math.sin(time / 22 + (f.slot === 'p2' ? 2 : 0)) * 2 : 0;
    const lean = f.state === 'hit' ? -0.22 * dir : f.state === 'walk' ? 0.06 * dir : 0;
    const crouch = f.state === 'attack' && f.attack && f.attack.key === 'sweep' ? 26 : 0;
    const x = f.x;

    // Sprites are drawn at a base size (Kira 132, Bram 158) and scaled up so
    // the fighters fill the stage; logic widths match the scaled visuals.
    const base = f.def.id === 'kira' ? 132 : 158;
    const s = f.def.height / base;

    ctx.save();
    ctx.translate(x, feet + bob + crouch);
    ctx.scale(dir * s, s);
    ctx.rotate(lean);

    if (f.state === 'ko' || f.state === 'down') {
      this.drawDowned(ctx, f);
      ctx.restore();
      return;
    }

    if (f.def.id === 'kira') this.drawKira(ctx, f);
    else this.drawBram(ctx, f);
    ctx.restore();

    // Block shimmer: a visible guard that reads at a glance.
    if (f.state === 'block') {
      ctx.save();
      ctx.strokeStyle = 'rgba(150, 220, 255, 0.9)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(f.x + dir * (f.width / 2 + 8), f.y - f.def.height * 0.55, 34, -1.2, 1.2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(150, 220, 255, 0.12)';
      ctx.beginPath();
      ctx.arc(f.x + dir * (f.width / 2 + 8), f.y - f.def.height * 0.55, 34, -1.2, 1.2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawDowned(ctx, f) {
    // Lying flat, feet toward the opponent: a KO that reads instantly.
    const w = f.def.height * 0.95;
    ctx.fillStyle = f.def.dark;
    roundRect(ctx, -w / 2, -26, w, 26, 12);
    ctx.fill();
    ctx.fillStyle = f.def.color;
    ctx.beginPath();
    ctx.arc(w / 2 - 8, -14, 16, 0, Math.PI * 2);
    ctx.fill();
    // Dizzy stars.
    ctx.fillStyle = '#ffd23f';
    for (let i = 0; i < 3; i++) {
      const a = -0.6 - i * 0.5;
      ctx.beginPath();
      ctx.arc(w / 2 - 8 + Math.cos(a) * 30, -44 + Math.sin(a) * 12, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawKira(ctx, f) {
    const c = f.def;
    const atk = f.state === 'attack' ? f.attack : null;
    const armExt = atk && atk.phase === 'active'
      ? (atk.key === 'heavy' ? 46 : atk.key === 'jab' ? 30 : atk.key === 'sweep' ? 20 : 38)
      : 0;
    const legSwing = f.state === 'walk' ? Math.sin(f.walkCycle * 0.5) * 10 : 0;
    const airTuck = !f.onGround ? 14 : 0;

    // Tail (sweeps behind, ember-tipped).
    ctx.strokeStyle = c.dark;
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, -52);
    ctx.quadraticCurveTo(-52, -66, -58, -34 + Math.sin(f.walkCycle * 0.3) * 4);
    ctx.stroke();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-52, -44);
    ctx.quadraticCurveTo(-58, -38, -58, -34);
    ctx.stroke();

    // Legs (a sweep stretches one leg low and forward).
    ctx.strokeStyle = '#7a2f0e';
    ctx.lineWidth = 11;
    if (atk && atk.key === 'sweep' && atk.phase === 'active') {
      ctx.beginPath();
      ctx.moveTo(-4, -52); ctx.lineTo(52, -8);
      ctx.moveTo(8, -52); ctx.lineTo(-10, -airTuck);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-4, -52); ctx.lineTo(-8 + legSwing, -airTuck);
      ctx.moveTo(8, -52); ctx.lineTo(12 - legSwing, -airTuck);
      ctx.stroke();
    }

    // Body: slim orange torso.
    ctx.fillStyle = c.color;
    roundRect(ctx, -17, -104, 34, 56, 14);
    ctx.fill();
    // Belly patch.
    ctx.fillStyle = '#ffe3c2';
    roundRect(ctx, -9, -96, 18, 40, 8);
    ctx.fill();

    // Head with pointed fox ears.
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.arc(6, -120, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-6, -132); ctx.lineTo(-12, -156); ctx.lineTo(4, -138);
    ctx.moveTo(8, -136); ctx.lineTo(14, -158); ctx.lineTo(22, -134);
    ctx.closePath();
    ctx.fill();
    // Snout + eye.
    ctx.fillStyle = '#ffe3c2';
    ctx.beginPath();
    ctx.ellipse(22, -114, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c0f08';
    ctx.beginPath();
    ctx.arc(12, -124, 3.4, 0, Math.PI * 2);
    ctx.fill();
    // Headband.
    ctx.fillStyle = c.accent;
    ctx.fillRect(-14, -134, 40, 5);

    // Attacking arm (extended fist) or guard arms.
    if (armExt > 0) {
      ctx.strokeStyle = c.dark;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(10, -92);
      ctx.lineTo(10 + armExt, -92 - (atk.key === 'heavy' ? 6 : 0));
      ctx.stroke();
      // Fist flame on heavy / special.
      if (atk.key === 'heavy' || atk.key === 'special') {
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.arc(12 + armExt, -96, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.strokeStyle = c.dark;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(8, -96); ctx.lineTo(26, -78);
      ctx.moveTo(8, -88); ctx.lineTo(24, -66);
      ctx.stroke();
    }
  }

  drawBram(ctx, f) {
    const c = f.def;
    const atk = f.state === 'attack' ? f.attack : null;
    const armExt = atk && atk.phase === 'active'
      ? (atk.key === 'heavy' ? 56 : atk.key === 'jab' ? 34 : atk.key === 'sweep' ? 24 : 44)
      : 0;
    const legSwing = f.state === 'walk' ? Math.sin(f.walkCycle * 0.4) * 7 : 0;
    const slam = atk && atk.key === 'special' && atk.phase !== 'recovery';

    // Legs: thick stone pillars (a sweep stretches one low and forward).
    ctx.fillStyle = c.dark;
    if (atk && atk.key === 'sweep' && atk.phase === 'active') {
      ctx.save();
      ctx.translate(0, -46);
      ctx.rotate(-1.35);
      ctx.fillRect(-10, 0, 20, 68);
      ctx.restore();
      ctx.fillRect(-26, -46, 20, 46);
    } else {
      ctx.fillRect(-26, -46, 20, 46);
      ctx.fillRect(6 + legSwing * 0.3, -46, 20, 46);
    }

    // Body: broad stone torso with plate seams.
    ctx.fillStyle = c.color;
    roundRect(ctx, -34, -118, 68, 76, 10);
    ctx.fill();
    ctx.strokeStyle = c.dark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-34, -92); ctx.lineTo(34, -92);
    ctx.moveTo(-34, -66); ctx.lineTo(34, -66);
    ctx.stroke();
    // Glowing core.
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.arc(0, -80, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(191, 232, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(0, -80, 15, 0, Math.PI * 2);
    ctx.fill();

    // Head: flat stone slab, heavy brow, glowing eyes.
    ctx.fillStyle = c.dark;
    roundRect(ctx, -22, -152, 44, 38, 6);
    ctx.fill();
    ctx.fillStyle = c.accent;
    ctx.fillRect(-12, -140, 8, 4);
    ctx.fillRect(6, -140, 8, 4);
    ctx.fillStyle = c.dark;
    ctx.fillRect(-20, -120, 40, 6);

    // Shoulders.
    ctx.fillStyle = c.dark;
    ctx.beginPath();
    ctx.arc(-34, -112, 13, 0, Math.PI * 2);
    ctx.arc(34, -112, 13, 0, Math.PI * 2);
    ctx.fill();

    // Attacking arm or guard arms.
    if (armExt > 0) {
      ctx.fillStyle = c.dark;
      roundRect(ctx, 20, slam ? -150 : -116, armExt + 26, 22, 9);
      ctx.fill();
      if (atk.key === 'heavy' || atk.key === 'special') {
        ctx.fillStyle = c.accent;
        ctx.beginPath();
        ctx.arc(24 + armExt + 20, slam ? -139 : -105, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = c.dark;
      roundRect(ctx, 18, -112, 30, 18, 8);
      ctx.fill();
      roundRect(ctx, -48, -112, 30, 18, 8);
      ctx.fill();
    }
  }

  // ---- effects ----------------------------------------------------------

  drawSpark(ctx, s) {
    const p = s.life / s.maxLife;
    ctx.save();
    ctx.globalAlpha = p;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(s.x - s.dx * 0.5, s.y - s.dy * 0.5);
    ctx.lineTo(s.x + s.dx * 0.5, s.y + s.dy * 0.5);
    ctx.stroke();
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 4.5 * p + 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawShockwave(ctx, w) {
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#bfe8ff';
    ctx.beginPath();
    ctx.ellipse(w.x, STAGE.groundY - 8, 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5fb8a6';
    ctx.beginPath();
    ctx.ellipse(w.x, STAGE.groundY - 16, 16, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ---- HUD and screens --------------------------------------------------

  drawHUD(ctx, p1, p2, timeLeft, round, phase) {
    const barW = 480, barH = 26, y = 26;
    // P1 bar (left), drains right-to-left from the centre. Opaque so the
    // stage never shows through the bars.
    ctx.fillStyle = '#171226';
    roundRect(ctx, 40, y, barW, barH, 6); ctx.fill();
    roundRect(ctx, 720, y, barW, barH, 6); ctx.fill();
    const h1 = Math.max(0, p1.health) / MATCH.maxHealth;
    const h2 = Math.max(0, p2.health) / MATCH.maxHealth;
    ctx.fillStyle = h1 > 0.3 ? '#ffb020' : '#ff4040';
    roundRect(ctx, 42, y + 2, (barW - 4) * h1, barH - 4, 4); ctx.fill();
    ctx.fillStyle = h2 > 0.3 ? '#37d0a8' : '#ff4040';
    roundRect(ctx, 722 + (barW - 4) * (1 - h2), y + 2, (barW - 4) * h2, barH - 4, 4); ctx.fill();
    // Bar frames + names.
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    roundRect(ctx, 40, y, barW, barH, 6); ctx.stroke();
    roundRect(ctx, 720, y, barW, barH, 6); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('P1 · KIRA', 42, y + barH + 24);
    ctx.textAlign = 'right';
    ctx.fillText('BRAM · P2', 1198, y + barH + 24);
    // Round pips.
    for (let i = 0; i < MATCH.roundsToWin; i++) {
      ctx.fillStyle = i < p1.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(52 + i * 24, y + barH + 48, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i < p2.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(1188 - i * 24, y + barH + 48, 7, 0, Math.PI * 2); ctx.fill();
    }
    // Timer.
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, Math.ceil(timeLeft))), 640, y + 34);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('ROUND ' + round, 640, y + 56);
    // Special cooldown dots.
    this.drawCooldown(ctx, 42, y + barH + 72, p1.specialCooldown, 'FIRE DASH (J)');
    this.drawCooldown(ctx, 1198, y + barH + 72, p2.specialCooldown, 'QUAKE (SHIFT)', true);
  }

  drawCooldown(ctx, x, y, cd, label, right = false) {
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = right ? 'right' : 'left';
    ctx.fillStyle = cd <= 0 ? '#ffd23f' : 'rgba(255,255,255,0.45)';
    ctx.fillText(label + (cd <= 0 ? ' READY' : ' …'), x, y);
  }

  drawBanner(ctx, text, sub, color = '#ffd23f') {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 250, STAGE.width, 120);
    ctx.fillStyle = color;
    ctx.font = 'bold 72px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 18;
    ctx.fillText(text, 640, 322);
    ctx.shadowBlur = 0;
    if (sub) {
      ctx.fillStyle = '#fff';
      ctx.font = '22px system-ui, sans-serif';
      ctx.fillText(sub, 640, 352);
    }
    ctx.restore();
  }

  drawTitle(ctx, time) {
    ctx.fillStyle = 'rgba(10, 8, 20, 0.55)';
    ctx.fillRect(0, 0, STAGE.width, STAGE.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(255, 122, 47, 0.7)';
    ctx.shadowBlur = 30;
    ctx.fillText('EMBER vs STONE', 640, 190);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';
    ctx.font = '28px system-ui, sans-serif';
    ctx.fillText('a two-player fighting game', 640, 232);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('KIRA the Ember Fox  —  fast, lunging, light', 640, 300);
    ctx.fillText('BRAM the Stone Golem  —  slow, heavy, long reach', 640, 332);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('P1: A/D move · W jump · S block · F jab · G heavy · H sweep · J Ember Dash', 640, 420);
    ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · , jab · . heavy · / sweep · Shift Quake Slam', 640, 452);
    ctx.fillStyle = '#fff';
    ctx.font = '22px system-ui, sans-serif';
    const blink = 0.6 + Math.sin(time / 18) * 0.4;
    ctx.globalAlpha = blink;
    ctx.fillText('Press any key to fight — first to win 2 rounds', 640, 520);
    ctx.globalAlpha = 1;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('Block to chip away damage · specials have a cooldown · R restarts a match', 640, 560);
  }

  drawWinner(ctx, winner, loser) {
    ctx.fillStyle = 'rgba(10, 8, 20, 0.6)';
    ctx.fillRect(0, 0, STAGE.width, STAGE.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = winner.def.accent;
    ctx.font = 'bold 76px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 20;
    ctx.fillText(winner.def.name + ' WINS', 640, 300);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';
    ctx.font = '26px system-ui, sans-serif';
    ctx.fillText(winner.def.name + ' ' + winner.def.title + ' takes the match ' + winner.roundsWon + ' – ' + loser.roundsWon, 640, 350);
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('Press R for a rematch', 640, 420);
  }

  drawControlsFooter(ctx) {
    ctx.textAlign = 'center';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillText('P1: A/D · W · S block · F/G/H · J special      P2: ←/→ · ↑ · ↓ block · , . / · Shift special      M mute · R restart', 640, STAGE.height - 12);
  }
}
