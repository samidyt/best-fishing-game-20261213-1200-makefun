// Stillwater Days — mouse and keyboard, kept in one place. The canvas is
// scaled to fit the window, so every pointer position is mapped back to
// the game's own 1280x720 coordinates before anything else sees it.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.x = 640;
    this.y = 360;
    this.down = false;
    this.clicked = false; // true for one frame after a press
    this.released = false; // true for one frame after a release
    this.keys = new Set();
    this.keyPressed = new Set(); // keys pressed this frame

    canvas.addEventListener('pointermove', (e) => {
      const p = this._toGame(e);
      this.x = p.x;
      this.y = p.y;
    });
    canvas.addEventListener('pointerdown', (e) => {
      const p = this._toGame(e);
      this.x = p.x;
      this.y = p.y;
      if (!this.down) this.clicked = true;
      this.down = true;
    });
    window.addEventListener('pointerup', () => {
      if (this.down) this.released = true;
      this.down = false;
    });
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      this.keyPressed.add(e.code);
      if (e.code === 'Space') e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.down = false;
      this.keys.clear();
    });
  }

  _toGame(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 1280,
      y: ((e.clientY - rect.top) / rect.height) * 720,
    };
  }

  // Call at the end of each frame: one-frame flags clear.
  endFrame() {
    this.clicked = false;
    this.released = false;
    this.keyPressed.clear();
  }

  get spaceDown() { return this.keys.has('Space'); }
  get spacePressed() { return this.keyPressed.has('Space'); }
  get reeling() { return this.down || this.spaceDown; }

  inside(x, y, w, h) {
    return this.x >= x && this.x <= x + w && this.y >= y && this.y <= y + h;
  }
}
