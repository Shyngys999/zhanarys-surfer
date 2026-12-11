/**
 * Authentic Subway Surfers Touch & Keyboard Input Manager with Action Buffering.
 * - Zero-latency swipe detection on touchmove (does not wait for touchend!)
 * - 180ms action buffer queue so early swipes before landing execute on the exact frame
 * - Double-tap anywhere on screen activates Броне-Борд «Астана»
 */
export class InputManager {
  constructor(canvas, { onAction, onTapCanvas }) {
    this.canvas = canvas;
    this.onAction = onAction;
    this.onTapCanvas = onTapCanvas;

    this.activeTouchId = null;
    this.startX = 0;
    this.startY = 0;
    this.startTime = 0;
    this.swipeConsumed = false;
    this.lastTapTime = 0;

    // Input queue for Subway Surfers-style buffered inputs
    this.queue = [];
    this.bufferWindowMs = 185;
    this.swipeThresholdPx = 22;

    this._bindTouch();
    this._bindKeyboard();
  }

  enqueue(action) {
    this.queue.push({ action, expiresAt: performance.now() + this.bufferWindowMs });
    if (this.onAction) this.onAction(action);
  }

  consumeBuffered(predicateFn) {
    const now = performance.now();
    // Prune expired inputs
    while (this.queue.length > 0 && this.queue[0].expiresAt < now) {
      this.queue.shift();
    }
    for (let i = 0; i < this.queue.length; i++) {
      if (predicateFn(this.queue[i].action)) {
        const [{ action }] = this.queue.splice(i, 1);
        return action;
      }
    }
    return null;
  }

  clearQueue() {
    this.queue.length = 0;
  }

  _bindTouch() {
    this.canvas.addEventListener(
      'touchstart',
      (e) => {
        if (this.activeTouchId !== null) return;
        const t = e.changedTouches[0];
        if (!t) return;
        this.activeTouchId = t.identifier;
        this.startX = t.clientX;
        this.startY = t.clientY;
        this.startTime = performance.now();
        this.swipeConsumed = false;
      },
      { passive: false }
    );

    this.canvas.addEventListener(
      'touchmove',
      (e) => {
        if (this.activeTouchId === null) return;
        let t = null;
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === this.activeTouchId) {
            t = e.changedTouches[i];
            break;
          }
        }
        if (!t) return;
        e.preventDefault();
        if (this.swipeConsumed) return;

        const dx = t.clientX - this.startX;
        const dy = t.clientY - this.startY;
        const absX = Math.abs(dx);
        const absY = Math.abs(dy);

        if (absX < this.swipeThresholdPx && absY < this.swipeThresholdPx) return;

        this.swipeConsumed = true;
        if (absX > absY) {
          this.enqueue(dx > 0 ? 'right' : 'left');
        } else {
          this.enqueue(dy < 0 ? 'up' : 'down');
        }
      },
      { passive: false }
    );

    const endTouch = (e) => {
      if (this.activeTouchId === null) return;
      let matched = false;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.activeTouchId) {
          matched = true;
          break;
        }
      }
      if (!matched) return;
      this.activeTouchId = null;

      if (!this.swipeConsumed) {
        const now = performance.now();
        if (now - this.startTime < 280) {
          if (this.onTapCanvas) this.onTapCanvas();
          if (now - this.lastTapTime < 310) {
            this.enqueue('board');
            this.lastTapTime = 0;
          } else {
            this.lastTapTime = now;
          }
        }
      }
    };

    this.canvas.addEventListener('touchend', endTouch, { passive: true });
    this.canvas.addEventListener('touchcancel', endTouch, { passive: true });
    document.addEventListener('gesturestart', (e) => e.preventDefault());
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          e.preventDefault();
          this.enqueue('left');
          break;
        case 'ArrowRight':
        case 'KeyD':
          e.preventDefault();
          this.enqueue('right');
          break;
        case 'ArrowUp':
        case 'KeyW':
        case 'Space':
          e.preventDefault();
          this.enqueue('up');
          break;
        case 'ArrowDown':
        case 'KeyS':
          e.preventDefault();
          this.enqueue('down');
          break;
        case 'Digit1':
          this.enqueue('kumys');
          break;
        case 'Digit2':
          this.enqueue('magnet');
          break;
        case 'Digit3':
        case 'ShiftLeft':
        case 'ShiftRight':
          this.enqueue('board');
          break;
        case 'Escape':
          this.enqueue('pause');
          break;
      }
    });
  }
}
