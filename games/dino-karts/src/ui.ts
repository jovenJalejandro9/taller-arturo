import { createOverlayRoot, createTouchPad } from '@arturo/ui-kit';
import { type Art, fibres } from './paper';
import { drivers, type Race } from './race';
import { tracks } from './track';
import { postcard } from './table';
import { icon, title } from './icons';

export const saveKey = 'arturo_dino_karts_v1';
export type Scene = 'MENU' | 'PLAYING' | 'PAUSED' | 'PODIUM';

function readScores(): number[] {
  try {
    const data = JSON.parse(localStorage.getItem(saveKey) ?? '{}');
    return tracks.map((_, i) => [1, 2, 3].includes(data.best?.[i]) ? data.best[i] : 0);
  } catch { return [0, 0, 0]; }
}

export class Interface {
  readonly root = createOverlayRoot();
  readonly best = readScores();
  driver = 0;
  track = 0;
  private readonly pad;
  private readonly get = (selector: string) => this.root.querySelector<HTMLElement>(selector)!;
  private readonly all = (selector: string) => this.root.querySelectorAll<HTMLButtonElement>(selector);
  get stars() { return this.best.reduce((a, b) => a + b, 0); }

  constructor(art: Art, onAction: (action: string) => void, onKey: (key: string, active: boolean) => void) {
    this.root.style.setProperty('--grain', `url(${fibres.canvas.toDataURL()})`);
    this.root.innerHTML = `
      <main class="sheet" data-testid="game-menu-overlay">
        ${title}
        <h2>Elige tu piloto</h2>
        <div class="drivers">${drivers.map((d, i) => `
          <button class="driver card" data-testid="driver-${i}" style="--colour:${d.colour};--dark:${d.dark}">
            <img src="${art[`spr_paper_host${i}` as keyof Art].src}" draggable="false" alt="">
            <strong>${d.name}</strong><i>${icon('check')}</i>
          </button>`).join('')}</div>
        <h2>Elige tu circuito</h2>
        <div class="tracks">${tracks.map((c, i) => `
          <button class="track card" data-testid="track-${i}" style="--dark:${c.colour}">
            <img src="${postcard(i).toDataURL()}" draggable="false" alt="">
            <strong>${c.name}</strong><i>${icon('check')}</i><span class="earned"></span>
          </button>`).join('')}</div>
        <button data-action="start" data-testid="game-menu-action" class="cta">¡A correr! ${icon('next')}</button>
      </main>
      <a class="back leather" href="../../index.html">${icon('back')} Arcade</a>
      <div class="tools">
        <span class="stars leather">${icon('star')}<b></b></span>
        <button data-action="pause" class="round leather" aria-label="Pausa">${icon('pause')}</button>
        <button data-action="mute" class="round leather" aria-label="Sonido">${icon('sound')}</button>
      </div>
      <div class="hud" data-testid="game-hud">
        <div class="rank leather">${icon('trophy')}<b></b></div>
        <div class="lap leather">${icon('flag')}<b></b></div>
      </div>
      <button class="item" data-action="useItem" aria-label="Usar sorpresa"></button>
      <div class="message leather"></div>
      <div class="pausepanel">
        <section><h2>Pausa</h2>
        <button class="cta" data-action="resume">${icon('play')} Seguir</button>
        <button class="leather" data-action="menu">Volver al menú</button></section>
      </div>
      <section class="podium sheet" data-testid="game-podium"></section>`;
    this.pad = createTouchPad([
      { label: '◀', code: 'ArrowLeft', group: 'left' },
      { label: '▶', code: 'ArrowRight', group: 'left' },
      { label: '⚡', code: 'Space', group: 'right' },
    ], onKey);
    this.pad.querySelectorAll('button').forEach((btn, i) => {
      btn.innerHTML = icon((['left', 'right', 'bolt'] as const)[i]);
      btn.setAttribute('aria-label', ['Izquierda', 'Derecha', 'Derrape y turbo'][i]);
      btn.addEventListener('pointerdown', e => btn.setPointerCapture(e.pointerId));
    });
    this.root.append(this.pad);
    this.root.addEventListener('click', event => {
      const button = (event.target as Element).closest('button');
      if (!button || this.pad.contains(button)) return;
      if (button.classList.contains('driver')) this.driver = [...this.all('.driver')].indexOf(button);
      if (button.classList.contains('track')) this.track = [...this.all('.track')].indexOf(button);
      onAction(button.dataset.action ?? 'pick');
      if (!button.dataset.action) this.select();
    });
    this.resize();
    this.show('MENU');
    this.select();
  }

