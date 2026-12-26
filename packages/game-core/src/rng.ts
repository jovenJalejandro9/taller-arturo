export interface BootParams {
  testMode: boolean;
  seed: number;
  level: string | null;
}

export function readGameBootParams(search: string = window.location.search): BootParams {
  const params = new URLSearchParams(search);
  const testMode = params.get('testMode') === 'true' || params.get('testMode') === '1';
  const rawSeed = params.get('seed');
  const parsedSeed = rawSeed !== null ? Number.parseInt(rawSeed, 10) : NaN;
  const seed = Number.isFinite(parsedSeed) ? parsedSeed : testMode ? 12345 : Date.now() >>> 0;
  const level = params.get('level');
  return { testMode, seed, level };
}

export class SeededRng {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  /** Returns a deterministic float in [0, 1). */
  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  int(min: number, maxInclusive: number): number {
    return Math.floor(this.range(min, maxInclusive + 1));
  }

  pick<T>(items: readonly T[]): T {
    if (items.length === 0) {
      throw new Error('SeededRng.pick called with empty array');
    }
    return items[this.int(0, items.length - 1)];
  }
}
