import { clock, modes, type Mode, type Championship } from '../gameplay/championship';
import type { Ghost } from '../gameplay/ghost';
import type { Race } from '../gameplay/Race';
import { coinLimit } from '../gameplay/coins';
import { catalog } from '../models/catalog';
import type { Kart } from '../physics/Kart';
import { trackIds, tracks, type TrackId } from '../track/tracks';
import { icon } from './GaragePanel';
import './race.css';

export interface RaceActions {
  mode(): Mode;
  chooseMode(mode: Mode): void;
  chooseTrack(track: TrackId): void;
  cup: Championship;
  ghost: Ghost;
  field: Race;
}

const symbols = {
  quick: 'M6 21V3m1 1h13l-4 5 4 5H7',
  cup: 'M7 3h10v5c0 9-10 9-10 0ZM7 5H3q0 6 5 6m9-6h4q0 6-5 6m-4 4v5m-4 1h8',
  mirror: 'M12 3v18M8 5 2 17h6ZM16 5l6 12h-6Z',
  split: 'M2 5h20v14H2zM12 5v14M6 10l1-1v6m9-5c0-2 4-2 2 1l-2 3h3',
  timeTrial: 'M12 6a7.5 7.5 0 1 1-.01 0M10 2h4m-2 0v4m0 4v4l3 2m4-8 2-2',
};
const ids = Object.keys(modes) as Mode[];

function selector(name: string, label: string, step: (dir: number) => void) {
  const el = document.createElement('div');
  el.className = 'selector ' + name;
  el.innerHTML = `
    <button aria-label="${label} anterior">${icon('arrow')}</button>
    <div aria-live="polite"></div>
    <button aria-label="${label} siguiente">${icon('arrow')}</button>`;
  el.querySelectorAll('button').forEach((b, i) => { b.onclick = () => step(i ? 1 : -1); });
  return el;
}

export class RacePanel {
  readonly element = document.createElement('div');
  readonly podium = document.createElement('div');
  readonly board = document.createElement('div');
  readonly coins = document.createElement('div');
  readonly timing = document.createElement('div');
  private modeRow;
  private trackRow;
  private count;
  private timer;

  constructor(private kart: Kart, private actions: RaceActions) {
    this.element.className = 'race-settings';
    this.modeRow = selector('mode', 'Modo', dir => this.cycleMode(dir));
    this.trackRow = selector('track', 'Circuito', dir => this.cycleTrack(dir));
    this.element.append(this.modeRow, this.trackRow);
    this.podium.className = 'podium-space';
    this.board.className = 'standings';
    this.coins.className = 'race-coins';
    this.coins.innerHTML = icon('coin') + '<strong></strong><small> / ' + coinLimit + '</small>';
    this.count = this.coins.querySelector('strong')!;
    this.timing.className = 'timing';
    this.timing.innerHTML = '<strong></strong><small></small>';
    this.timer = this.timing.querySelector('strong')!;
  }

  cycleMode(dir: number) {
    this.actions.chooseMode(ids[(ids.indexOf(this.actions.mode()) + dir + ids.length) % ids.length]);
  }

  cycleTrack(dir: number) {
    if (this.actions.mode() === 'cup') return;
    this.actions.chooseTrack(trackIds[(trackIds.indexOf(this.kart.track.id) + dir + trackIds.length) % trackIds.length]);
  }

  select() {
    const { ghost } = this.actions, mode = this.actions.mode(), cup = mode === 'cup';
    const { id, spec } = this.kart.track;
    const dots = (i: number, list: readonly string[]) => list.map((_, n) => '<i' + (i === n ? ' class="on"' : '') + '></i>').join('');
    this.modeRow.querySelector('div')!.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"
        stroke-linejoin="round"><path d="${symbols[mode]}"/></svg>
      <strong>${modes[mode]}</strong><span>${dots(ids.indexOf(mode), ids)}</span>`;
    this.trackRow.querySelectorAll('button').forEach(btn => { btn.disabled = cup; });
    this.trackRow.dataset.track = id;
    const best = mode === 'timeTrial' && ghost.record;
    this.trackRow.querySelector('div')!.innerHTML = `
      <strong>${cup ? '4 circuitos · 3 vueltas' : spec.name}</strong>
      ${best ? '<small>Récord ' + clock(best * 60) + '</small>' : '<span>' + dots(trackIds.indexOf(id), trackIds) + '</span>'}`;
    this.timing.hidden = mode === 'quick';
    this.timing.querySelector('small')!.textContent = best ? 'Récord ' + clock(best * 60) : '';
  }

  results(player: string, final: boolean) {
    const { cup } = this.actions;
    this.board.innerHTML = `
      <table aria-label="Clasificación de la copa">
        <thead><tr><th>Piloto</th><th>Tiempo</th><th>Ronda</th><th>Total</th></tr></thead>
        <tbody>${cup.standing.map((row, i) => `<tr class="${row.driver === player ? 'player' : ''}">
          <th>${i + 1}º · ${catalog.driver[row.driver].name}</th>
          <td>${clock(row.ticks)}</td><td>+${row.last}</td><td>${row.points}</td></tr>`).join('')}</tbody>
      </table>
      <div>${final ? 'Campeón · ' + catalog.driver[cup.standing[0].driver].name :
        'Siguiente · ' + tracks[trackIds[cup.round]].name}</div>`;
  }

  update(flash = false) {
    const { cup } = this.actions, k = this.kart, mode = this.actions.mode();
    this.count.textContent = String(k.coinsInRace);
    this.coins.classList.toggle('picked', flash);
    this.timer.textContent = mode === 'timeTrial' ? clock(k.ticks) :
      mode === 'cup' ? 'Copa · ' + cup.round + ' / 4' : modes[mode];
  }
}
