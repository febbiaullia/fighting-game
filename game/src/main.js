// Neon Dojo — match flow and the fixed-step game loop.
// Phases: menu -> intro -> fight -> ko -> next intro ... -> matchEnd.
// Best of 3 rounds (first to 2), 60-second rounds, local 2P or versus AI.
// Screenshot scenes: ?shot=intro|fight|ko&seed=1 freezes a staged moment.

import { FIGHTER, MATCH } from './config.js';
import { Fighter, separate } from './fighter.js';
import { AiBrain } from './ai.js';
import { IDLE_INTENT, Input } from './input.js';
import { draw } from './render.js';
import { makeRng, seedFromQuery } from './rng.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const rng = makeRng(seedFromQuery(window.location.search));
const input = new Input(window);
const brain = new AiBrain(rng);

const state = {
  tick: 0,
  phase: 'menu',
  phaseTicks: 0,
  round: 1,
  timerTicks: MATCH.roundTicks,
  mode: 'ai',
  fighters: [new Fighter(0), new Fighter(1)],
  sparks: [],
  shake: 0,
  hitstop: 0,
  roundWinner: null,
  matchWinner: null,
};

function setStatus(text) {
  statusLine.textContent = text;
}

function startRound() {
  for (const fighter of state.fighters) fighter.resetForRound();
  state.timerTicks = MATCH.roundTicks;
  state.sparks = [];
  state.roundWinner = null;
  state.phase = 'intro';
  state.phaseTicks = 0;
  setStatus(`Round ${state.round}. ${state.mode === 'ai' ? 'You are Kai against the CPU.' : 'Two players, one keyboard.'}`);
}

function startMatch() {
  state.round = 1;
  state.matchWinner = null;
  for (const fighter of state.fighters) {
    fighter.roundWins = 0;
    fighter.meter = 0;
  }
  startRound();
}

function endRound(winnerIndex) {
  state.roundWinner = winnerIndex;
  if (winnerIndex !== null) state.fighters[winnerIndex].roundWins += 1;
  state.phase = 'ko';
  state.phaseTicks = 0;
  setStatus(winnerIndex === null ? 'Draw. The round is replayed.' : `K.O. Player ${winnerIndex + 1} takes the round.`);
}

function spawnSparks(x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = rng() * Math.PI * 2;
    const speed = 1 + rng() * 3.4;
    state.sparks.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1,
      life: 16 + Math.floor(rng() * 10),
      maxLife: 26,
      color,
    });
  }
}

function resolveHits() {
  const [a, b] = state.fighters;
  for (const [attacker, defender] of [[a, b], [b, a]]) {
    if (!attacker.strikeLive || attacker.attack.hasHit || defender.ko) continue;
    const gap = Math.abs(defender.centerX - attacker.centerX) - FIGHTER.width;
    const vertical = Math.abs(defender.y - attacker.y) < FIGHTER.height * 0.9;
    if (gap <= attacker.strikeReach() && vertical) {
      attacker.attack.hasHit = true;
      const result = defender.takeHit(attacker.attack.move, attacker.centerX);
      attacker.gainMeter(attacker.attack.move.meterGain);
      const hitX = defender.centerX - defender.facing * 14;
      const hitY = defender.y - FIGHTER.height * 0.62;
      spawnSparks(hitX, hitY, result === 'blocked' ? '#ffd84d' : '#ffffff', result === 'blocked' ? 6 : 12);
      if (result === 'hit') {
        // Impact feel: freeze both fighters for a few ticks and shake the
        // stage, harder for heavy and special strikes than for light ones.
        const heavyHit = attacker.attack.move.damage >= 12;
        state.hitstop = heavyHit ? 5 : 3;
        state.shake = heavyHit ? 6 : 3;
      }
      if (defender.ko) endRound(attacker.index);
    }
  }
}

function updateSparks() {
  for (const spark of state.sparks) {
    spark.x += spark.vx;
    spark.y += spark.vy;
    spark.vy += 0.12;
    spark.life -= 1;
  }
  state.sparks = state.sparks.filter((spark) => spark.life > 0);
}

