// The versus-AI opponent: a small decision loop that re-plans a few times a
// second — close the distance, strike in range, guard when pressed, and
// spend a full meter on the special. All choices run through the seeded
// generator so a given seed replays the same match.

import { FIGHTER, MOVES } from './config.js';

export class AiBrain {
  constructor(rng) {
    this.rng = rng;
    this.plan = 'approach';
    this.planTicks = 0;
    this.intent = {
      left: false, right: false, jump: false, block: false,
      light: false, heavy: false, special: false,
    };
  }

  decide(self, foe) {
    this.planTicks -= 1;
    const gap = Math.abs(foe.centerX - self.centerX) - FIGHTER.width;
    const toward = foe.centerX >= self.centerX ? 'right' : 'left';
    const away = toward === 'right' ? 'left' : 'right';

    if (this.planTicks <= 0) {
      this.planTicks = 8 + Math.floor(this.rng() * 10);
      if (self.meter >= MOVES.special.meterCost && gap < 150 && this.rng() < 0.55) {
        this.plan = 'special';
      } else if (foe.attack && gap < 120 && this.rng() < 0.5) {
        this.plan = 'guard';
      } else if (gap > 70) {
        this.plan = this.rng() < 0.18 ? 'jump-in' : 'approach';
      } else if (gap > 26) {
        this.plan = this.rng() < 0.7 ? 'approach' : 'strike';
      } else {
        const roll = this.rng();
        this.plan = roll < 0.55 ? 'strike' : roll < 0.78 ? 'guard' : 'retreat';
      }
    }

    const intent = {
      left: false, right: false, jump: false, block: false,
      light: false, heavy: false, special: false,
    };
    if (self.busy) {
      this.intent = intent;
      return intent;
    }
    switch (this.plan) {
      case 'approach':
        intent[toward] = true;
        break;
      case 'retreat':
        intent[away] = true;
        break;
      case 'guard':
        intent.block = true;
        break;
      case 'jump-in':
        intent[toward] = true;
        intent.jump = !self.airborne;
        break;
      case 'special':
        intent.special = true;
        this.plan = 'approach';
        break;
      case 'strike':
        if (gap < 52) {
          if (this.rng() < 0.62) intent.light = true;
          else intent.heavy = true;
          this.plan = 'approach';
          this.planTicks = 6;
        } else {
          intent[toward] = true;
        }
        break;
      default:
        intent[toward] = true;
    }
    this.intent = intent;
    return intent;
  }
}
