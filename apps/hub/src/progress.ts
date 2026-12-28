export interface HubGame {
  slug: string;
  title: string;
  subtitle: string;
  badge: string;
  engine: string;
  art: string;
  dino: string;
  theme: string;
  worlds: number;
  levels: number;
  unit: string;
  saveKey: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Count victories with the same rules as each game, without loading or mutating saves.
export function completedLevels({ saveKey, levels }: Pick<HubGame, 'saveKey' | 'levels'>): number {
  let save: unknown;
  try {
    save = JSON.parse(localStorage.getItem(saveKey) ?? 'null');
  } catch {
    return 0;
  }
  if (!isRecord(save)) return 0;

  switch (saveKey) {
    case 'arturo_dino_bola_v2':
      return Array.isArray(save.cleared)
        ? save.cleared.slice(0, levels).filter(done => done === true).length
        : 0;
    case 'arturo_dino_rebotes_v2': {
      if (!isRecord(save.records)) return 0;
      let count = 0;
      for (let id = 1; id <= levels; id++) {
        const record = save.records[id];
        if (!isRecord(record)) continue;
        const { stars, score } = record;
        if ((stars === 1 || stars === 2 || stars === 3)
          && typeof score === 'number' && Number.isSafeInteger(score) && score >= 0) count++;
      }
      return count;
    }
    case 'arturo_dino_heroe_v2':
      return Array.isArray(save.completed)
        ? new Set(save.completed.filter(id => Number.isInteger(id) && id >= 1 && id <= levels)).size
        : 0;
    case 'arturo_dino_karts_v1':
      return Array.isArray(save.best)
        ? save.best.slice(0, levels).filter(s => s === 1 || s === 2 || s === 3).length
        : 0;
    case 'arturo_dino_tirachinas_v1':
      return Array.isArray(save.stars)
        ? save.stars.slice(0, levels).filter(s => s === 1 || s === 2 || s === 3).length
        : 0;
    case 'arturo_dino_karts_3d_v1': {
      const paid = new Set(['libelula', 'cometa', 'meteoro', 'avispa', 'hoja', 'estrella']);
      return Array.isArray(save.unlocked)
        ? new Set(save.unlocked.filter(id => typeof id === 'string' && paid.has(id))).size
        : 0;
    }
    default:
      return 0;
  }
}
