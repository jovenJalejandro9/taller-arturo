import { createOverlayRoot } from '@arturo/ui-kit';
import { heroes, worlds, stages, goals, stickerNames, powerNames, type Power } from './adventure';
import { difficulties, recipes, rules } from './combat';
import { illustration as source } from './paper';
import { logo } from './scenery';
import { uri } from './art';
import type { Battle } from './battle';
import { type Save, unlocked } from './save';

const clock = (s: number) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const img = (key: string, cls = '') => `<img draggable="false" alt="" class="${cls}" src="${source(key)}">`;
const bg = (src: string) => `style="background-image:url('${src.replaceAll("'", "%27")}')"`;
const pic = (src: string, cls = '') => `<img alt="" class="${cls}" src="${src}" draggable="false">`;
const button = (key: string, label: string, action: string, cls = '', hint = false) =>
  `<button class="toy ${cls}" aria-label="${label}" data-act="${action}">${img(key)}${hint ? hand : ''}</button>`;
const nav = (what: string) => button('back', 'Volver', what, 'left');
const glitter = Array.from({ length: 15 }, (_, i) => `<i style="left:${(i * 137) % 97}%;top:${(i * 67) % 92}%;animation-delay:-${i * .47}s"></i>`).join('');
const glints = `<div class="sky">${glitter}</div>`;
const hand = img('hand', 'hint');
const seedDots = (n: number, selected: number) => Array.from({ length: n }, (_, i) => `<i class="${i === selected ? 'on' : i < selected ? 'done' : ''}"></i>`).join('');

