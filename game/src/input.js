// Keyboard and mouse state. The world reads a simple snapshot each frame:
// a movement vector, edge-triggered pass / shoot presses, and an optional
// click target the controlled player should run to (or pass toward).

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.passQueued = false;
    this.shootQueued = false;
    this.sprint = false;
    this.clickTarget = null;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) {
        if (e.key === 'j' || e.key === 'J' || e.key === 'x' || e.key === 'X') this.passQueued = true;
        if (e.key === 'k' || e.key === 'K' || e.key === ' ') this.shootQueued = true;
      }
      this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      this.sprint = this.keys.has('Shift');
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      this.sprint = this.keys.has('Shift');
    });
    canvas.addEventListener('pointerdown', (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * (canvas.width / rect.width);
      const y = (e.clientY - rect.top) * (canvas.height / rect.height);
      this.clickTarget = { x, y };
    });
  }

  moveVector() {
    let x = 0, y = 0;
    if (this.keys.has('a') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('w') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('s') || this.keys.has('ArrowDown')) y += 1;
    const len = Math.hypot(x, y);
    return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
  }

  takePass() { const v = this.passQueued; this.passQueued = false; return v; }
  takeShoot() { const v = this.shootQueued; this.shootQueued = false; return v; }
  takeClick() { const v = this.clickTarget; this.clickTarget = null; return v; }
}
