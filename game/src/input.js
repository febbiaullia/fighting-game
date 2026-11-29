// Keyboard input for two local players on one keyboard.
// Player 1: A/D move, W jump, S block, F light, G heavy, H special.
// Player 2: arrow keys move/jump/block, K light, L heavy, ; special.
// 1 picks versus-AI, 2 picks two-player, Enter starts or rematches.

const PREVENT = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space',
]);

export class Input {
  constructor(target) {
    this.down = new Set();
    this.pressed = new Set();
    target.addEventListener('keydown', (event) => {
      if (PREVENT.has(event.code)) event.preventDefault();
      if (!event.repeat) this.pressed.add(event.code);
      this.down.add(event.code);
    });
    target.addEventListener('keyup', (event) => {
      this.down.delete(event.code);
    });
    target.addEventListener('blur', () => {
      this.down.clear();
    });
  }

  held(code) {
    return this.down.has(code);
  }

  tapped(code) {
    return this.pressed.has(code);
  }

  endTick() {
    this.pressed.clear();
  }

  // One player's intent for this tick, from their key cluster.
  intent(player) {
    if (player === 0) {
      return {
        left: this.held('KeyA'),
        right: this.held('KeyD'),
        jump: this.tapped('KeyW'),
        block: this.held('KeyS'),
        light: this.tapped('KeyF'),
        heavy: this.tapped('KeyG'),
        special: this.tapped('KeyH'),
      };
    }
    return {
      left: this.held('ArrowLeft'),
      right: this.held('ArrowRight'),
      jump: this.tapped('ArrowUp'),
      block: this.held('ArrowDown'),
      light: this.tapped('KeyK'),
      heavy: this.tapped('KeyL'),
      special: this.tapped('Semicolon'),
    };
  }
}

export const IDLE_INTENT = Object.freeze({
  left: false,
  right: false,
  jump: false,
  block: false,
  light: false,
  heavy: false,
  special: false,
});