export class UI {
  root = createOverlayRoot();
  private screen = document.createElement('div');
  private stick = document.createElement('div');
  private sound = document.createElement('button');
  private previous = '';
  private hudKey = '';
  private questKey = '';
  private timer = 0;
  private hold = 0;
  world = 0;
  sticker = -1;
  opened = false;
  rewardHero = -1;
  adult = false;
  constructor(private save: Save, private backgrounds: string[], act: (action: string) => void) {
    this.root.style.setProperty('--logo', 'url("' + uri(logo) + '")');
    this.screen.id = 'screen';
    this.stick.id = 'stick';
    this.stick.hidden = true;
    this.stick.innerHTML = '<div></div>';
    this.sound.className = 'toy right';
    this.sound.dataset.act = 'sound';
    this.updateSound();
    this.root.append(this.screen, this.sound, this.stick);
    this.root.onclick = e => {
      const target = (e.target as Element).closest<HTMLElement>('[data-act]');
      if (target?.dataset.act && (target.dataset.act !== 'dash' || !e.detail)) act(target.dataset.act);
    };
    this.root.onpointerdown = e => {
      if ((e.target as Element).closest('[data-act="dash"]') && e.button === 0) {
        e.preventDefault();
        act('dash');
        return;
      }
      const el = (e.target as Element).closest<HTMLElement>('#reset');
      if (!el || !e.isPrimary || e.button !== 0 || this.hold) return;
      el.setPointerCapture(e.pointerId);
      el.classList.add('holding');
      this.hold = window.setTimeout(() => act('confirm'), 3000);
      const cancel = () => { clearTimeout(this.hold); this.hold = 0; el.classList.remove('holding'); };
      el.onpointercancel = el.onlostpointercapture = el.onpointerup = cancel;
    };
    this.root.oncontextmenu = e => e.preventDefault();
  }
  updateSound() {
    this.sound.setAttribute('aria-label', this.save.muted ? 'Activar sonido' : 'Silenciar');
    this.sound.innerHTML = img(this.save.muted ? 'mute' : 'sound');
  }
  private home() {
    const line = [1, 0, 3, 2].filter(i => i !== this.save.hero);
    line.splice(1, 0, this.save.hero);
    const best = this.save.survivalRecords[this.save.difficulty];
    const selector = difficulties.map((id, i) => {
      const { name, age, hearts } = rules[id];
      return `<button aria-label="${name}" data-act="difficulty-${id}" aria-pressed="${this.save.difficulty === id}">
        ${img(['egg', 'baby0', 'flame'][i])}<span>${name}<small>${age} · ${hearts ? hearts + ' ♥' : '∞ ♥'}</small></span>${img('tick', 'check')}
      </button>`;
    }).join('');
    return `<section class="menu" data-testid="game-menu-overlay" ${bg(this.backgrounds[0])}>
      ${glints}
      <a class="toy left" href="../../index.html" aria-label="Arcade">${img('back')}</a>
      <div class="cover">
        <h1 aria-label="Súper Dino · Los cinco mundos">${pic(uri(logo))}</h1>
        <div class="cast">${line.map(i => img('hero' + i, 'host h' + i)).join('')}</div>
      </div>
      <div class="difficulty" role="group" aria-label="Dificultad">${selector}</div>
      <div class="row start">
        ${button('album', 'Álbum', 'album', 'kraft')}
        <button data-testid="game-menu-action" aria-label="Jugar" class="toy mode green pulse" data-act="map">${img('play')}<span>Jugar<small>Campaña</small></span>${hand}</button>
        <button aria-label="Arena" class="toy mode arena" data-act="survival">${img('crown')}<span>Arena<small>${best.seconds ? 'Récord ' + clock(best.seconds) + ' · ' + best.score : 'Supervivencia ∞'}</small></span></button>
        ${button('nest', 'Nido', 'camp', 'gold')}
      </div>
    </section>`;
  }
  private map() {
    const w = this.world;
    const open = stages.findIndex((_, i) => !this.save.completed.includes(i + 1));
    const islands = worlds.map((theme, i) => `<button aria-label="${theme.name}" data-act="world-${i}" aria-pressed="${w === i}" class="isle">
      ${img('island' + i)}<b>${i + 1}</b>${!unlocked(this.save, i * 3 + 1) ? img('locked') : ''}
      ${open >= 0 && Math.floor(open / 3) === i && w !== i ? hand : ''}</button>`).join('');
    const levels = [0, 1, 2].map(i => {
      const n = w * 3 + i + 1, done = this.save.completed.includes(n), locked = !unlocked(this.save, n);
      return `<div class="stop spot${i}">
        ${i === 2 ? img('hero' + w, 'boss') : ''}
        <button class="toy node ${done ? 'gold' : locked ? 'gray' : 'green pulse'}" data-act="level-${n}"
          aria-label="${n} · ${stages[n - 1].name}" data-testid="stage-${n}" ${locked ? 'disabled' : ''}>
          ${locked ? img('locked') : this.save.checkpoints[n] ? img('play') + hand : done ? img('star') : '<strong>' + n + '</strong>' + hand}
        </button>
      </div>`;
    }).join('');
    return `<section class="map" ${bg(this.backgrounds[w])}>${glints}${nav('home')}
      <h2>${worlds[w].name}</h2>
      <div class="island">${img('island' + w, 'land')}${levels}</div>
      <div class="ports">${button('album', 'Álbum', 'album', 'kraft')}${button('nest', 'Nido', 'camp', 'gold')}</div>
      <nav aria-label="Mundos">${islands}</nav>
    </section>`;
  }
  private album() {
    const page = this.world;
    const stickers = stickerNames.slice(page * 9, page * 9 + 9).map((name, i) => {
      const id = page * 9 + i, missing = !this.save.stickers.includes(id);
      return `<button data-act="sticker-${id}" ${missing ? 'disabled' : ''}>${img('baby' + id)}<strong>${missing ? '?' : name}</strong></button>`;
    }).join('');
    return `<section class="album" ${bg(this.backgrounds[page])}>${nav('map')}<h2>${img('album')}${this.save.stickers.length} / 45</h2>
      <div class="book">${stickers}</div>
      <div class="row">${button('back', 'Anterior', 'prev', 'kraft')}<div class="dots">${seedDots(5, page)}</div>${button('next', 'Siguiente', 'next', 'kraft', true)}</div>
      ${this.sticker >= 0 ? `<button class="closeup veil" data-act="close" aria-label="Cerrar">${img('baby' + this.sticker)}<h2>${stickerNames[this.sticker]}</h2></button>` : ''}
    </section>`;
  }
  private camp() {
    const total = this.save.rescued.reduce((a, b) => a + b, 0);
    const dinos = heroes.map((h, i) => {
      const lock = h.unlock > this.save.completed.length;
      return `<button class="dino" data-act="hero-${i}" ${lock ? 'disabled' : ''} aria-pressed="${this.save.hero === i}">
        ${img('hero' + i)}<div>${img(lock ? 'locked' : h.power)}${h.name}</div>
        <small>${lock ? h.unlock === 1 ? '1 fase' : h.unlock + ' fases' : h.ability}</small></button>`;
    }).join('');
    const rescued = this.save.rescued.flatMap((count, n) => Array.from({ length: Math.min(count, 3) }, (_, i) => n * 3 + i));
    const friends = rescued.slice(-12).map((id, i, all) => {
      const row = Math.floor(i / 6), count = Math.min(6, all.length - row * 6);
      return `<span style="left:${(i % 6 + .5) * 100 / count - 6}%;bottom:${row * 47 + 4}%;animation-delay:-${i * .34}s">${img('baby' + id)}</span>`;
    }).join('');
    const garden = worlds.map((_, i) => this.save.completed.includes(3 * i + 3) ? img('prop' + i + 1) : '').join('');
    return `<section class="camp" ${bg(this.backgrounds[1])}>${nav('map')}<h2>El nido · ${total}</h2>
      <div class="nest"><div class="garden">${garden}</div>${img('nest')}${friends}</div>
      <div class="heroes">${dinos}</div>
      <button id="reset" aria-label="Borrar progreso manteniendo tres segundos">Adultos · 3 s</button>
      ${button('map', 'Mapa', 'map', 'green', true)}
      ${this.adult ? `<div class="veil adult"><h2>¿Borrar todo el progreso?</h2><div class="row">${button('back', 'Cancelar', 'cancel')}${button('tick', 'Borrar todo', 'reset', 'pink')}</div></div>` : ''}
    </section>`;
  }
  private hud(g: Battle) {
    return `<div id="hud" data-testid="game-hud">
      ${button('pause', 'Pausa', 'pause', 'left')}
      <div class="hudbody">
        <div class="quest"></div>
        <div class="hearts"><small>${rules[g.difficulty].name}</small><div></div></div>
        <div class="level">${img('star')}<div><b></b><i></i></div></div>
      </div>
      <div class="combo"></div>
      <button class="toy dash" data-act="dash" aria-label="Dash">${img('dash')}<b></b></button>
      <div class="announcement" role="status"></div>
      <div class="guidance">${img('hand')}</div>
      <div class="loot"></div>
    </div>`;
  }
  private upgrade(g: Battle) {
    return `<section class="veil upgrade">${nav(g.survival ? 'home' : 'map')}<h2>¡Elige un poder!</h2>
    <div class="choices">${g.choices.map((power: Power, i) => {
      const pair = recipes.find(r => r.pair.some(p => p === power))!;
      const other = pair.pair.find(p => p !== power)!;
      const unlocks = g.powers[power] === 1 && g.powers[other] >= 2;
      const hint = g.evolutions.includes(pair) ? pair.name : unlocks ? '¡' + pair.name + '!' : '+ ' + powerNames[other] + ' ★★';
      return `<button data-testid="upgrade-${power}" class="card ${unlocks ? 'fusion' : ''}" data-act="power-${power}">
        <div class="medal">${img(power, 'icon')}${unlocks ? img(other, 'partner') : ''}</div>
        <span>${powerNames[power]}</span><div class="rank">
          ${[0, 1, 2].map(j => img('star', g.powers[power] < j ? 'empty' : '')).join('')}</div>
        <small>${hint}</small>${!i && g.gentle ? hand : ''}</button>`;
    }).join('')}</div></section>`;
  }
  private defeat(g: Battle) {
    const best = this.save.survivalRecords[g.difficulty];
    return `<section class="veil defeat"><h2>Derrota</h2>
      <div class="result">${img('hero' + g.hero)} ${g.survival ? 'Oleada ' + g.wave + ' · ' + clock(g.survivalTime) : g.stage.name}</div>
      <strong>${g.score} puntos${g.survival ? ' · Récord ' + clock(best.seconds) + ' · ' + best.score : ''}</strong>
      <div class="row">${button(g.survival ? 'home' : 'map', g.survival ? 'Inicio' : 'Mapa', g.survival ? 'home' : 'map')}
      <button class="toy green retry" data-act="again">${img('again')}Reintentar</button></div></section>`;
  }
  private victory(g: Battle) {
    const boss = g.level % 3 === 0;
    const artId = g.level * 3 - 1;
    const rain = Array.from({ length: 34 }, (_, i) => `<i style="left:${(i * 47) % 100}%;animation-delay:-${i * .19}s">${img(i % 2 ? 'star' : 'heart')}</i>`).join('');
    const loot = `<div class="prizes">${[artId - 2, artId - 1, artId].map(id => `<div>${img('baby' + id)}<b>${stickerNames[id]}</b></div>`).join('')}</div>`;
    const parade = worlds.map((_, i) => img('hero' + i)).join('');
    const group = g.level === 15 ? `<div class="parade">${parade}</div>` :
      this.rewardHero >= 0 ? img('hero' + this.rewardHero, 'newhero') : boss ? img('hero' + g.world, 'newhero') : '';
    return `<section class="veil win ${boss ? 'big' : ''} ${g.level === 15 && !this.opened ? 'finale' : ''}"><div class="rain">${rain}</div>
      <h2>${g.level === 15 ? '¡La gran fiesta!' : boss ? '¡Un nuevo amigo!' : '¡Bravo, Arturo!'}</h2>
      ${this.opened ? loot : `<div class="row">${group}<button class="prize" data-act="prize" aria-label="Abrir cofre">${img('chest')}${hand}</button></div>`}
      <strong class="name">${g.level} · ${g.stage.name}</strong>
      <div class="result">${img('map')}${this.save.completed.length} / 15 ${img('star')}${g.stars} ${img('heart')}${g.friends}</div>
      <div class="row">${button('map', 'Mapa', 'map')}${button('again', 'Repetir', 'again', 'kraft')}
      ${this.rewardHero >= 0 ? button('nest', 'Nido', 'camp', 'gold') : ''}
      ${g.level < 15 ? button('play', 'Siguiente fase', 'continue', 'green', this.opened) : button('album', 'Álbum', 'album', 'gold', this.opened)}</div>
    </section>`;
  }

