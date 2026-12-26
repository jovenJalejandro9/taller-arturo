export interface FixedLoopOptions {
  /** Fixed simulation step in seconds. Defaults to 1/60. */
  stepSeconds?: number;
  /** Maximum frame delta in seconds to prevent spiral of death. Defaults to 0.1. */
  maxDeltaSeconds?: number;
  /** Called once per fixed simulation step. */
  onUpdate: (dt: number) => void;
  /** Called once per animation frame (or after manual advanceTime). */
  onRender: (alpha: number) => void;
  /** If true, pauses automatic RAF stepping so tests can drive time via advanceTime(ms). */
  manualOnly?: boolean;
}

export class FixedTimestepLoop {
  private readonly stepSeconds: number;
  private readonly maxDeltaSeconds: number;
  private readonly onUpdate: (dt: number) => void;
  private readonly onRender: (alpha: number) => void;
  private readonly manualOnly: boolean;

  private accumulator = 0;
  private rafId: number | null = null;
  private lastTimestamp: number | null = null;
  private running = false;

  constructor(options: FixedLoopOptions) {
    this.stepSeconds = options.stepSeconds ?? 1 / 60;
    this.maxDeltaSeconds = options.maxDeltaSeconds ?? 0.1;
    this.onUpdate = options.onUpdate;
    this.onRender = options.onRender;
    this.manualOnly = options.manualOnly ?? false;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTimestamp = null;
    if (this.manualOnly) {
      this.onRender(0);
      return;
    }
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  /** Deterministically advances simulation by `ms` milliseconds and renders once. */
  advanceTime(ms: number): void {
    const stepMs = this.stepSeconds * 1000;
    const steps = Math.max(1, Math.round(ms / stepMs));
    for (let i = 0; i < steps; i++) {
      this.onUpdate(this.stepSeconds);
    }
    this.onRender(0);
  }

  private tick = (timestamp: number): void => {
    if (!this.running) return;
    if (this.lastTimestamp === null) {
      this.lastTimestamp = timestamp;
    }
    const rawDelta = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const clampedDelta = Math.min(Math.max(rawDelta, 0), this.maxDeltaSeconds);
    this.accumulator += clampedDelta;

    while (this.accumulator >= this.stepSeconds) {
      this.onUpdate(this.stepSeconds);
      this.accumulator -= this.stepSeconds;
    }

    this.onRender(this.accumulator / this.stepSeconds);
    this.rafId = window.requestAnimationFrame(this.tick);
  };
}
