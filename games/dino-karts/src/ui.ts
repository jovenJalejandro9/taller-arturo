import { createOverlayRoot, createTouchPad } from '@arturo/ui-kit';
import { type Art, fibres } from './paper';
import { drivers, type Race } from './race';
import { chassis, type Cup, engines, modes, type Mode, type Difficulty, Profile, stopwatch } from './championship';
import { tracks } from './track';
import { postcard } from './table';
import { previews } from './render';
import { icon, title } from './icons';

export type Scene = 'MENU' | 'PLAYING' | 'PAUSED' | 'PODIUM';
const modeIcons = { quick: 'flag', cup: 'trophy', mirror: 'mirror', timeTrial: 'timeTrial' } as const;
const portrait = (art: Art, i: number) => art[`spr_paper_host${i}` as keyof Art].src;
const medals = ['Oro', 'Plata', 'Bronce'];

export class Interface {
  readonly root = createOverlayRoot();
  readonly profile = new Profile();
  driver = 0;
  track = 0;
  mode: Mode = 'quick';
  cup?: Cup;
  private readonly pad;
  private readonly get = (selector: string) => this.root.querySelector<HTMLElement>(selector)!;
  private readonly all = (selector: string) => this.root.querySelectorAll<HTMLButtonElement>(selector);
  get stars() { return this.profile.stars; }

