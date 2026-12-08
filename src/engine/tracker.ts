// Counts ACTIVE reading time only: the page is visible AND the child touched/scrolled recently.
// Time with the phone face-down, app in background or no input for IDLE_MS is "ignored", not counted.

export const IDLE_MS = 45_000;

export class ActiveTimer {
  activeMs = 0;
  ignoredMs = 0;
  private lastInput = Date.now();
  private lastTick = Date.now();
  private running = false;
  private interval: number | undefined;
  private onTick: (() => void) | undefined;

  constructor(onTick?: () => void) {
    this.onTick = onTick;
  }

  private bump = () => {
    this.lastInput = Date.now();
  };

  private onVisibility = () => {
    this.tick();
    if (document.visibilityState === 'visible') this.lastInput = Date.now();
  };

  private tick = () => {
    const now = Date.now();
    const dt = Math.min(now - this.lastTick, 5_000); // a suspended tab can't dump a huge chunk in either bucket
    this.lastTick = now;
    if (!this.running) return;
    const visible = document.visibilityState === 'visible';
    if (visible && now - this.lastInput < IDLE_MS) this.activeMs += dt;
    else this.ignoredMs += dt;
    this.onTick?.();
  };

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTick = Date.now();
    this.lastInput = Date.now();
    for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const)
      window.addEventListener(ev, this.bump, { passive: true });
    window.addEventListener('scroll', this.bump, { passive: true, capture: true });
    document.addEventListener('visibilitychange', this.onVisibility);
    this.interval = window.setInterval(this.tick, 1000);
  }

  pause() {
    this.tick();
    this.running = false;
    window.clearInterval(this.interval);
    for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const) window.removeEventListener(ev, this.bump);
    window.removeEventListener('scroll', this.bump, { capture: true });
    document.removeEventListener('visibilitychange', this.onVisibility);
  }

  reset() {
    this.activeMs = 0;
    this.ignoredMs = 0;
  }
}

export const wordCount = (s: string) => s.trim().split(/\s+/).length;