function update() {
  state.tick += 1;
  state.phaseTicks += 1;
  if (state.shake > 0) state.shake -= 1;
  updateSparks();

  if (state.phase === 'menu') {
    if (input.tapped('Digit1')) state.mode = 'ai';
    if (input.tapped('Digit2')) state.mode = '2p';
    if (input.tapped('Enter')) startMatch();
    // Idle fighters breathe behind the menu banner.
    state.fighters[0].update(IDLE_INTENT, state.fighters[1]);
    state.fighters[1].update(IDLE_INTENT, state.fighters[0]);
    return;
  }

  if (state.phase === 'intro') {
    if (state.phaseTicks >= MATCH.introTicks) {
      state.phase = 'fight';
      state.phaseTicks = 0;
      setStatus('Fight!');
    }
    return;
  }

  if (state.phase === 'fight') {
    state.timerTicks -= 1;
    const p1 = input.intent(0);
    const p2 = state.mode === 'ai' ? brain.decide(state.fighters[1], state.fighters[0]) : input.intent(1);
    state.fighters[0].update(p1, state.fighters[1]);
    state.fighters[1].update(p2, state.fighters[0]);
    separate(state.fighters[0], state.fighters[1]);
    resolveHits();
    if (state.phase === 'fight' && state.timerTicks <= 0) {
      const [a, b] = state.fighters;
      endRound(a.health === b.health ? null : a.health > b.health ? 0 : 1);
    }
    return;
  }

  if (state.phase === 'ko') {
    state.fighters[0].update(IDLE_INTENT, state.fighters[1]);
    state.fighters[1].update(IDLE_INTENT, state.fighters[0]);
    if (state.phaseTicks >= MATCH.koTicks) {
      const [a, b] = state.fighters;
      if (a.roundWins >= MATCH.roundsToWin || b.roundWins >= MATCH.roundsToWin) {
        state.matchWinner = a.roundWins >= MATCH.roundsToWin ? 0 : 1;
        state.phase = 'matchEnd';
        state.phaseTicks = 0;
        setStatus(`Match over. Player ${state.matchWinner + 1} wins. Press Enter for a rematch.`);
      } else {
        if (state.roundWinner !== null) state.round += 1;
        startRound();
      }
    }
    return;
  }

  if (state.phase === 'matchEnd') {
    if (input.tapped('Digit1')) state.mode = 'ai';
    if (input.tapped('Digit2')) state.mode = '2p';
    if (input.tapped('Enter')) startMatch();
  }
}

// Staged, deterministic scenes for the entry screenshots.
function stageShot(name) {
  const [a, b] = state.fighters;
  if (name === 'intro') {
    state.phase = 'intro';
    state.phaseTicks = 10;
    setStatus('Round 1. Best of 3.');
  } else if (name === 'fight') {
    state.phase = 'fight';
    state.phaseTicks = 120;
    state.round = 2;
    state.timerTicks = 43 * 60;
    a.roundWins = 1;
    a.health = 72;
    b.health = 58;
    a.meter = 64;
    b.meter = 38;
    a.x = 408;
    b.x = 478;
    a.facing = 1;
    b.facing = -1;
    a.startAttack('heavy');
    a.attack.t = a.attack.move.startup + 1;
    b.stun = 6;
    spawnSparks(b.centerX - 16, b.y - 60, '#ffffff', 12);
    setStatus('Mid-fight: Kai lands a heavy strike on Ren.');
  } else if (name === 'ko') {
    state.phase = 'ko';
    state.phaseTicks = 30;
    state.round = 3;
    state.roundWinner = 0;
    a.roundWins = 2;
    b.roundWins = 1;
    a.health = 41;
    b.health = 0;
    b.ko = true;
    a.meter = 82;
    b.meter = 20;
    a.x = 430;
    b.x = 520;
    a.facing = 1;
    setStatus('K.O. Kai takes the round and the match.');
  }
}

if (shot) {
  state.mode = '2p';
  stageShot(shot);
} else {
  setStatus('Neon Dojo menu. Press 1 for versus AI, 2 for two players, Enter to start.');
}

let last = performance.now();
let accumulator = 0;
function frame(now) {
  accumulator += Math.min(100, now - last);
  last = now;
  while (accumulator >= 1000 / 60) {
    if (!shot) {
      if (state.hitstop > 0) state.hitstop -= 1;
      else update();
    }
    input.endTick();
    accumulator -= 1000 / 60;
  }
  draw(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
