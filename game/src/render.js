// All drawing for Neon Dojo: a lantern-lit dojo at night, two gi-clad
// fighters built from rounded shapes, and the arcade HUD — health bars,
// special meters, round pips, timer and round banners.

import { COLORS, FIGHTER, NAMES, STAGE } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, tick) {
  const sky = ctx.createLinearGradient(0, 0, 0, STAGE.height);
  sky.addColorStop(0, '#0a0e2a');
  sky.addColorStop(0.55, '#141b4d');
  sky.addColorStop(1, '#1d0f38');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);

  // Moon and drifting glow motes.
  ctx.fillStyle = '#f5eeda';
  ctx.beginPath();
  ctx.arc(798, 84, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(245,238,218,0.18)';
  ctx.beginPath();
  ctx.arc(798, 84, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(160,220,255,0.5)';
  for (let i = 0; i < 26; i += 1) {
    const x = (i * 173 + 41) % STAGE.width;
    const y = 30 + ((i * 67 + Math.floor(tick / 6)) % 220);
    ctx.fillRect(x, y, 2, 2);
  }

  // Torii gate silhouette with a neon rim.
  ctx.fillStyle = '#070a1f';
  ctx.fillRect(330, 120, 300, 20);
  ctx.fillRect(356, 160, 248, 12);
  ctx.fillRect(368, 120, 18, 342);
  ctx.fillRect(574, 120, 18, 342);
  ctx.strokeStyle = 'rgba(255,79,163,0.65)';
  ctx.lineWidth = 2;
  ctx.strokeRect(330, 120, 300, 20);
  ctx.strokeStyle = 'rgba(25,211,230,0.5)';
  ctx.beginPath();
  ctx.moveTo(368, 462);
  ctx.lineTo(368, 140);
  ctx.moveTo(592, 462);
  ctx.lineTo(592, 140);
  ctx.stroke();

  // Dojo wall panels and hanging lanterns.
  ctx.fillStyle = 'rgba(10,14,40,0.85)';
  ctx.fillRect(0, 250, STAGE.width, 212);
  ctx.strokeStyle = 'rgba(120,140,255,0.16)';
  for (let x = 60; x < STAGE.width; x += 120) {
    ctx.strokeRect(x, 268, 92, 150);
  }
  for (const lx of [96, 480, 864]) {
    ctx.strokeStyle = '#2a2f5e';
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx, 54);
    ctx.stroke();
    const glow = ctx.createRadialGradient(lx, 78, 4, lx, 78, 46);
    glow.addColorStop(0, 'rgba(255,196,86,0.85)');
    glow.addColorStop(1, 'rgba(255,196,86,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, 78, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffb347';
    roundRect(ctx, lx - 13, 58, 26, 40, 9);
    ctx.fill();
    ctx.fillStyle = '#7a3c00';
    ctx.fillRect(lx - 13, 70, 26, 3);
    ctx.fillRect(lx - 13, 84, 26, 3);
  }

  // Wooden floor with a neon front edge.
  ctx.fillStyle = '#241539';
  ctx.fillRect(0, STAGE.floorY, STAGE.width, STAGE.height - STAGE.floorY);
  ctx.strokeStyle = 'rgba(190,150,255,0.18)';
  for (let x = 0; x <= STAGE.width; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, STAGE.floorY);
    ctx.lineTo(x - 26, STAGE.height);
    ctx.stroke();
  }
  ctx.fillStyle = '#19d3e6';
  ctx.fillRect(0, STAGE.floorY, STAGE.width, 3);
  ctx.fillStyle = 'rgba(25,211,230,0.25)';
  ctx.fillRect(0, STAGE.floorY + 3, STAGE.width, 7);
}

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawFighter(ctx, fighter, tick) {
  const palette = COLORS[fighter.index];
  const cx = fighter.centerX;
  const feet = fighter.y;
  const dir = fighter.facing;
  const h = FIGHTER.height;

  // Ground shadow shrinks as the fighter jumps.
  const airGap = STAGE.floorY - feet;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(cx, STAGE.floorY + 10, Math.max(12, 30 - airGap * 0.09), 6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (fighter.ko) {
    // Down on the mat: body lying flat, one arm flung out.
    ctx.fillStyle = palette.gi;
    roundRect(ctx, cx - 44, feet - 16, 88, 15, 7);
    ctx.fill();
    ctx.fillStyle = palette.skin;
    ctx.beginPath();
    ctx.arc(cx - dir * 52, feet - 10, 10, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, cx + dir * 30, feet - 10, cx + dir * 52, feet - 4, 8, palette.gi);
    return;
  }

  const hipY = feet - h * 0.52;
  const shoulderY = feet - h * 0.86;
  const headY = feet - h + 10;
  const walking = Math.abs(fighter.vx) > 0.4 && !fighter.airborne;
  const step = walking ? Math.sin(fighter.walkCycle * 0.55) * 10 : 0;
  const crouch = fighter.blocking ? 7 : 0;

  // Legs.
  const frontFootX = cx + dir * (12 + step);
  const backFootX = cx - dir * (12 - step);
  if (fighter.attack && fighter.attack.name === 'heavy' && fighter.strikeLive) {
    limb(ctx, cx, hipY + crouch, cx + dir * 46, hipY - 6, 11, palette.dark);
    limb(ctx, cx, hipY + crouch, backFootX, feet, 11, palette.dark);
  } else if (fighter.airborne) {
    limb(ctx, cx, hipY, cx + dir * 16, feet - 14, 11, palette.dark);
    limb(ctx, cx, hipY, cx - dir * 10, feet - 6, 11, palette.dark);
  } else {
    limb(ctx, cx, hipY + crouch, frontFootX, feet, 11, palette.dark);
    limb(ctx, cx, hipY + crouch, backFootX, feet, 11, palette.dark);
  }

  // Torso (gi) and belt.
  ctx.fillStyle = fighter.flash > 0 ? '#ffffff' : palette.gi;
  roundRect(ctx, cx - 17, shoulderY + crouch, 34, hipY - shoulderY + 8, 9);
  ctx.fill();
  ctx.fillStyle = palette.belt;
  ctx.fillRect(cx - 17, hipY - 4 + crouch, 34, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.moveTo(cx - 3, shoulderY + crouch + 4);
  ctx.lineTo(cx + 12, shoulderY + crouch + 4);
  ctx.lineTo(cx + 2, hipY + crouch - 4);
  ctx.closePath();
  ctx.fill();

  // Arms by state.
  const shoulderX = cx + dir * 8;
  if (fighter.attack && fighter.strikeLive && fighter.attack.name !== 'heavy') {
    const reach = fighter.attack.name === 'special' ? 52 : 38;
    limb(ctx, shoulderX, shoulderY + 8 + crouch, cx + dir * reach, shoulderY + 10 + crouch, 9, palette.gi);
    limb(ctx, shoulderX, shoulderY + 10 + crouch, cx + dir * (reach - 8), shoulderY + 20 + crouch, 9, palette.gi);
    if (fighter.attack.name === 'special') {
      const wave = ctx.createRadialGradient(cx + dir * 64, shoulderY + 14, 2, cx + dir * 64, shoulderY + 14, 26);
      wave.addColorStop(0, 'rgba(255,255,255,0.95)');
      wave.addColorStop(0.4, palette.glow);
      wave.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = wave;
      ctx.beginPath();
      ctx.arc(cx + dir * 64, shoulderY + 14, 26, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (fighter.blocking) {
    limb(ctx, shoulderX, shoulderY + 8 + crouch, cx + dir * 20, shoulderY + 16 + crouch, 9, palette.gi);
    limb(ctx, shoulderX, shoulderY + 12 + crouch, cx + dir * 20, shoulderY + 30 + crouch, 9, palette.gi);
    ctx.strokeStyle = palette.glow;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx + dir * 24, shoulderY + 22 + crouch, 20, -1.1, 1.1);
    ctx.stroke();
  } else if (fighter.stun > 0) {
    limb(ctx, shoulderX, shoulderY + 8, cx - dir * 16, shoulderY + 30, 9, palette.gi);
    limb(ctx, shoulderX, shoulderY + 10, cx - dir * 6, shoulderY + 34, 9, palette.gi);
  } else {
    const bob = Math.sin(tick * 0.12 + fighter.index * 2) * 2;
    limb(ctx, shoulderX, shoulderY + 8 + bob, cx + dir * 20, shoulderY + 18 + bob, 9, palette.gi);
    limb(ctx, shoulderX, shoulderY + 10 + bob, cx + dir * 14, shoulderY + 30 + bob, 9, palette.gi);
  }

  // Head with a headband.
  ctx.fillStyle = fighter.flash > 0 ? '#ffffff' : palette.skin;
  ctx.beginPath();
  ctx.arc(cx + dir * 2, headY + crouch, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.dark;
  ctx.fillRect(cx + dir * 2 - 11, headY + crouch - 8, 22, 5);
  ctx.fillRect(cx - dir * 12, headY + crouch - 8, 4, 14);
}

function drawBar(ctx, x, y, w, h, fraction, fill, alignRight) {
  ctx.fillStyle = 'rgba(6,8,24,0.85)';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 5);
  ctx.fill();
  ctx.fillStyle = '#2a2f5e';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  const filled = Math.max(0, Math.min(1, fraction)) * w;
  ctx.fillStyle = fill;
  if (filled > 0) {
    roundRect(ctx, alignRight ? x + w - filled : x, y, filled, h, 4);
    ctx.fill();
  }
}

function drawHud(ctx, state) {
  const [a, b] = state.fighters;
  const barW = 372;
  drawBar(ctx, 28, 22, barW, 20, a.health / FIGHTER.maxHealth, a.health > 30 ? '#39e75f' : '#ff5347', false);
  drawBar(ctx, STAGE.width - 28 - barW, 22, barW, 20, b.health / FIGHTER.maxHealth, b.health > 30 ? '#39e75f' : '#ff5347', true);

  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = COLORS[0].gi;
  ctx.textAlign = 'left';
  ctx.fillText(`${NAMES[0]}${state.mode === 'ai' ? '' : ' · P1'}`, 28, 62);
  ctx.fillStyle = COLORS[1].gi;
  ctx.textAlign = 'right';
  ctx.fillText(`${NAMES[1]}${state.mode === 'ai' ? ' · CPU' : ' · P2'}`, STAGE.width - 28, 62);

  // Round pips under each name.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < a.roundWins ? '#ffd84d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(36 + i * 18, 76, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < b.roundWins ? '#ffd84d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(STAGE.width - 36 - i * 18, 76, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Timer.
  const seconds = Math.max(0, Math.ceil(state.timerTicks / 60));
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = seconds <= 10 && state.phase === 'fight' ? '#ff5347' : '#ffffff';
  ctx.fillText(String(seconds), STAGE.width / 2, 52);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillText(`ROUND ${state.round}`, STAGE.width / 2, 70);

  // Special meters along the bottom.
  drawBar(ctx, 28, STAGE.height - 34, 300, 13, a.meter / FIGHTER.maxMeter, '#19d3e6', false);
  drawBar(ctx, STAGE.width - 328, STAGE.height - 34, 300, 13, b.meter / FIGHTER.maxMeter, '#ff4fa3', true);
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.textAlign = 'left';
  ctx.fillText(a.meter >= 50 ? 'SPECIAL READY — H' : 'SPECIAL', 28, STAGE.height - 40);
  ctx.textAlign = 'right';
  ctx.fillText(b.meter >= 50 ? (state.mode === 'ai' ? 'SPECIAL READY' : 'SPECIAL READY — ;') : 'SPECIAL', STAGE.width - 28, STAGE.height - 40);
}

function drawSparks(ctx, sparks) {
  for (const spark of sparks) {
    ctx.fillStyle = spark.color;
    ctx.globalAlpha = Math.max(0, spark.life / spark.maxLife);
    ctx.fillRect(spark.x - 2, spark.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
}

function banner(ctx, text, sub, color) {
  ctx.textAlign = 'center';
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(4,6,20,0.85)';
  ctx.strokeText(text, STAGE.width / 2, 238);
  ctx.fillStyle = color;
  ctx.fillText(text, STAGE.width / 2, 238);
  if (sub) {
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, STAGE.width / 2, 274);
  }
}

export function draw(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    const mag = state.shake * 0.7;
    ctx.translate(Math.sin(state.tick * 2.7) * mag, Math.cos(state.tick * 3.1) * mag * 0.6);
  }
  drawBackground(ctx, state.tick);
  drawFighter(ctx, state.fighters[0], state.tick);
  drawFighter(ctx, state.fighters[1], state.tick);
  drawSparks(ctx, state.sparks);
  ctx.restore();

  drawHud(ctx, state);

  if (state.phase === 'menu') {
    banner(ctx, 'NEON DOJO', 'Press 1 for versus AI · 2 for two players · Enter to start', '#19d3e6');
  } else if (state.phase === 'intro') {
    banner(ctx, `ROUND ${state.round}`, 'Best of 3 — first to 2 rounds', '#ffd84d');
  } else if (state.phase === 'fight' && state.phaseTicks < 35) {
    banner(ctx, 'FIGHT!', '', '#39e75f');
  } else if (state.phase === 'ko') {
    banner(ctx, 'K.O.!', state.roundWinner === null ? 'Draw — round replayed' : `${NAMES[state.roundWinner]} takes the round`, '#ff5347');
  } else if (state.phase === 'matchEnd') {
    banner(ctx, `${NAMES[state.matchWinner]} WINS!`, 'Press Enter for a rematch', '#ffd84d');
  }
}
