import { getAssetPath, type AssetManifest } from '@arturo/game-core';
import { createHudBar, createMenuOverlay, createOverlayRoot, createTouchPad } from '@arturo/ui-kit';
import { difficulties, type Difficulty, type Kart } from '../physics/Kart';
import type { Quality } from '../render/postfx';
import './style.css';
import { GaragePanel, icon, type GarageActions } from './GaragePanel';
import { RacePanel, type RaceActions } from './RacePanel';
import { ItemButton, SplitHud } from './SplitHud';
import { clock } from '../gameplay/championship';
import { finishBonus, lapPrize } from '../models/catalog';
import { Minimap } from './Minimap';
import './paper.css';

export type Screen = 'MENU' | 'GARAGE' | 'PLAYING' | 'PAUSED' | 'FINISHED' | 'PODIUM';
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

export class Interface {
  readonly root = createOverlayRoot();
  readonly garage: GaragePanel;
  readonly race: RacePanel;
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
  private rank = make('div', 'rank');
  private object;
  private split;
  private pause = make('button', 'pause', 'Ⅱ');
  private quality = make('div', 'quality');
  private touch;
  private up;
  private down;
  private help = make('dialog', 'guide');
  private mascot = new Image();
  private mute = make('button', 'mute');
  private map = new Minimap();
  private lights = make('div', 'lights');
  private tip = make('strong', 'launch-tip');
  private signal = make('div', 'signal');

  constructor(manifest: AssetManifest, private kart: Kart, private actions: GarageActions & RaceActions & {
    choose: (difficulty: Difficulty) => void; toggle: () => void; home: () => void;
    press: (key: string, down: boolean) => void;
    quality: Quality; setQuality: (quality: Quality) => void;
    muted: () => boolean; toggleMute: () => void;
  }) {
    this.menu = createMenuOverlay({ title: '', subtitle: 'Elige la dificultad', buttonLabel: '¡A correr!', onAction: actions.toggle });
    const panel = this.menu.element;
    panel.classList.add('start');
    const arcade = make('a', 'arcade', '← Arcade');
    arcade.href = '../../index.html';
    const tools = make('nav', 'corner');
    tools.append(arcade, this.mute);
    panel.append(tools);
    this.mute.onclick = actions.toggleMute;
    this.mute.dataset.testid = 'mute';
    this.updateMute();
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
    this.race = new RacePanel(kart, actions);
    panel.querySelector('p')!.before(this.race.element);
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
      <p><b>Salida turbo</b> Pulsa el acelerador al ver el 2. En Peque toca la pantalla o tu mitad en 2 Jugadores. ¡Saldrás disparado al ponerse verde!</p>
      <p><b>Retrovisor</b> Mantén R (J2 usa L) o Y en el mando. El círculo dorado del mapa indica tu posición.</p>
      <p><b>Frenar y retroceder</b> ↓ o S · B</p>
      <p><b>Derrapar</b> Espacio o Mayús · L2 o R1</p>
      <p><b>Objeto</b> E, F o Enter · X del mando o toca el objeto. Con Q o al frenar lanzas la concha verde hacia atrás. En Peque se usa solo tras 3,5 s.</p>
      <p><b>2 Jugadores</b> J1 usa WASD, Mayús o Espacio y E o Q. J2 usa las flechas, M o Enter y K o /. Cada uno puede usar su propio mando o los botones de su lado.</p>
      <p>Salta en la curva y mantén el derrape. Gira al lado contrario para abrir la trazada. ¡Suelta en morado para el mayor impulso!</p>
      <p><b>Volar</b> Sal de la rampa azul con velocidad. Usa ↑ y ↓ o el stick para subir y bajar. Atraviesa los aros para ganar turbo.</p>
      <p><b>Atajo aéreo</b> Busca la flecha turquesa en el interior de la curva y vuela sobre las monedas. El aro verde y dorado alarga el turbo. Cada moneda aumenta tu velocidad punta un 1,2 %.</p>
      <p><b>Menú</b> Q y E para el modo, Z y X para el circuito. En mando usa la cruceta vertical y los botones superiores.</p>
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
    this.panel.element.querySelector('.arturo-btn')!.before(this.quality, this.race.board, this.payout);
    this.panel.element.prepend(this.race.podium);
    const home = make('button', 'how', 'Volver al menú');
    home.onclick = actions.home;
    this.panel.element.querySelector('.arturo-btn')!.after(home);
    this.mascot.src = getAssetPath(manifest, 'spr_paper_host0');
    this.mascot.alt = '';
    this.panel.element.querySelector('h1')!.before(this.mascot);
    this.pause.setAttribute('aria-label', 'Pausa');
    this.pause.onclick = actions.toggle;
    this.object = new ItemButton(1, actions.press);
    this.object.button.dataset.testid = 'item';
    this.split = new SplitHud(actions.press, actions.toggle);
    const lap = this.hud.element.firstElementChild!;
    lap.firstChild!.textContent = 'Vuelta';
    lap.append(this.badge);
    this.hud.element.lastElementChild!.firstChild!.textContent = 'km/h';
    this.hud.element.append(this.pause, this.status, this.race.coins, this.race.timing, this.rank, this.object.button);
    this.touch = createTouchPad([
      { label: '◀', code: 'ArrowLeft', group: 'left' },
      { label: '▶', code: 'ArrowRight', group: 'left' },
      { label: 'Freno', code: 'ArrowDown', group: 'right' },
      { label: 'Derrape', code: 'Space', group: 'right' },
      { label: 'Gas', code: 'ArrowUp', group: 'right' },
    ], actions.press);
    this.up = this.touch.querySelector<HTMLButtonElement>('[data-testid=touch-ArrowUp]')!;
    this.down = this.touch.querySelector<HTMLButtonElement>('[data-testid=touch-ArrowDown]')!;
    this.lights.innerHTML = '<div class="lamps"><i>3</i><i>2</i><i>1</i></div>';
    this.lights.append(this.tip);
    this.signal.setAttribute('role', 'status');
    this.hud.element.append(this.signal);
    this.root.append(this.map.root, this.lights, this.hud.element, this.touch, this.split.root,
      this.menu.element, this.panel.element, this.help);
    this.show('MENU');
  }

