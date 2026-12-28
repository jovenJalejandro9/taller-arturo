import { createTouchPad } from '@arturo/ui-kit';
import { items, type Item } from '../gameplay/items';
import type { Entrant } from '../gameplay/Race';
import { catalog } from '../models/catalog';
import { difficulties } from '../physics/Kart';
import { icon } from './GaragePanel';
import './split.css';

type Press = (code: string, active: boolean) => void;

const names: Record<Item, string> = {
  conchaVerde: 'Concha verde', conchaRoja: 'Concha roja', huevo: 'Huevo',
  estrella: 'Estrella', confeti: 'Confeti', pluma: 'Pluma',
};

function sticker(item: Item) {
  const shape = {
    conchaVerde: shell('#21d081'), conchaRoja: shell('#ff4a42'),
    huevo: '<path fill="#fffada" d="M24 3C10 3-4 44 24 44S38 3 24 3Z"/><g fill="#a553e7" stroke="none"><circle cx="17" cy="27" r="5"/><circle cx="28" cy="16" r="4"/><circle cx="30" cy="35" r="5"/></g>',
    estrella: '<path fill="#ffda38" d="m24 2 7 14 15 2-11 11 3 16-14-8-14 8 3-16L2 18l15-2Z"/><path stroke="white" fill="none" d="m24 10-5 10-9 1"/>',
    confeti: '<path fill="#ff7145" d="m3 45 9-27 18 17Z"/><path stroke="#fff49c" d="m8 31 9 9M12 24l12 12"/><path fill="none" stroke="#20ffd4" d="M22 22q1-12 8-11t5-7m-6 22q8-11 16-7"/><path stroke="#fb69bb" d="m14 4 2 6m25 18-5 3"/><path stroke="#ffda32" d="M44 6l-4 4"/>',
    pluma: '<path fill="#ffcc25" d="M9 38C4 20 24 3 44 3l-4 16-10 3 7 2q-7 12-28 14Z"/><path stroke="white" d="M5 43 34 12"/>',
  }[item];
  return '<svg viewBox="0 0 48 48" stroke="#122d42" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + shape + '</svg>';
}

function shell(color: string) {
  return '<path fill="' + color + '" d="M5 34C-2 14 23-6 39 13q13 16-6 27L9 43Z"/>' +
    '<path stroke="#fff6c9" stroke-width="5" fill="none" d="M9 32c-5-17 20-30 27-12 6 14-14 20-16 8-2-7 6-10 8-4"/>';
}

export class ItemButton {
  readonly button = document.createElement('button');
  private last = '';

  constructor(private player: number, press: Press) {
    this.button.className = 'item-slot';
    this.button.dataset.testid = 'item-j' + player;
    const key = player === 1 ? 'KeyE' : 'KeyK';
    const activate = () => {
      press(key, true);
      press(key, false);
      this.button.blur();
    };
    // Non-primary fingers may never generate a click while a pedal is held.
    this.button.onpointerdown = event => {
      event.preventDefault();
      activate();
    };
    this.button.onclick = event => { if (!event.detail) activate(); };
  }

  update(e: Entrant) {
    const { item, roulette } = e.slot;
    const visible = roulette ? items[Math.floor(roulette / 4) % items.length] : item;
    const id = (roulette ? 'roll' : 'ready') + visible;
    if (this.last === id) return;
    this.last = id;
    const title = roulette ? 'Ruleta' : visible ? names[visible] : 'Objeto';
    this.button.classList.toggle('filled', !!visible);
    this.button.classList.toggle('rolling', !!roulette);
    this.button.setAttribute('aria-label', 'J' + this.player + ' · ' + title);
    this.button.innerHTML = (visible ? sticker(visible) : '<b>?</b>') + '<small>' + title + '</small>';
  }
}

class Pane {
  readonly root = document.createElement('section');
  private item;
  private bar;
  private name;
  private place;
  private lap;
  private count;
  private gas;
  private brake;
  private message;

  constructor(player: number, press: Press) {
    const first = player === 1;
    this.root.className = 'pane';
    this.root.setAttribute('aria-label', 'Jugador ' + player);
    this.bar = document.createElement('div');
    this.bar.className = 'score-strip';
    this.bar.innerHTML = '<strong></strong><b></b><span></span><i>' + icon('coin') + '<em></em></i>';
    this.name = this.bar.querySelector('strong')!;
    this.place = this.bar.querySelector('b')!;
    this.lap = this.bar.querySelector('span')!;
    this.count = this.bar.querySelector('em')!;
    this.message = document.createElement('div');
    this.message.className = 'pane-status';
    this.item = new ItemButton(player, press);
    const pad = createTouchPad([
      { label: '◀', code: first ? 'KeyA' : 'ArrowLeft', group: 'left' },
      { label: '▶', code: first ? 'KeyD' : 'ArrowRight', group: 'left' },
      { label: 'Freno', code: first ? 'KeyS' : 'ArrowDown', group: 'right' },
      { label: 'Derrape', code: first ? 'Space' : 'KeyM', group: 'right' },
      { label: 'Gas', code: first ? 'KeyW' : 'ArrowUp', group: 'right' },
    ], press);
    pad.dataset.testid = 'pad-j' + player;
    const buttons = pad.querySelectorAll('button');
    for (const b of buttons) b.dataset.testid = b.dataset.testid!.replace('touch-', 'j' + player + '-');
    this.brake = buttons[2];
    this.gas = buttons[4];
    this.root.append(this.bar, this.message, this.item.button, pad);
  }

  update(e: Entrant, player: number) {
    const k = e.k;
    this.item.update(e);
    this.name.textContent = 'J' + player + ' · ' + catalog.driver[e.loadout.driver].name;
    this.place.textContent = e.position + '.º / 4';
    this.lap.textContent = 'Vuelta ' + k.lap + '/3';
    this.count.textContent = String(k.coinsInRace);
    this.gas.hidden = k.difficulty === 'peque' && !k.gliding;
    this.gas.textContent = k.gliding ? 'Subir' : 'Gas';
    this.brake.textContent = k.gliding ? 'Bajar' : 'Freno';
    this.message.textContent = k.finished ? '¡Meta! · ' + e.position + '.º' : k.rescue ? '¡Al rescate!' :
      k.wrongWay ? '¡Al revés!' : e.finalLapNotice ? '¡Vuelta final!' : k.rocketStart ? '¡Salida turbo!' :
      e.armed ? '¡Turbo listo!' : k.rearView ? 'Retrovisor' :
      k.spinTicks ? '¡Trompo!' : k.starTicks ? '¡Estrella!' : k.drafting ? '¡Rebufo!' :
      k.tier ? 'Turbo ' + 'I'.repeat(k.tier) : k.boost ? '¡Turbo!' : difficulties[k.difficulty].cc + ' cc';
  }
}

export class SplitHud {
  readonly root = document.createElement('div');
  private left;
  private right;

  constructor(press: Press, toggle: () => void) {
    this.root.className = 'split';
    this.left = new Pane(1, press);
    this.right = new Pane(2, press);
    const pause = document.createElement('button');
    pause.className = 'pause';
    pause.textContent = 'Ⅱ';
    pause.setAttribute('aria-label', 'Pausa');
    pause.onclick = toggle;
    this.root.append(this.left.root, this.right.root, pause);
  }

  update(one: Entrant, two: Entrant) {
    this.left.update(one, 1);
    this.right.update(two, 2);
  }
}
