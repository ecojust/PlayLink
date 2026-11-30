// Raw keyboard and mouse state. The game reads held keys every frame and drains
// one-shot presses/clicks; nothing here knows what a key means. Keys typed into a text field (the
// hero chat) belong to the field, not the game.

const TEXT_TYPES = new Set(['text', 'password', 'search', 'email', 'url', 'tel', 'number']);
const isTextField = (t) => t.isContentEditable || t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && TEXT_TYPES.has(t.type));

export class Input {
  constructor(surface) {
    this.held = new Set(); // KeyboardEvent.code values currently down
    this.presses = []; // codes pressed since the last drain (no auto-repeat)
    this.clicks = []; // { button, x, y } pointer presses on the game surface since the last drain
    this.pointer = { x: innerWidth / 2, y: innerHeight / 2 };
    this.buttons = { left: false, right: false }; // held state of presses that began on the surface
    this.wheel = 0; // accumulated wheel delta since the last drain

    addEventListener('keydown', (e) => {
      if (isTextField(e.target)) return;
      if (e.code === 'Tab' || e.code === 'Space') e.preventDefault();
      if (!e.repeat) this.presses.push(e.code);
      this.held.add(e.code);
    });
    addEventListener('keyup', (e) => this.held.delete(e.code));
    addEventListener('blur', () => this.reset());

    addEventListener('pointermove', (e) => {
      this.pointer.x = e.clientX;
      this.pointer.y = e.clientY;
    });
    surface.addEventListener('pointerdown', (e) => {
      const button = e.button === 2 ? 'right' : e.button === 0 ? 'left' : null;
      if (!button) return;
      this.buttons[button] = true;
      this.clicks.push({ button, x: e.clientX, y: e.clientY });
    });
    addEventListener('pointerup', (e) => {
      if (e.button === 0) this.buttons.left = false;
      if (e.button === 2) this.buttons.right = false;
    });
    surface.addEventListener('contextmenu', (e) => e.preventDefault());
    surface.addEventListener('wheel', (e) => { this.wheel += e.deltaY; }, { passive: true });
  }

  isDown(code) {
    return this.held.has(code);
  }

  drainPresses() {
    const out = this.presses;
    this.presses = [];
    return out;
  }

  drainClicks() {
    const out = this.clicks;
    this.clicks = [];
    return out;
  }

  drainWheel() {
    const out = this.wheel;
    this.wheel = 0;
    return out;
  }

  // Forgets held keys/buttons and any presses, clicks or wheel not yet drained, so input made
  // on a screen that did not read it (title, game over, another window) never leaks into play.
  reset() {
    this.held.clear();
    this.buttons.left = this.buttons.right = false;
    this.presses = [];
    this.clicks = [];
    this.wheel = 0;
  }
}
