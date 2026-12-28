import { Vector3 } from 'three';
import { Kart, type RaceInput } from '../physics/Kart';
import type { Loadout } from '../models/catalog';
import type { Mode } from './championship';
import type { Coins } from './coins';
import { Pilot } from './ai';
import { Items, Slot } from './items';

const grid: Loadout[] = [
  { driver: 'chispa', chassis: 'libelula', glider: 'hoja' },
  { driver: 'ola', chassis: 'cometa', glider: 'estrella' },
  { driver: 'trini', chassis: 'meteoro', glider: 'sol' },
  { driver: 'rex', chassis: 'avispa', glider: 'hoja' },
];

export class Entrant {
  readonly slot = new Slot();
  readonly lapTicks: number[] = [];
  position = 1;

  constructor(readonly k: Kart, readonly loadout: Loadout, readonly pilot?: Pilot) {}

  get state() {
    const { k, slot, pilot } = this;
    return {
      ...this.loadout, position: this.position, speed: k.speed, topSpeed: k.top, distance: k.distance,
      progress: k.s, offset: k.offset, lap: k.lap, completed: k.completed, ticks: k.ticks, lapTicks: [...this.lapTicks],
      playerPos: k.p.clone(), velocity: k.v.clone(), yaw: k.yaw, mass: k.suspension.body.mass(),
      driftTier: k.tier, gliding: k.gliding, wing: k.wing, airborne: k.airborne, contacts: k.suspension.contacts,
      rings: k.rings, shortcuts: k.shortcuts, rescues: k.rescues, coinsInRace: k.coinsInRace,
      item: slot.item, roulette: slot.roulette / 60, itemsUsed: slot.used, boxesCollected: slot.collected,
      spinout: k.spinTicks / 60, star: k.starTicks / 60, drafting: k.drafting, bumps: k.bumps, hits: k.hits,
      turbos: pilot?.turbos ?? 0, flights: pilot?.flights ?? 0,
    };
  }
}

function draft(k: Kart, pack: Entrant[]) {
  const following = !k.spinTicks && k.speed > 10 && pack.some(({ k: lead }) => {
    if (lead === k || lead.finished || lead.rescue || lead.speed < 12 || Math.abs(lead.p.y - k.p.y) > 3) return false;
    const dx = k.p.x - lead.p.x, dz = k.p.z - lead.p.z;
    const sin = Math.sin(lead.yaw), cos = Math.cos(lead.yaw);
    const behind = dz * cos - dx * sin;
    return behind > 2 && behind < 15 && Math.abs(dx * cos + dz * sin) < 2.1 && Math.cos(k.yaw - lead.yaw) > 0.88;
  });
  k.draftTicks = following ? Math.min(72, k.draftTicks + 1) : Math.max(0, k.draftTicks - 1);
}

// Equal and opposite impulses on the contact normal. Correct penetration
// separately, also weighted by inverse mass, without injecting velocity.
function contact(a: Kart, b: Kart) {
  if (a.finished || b.finished || a.rescue || b.rescue || Math.abs(a.p.y - b.p.y) > 1.65) return;
  const dx = b.p.x - a.p.x, dz = b.p.z - a.p.z, distance = Math.hypot(dx, dz);
  if (distance >= 2.68) return;
  const n = distance ? new Vector3(dx / distance, 0, dz / distance) : new Vector3(1, 0, 0);
  const ma = 1 / a.suspension.massRatio, mb = 1 / b.suspension.massRatio;
  const depth = (2.681 - distance) / (ma + mb);
  a.p.addScaledVector(n, -ma * depth);
  b.p.addScaledVector(n, mb * depth);
  a.suspension.body.setTranslation(a.p, true);
  b.suspension.body.setTranslation(b.p, true);
  const closing = a.v.dot(n) - b.v.dot(n);
  if (closing > 0) {
    const impulse = 1.48 * closing / (ma + mb);
    a.v.addScaledVector(n, -impulse * ma);
    b.v.addScaledVector(n, impulse * mb);
    a.bumps++;
    b.bumps++;
  }
  if (a.starTicks) b.spin();
  if (b.starTicks) a.spin();
}

export class Race {
  pack: Entrant[] = [];
  items: Items;
  private reserves: Kart[] = [];

  constructor(private player: Kart, private seed: number) {
    this.items = new Items(player.track, seed, false);
  }

  get p2() { return this.pack[1]?.pilot ? undefined : this.pack[1]; }
  get humansFinished() { return this.player.finished && (!this.p2 || this.p2.k.finished); }
  get allFinished() { return this.pack.every(e => e.k.finished); }

  reset(loadout: Loadout, coins: Coins, mode?: Mode, round = 1) {
    const k = this.player, track = k.track;
    k.assistedLane = mode === 'split' ? -1.93 : 0;
    k.reset();
    coins.reset(k, true);
    this.pack = [new Entrant(k, { ...loadout })];
    const race = !!mode && mode !== 'timeTrial';
    this.items = new Items(track, this.seed, race);
    if (!race) return;
    const sign = track.mirror ? -1 : 1;
    const split = mode === 'split';
    if (split) k.place(0, 0, -2.35);
    const others = grid.filter(o => o.driver !== loadout.driver);
    others.forEach((equipment, i) => {
      const second = split && i === 0;
      const rival = this.reserves[i] ??= new Kart(track, () => {});
      if (rival.track !== track) rival.setTrack(track);
      rival.difficulty = k.difficulty;
      rival.cpu = !second;
      rival.assistedLane = second ? 1.93 : 0;
      rival.equip(equipment);
      rival.reset();
      const lane = sign * [-5, 5, -3.4][i];
      rival.place(second ? 0 : [5, 8, 16][i], 0, second ? 2.35 : lane);
      coins.reset(rival);
      const pilot = second ? undefined : new Pilot(lane, (i + round - 1) % 3);
      this.pack.push(new Entrant(rival, equipment, pilot));
    });
    this.rank();
  }

  rank() {
    const order = [...this.pack].sort(({ k: a }, { k: b }) =>
      a.finished && b.finished ? a.ticks - b.ticks : b.distance - a.distance);
    order.forEach((e, i) => e.position = i + 1);
  }

  step(dt: number, inputs: RaceInput[], coins: Coins) {
    const pack = this.pack;
    const commands = pack.map((e, i) => e.pilot && !e.k.finished ? e.pilot.read(e, pack, coins, this.items) : inputs[i]);
    for (const { k } of pack) if (!k.finished) draft(k, pack);
    let collected = 0;
    for (const [i, e] of pack.entries()) {
      const { k } = e;
      if (k.finished) continue;
      k.difficulty = this.player.difficulty;
      const input = commands[i], lap = k.completed, flying = k.gliding;
      if (input.use) this.items.use(e, pack, input.back);
      k.step(dt, input);
      if (e.pilot && !flying && k.gliding) e.pilot.flights++;
      if (coins.collect(k, dt, i === 0) && !e.pilot) collected++;
      if (k.completed > lap) {
        e.lapTicks.push(k.ticks);
        if (!k.finished) coins.reset(k, i === 0);
      }
    }
    for (let i = 0; i < pack.length; i++) {
      for (let j = i + 1; j < pack.length; j++) contact(pack[i].k, pack[j].k);
    }
    this.rank();
    this.items.step(pack, dt);
    return collected;
  }
}
