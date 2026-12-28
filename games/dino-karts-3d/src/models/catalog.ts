// The same points drive the garage gauges and the physics. Driver points
// are relative to Rex, the original M1 tuning reference.
export const catalog = {
  driver: {
    rex:    { name: 'Rex',    price: 0, points: [0, 0, 0, 0] },
    chispa: { name: 'Chispa', price: 0, points: [0, 1, 0, -2] },
    ola:    { name: 'Ola',    price: 0, points: [0, 0, 1, -1] },
    trini:  { name: 'Trini',  price: 0, points: [1, -1, 0, 1] },
  },
  chassis: {
    clasico:  { name: 'Clásico',  price: 0,  points: [3, 3, 3, 4] },
    libelula: { name: 'Libélula', price: 30, points: [2, 5, 3, 3] },
    cometa:   { name: 'Cometa',   price: 45, points: [3, 3, 5, 3] },
    meteoro:  { name: 'Meteoro',  price: 60, points: [5, 2, 3, 5] },
    avispa:   { name: 'Avispa',   price: 90, points: [4, 4, 4, 3] },
  },
  glider: {
    sol:      { name: 'Origami Sol', price: 0 },
    hoja:     { name: 'Hoja Jurásica', price: 20 },
    estrella: { name: 'Estrella de Pan de Oro', price: 50 },
  },
} as const;

export type Slot = keyof typeof catalog;
export type Loadout = { [K in Slot]: keyof typeof catalog[K] };
export const slots: Slot[] = ['driver', 'chassis', 'glider'];
export const starter: Loadout = { driver: 'rex', chassis: 'clasico', glider: 'sol' };
export const lapPrize = 10, finishBonus = 15;

export function stats({ chassis, driver }: Loadout) {
  const modifier = catalog.driver[driver].points;
  const [speed, turn, turbo, weight] = catalog.chassis[chassis].points.map((v, i) => v + modifier[i]);
  return { speed, turn, turbo, weight };
}

export function options(slot: Slot) {
  return Object.keys(catalog[slot]);
}

export function item(slot: Slot, id: string): { name: string; price: number } {
  return (catalog[slot] as Record<string, { name: string; price: number }>)[id];
}

export type Inventory = Loadout & { coins: number; unlocked: string[] };

export class Garage {
  readonly equipped = { ...starter };
  readonly unlocked: string[] = [];
  coins = 0;
  preview: Loadout;
  locked: Slot | null = null;
  showWing = false;

  constructor(saved: Partial<Inventory>, private save: (inventory: Inventory) => void) {
    const coins = saved.coins ?? 0;
    if (Number.isSafeInteger(coins) && coins > 0) this.coins = coins;
    for (const slot of slots) {
      for (const id of options(slot)) {
        if (!item(slot, id).price || (Array.isArray(saved.unlocked) && saved.unlocked.includes(id))) {
          this.unlocked.push(id);
          if (saved[slot] === id) Object.assign(this.equipped, { [slot]: id });
        }
      }
    }
    this.preview = { ...this.equipped };
  }

  private persist() {
    this.save({ ...this.equipped, coins: this.coins, unlocked: this.unlocked });
  }

  earn(amount: number) {
    if (amount <= 0 || !Number.isSafeInteger(amount) || !Number.isSafeInteger(this.coins + amount)) return;
    this.coins += amount;
    this.persist();
  }

  resetPreview() {
    this.preview = { ...this.equipped };
    this.showWing = false;
    this.locked = null;
  }

  select(slot: Slot, id: string) {
    if (!options(slot).includes(id)) return;
    // A locked component can be tried without accidentally spending coins.
    this.preview = { ...this.equipped, [slot]: id };
    this.showWing = slot === 'glider';
    this.locked = this.unlocked.includes(id) ? null : slot;
    if (!this.locked) {
      Object.assign(this.equipped, this.preview);
      this.persist();
    }
  }

  buy() {
    if (!this.locked) return;
    const id = this.preview[this.locked], cost = item(this.locked, id).price;
    if (this.coins < cost) return;
    this.coins -= cost;
    this.unlocked.push(id);
    this.locked = null;
    Object.assign(this.equipped, this.preview);
    this.persist();
  }
}
