import { options, type Loadout } from '../models/catalog';
import { trackIds } from '../track/tracks';

export const modes = {
  quick: 'Carrera rápida', cup: 'Copa Grand Prix', mirror: 'Modo espejo', split: '2 Jugadores', timeTrial: 'Contrarreloj',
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
