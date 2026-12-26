import { heroes, powers, stages, stickerNames } from './adventure';
import type { Checkpoint } from './battle';

export const key = 'arturo_dino_heroe_v2';
export type Save = {
  muted: boolean; hero: number; completed: number[]; stickers: number[]; records: number[]; rescued: number[];
  checkpoints: Partial<Record<number, Checkpoint>>;
};
export const newSave = (): Save => ({
  muted: false, hero: 0, completed: [], stickers: [],
  records: stages.map(() => 0), rescued: stages.map(() => 0), checkpoints: {}
});

function valid(point: Checkpoint, n: number) {
  const within = (a: number, min: number, max: number) => Number.isInteger(a) && a >= min && a <= max;
  return point?.level === n && within(point.chapter, 1, 5) && within(point.hero, 0, heroes.length - 1)
    && within(point.xpLevel, 1, 10) && within(point.xp, 0, 250) && within(point.rescues, 0, 12)
    && [point.friends, point.score, point.stars].every(x => within(x, 0, 1e8))
    && Array.isArray(point.companions) && point.companions.length <= 3
    && point.companions.every(id => within(id, 0, stickerNames.length - 1))
    && powers.every(p => within(point.powers?.[p], 0, 3))
    && point.powers[heroes[point.hero].power] > 0
    && powers.reduce((sum, p) => sum + point.powers[p], 0) === point.xpLevel + 1;
}

export function readSave(): Save {
  const clean = newSave();
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (!data || typeof data !== 'object') return clean;
    const ids = (list: unknown, first: number, end: number) => Array.isArray(list)
      ? [...new Set<number>(list.filter(n => Number.isInteger(n) && n >= first && n < end))] : [];
    clean.muted = data.muted === true;
    clean.completed = ids(data.completed, 1, 16);
    clean.stickers = ids(data.stickers, 0, stickerNames.length);
    if (Number.isInteger(data.hero) && heroes[data.hero]?.unlock <= clean.completed.length) clean.hero = data.hero;
    for (let n = 1; n <= stages.length; n++) {
      const point = data.checkpoints?.[n];
      if (valid(point, n) && unlocked(clean, n)) clean.checkpoints[n] = point;
    }
    for (const field of ['records', 'rescued'] as const) {
      clean[field] = stages.map((_, i) => {
        const n = data[field]?.[i];
        return Number.isSafeInteger(n) && n > 0 && n <= 1000000 ? n : 0;
      });
    }
  } catch { /* Missing or disabled storage is harmless. */ }
  return clean;
}
export function store(save: Save) {
  try { localStorage.setItem(key, JSON.stringify(save)); } catch { /* Keep it in memory. */ }
}
export function grant(save: Save, id: number) {
  if (save.stickers.includes(id)) return;
  save.stickers.push(id);
  store(save);
}
export function unlocked(save: Save, n: number) {
  return n >= 1 && n <= 15 && (n === 1 || save.completed.includes(n - 1) || save.completed.includes(n));
}
