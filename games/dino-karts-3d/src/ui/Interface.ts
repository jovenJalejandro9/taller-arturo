import { getAssetPath, type AssetManifest } from '@arturo/game-core';
import { createHudBar, createMenuOverlay, createOverlayRoot, createTouchPad } from '@arturo/ui-kit';
import { difficulties, type Difficulty, type Kart } from '../physics/Kart';
import type { Quality } from '../render/postfx';
import './style.css';
import { GaragePanel, icon, type GarageActions } from './GaragePanel';
import { finishBonus, lapPrize } from '../models/catalog';

export type Screen = 'MENU' | 'GARAGE' | 'PLAYING' | 'PAUSED' | 'FINISHED';
export const levels = Object.keys(difficulties) as Difficulty[];
const hints = {
  peque: 'Aceleración automática y ayuda en curvas',
  aventurero: 'Conducción libre a velocidad media',
  maestro: 'Conducción libre a máxima velocidad',
};
function make<K extends keyof HTMLElementTagNameMap>(tag: K, style: string, text = '') {
  const element = document.createElement(tag);
  element.className = style;
  element.textContent = text;
  return element;
}

function clock(ticks: number) {
  const seconds = ticks / 60;
  return Math.floor(seconds / 60) + '′ ' + (seconds % 60).toFixed(2).padStart(5, '0') + '″';
}

export class Interface {
  readonly root = createOverlayRoot();
  readonly garage: GaragePanel;
  private rewardUntil = 0;
  private payout = make('div', 'payout');
  private menu;
  private panel;
  private hud = createHudBar([
    { id: 'lap', label: 'Vuelta', initialValue: '1 / 3' },
    { id: 'speed', label: 'km/h', initialValue: '0' },
  ]);
  private choice = make('div', 'choices');
  private advice = make('p', 'advice');
  private badge = make('div', 'badge');
  private status = make('div', 'status');
  private pause = make('button', 'pause', 'Ⅱ');
  private quality = make('div', 'quality');
  private touch;
  private up;
  private down;
  private help = make('dialog', 'guide');
  private mascot = new Image();

  constructor(manifest: AssetManifest, private kart: Kart, actions: GarageActions & {
    choose: (difficulty: Difficulty) => void; toggle: () => void; home: () => void;
    press: (key: string, down: boolean) => void;
    quality: Quality; setQuality: (quality: Quality) => void;
  }) {
    this.menu = createMenuOverlay({ title: '', subtitle: 'Elige la dificultad', buttonLabel: '¡A correr!', onAction: actions.toggle });
    const panel = this.menu.element;
    panel.classList.add('start');
    panel.querySelector('h1')!.innerHTML = '<span>Dino</span><span>Karts</span><b>3D</b>';
    this.choice.setAttribute('role', 'group');
    this.choice.setAttribute('aria-label', 'Dificultad');
    for (const [i, level] of levels.entries()) {
      const mode = difficulties[level];
      const option = make('button', 'difficulty');
      option.dataset.testid = 'difficulty-' + level;
      option.innerHTML = '<span>' + '<i></i>'.repeat(i + 1) + '</span><strong>' + mode.name +
        '</strong><small>' + mode.cc + ' cc</small>';
      option.onclick = () => actions.choose(level);
      this.choice.append(option);
    }
    const helpButton = make('button', 'how', 'Controles');
    helpButton.onclick = () => this.help.showModal();
    panel.querySelector('p')!.after(this.choice, this.advice);
    const garageButton = make('button', 'how open-garage');
    garageButton.innerHTML = icon('tool') + 'Garaje';
    garageButton.onclick = actions.openGarage;
    const links = make('div', 'menu-links');
    links.append(garageButton, helpButton);
    panel.querySelector('.arturo-btn')!.after(links);
    this.garage = new GaragePanel(actions);
    this.root.append(this.garage.element);
    this.help.innerHTML = `
      <h2>Controles</h2>
      <p><b>Girar</b> ← → o A / D · Stick izquierdo</p>
      <p><b>Acelerar</b> ↑ o W · R2 o A</p>
      <p><b>Frenar y retroceder</b> ↓ o S · B</p>
      <p><b>Derrapar</b> Espacio o Mayús · L2 o R1</p>
      <p>Salta en la curva y mantén el derrape. Gira al lado contrario para abrir la trazada. ¡Suelta en morado para el mayor impulso!</p>
      <p><b>Volar</b> Sal de la rampa azul con velocidad. Usa ↑ y ↓ o el stick para subir y bajar. Atraviesa los aros para ganar turbo.</p>
      <p><b>Pausa</b> Esc o P · Start</p>`;
    const close = make('button', 'arturo-btn', 'Entendido');
    close.onclick = () => this.help.close();
    this.help.append(close);

    this.panel = createMenuOverlay({ title: 'Pausa', subtitle: '', buttonLabel: 'Continuar', testId: 'race-panel', onAction: actions.toggle });
    this.quality.setAttribute('role', 'group');
    this.quality.setAttribute('aria-label', 'Calidad gráfica');
    this.quality.append(make('span', '', 'Calidad gráfica'));
    for (const q of ['alta', 'media'] as const) {
      const button = make('button', '', q === 'alta' ? 'Alta' : 'Media');
      button.dataset.quality = q;
      button.onclick = () => actions.setQuality(q);
      this.quality.append(button);
    }
    this.selectQuality(actions.quality);
    this.panel.element.querySelector('.arturo-btn')!.before(this.quality, this.payout);
    const home = make('button', 'how', 'Volver al menú');
    home.onclick = actions.home;
    this.panel.element.querySelector('.arturo-btn')!.after(home);
    this.mascot.src = getAssetPath(manifest, 'spr_paper_host0');
    this.mascot.alt = '';
    this.panel.element.querySelector('h1')!.before(this.mascot);
    this.pause.setAttribute('aria-label', 'Pausa');
    this.pause.onclick = actions.toggle;
    const lap = this.hud.element.firstElementChild!;
    lap.firstChild!.textContent = 'Vuelta';
    lap.append(this.badge);
    this.hud.element.lastElementChild!.firstChild!.textContent = 'km/h';
    this.hud.element.append(this.pause, this.status);
    this.touch = createTouchPad([
      { label: '◀', code: 'ArrowLeft', group: 'left' },
      { label: '▶', code: 'ArrowRight', group: 'left' },
      { label: 'Freno', code: 'ArrowDown', group: 'right' },
      { label: 'Derrape', code: 'Space', group: 'right' },
      { label: 'Gas', code: 'ArrowUp', group: 'right' },
    ], actions.press);
    this.up = this.touch.querySelector<HTMLButtonElement>('[data-testid=touch-ArrowUp]')!;
    this.down = this.touch.querySelector<HTMLButtonElement>('[data-testid=touch-ArrowDown]')!;
    this.root.append(this.hud.element, this.touch, this.menu.element, this.panel.element, this.help);
    this.show('MENU');
  }

