import { chapters, levels } from './content';
import { difficulties, powers, type Checkpoint, type Difficulty, type Power } from './game';

export const saveKey = 'arturo_dino_rebotes_v2';
export const trails = ['Arcoíris', 'Aurora', 'Fuego', 'Caramelo', 'Océano', 'Sol'];
type RecordEntry = { stars: number; score: number; gift: number };

export class Progress {
  records: Record<number, RecordEntry> = {};
  checkpoint?: Checkpoint;
  skin = 0;
  power: Power = 'triple';
  difficulty: Difficulty = 'peque';
  best: Record<Difficulty, Record<number, number>> = { peque: {}, aventurero: {}, maestro: {} };

  constructor() {
    try {
      const data = JSON.parse(localStorage.getItem(saveKey) ?? '{}');
      if (difficulties.includes(data?.difficulty)) this.difficulty = data.difficulty;
      for (const { id, chest } of levels) {
        for (const d of difficulties) {
          const value = data?.best?.[d]?.[id];
          if (Number.isSafeInteger(value) && value > 0) this.best[d][id] = value;
        }
        const r = data?.records?.[id];
        if (!r || ![1, 2, 3].includes(r.stars) || !Number.isSafeInteger(r.score) || r.score < 0) continue;
        const gift = chest && Number.isInteger(r.gift) && trails[r.gift] ? r.gift : 0;
        this.records[id] = { score: r.score, stars: r.stars, gift };
        if (!data.best) this.best.peque[id] = r.score;
      }
      if (Number.isInteger(data?.skin) && this.records[data.skin]) this.skin = data.skin;
      if (powers.includes(data?.power)) this.power = data.power;
      const c = data?.checkpoint;
      if (c?.level === this.unlocked && !this.records[c.level] &&
          [c.phase, c.score, c.ballsLeft, c.bestCombo, c.catches].every((n) => Number.isSafeInteger(n) && n >= 0) &&
          c.phase > 0 && c.phase < chapters(c.level).length && c.score < 1e8 &&
          c.ballsLeft > 0 && c.ballsLeft < 1000 && typeof c.bonus === 'boolean') {
        this.checkpoint = c;
      }
    } catch {
      /* The same in-memory profile works when storage is disabled. */
    }
  }

  get unlocked() {
    return levels.find((l) => !this.records[l.id])?.id ?? levels.length;
  }
  get count() {
    return Object.keys(this.records).length;
  }
  get gift() {
    return this.records[this.skin]?.gift ?? 0;
  }

  save() {
    try {
      localStorage.setItem(saveKey, JSON.stringify(this));
    } catch {
      /* Private mode. */
    }
  }

  complete(id: number, stars: number, score: number, gift: number) {
    if (this.checkpoint?.level === id) this.checkpoint = undefined;
    const old = this.records[id];
    const table = this.best[this.difficulty];
    table[id] = Math.max(table[id] ?? 0, score);
    this.records[id] = {
      stars: Math.max(old?.stars ?? 0, stars),
      score: Math.max(old?.score ?? 0, score),
      gift: old?.gift ?? (levels[id - 1].chest ? gift : 0),
    };
    this.save();
  }

  reset() {
    this.difficulty = 'peque';
    this.best = { peque: {}, aventurero: {}, maestro: {} };
    this.checkpoint = undefined;
    this.skin = 0;
    this.power = 'triple';
    this.records = {};
    this.save();
  }
}
