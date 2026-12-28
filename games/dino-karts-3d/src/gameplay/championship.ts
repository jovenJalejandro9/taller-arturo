import { options, type Loadout } from '../models/catalog';
import { difficulties, type Kart } from '../physics/Kart';
import { trackIds } from '../track/tracks';

export const modes = {
  quick: 'Carrera rápida', cup: 'Copa Grand Prix', mirror: 'Modo espejo', timeTrial: 'Contrarreloj',
};
export type Mode = keyof typeof modes;
export type Driver = Loadout['driver'];

export function clock(ticks: number) {
  const cs = Math.round(ticks * 100 / 60);
  const two = (n: number) => String(n).padStart(2, '0');
  return Math.floor(cs / 6000) + ':' + two(Math.floor(cs / 100) % 60) + '.' + two(cs % 100);
}

const points = [10, 7, 5, 3];
const drivers = options('driver') as Driver[];
function standings() {
  return drivers.map(driver => ({ driver, points: 0, last: 0, totalTicks: 0, ticks: 0 }));
}

export class Championship {
  standing = standings();
  round = 1;
  get final() { return this.round === trackIds.length; }

  reset() {
    this.standing = standings();
    this.round = 1;
  }

  // Reference laps scale with length and class. In M5 physical drivers
  // can supply their finish ticks to the same table.
  targets(k: Kart, player: Driver) {
    const pace = { peque: 1.045, aventurero: 0.992, maestro: 0.952 }[k.difficulty];
    const baseline = 3 * k.track.length * 60 / difficulties[k.difficulty].top;
    return drivers.filter(d => d !== player).map((driver, i) => ({
      driver, ticks: Math.round(baseline * (pace + 0.053 * ((i + this.round - 1) % 3))),
    }));
  }

  score(times: { driver: Driver; ticks: number }[]) {
    times.sort((a, b) => a.ticks - b.ticks).forEach(({ driver, ticks }, index) => {
      const row = this.standing.find(r => r.driver === driver)!;
      row.ticks = ticks;
      row.totalTicks += ticks;
      row.last = points[index];
      row.points += row.last;
    });
    this.standing.sort((a, b) => b.points - a.points || a.totalTicks - b.totalTicks || a.ticks - b.ticks);
  }
}