  get helping() { return this.help.open; }

  selectQuality(quality: Quality) {
    this.quality.querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.quality === quality));
    });
  }

  select() {
    const d = this.kart.difficulty;
    levels.forEach((value, i) => this.choice.children[i].setAttribute('aria-pressed', String(value === d)));
    this.advice.textContent = hints[d];
    this.badge.textContent = difficulties[d].name + ' · ' + difficulties[d].cc + ' cc';
  }

  show(screen: Screen) {
    this.select();
    this.garage.element.hidden = screen !== 'GARAGE';
    if (screen === 'GARAGE') this.garage.update();
    if (screen === 'MENU') this.menu.show();
    else this.menu.hide();
    this.hud.setVisible(screen === 'PLAYING');
    this.touch.classList.toggle('arturo-hidden', screen !== 'PLAYING');
    this.panel.element.classList.toggle('finish', screen === 'FINISHED');
    if (!this.kart.ticks) this.rewardUntil = 0;
    this.mascot.hidden = this.payout.hidden = screen !== 'FINISHED';
    this.payout.innerHTML = icon('coin') + '+' + (lapPrize * 3 + finishBonus) + ' monedas para el garaje';
    this.quality.hidden = screen !== 'PAUSED';
    if (screen === 'PAUSED') this.panel.show('Pausa', this.badge.textContent!, 'Continuar');
    else if (screen === 'FINISHED') this.panel.show('¡Meta!', '3 vueltas en ' + clock(this.kart.ticks), 'Otra carrera');
    else this.panel.hide();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    this.update();
  }

  lapReward() { this.rewardUntil = this.kart.ticks + 120; }

  update() {
    const k = this.kart;
    this.hud.setValue('lap', k.lap + ' / 3');
    this.hud.setValue('speed', String(Math.round(k.speed * 3.6)));
    this.up.hidden = k.difficulty === 'peque' && !k.gliding;
    this.up.textContent = k.gliding ? 'Subir' : 'Gas';
    this.down.textContent = k.gliding ? 'Bajar' : 'Freno';
    this.status.dataset.tier = String(k.tier);
    this.status.textContent = k.rescue ? '¡Al rescate!' : k.ringFlash ? '¡Aro turbo!' : k.thermal ? '¡Corriente!'
      : k.gliding ? 'Planeando' : k.drift ? ['Derrape', 'Turbo I', 'Turbo II', 'Turbo III'][k.tier]
      : k.ticks < this.rewardUntil ? '+' + lapPrize + ' monedas' : k.boost ? '¡Turbo!' : k.surface === 'ice' ? 'Hielo' : '';
  }
}