  resize() {
    const portrait = innerWidth < innerHeight * 1.1;
    this.root.classList.toggle('portrait', portrait);
    const scale = portrait ? Math.min(innerWidth / 760, innerHeight / 987) :
      Math.min(innerWidth / 1090, innerHeight / 720);
    this.root.style.setProperty('--scale', String(scale));
  }

  select() {
    for (const group of ['driver', 'track'] as const) {
      this.all('.' + group).forEach((button, i) => {
        button.setAttribute('aria-pressed', String(i === this[group]));
        if (group === 'track') button.querySelector('.earned')!.innerHTML = icon('star').repeat(this.best[i]);
      });
    }
    this.get('.stars b').textContent = String(this.stars);
  }

  show(scene: Scene) {
    this.root.dataset.scene = scene;
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    this.get('.item').hidden = true;
    this.get('.message').hidden = true;
  }

  sound(muted: boolean) {
    const button = this.get('[data-action=mute]');
    button.innerHTML = icon(muted ? 'muted' : 'sound');
    button.setAttribute('aria-pressed', String(muted));
  }

  update(r: Race) {
    const k = r.player;
    const set = (key: string, value: string) => {
      const el = this.get(key);
      if (el.textContent !== value) el.textContent = value;
    };
    set('.lap b', `Vuelta ${r.lap}/3`);
    set('.rank b', `${r.position}.º`);
    const item = this.get('.item');
    item.hidden = !r.item;
    if (r.item && item.dataset.item !== r.item) {
      item.dataset.item = r.item;
      item.innerHTML = icon(r.item);
    }
    const message = this.get('.message');
    message.hidden = !r.lapMessage;
    if (r.lapMessage) set('.message', r.lap === 3 ? '¡Última vuelta!' : '¡Vuelta 2!');
    if (this.pad.dataset.charge !== String(k.driftCharge)) this.pad.dataset.charge = String(k.driftCharge);
    this.pad.classList.toggle('boost', k.boostTimer > 0);
  }

  podium(r: Race, art: Art) {
    const won = Math.max(1, 4 - r.position);
    this.best[r.course.id] = Math.max(won, this.best[r.course.id]);
    try {
      localStorage.setItem(saveKey, JSON.stringify({
        best: this.best, stars: this.stars,
        trophies: this.best.map(n => n === 3)
      }));
    } catch { /* The in-memory scores still work in private browsing. */ }
    this.select();
    const order = [...r.karts].sort((a, b) => b.distance - a.distance);
    this.get('.podium').innerHTML = `
      <div class="prize">${icon('trophy')}</div>
      <h1>${r.position === 1 ? '¡Victoria!' : '¡Bravo, ' + drivers[r.player.driver].name + '!'}</h1>
      <div class="award">${[1, 2, 3].map(i => `<span class="${i <= won ? 'lit' : ''}">${icon('star')}</span>`).join('')}</div>
      <div class="steps">${[1, 0, 2, 3].map(i => {
      const k = order[i];
      return `<div class="place p${i}" style="--dark:${drivers[k.driver].dark}">
          <img alt="${drivers[k.driver].name}" src="${art[`spr_paper_host${k.driver}` as keyof Art].src}">
          <strong>${i + 1}.º${k === r.player ? ' · TÚ' : ''}</strong>
        </div>`;
    }).join('')}</div>
      <div class="again"><button class="leather" data-action="menu">Elegir</button>
        <button class="cta" data-action="start">Otra carrera ${icon('next')}</button></div>`;
    this.show('PODIUM');
  }
}
