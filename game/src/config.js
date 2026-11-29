// Neon Dojo — shared tuning constants for the two-player fighting game.
// One place for stage size, physics and move data so the fighter, AI and
// renderer all agree on the numbers.

export const STAGE = {
  width: 960,
  height: 540,
  floorY: 462,
  leftWall: 36,
  rightWall: 924,
};

export const PHYSICS = {
  gravity: 0.85,
  walkSpeed: 3.4,
  jumpVelocity: -15.5,
  airDrift: 2.6,
  friction: 0.72,
  pushbackDecay: 0.8,
};

export const FIGHTER = {
  width: 46,
  height: 98,
  maxHealth: 100,
  maxMeter: 100,
  startX: [250, 710],
};

// Frame data at 60 ticks per second. An attack is startup frames (wind-up),
// then active frames (can connect), then recovery frames (vulnerable).
// `reach` is how far past the attacker's front edge the strike extends.
export const MOVES = {
  light: {
    damage: 6,
    chip: 1,
    reach: 34,
    startup: 5,
    active: 4,
    recovery: 9,
    push: 3.5,
    stun: 11,
    meterGain: 7,
    meterCost: 0,
  },
  heavy: {
    damage: 12,
    chip: 2,
    reach: 42,
    startup: 11,
    active: 5,
    recovery: 17,
    push: 7,
    stun: 17,
    meterGain: 11,
    meterCost: 0,
  },
  special: {
    damage: 19,
    chip: 3,
    reach: 58,
    startup: 15,
    active: 6,
    recovery: 23,
    push: 11,
    stun: 22,
    meterGain: 0,
    meterCost: 50,
  },
};

export const MATCH = {
  roundsToWin: 2,
  roundTicks: 60 * 60,
  introTicks: 95,
  fightBannerTicks: 35,
  koTicks: 150,
};

export const NAMES = ['KAI', 'REN'];
export const COLORS = [
  { gi: '#19d3e6', dark: '#0b6e7d', glow: 'rgba(25,211,230,0.55)', skin: '#f2c79b', belt: '#08323b' },
  { gi: '#ff4fa3', dark: '#8f1f57', glow: 'rgba(255,79,163,0.55)', skin: '#e8b48c', belt: '#3d0a24' },
];