  constructor(art: Art, onAction: (action: string, value?: unknown) => void, onKey: (key: string, active: boolean) => void) {
    this.root.style.setProperty('--grain', `url(${fibres.canvas.toDataURL()})`);
    this.root.innerHTML = `
      <main class="sheet" data-testid="game-menu-overlay">
        ${title}
        <nav class="modes" aria-label="Modo de juego">${Object.entries(modes).map(([id, name]) =>
          `<button class="leather" data-action="setMode" data-choice="${id}" data-testid="mode-${id}">${icon(modeIcons[id as Mode])} ${name}</button>`
        ).join('')}</nav>
        <div class="book">
          <section><h2>Tu piloto</h2>
            <div class="drivers">${drivers.map((d, i) => `
              <button class="driver card" data-testid="driver-${i}" style="--dark:${d.dark}">
                <img src="${portrait(art, i)}" draggable="false" alt="">
                <strong>${d.name}</strong><i>${icon('check')}</i>
              </button>`).join('')}</div>
          </section>
          <section><h2 class="track-title">Tu circuito</h2>
            <div class="tracks">${tracks.map((c, i) => `
              <button class="track card" data-testid="track-${i}" style="--dark:${c.colour}">
                <img src="${postcard(i).toDataURL()}" draggable="false" alt="">
                <strong>${c.name}</strong><i>${icon('check')}</i><span class="earned"></span>
              </button>`).join('')}</div>
          </section>
          <button class="leather garage" data-action="garage" aria-label="Garaje">${icon('kart')}<b></b>${icon('coin')}<span></span></button>
          <div class="engines">${Object.entries(engines).map(([id, e]) =>
            `<button class="leather" data-action="setDifficulty" data-choice="${id}" data-testid="difficulty-${id}">${e.name} <b>${e.cc}cc</b></button>`
          ).join('')}</div>
        </div>
        <div class="hint"></div>
        <button data-action="start" data-testid="game-menu-action" class="cta">¡A correr! ${icon('next')}</button>
      </main>
      <a class="back leather" href="../../index.html">${icon('back')} Arcade</a>
      <div class="tools">
        <span class="stars leather">${icon('star')}<b></b></span>
        <button data-action="pause" class="round leather" aria-label="Pausa">${icon('pause')}</button>
        <button data-action="mute" class="round leather" aria-label="Sonido">${icon('sound')}</button>
      </div>
      <div class="hud" data-testid="game-hud">
        <div class="rank leather"><span></span><b></b></div>
        <div class="lap leather">${icon('flag')}<b></b></div>
        <div class="cash leather">${icon('coin')}<b></b></div>
        <div class="event"><span></span><b></b></div>
      </div>
      <button class="item" data-action="useItem" aria-label="Usar sorpresa"></button>
      <div class="message leather"></div>
      <div class="pausepanel">
        <section><h2>Pausa</h2>
        <button class="cta" data-action="resume">${icon('play')} Seguir</button>
        <button class="leather" data-action="menu">Volver al menú</button></section>
      </div>
      <dialog class="workshop">
        <h2>Garaje · ${icon('coin')} <b></b></h2>
        <div class="models">${chassis.map((kart, i) => `
          <button class="card model" data-testid="chassis-${i}" data-action="selectChassis" data-choice="${i}">
            <img alt=""><em>${kart.name}</em>
            ${[kart.speed, kart.turn, kart.turbo].map((stat, j) => `
              <span>${['Velocidad', 'Giro', 'Turbo'][j]}</span><meter min=".7" max="1.4" value="${stat}"></meter>`).join('')}
            <strong></strong>
          </button>`).join('')}</div>
        <button data-action="closeGarage" class="cta">Listo ${icon('next')}</button>
      </dialog>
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
      const dialog = this.get('dialog') as HTMLDialogElement;
      if (button.dataset.action === 'garage') {
        const images = previews(art, this.driver);
        this.all('.model').forEach((model, i) => { model.querySelector('img')!.src = images[i]; });
        dialog.showModal();
      }
      if (button.dataset.action === 'closeGarage') dialog.close();
      onAction(button.dataset.action ?? 'pick', button.dataset.choice);
      if (!button.dataset.action) this.select();
    });
    this.resize();
    this.show('MENU');
    this.select();
  }

  resize() {
    const vertical = innerWidth < innerHeight * 1.1;
    this.root.classList.toggle('portrait', vertical);
    const scale = vertical ? Math.min(innerWidth / 760, innerHeight / 1000) :
      Math.min(innerWidth / 1090, innerHeight / 720);
    this.root.style.setProperty('--scale', String(scale));
  }

  configure(name: string, value: unknown) {
    if (name === 'setDifficulty' && typeof value === 'string' && Object.hasOwn(engines, value)) {
      this.profile.difficulty = value as Difficulty;
      this.profile.save();
    }
    if (name === 'setMode' && typeof value === 'string' && Object.hasOwn(modes, value)) this.mode = value as Mode;
    if (name === 'selectChassis') this.profile.selectChassis(Number(value));
    this.select();
  }

  select() {
    const profile = this.profile;
    for (const group of ['driver', 'track'] as const) {
      this.all('.' + group).forEach((button, i) => {
        button.setAttribute('aria-pressed', String(i === this[group]));
        if (group === 'track') {
          const key = profile.key(i), medal = profile.cups[key];
          const badge = this.mode === 'cup' ? medal ? icon('trophy') + medals[medal - 1] : '' :
            this.mode === 'timeTrial' ? profile.ghosts[key] ? stopwatch(profile.ghosts[key].ticks / 60) : '' :
              icon('star').repeat(profile.best[i]);
          button.querySelector('.earned')!.innerHTML = badge;
        }
      });
    }
    this.all('main [data-choice]').forEach(button => button.setAttribute('aria-pressed',
      String(button.dataset.choice === (button.dataset.action === 'setMode' ? this.mode : profile.difficulty))));
    this.all('.model').forEach((button, i) => {
      const open = profile.unlockedChassis.includes(i);
      button.disabled = !open && profile.coins < chassis[i].cost;
      button.setAttribute('aria-pressed', String(profile.chassis === i));
      button.querySelector('strong')!.innerHTML = profile.chassis === i ? 'En uso' :
        open ? 'Elegir' : icon('coin') + ' ' + chassis[i].cost;
    });
    this.get('.stars b').textContent = String(this.stars);
    this.get('.garage b').textContent = 'Garaje · ' + chassis[profile.chassis].name;
    this.get('.garage span').textContent = this.get('.workshop b').textContent = String(profile.coins);
    this.get('.track-title').textContent = this.mode === 'cup' ? 'Primer circuito' : 'Tu circuito';
    this.get('.hint').textContent = this.mode === 'cup' ?
      [0, 1, 2].map(n => tracks[(this.track + n) % tracks.length].name).join(' → ') :
      this.mode === 'timeTrial' ? profile.ghosts[profile.key(this.track)] ? '¡Supera a tu fantasma!' : 'Corre a solas para grabar tu fantasma' :
      this.mode === 'mirror' ? 'Circuito invertido de izquierda a derecha' :
      profile.difficulty === 'peque' ? 'Dirección y sorpresas automáticas' : 'Dirección libre · Toca la sorpresa para usarla';
  }

  show(scene: Scene) {
    this.root.dataset.scene = scene;
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    this.get('.item').hidden = true;
    this.get('.message').hidden = true;
    if (scene === 'PLAYING') {
      this.get('.rank span').innerHTML = icon(this.mode === 'timeTrial' ? 'timeTrial' : 'trophy');
      this.get('.event span').textContent = engines[this.profile.difficulty].cc + 'cc';
      const run = this.profile.ghosts[this.profile.key(this.track)];
      this.get('.event b').textContent = this.cup ?
        `Copa ${this.cup.round + 1}/3 · ${this.cup.points[this.driver]} pts` :
        this.mode === 'timeTrial' && run ? 'Récord ' + stopwatch(run.ticks / 60) : modes[this.mode];
    }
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
    set('.rank b', r.recording ? stopwatch(r.time) : `${r.position}.º`);
    set('.cash b', `${r.coins}/10`);
    const item = this.get('.item');
    item.hidden = !r.item;
    if (r.item && item.dataset.item !== r.item) {
      item.dataset.item = r.item;
      item.innerHTML = icon(r.item);
    }
    const message = this.get('.message');
    message.hidden = !r.lapMessage && k.draft < .98 && !r.magnet;
    if (!message.hidden) set('.message', r.lapMessage ? r.lap === 3 ? '¡Última vuelta!' : '¡Vuelta 2!' :
      r.magnet ? '¡Imán!' : '¡Rebufo!');
    if (this.pad.dataset.charge !== String(k.driftCharge)) this.pad.dataset.charge = String(k.driftCharge);
    this.pad.classList.toggle('boost', k.boostTimer > 0);
  }

  podium(r: Race, art: Art) {
    const cup = this.cup;
    const trial = !!r.recording;
    const order = cup ? cup.standings : r.order;
    const place = order.findIndex(row => row.driver === this.driver) + 1;
    const won = Math.max(1, 4 - place);
    const heading = cup ? cup.final ? 'Copa Grand Prix' : `Copa · ${cup.round + 1}/3` :
      trial ? !r.replay || r.ticks < r.replay.record.ticks ? '¡Nuevo récord!' : 'Tu tiempo' :
      place === 1 ? '¡Victoria!' : '¡Bravo, ' + drivers[this.driver].name + '!';
    const next = cup && !cup.final;
    this.select();
    this.get('.podium').innerHTML = `
      <div class="prize">${icon(trial ? 'timeTrial' : 'trophy')}</div>
      <h1>${heading}</h1>
      <div class="award">${trial ? stopwatch(r.time) : cup ?
        `${engines[this.profile.difficulty].cc}cc · ${cup.final ? medals[place - 1] ?? '4.º' : 'Clasificación'}` :
        [1, 2, 3].map(i => `<span class="${i <= won ? 'lit' : ''}">${icon('star')}</span>`).join('')}</div>
      <div class="steps">${(trial ? [0] : [1, 0, 2, 3]).map(i => {
      const id = order[i].driver;
      return `<div class="place p${i}" style="--dark:${drivers[id].dark}">
          <img alt="${drivers[id].name}" src="${portrait(art, id)}">
          <strong>${trial ? drivers[id].name : (i + 1) + '.º' + (id === this.driver ? ' · TÚ' : '')}</strong>
          ${cup ? `<span>${cup.points[id]} pts</span>` : ''}
        </div>`;
    }).join('')}</div>
      <div class="reward leather">${icon('coin')} +${r.coins} · Banco ${this.profile.coins}${next ? ' · Sigue ' + tracks[(this.track + 1) % tracks.length].name : ''}</div>
      <div class="again"><button class="leather" data-action="menu">Elegir</button>
        <button class="cta" data-action="${next ? 'next' : 'start'}">${next ? 'Siguiente' : cup ? 'Otra copa' : 'Otra carrera'} ${icon('next')}</button></div>`;
    this.show('PODIUM');
  }
}
