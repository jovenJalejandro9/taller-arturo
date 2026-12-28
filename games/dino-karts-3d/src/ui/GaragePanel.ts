import { item, lapPrize, options, slots, stats, type Garage, type Slot } from '../models/catalog';
import './garage.css';

const paths = {
  tool: 'M15 3a6 6 0 0 0-5.5 8.5L3 18a2.1 2.1 0 0 0 3 3l6.5-6.5A6 6 0 0 0 21 7l-4 4-4-4 4-4z',
  arrow: 'M15 5l-7 7 7 7',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5zm7 4v3',
  spin: 'M18 7c7 2 5 9-6 9S-1 9 6 7m3 5 4 4-4 4',
  wing: 'M2 19 12 4l10 15-10-4zm10-4V5',
  coin: 'M12 2a10 10 0 1 0 .1 0M12 7l1.5 3.2 3.5.4-2.6 2.4.7 3.6-3.1-1.8-3.1 1.8.7-3.6L7 10.6l3.5-.4Z',
  check: 'M4 13l5 5L20 6',
};

export function icon(name: keyof typeof paths) {
  return `<svg aria-hidden="true" class="i-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="${name === 'arrow' ? 4 : 2.2}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
}

const titles = { driver: 'Piloto', chassis: 'Chasis', glider: 'Planeador' };
const labels = ['Velocidad', 'Giro', 'Turbo', 'Peso'];

export interface GarageActions {
  garage: Garage;
  openGarage(): void;
  home(): void;
  rotate(delta: number): void;
  refresh(): void;
}

export class GaragePanel {
  readonly element = document.createElement('section');
  readonly viewport: HTMLElement;
  private button;
  private toggle;
  private rows;
  private wallet;
  private hint;
  private meters;

  constructor(private actions: GarageActions) {
    const root = this.element, garage = actions.garage;
    root.className = 'garage';
    root.setAttribute('aria-label', 'Garaje');
    root.innerHTML = `
      <div class="exhibit">
        <button class="back">${icon('arrow')} Menú</button>
        <div class="turntable" data-testid="turntable" role="img" aria-label="Kart en peana giratoria"></div>
        <div class="tools">
          <span>${icon('spin')}Arrastra para girar</span>
          <button class="wing-switch"></button>
        </div>
      </div>
      <div class="sheet">
        <header><h2>Garaje</h2><div class="wallet">${icon('coin')}<b></b></div></header>
        <div class="parts">${slots.map(slot => `
          <div class="part" data-testid="${slot}">
            <button aria-label="${titles[slot]} anterior">${icon('arrow')}</button>
            <div aria-live="polite">
              <small>${titles[slot]} <span>${options(slot).map(() => '<i></i>').join('')}</span></small>
              <strong></strong>
            </div>
            <button aria-label="${titles[slot]} siguiente">${icon('arrow')}</button>
          </div>`).join('')}
        </div>
        <div class="ratings">${labels.map(label => `
          <div><b>${label}</b><span role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="6">${'<i></i>'.repeat(6)}</span></div>`).join('')}
        </div>
        <p class="price-note"></p>
        <button class="arturo-btn confirm"></button>
      </div>`;
    this.viewport = root.querySelector<HTMLElement>('.turntable')!;
    this.rows = root.querySelectorAll<HTMLElement>('.part');
    this.wallet = root.querySelector('.wallet b')!;
    this.hint = root.querySelector<HTMLElement>('.price-note')!;
    this.meters = root.querySelectorAll<HTMLElement>('[role=meter]');
    this.button = root.querySelector<HTMLButtonElement>('.confirm')!;
    this.toggle = root.querySelector<HTMLButtonElement>('.wing-switch')!;
    this.toggle.onclick = () => {
      garage.showWing = !garage.showWing;
      actions.refresh();
    };
    root.querySelector<HTMLButtonElement>('.back')!.onclick = actions.home;
    this.button.onclick = () => {
      if (!garage.locked) return actions.home();
      garage.buy();
      actions.refresh();
    };
    this.rows.forEach((row, i) => {
      const slot = slots[i], ids = options(slot);
      row.querySelectorAll('button').forEach((arrow, n) => {
        arrow.onclick = () => {
          const index = ids.indexOf(garage.preview[slot]);
          garage.select(slot, ids[(index + (n ? 1 : -1) + ids.length) % ids.length]);
          actions.refresh();
        };
      });
    });

    let pointer: number | null = null, x = 0;
    this.viewport.onpointerdown = e => {
      if (pointer !== null || e.button !== 0) return;
      pointer = e.pointerId;
      this.viewport.setPointerCapture(pointer);
      x = e.clientX;
    };
    this.viewport.onpointermove = e => {
      if (pointer !== e.pointerId) return;
      actions.rotate((e.clientX - x) * 2 * Math.PI / this.viewport.clientWidth);
      x = e.clientX;
    };
    this.viewport.onlostpointercapture = () => { pointer = null; };
  }

  update() {
    const { preview, locked, coins, showWing } = this.actions.garage;
    this.wallet.textContent = String(coins);
    this.wallet.parentElement!.setAttribute('aria-label', coins + ' monedas');
    this.toggle.innerHTML = icon('wing') + (showWing ? 'Plegar ala' : 'Ver ala');
    this.rows.forEach((row, i) => {
      const slot: Slot = slots[i], id = preview[slot];
      const label = row.querySelector('strong')!;
      label.textContent = item(slot, id).name;
      label.classList.toggle('long', label.textContent.length > 14);
      if (locked === slot) label.insertAdjacentHTML('beforeend', icon('lock'));
      row.querySelectorAll('i').forEach((dot, n) => dot.classList.toggle('chosen', options(slot)[n] === id));
    });
    Object.values(stats(preview)).forEach((points, i) => {
      const meter = this.meters[i];
      meter.setAttribute('aria-valuenow', String(points));
      meter.querySelectorAll('i').forEach((bar, n) => bar.classList.toggle('filled', n < points));
    });
    const price = locked ? item(locked, preview[locked]).price : 0;
    this.button.disabled = price > coins;
    this.button.innerHTML = locked ? 'Comprar ' + icon('coin') + price : icon('check') + '¡Listo!';
    this.hint.textContent = this.button.disabled ? `Te faltan ${price - coins} · Gana ${lapPrize} por vuelta`
      : locked ? 'Desbloquea y equipa esta pieza' : '';
  }
}
