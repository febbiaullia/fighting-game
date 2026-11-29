// One fighter: position, health, meter and the little state machine that
// turns an intent (walk, jump, block, attack) into movement and strikes.

import { FIGHTER, MOVES, PHYSICS, STAGE } from './config.js';

export class Fighter {
  constructor(index) {
    this.index = index;
    this.resetForRound();
    this.meter = 0;
    this.roundWins = 0;
  }

  resetForRound() {
    this.x = FIGHTER.startX[this.index];
    this.y = STAGE.floorY;
    this.vx = 0;
    this.vy = 0;
    this.health = FIGHTER.maxHealth;
    this.facing = this.index === 0 ? 1 : -1;
    this.attack = null; // { name, move, t, hasHit }
    this.stun = 0; // hitstun or blockstun ticks left
    this.blocking = false;
    this.walkCycle = 0;
    this.ko = false;
    this.flash = 0; // white flash ticks after taking a hit
  }

  get centerX() {
    return this.x + FIGHTER.width / 2;
  }

  get frontEdge() {
    return this.facing > 0 ? this.x + FIGHTER.width : this.x;
  }

  get busy() {
    return this.attack !== null || this.stun > 0 || this.ko;
  }

  get airborne() {
    return this.y < STAGE.floorY;
  }

  faceOpponent(opponent) {
    if (!this.busy && !this.airborne) {
      this.facing = opponent.centerX >= this.centerX ? 1 : -1;
    }
  }

  startAttack(name) {
    const move = MOVES[name];
    if (!move || this.busy || this.airborne) return false;
    if (this.meter < move.meterCost) return false;
    this.meter -= move.meterCost;
    this.attack = { name, move, t: 0, hasHit: false };
    return true;
  }

  // True while the current attack can connect with the opponent.
  get strikeLive() {
    if (!this.attack) return false;
    const { move, t } = this.attack;
    return t >= move.startup && t < move.startup + move.active;
  }

  strikeReach() {
    return this.attack ? this.attack.move.reach : 0;
  }

  takeHit(move, fromX) {
    if (this.ko) return 'none';
    const wasBlocking = this.blocking && !this.airborne && this.stun === 0;
    const direction = this.centerX >= fromX ? 1 : -1;
    this.attack = null;
    if (wasBlocking) {
      this.health = Math.max(1, this.health - move.chip);
      this.stun = Math.ceil(move.stun * 0.6);
      this.vx = direction * move.push * 0.6;
      this.meter = Math.min(FIGHTER.maxMeter, this.meter + 4);
      return 'blocked';
    }
    this.health = Math.max(0, this.health - move.damage);
    this.stun = move.stun;
    this.vx = direction * move.push;
    this.flash = 5;
    this.meter = Math.min(FIGHTER.maxMeter, this.meter + 6);
    if (this.health <= 0) {
      this.ko = true;
      this.vy = -6;
    }
    return 'hit';
  }

  gainMeter(amount) {
    this.meter = Math.min(FIGHTER.maxMeter, this.meter + amount);
  }

  update(intent, opponent) {
    if (this.flash > 0) this.flash -= 1;

    if (this.attack) {
      this.attack.t += 1;
      const { move } = this.attack;
      if (this.attack.t >= move.startup + move.active + move.recovery) {
        this.attack = null;
      }
    }

    if (this.stun > 0) {
      this.stun -= 1;
      this.blocking = false;
    } else if (!this.ko) {
      this.blocking = Boolean(intent.block) && !this.attack && !this.airborne;
      if (!this.attack && !this.blocking) {
        if (intent.left) {
          this.vx = -PHYSICS.walkSpeed;
          this.walkCycle += 1;
        } else if (intent.right) {
          this.vx = PHYSICS.walkSpeed;
          this.walkCycle += 1;
        } else if (!this.airborne) {
          this.vx *= PHYSICS.friction;
          if (Math.abs(this.vx) < 0.05) this.vx = 0;
        }
        if (intent.jump && !this.airborne) {
          this.vy = PHYSICS.jumpVelocity;
          if (intent.left) this.vx = -PHYSICS.airDrift;
          if (intent.right) this.vx = PHYSICS.airDrift;
        }
      }
      if (intent.light) this.startAttack('light');
      else if (intent.heavy) this.startAttack('heavy');
      else if (intent.special) this.startAttack('special');
    }

    this.x += this.vx;
    this.y += this.vy;
    if (this.y < STAGE.floorY || this.vy < 0) {
      this.vy += PHYSICS.gravity;
    }
    if (this.y >= STAGE.floorY) {
      this.y = STAGE.floorY;
      this.vy = 0;
    }
    if (!this.airborne && this.stun === 0 && !this.attack) {
      this.vx *= PHYSICS.friction;
    }
    if (this.stun > 0) this.vx *= PHYSICS.pushbackDecay;

    this.x = Math.max(STAGE.leftWall, Math.min(STAGE.rightWall - FIGHTER.width, this.x));
    this.faceOpponent(opponent);
  }
}

// Keep the two fighters from standing inside each other.
export function separate(a, b) {
  const minGap = FIGHTER.width - 6;
  const overlap = minGap - Math.abs(a.centerX - b.centerX);
  if (overlap > 0 && !a.ko && !b.ko) {
    const push = overlap / 2;
    if (a.centerX < b.centerX) {
      a.x -= push;
      b.x += push;
    } else {
      a.x += push;
      b.x -= push;
    }
    a.x = Math.max(STAGE.leftWall, Math.min(STAGE.rightWall - FIGHTER.width, a.x));
    b.x = Math.max(STAGE.leftWall, Math.min(STAGE.rightWall - FIGHTER.width, b.x));
  }
}