  invalidate() { this.previous = ''; }
  render(g: Battle) {
    if (this.previous !== g.scene) {
      this.previous = g.scene;
      this.hudKey = '';
      this.questKey = '';
      clearTimeout(this.timer);
      clearTimeout(this.hold);
      this.hold = 0;
      this.root.classList.remove('idle');
      const screens = {
        MENU: () => this.home(), MAP: () => this.map(), CAMP: () => this.camp(), ALBUM: () => this.album(),
        PLAYING: () => this.hud(g), GAME_OVER: () => this.defeat(g), LEVEL_CLEAR: () => this.victory(g), UPGRADE: () => this.upgrade(g),
        PAUSED: () => `<section class="veil pause"><h2>Un descanso</h2><strong>Dash · Doble toque o espacio</strong><div class="row">${g.survival ? button('home', 'Inicio', 'home') : button('map', 'Mapa', 'map')}${button('play', 'Seguir', 'resume', 'green pulse', true)}${button('again', 'Repetir', 'again', 'kraft')}</div></section>`,
      };
      this.screen.innerHTML = screens[g.scene]();
      if (g.scene !== 'PLAYING' && g.scene !== 'UPGRADE') this.timer = window.setTimeout(() => this.root.classList.add('idle'), 8000);
    }
    if (g.scene === 'UPGRADE') this.root.classList.toggle('idle', g.choiceTime >= 8);
    if (g.scene !== 'PLAYING') return;
    const find = (cls: string) => this.screen.querySelector<HTMLElement>('.' + cls)!;
    const handVisible = g.handVisible;
    const dash = find('dash');
    const countdown = g.dash.cooldown ? g.dash.cooldown.toFixed(1) : '';
    if (countdown !== dash.dataset.countdown) {
      dash.dataset.countdown = countdown;
      dash.classList.toggle('cooling', !!countdown);
      find('dash b').textContent = countdown || 'Dash';
    }
    const key = [g.chapter, g.chapterDone, g.xpLevel, g.xp, g.combo, g.hp, g.score, handVisible,
      g.announcement?.name, Math.floor(g.survivalTime), g.miniBoss?.hp].join('/');
    if (this.hudKey === key) return;
    this.hudKey = key;
    const questKey = g.chapter + '/' + g.chapterDone;
    if (g.survival) {
      const boss = g.miniBoss;
      const quest = find('quest');
      quest.classList.add('endless');
      quest.innerHTML = img(boss ? 'crown' : 'meteor') + `<div><strong>Oleada ${g.wave} · ${clock(g.survivalTime)}</strong>
        ${boss ? `<div class="bossbar"><i style="width:${100 * boss.hp / boss.maxHp}%"></i></div>` : '<small>Arena infinita</small>'}</div><b>${g.score}</b>`;
    } else if (questKey !== this.questKey) {
      this.questKey = questKey;
      const goal = g.goal === 'bubble' ? 'baby' + g.sticker : g.goal;
      const dots = g.boss
        ? [0, 1, 2].map(i => img('heart', i < g.boss!.hugs ? '' : 'empty')).join('')
        : seedDots(6, g.chapter);
      find('quest').classList.toggle('festival', !!g.boss);
      find('quest').innerHTML = img(goal) + `<div><strong>${g.boss ? g.theme.boss : goals[g.goal]}</strong>
        <div class="dots">${dots}</div>
        ${g.boss ? `<div class="bossbar"><i style="width:${100 * g.chapterDone / g.chapterGoal}%"></i></div>` : ''}</div><b>${g.chapterDone}/${g.chapterGoal}</b>`;
    }
    const hearts = find('hearts div');
    if (hearts.dataset.hp !== String(g.hp)) {
      hearts.dataset.hp = String(g.hp);
      hearts.innerHTML = g.gentle ? img('heart') + '<b>∞</b>' :
        Array.from({ length: g.maxHp }, (_, i) => img('heart', i < g.hp ? '' : 'empty')).join('');
    }
    const banner = find('announcement');
    banner.hidden = !g.announcement;
    banner.textContent = g.announcement?.name ?? '';
    find('level b').textContent = String(g.xpLevel);
    find('level i').style.width = Math.min(100, g.xp / g.xpGoal * 100) + '%';
    const combo = find('combo');
    combo.hidden = g.combo < 4;
    combo.textContent = '×' + g.combo;
    const guide = find('guidance');
    guide.hidden = !handVisible;
    guide.style.setProperty('--dx', (g.target.x - g.player.x > 0 ? 1 : -1) * 60 + 'px');
    guide.style.setProperty('--dy', clampHint(g.target.y - g.player.y) + 'px');
  }
  stickerReward(id: number) {
    const slot = this.screen.querySelector<HTMLElement>('.loot');
    if (slot) slot.innerHTML = img('baby' + id) + img('album');
  }
  joystick(x: number, y: number, dx: number, dy: number) {
    this.stick.hidden = false;
    this.stick.style.transform = `translate(${x}px,${y}px)`;
    (this.stick.firstElementChild as HTMLElement).style.transform = `translate(${dx * 39}px,${dy * 39}px)`;
  }
  release() { this.stick.hidden = true; }
}
const clampHint = (n: number) => Math.max(-55, Math.min(55, n * .24));
