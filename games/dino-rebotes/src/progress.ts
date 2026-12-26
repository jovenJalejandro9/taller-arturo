import { levels } from './content';
import { powers, type Power } from './game';

export const saveKey = 'arturo_dino_rebotes_v2';
export const trails = ['Arcoíris', 'Aurora', 'Fuego', 'Caramelo', 'Océano', 'Sol'];
type RecordEntry = { stars: number; score: number; gift: number };

export class Progress {
  records: Record<number, RecordEntry> = {};
  skin = 0;
  power: Power = 'triple';

  constructor() {
    try {
      const data = JSON.parse(localStorage.getItem(saveKey) ?? '{}');
      for (const { id, chest } of levels) {
        const r = data?.records?.[id];
        if (!r || ![1, 2, 3].includes(r.stars) || !Number.isSafeInteger(r.score) || r.score < 0) continue;
        const gift = chest && Number.isInteger(r.gift) && trails[r.gift] ? r.gift : 0;
        this.records[id] = { score: r.score, stars: r.stars, gift };
      }
      if (Number.isInteger(data?.skin) && this.records[data.skin]) this.skin = data.skin;
      if (powers.includes(data?.power)) this.power = data.power;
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
    const old = this.records[id];
    this.records[id] = {
      stars: Math.max(old?.stars ?? 0, stars),
      score: Math.max(old?.score ?? 0, score),
      gift: old?.gift ?? (levels[id - 1].chest ? gift : 0),
    };
    this.save();
  }

  reset() {
    this.skin = 0;
    this.power = 'triple';
    this.records = {};
    this.save();
  }
}