  get helping() { return this.help.open; }

  get minimapVisible() { return this.map.root.getClientRects().length > 0; }

  updateMute() {
    const muted = this.actions.muted();
    this.mute.setAttribute('aria-pressed', String(muted));
    this.mute.setAttribute('aria-label', muted ? 'Activar sonido' : 'Silenciar');
    this.mute.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/>
      <path d="${muted ? 'M16 9l6 6m0-6-6 6' : 'M16 8q4 4 0 8m3-11q7 7 0 14'}"/></svg>`;
  }

  selectQuality(quality: Quality) {
    this.quality.querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.quality === quality));
    });
  }

  select() {
    this.race.select();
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
    const mode = this.actions.mode(), { cup, ghost } = this.actions;
    const solo = screen === 'PLAYING' && mode !== 'split';
    this.hud.setVisible(solo);
    this.map.root.style.display = solo ? '' : 'none';
    if (solo) this.map.build(this.kart.track, this.actions.field, ghost);
    if (screen === 'MENU') this.menu.element.querySelector('nav')!.append(this.mute);
    else if (screen === 'PAUSED') this.panel.element.querySelector('.arturo-card-box')!.append(this.mute);
    this.mute.hidden = screen !== 'MENU' && screen !== 'PAUSED';
    this.lights.hidden = screen !== 'PLAYING';
    this.rank.hidden = this.object.button.hidden = mode === 'timeTrial';
    this.touch.classList.toggle('arturo-hidden', !solo);
    this.split.root.hidden = mode !== 'split' || screen !== 'PLAYING';
    const podium = screen === 'PODIUM', result = screen === 'FINISHED' || podium;
    this.panel.element.classList.toggle('finish', result);
    this.panel.element.classList.toggle('cup', result && mode === 'cup');
    this.panel.element.classList.toggle('duel', result && mode === 'split');
    this.race.podium.hidden = !podium;
    this.race.board.hidden = mode !== 'cup' || !result;
    if (!this.kart.ticks) this.rewardUntil = 0;
    this.mascot.hidden = !result || mode === 'cup' || mode === 'split';
    this.payout.hidden = !result;
    const prize = lapPrize * 3 + finishBonus + this.kart.coinsInRace + (this.actions.field.p2?.k.coinsInRace ?? 0);
    this.payout.innerHTML = icon('coin') + '+' + prize + ' monedas para el garaje';
    this.quality.hidden = screen !== 'PAUSED';
    if (screen === 'PAUSED') this.panel.show('Pausa', this.kart.track.spec.name + ' · ' + this.badge.textContent!, 'Continuar');
    else if (result && mode === 'cup') {
      this.race.results(this.actions.garage.equipped.driver, podium);
      this.panel.show(podium ? '¡Gran final!' : 'Copa Grand Prix', 'Ronda ' + cup.round + ' / 4 · ' + this.kart.track.spec.name,
        podium ? 'Otra copa' : 'Siguiente carrera');
    } else if (result) {
      const trial = mode === 'timeTrial';
      const record = trial && ghost.record ? ' · ' + (ghost.stored ? 'Récord ' : 'En esta sesión ') + clock(ghost.record * 60) : '';
      const { pack, p2 } = this.actions.field;
      const time = '3 vueltas en ' + clock(this.kart.ticks) + record;
      const place = pack[0].position + '.º';
      this.panel.show(trial && ghost.personalBest ? '¡Nuevo récord!' : '¡Meta!',
        trial ? time : p2 ? 'J1 · ' + place + ' · ' + clock(this.kart.ticks) + '   /   J2 · ' + p2.position + '.º · ' +
          clock(p2.k.ticks) : place + ' de 4 · ' + time, 'Otra carrera');
    } else this.panel.hide();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    if (screen === 'PLAYING') this.update();
  }

  lapReward() { this.rewardUntil = this.kart.ticks + 120; }

  update(flash = false) {
    const { field, ghost } = this.actions;
    const { countdown, go } = field, e = field.pack[0];
    this.lights.hidden = !countdown && !go;
    if (!this.lights.hidden) {
      this.lights.dataset.light = String(countdown);
      this.lights.classList.toggle('duo', !!field.p2);
      this.tip.textContent = go ? '¡YA!' : !field.p2 && e.armed ? '¡Turbo listo!' :
        countdown === 1 ? '¡Prepárate!' : this.kart.difficulty === 'peque' ? 'Toca en el 2' : 'Acelera en el 2';
    }
    if (field.p2) return this.split.update(field.pack[0], field.p2);
    this.map.update(field, ghost);
    this.rank.textContent = field.pack[0].position + '.º / 4';
    this.object.update(field.pack[0]);
    this.race.update(flash);
    const k = this.kart;
    this.signal.textContent = k.wrongWay ? '¡Al revés!' : e.finalLapNotice ? '¡Vuelta final!' :
      k.rocketStart && !go ? '¡Salida turbo!' : k.rearView ? 'Retrovisor' : '';
    this.signal.classList.toggle('warning', k.wrongWay);
    this.status.hidden = !!(this.signal.textContent || go || countdown);
    this.hud.setValue('lap', k.lap + ' / 3');
    this.hud.setValue('speed', String(Math.round(k.speed * 3.6)));
    this.up.hidden = k.difficulty === 'peque' && !k.gliding;
    this.up.textContent = k.gliding ? 'Subir' : 'Gas';
    this.down.textContent = k.gliding ? 'Bajar' : 'Freno';
    this.status.dataset.tier = String(k.tier);
    this.status.textContent = k.finished ? '¡Meta!' : k.rescue ? '¡Al rescate!' : k.spinTicks ? '¡Trompo!'
      : k.starTicks ? '¡Estrella!' : k.drafting ? '¡Rebufo!' : k.ringFlash ? '¡Aro turbo!' : k.thermal ? '¡Corriente!'
      : k.cutting ? '¡Atajo!' : k.gliding ? 'Planeando' : k.drift ? ['Derrape', 'Turbo I', 'Turbo II', 'Turbo III'][k.tier]
      : k.ticks < this.rewardUntil ? '+' + lapPrize + ' monedas' : k.boost ? '¡Turbo!' : k.surface === 'ice' ? 'Hielo' : '';
  }
}
