import { heroes, powers, stages, stickerNames, trail } from './adventure';
import { difficulties, rules, type Difficulty } from './combat';
import type { Checkpoint } from './battle';

export const key = 'arturo_dino_heroe_v2';
export type Save = {
  muted: boolean; hero: number; completed: number[]; stickers: number[]; records: number[]; rescued: number[];
  difficulty: Difficulty;
  survivalRecords: Record<Difficulty, { seconds: number; score: number }>;
  checkpoints: Partial<Record<number, Checkpoint>>;
};
export const newSave = (): Save => ({
  difficulty: 'peque',
  survivalRecords: { peque: { seconds: 0, score: 0 }, aventurero: { seconds: 0, score: 0 }, maestro: { seconds: 0, score: 0 } },
  muted: false, hero: 0, completed: [], stickers: [],
  records: stages.map(() => 0), rescued: stages.map(() => 0), checkpoints: {}
});

function valid(point: Checkpoint, n: number) {
  const within = (a: number, min: number, max: number) => Number.isInteger(a) && a >= min && a <= max;
  if (point?.level !== n || !within(point.chapter, point.progress ? 0 : 1, 5)) return false;
  if (point.difficulty !== undefined && (!difficulties.includes(point.difficulty)
    || !within(point.hp!, point.difficulty === 'peque' ? 0 : 1, rules[point.difficulty].hearts))) return false;
  const p = point.progress;
  if (p !== undefined) {
    const route = trail(n);
    if (!p || !within(p.mark, 0, route.length - 1)) return false;
    const mark = route[p.mark], boss = mark.goal === 'hug', door = mark.goal === 'door';
    const size = boss ? 3 : door ? 2 : mark.group.length;
    if (mark.chapter !== point.chapter || !within(p.hugs, 0, boss ? 2 : 0)
      || !Number.isFinite(p.player?.x) || Math.abs(p.player.x - mark.x) > 2100
      || !Number.isFinite(p.player?.y) || Math.abs(p.player.y) > 1650
      || !Number.isFinite(p.age) || p.age < 0 || p.age > 1e6
      || !Number.isFinite(p.boost) || p.boost < 0 || p.boost > 4
      || !within(p.eggsFound, 0, 2)
      || !within(p.pops, 0, 500) || !Array.isArray(p.extras) || p.extras.length > 32
      || !p.extras.every(d => d && (d.kind === 'balloon' || d.kind === 'bonus') &&
        Number.isFinite(d.age) && d.age >= 0 && d.age <= 9 && Number.isFinite(d.x) && Number.isFinite(d.y))
      || (p.carrying !== undefined && !['dew', 'fly', 'key', 'flame', 'egg', 'bone'].includes(p.carrying))
      || !Array.isArray(p.remaining) || !within(p.remaining.length, boss ? 0 : door ? 2 : 1, size)
      || !p.remaining.every(i => within(i, 0, size - 1)) || new Set(p.remaining).size !== p.remaining.length
      || !Array.isArray(p.choices) || ![0, 3].includes(p.choices.length)
      || !p.choices.every(c => powers.includes(c)) || new Set(p.choices).size !== p.choices.length) return false;
  }
  return within(point.hero, 0, heroes.length - 1)
    && within(point.xpLevel, 1, 10) && within(point.xp, 0, 250) && within(point.rescues, 0, 12)
    && [point.friends, point.score, point.stars].every(x => within(x, 0, 1e8))
    && Array.isArray(point.companions) && point.companions.length <= 3
    && point.companions.every(id => within(id, 0, stickerNames.length - 1))
    && powers.every(p => within(point.powers?.[p], 0, 3))
    && point.powers[heroes[point.hero].power] > 0
    && powers.reduce((sum, p) => sum + point.powers[p], 0) === point.xpLevel + (p?.choices.length ? 0 : 1);
}

export function readSave(): Save {
  const clean = newSave();
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (!data || typeof data !== 'object') return clean;
    const ids = (list: unknown, first: number, end: number) => Array.isArray(list)
      ? [...new Set<number>(list.filter(n => Number.isInteger(n) && n >= first && n < end))] : [];
    if (difficulties.includes(data.difficulty)) clean.difficulty = data.difficulty;
    for (const difficulty of difficulties) {
      for (const field of ['seconds', 'score'] as const) {
        const value = data.survivalRecords?.[difficulty]?.[field];
        if (Number.isSafeInteger(value) && value > 0) clean.survivalRecords[difficulty][field] = value;
      }
    }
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
