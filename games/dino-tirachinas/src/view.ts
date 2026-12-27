import { createOverlayRoot } from '@arturo/ui-kit';
import { difficulties, heroes, levelCount, perWorld, sprite, worlds } from './castles';
import type { Game } from './game';
import { grain, type Art } from './paper';
import type { Sound } from './sound';

const saveKey = 'arturo_dino_tirachinas_v1';
const badges = (count: number) => Array.from({ length: 3 }, (_, i) =>
  `<svg viewBox="-4 -4 108 108"><use href="#star" fill="${i < count ? 'url(#foil)' : '#d4aa68'}" stroke="${i < count ? '#bd7019' : '#b78951'}" stroke-width="5"/></svg>`).join('');
const el = (id: string) => document.getElementById(id)!;
const label = (id: string, value: string) => {
  const box = el(id).querySelector('span')!;
  if (box.textContent !== value) box.textContent = value;
};
const names = { peque: 'Peque', aventurero: 'Aventurero', maestro: 'Maestro' };
const ages = { peque: '3–4 años', aventurero: '5–7 años', maestro: 'Reto' };
const powers = {
  rex: 'Rex explosivo', raptor: 'Trío Raptor', estego: 'Estego meteorito',
  huevo: 'Bomba Huevo', trini: 'Trini embestida',
};
const tips = {
  rex: 'Rex rompe madera', raptor: 'Raptor rompe hielo', estego: 'Estego rompe piedra',
  huevo: 'Huevo cae y explota', trini: 'Trini embiste de frente',
};
const empty = () => Array<number>(levelCount).fill(0);
const total = (stars: number[]) => stars.reduce((a, b) => a + b, 0);
type Start = (id: number, seed?: number, streak?: number) => void;

export class View {
  private records = { peque: empty(), aventurero: empty(), maestro: empty() };
  private previous = '';
  private hint = '';
  private selected = '';
  private tipUntil = 0;

  constructor(private game: Game, private art: Art, sound: Sound, private start: Start, seed: number) {
    this.restore();
    const root = createOverlayRoot();
    root.style.setProperty('--grain', `url(${grain.toDataURL()})`);
    root.append((el('book') as HTMLTemplateElement).content.cloneNode(true));
    const show = (scene: 'MENU' | 'MAP') => {
      game.open(scene);
      this.sync();
    };
    el('castles').onclick = el('choose').onclick = () => show('MAP');
    el('home').onclick = () => show('MENU');
    el('restart').onclick = el('replay').onclick = () => this.retry();
    el('play-now').onclick = () => start(this.records[game.difficulty].findIndex(n => !n) + 1 || 1);
    el('infinite').onclick = () => start(1, seed);
    el('skip-turn').onclick = () => game.next();
    el('continue').onclick = () => {
      if (game.scene === 'EXTRA') game.grantExtra();
      else if (game.scene === 'GAME_OVER') this.retry();
      else if (game.mode === 'infinite') start(1, (game.seed + 0x9e3779b9) >>> 0, game.infiniteStreak);
      else if (game.level === levelCount) show('MAP');
      else start(game.level + 1);
    };
    el('volume').onclick = () => {
      sound.muted = !sound.muted;
      sound.volume();
      el('volume').setAttribute('aria-label', sound.muted ? 'Activar sonido' : 'Silenciar');
      el('volume').querySelector('use')!.setAttribute('href', sound.muted ? '#mute' : '#sound');
    };
    for (const group of document.querySelectorAll('.difficulty')) {
      for (const value of difficulties) {
        const button = document.createElement('button');
        button.dataset.difficulty = value;
        button.innerHTML = `<b>${names[value]}</b><small>${ages[value]}</small>`;
        button.onclick = () => this.setDifficulty(value);
        group.append(button);
      }
    }
    for (const hero of heroes) {
      const button = document.createElement('button');
      button.dataset.hero = hero;
      button.title = powers[hero];
      button.setAttribute('aria-label', powers[hero]);
      button.innerHTML = `<img alt="" src="${art(sprite[hero]).src}">`;
      button.onclick = () => {
        game.selectHero(hero);
        this.tipUntil = game.clock + 2.4;
        button.blur();
      };
      el('roster').append(button);
    }
    el('turns').innerHTML = `<img alt="Tiros disponibles" src="${art('spr_paper_egg').src}"><span></span>`;
    worlds.forEach(({ title, bg }, i) => {
      const section = document.createElement('section');
      section.className = 'paper ticket';
      section.innerHTML = `<div class="picture" style="background-image:url(${art(bg).src})">
        <img alt="" src="${art(sprite[heroes[i]]).src}"></div>
        <h3>${title}</h3><div class="levels"></div>`;
      for (let k = 1; k <= perWorld; k++) {
        const id = i * perWorld + k;
        const button = document.createElement('button');
        button.className = 'level';
        button.innerHTML = `<b>${k}</b>${k === perWorld ? '<svg><use href="#crown"/></svg>' : ''}<div class="medals" id="stars-${id}"></div>`;
        button.setAttribute('aria-label', `${title}, castillo ${k}${k === perWorld ? ' jefe' : ''}`);
        button.onclick = () => start(id);
        section.lastElementChild!.append(button);
      }
      el('worlds').append(section);
    });
  }

  private retry() {
    this.start(this.game.level, this.game.mode === 'infinite' ? this.game.seed : undefined);
  }

  private restore() {
    try {
      const saved = JSON.parse(localStorage.getItem(saveKey) ?? '{}');
      if (difficulties.includes(saved.difficulty)) this.game.difficulty = saved.difficulty;
      if (Number.isSafeInteger(saved.infiniteBest) && saved.infiniteBest > 0) this.game.infiniteBest = saved.infiniteBest;
      for (const d of difficulties) {
        const values = saved.byDifficulty?.[d] ?? (d === 'peque' ? saved.stars : undefined);
        if (!Array.isArray(values)) continue;
        // The nine original layouts now sit at these positions in the book.
        const old = [1, 2, 3, 9, 10, 11, 17, 18, 24];
        values.slice(0, levelCount).forEach((value, i) => {
          if ([1, 2, 3].includes(value)) this.records[d][values.length === 9 ? old[i] - 1 : i] = value;
        });
      }
      this.game.gilded = total(this.bestStars()) >= 6;
    } catch { /* The book also works in storage-restricted browsers. */ }
  }

  private bestStars() {
    return this.records.peque.map((_, i) => Math.max(...difficulties.map(d => this.records[d][i])));
  }

  private save() {
    const stars = this.bestStars();
    const { difficulty, infiniteBest } = this.game;
    this.game.gilded = total(stars) >= 6;
    try {
      localStorage.setItem(saveKey, JSON.stringify({ stars, byDifficulty: this.records, difficulty, infiniteBest }));
    } catch { /* keep in-memory progress */ }
  }

  setDifficulty(value: string) {
    const difficulty = difficulties.find(d => d === value);
    if (!difficulty || this.game.difficulty === difficulty) return;
    this.game.difficulty = difficulty;
    this.save();
    if (this.game.scene !== 'MENU' && this.game.scene !== 'MAP') this.retry();
    this.sync();
  }

  private result(won: boolean) {
    const { level, score, stars, difficulty, scene, mode, infiniteStreak, infiniteBest, gilded } = this.game;
    const records = this.records[difficulty];
    const lost = scene === 'GAME_OVER', infinite = mode === 'infinite';
    if (won) {
      if (!infinite) records[level - 1] = Math.max(records[level - 1], stars);
      this.save();
    }
    el('prize').querySelector('h2')!.textContent = won ? '¡Lo lograste!' : lost ? '¡Otra vez!' : '+3 Dinos Extra';
    el('awards').innerHTML = won ? badges(stars) : (lost ? [this.game.activeHero] : this.game.queue.slice(0, 3))
      .map(hero => `<img alt="" src="${this.art(sprite[hero]).src}">`).join('');
    el('prize').querySelector('p')!.textContent = !won ? lost ? 'Se acabaron los tiros' : '¡Llegan refuerzos!' :
      infinite ? `Racha ${infiniteStreak} · Récord ${infiniteBest}` :
      !gilded && this.game.gilded ? '¡Estela de oro desbloqueada!' : `${score} puntos`;
    label('continue', lost ? 'Reintentar' : !won ? 'Seguir' : !infinite && level === levelCount ? 'Castillos' : 'Siguiente');
    el('replay').hidden = !won || infinite;
  }

  sync() {
    const g = this.game;
    const key = [g.scene, g.level, g.difficulty, g.mode, g.seed, g.infiniteStreak].join('.');
    const menu = g.scene === 'MENU', atlas = g.scene === 'MAP', play = g.scene === 'PLAYING';
    if (key !== this.previous) {
      this.previous = key;
      this.tipUntil = 0;
      el('arcade').hidden = el('cover').hidden = !menu;
      el('atlas').hidden = el('home').hidden = !atlas;
      el('choose').hidden = atlas || menu;
      el('total').hidden = !atlas && !menu;
      el('restart').hidden = el('hud').hidden = el('count').hidden = el('turns').hidden = el('chapter').hidden = !play;
      const title = g.mode === 'infinite' ? `∞ Racha ${g.infiniteStreak} · Récord ${g.infiniteBest}` :
        `${worlds[g.world].title} · ${g.boss ? 'Jefe' : (g.level - 1) % perWorld + 1}`;
      el('chapter').textContent = `${title} · ${names[g.difficulty]}`;
      el('result').hidden = play || atlas || menu;
      if (!el('result').hidden) this.result(g.scene === 'LEVEL_CLEAR');
      const records = this.records[g.difficulty];
      label('total', total(records) + '/' + levelCount * 3);
      if (atlas) records.forEach((value, i) => { el(`stars-${i + 1}`).innerHTML = badges(value); });
      for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-difficulty]'))
        btn.setAttribute('aria-pressed', String(btn.dataset.difficulty === g.difficulty));
    }
    if (!play) return;
    label('count', String(g.targetsRemaining));
    label('turns', String(g.birdsLeft));
    el('skip-turn').hidden = !g.canSkip;
    el('roster').hidden = !g.ready;
    if (this.selected !== g.activeHero) {
      this.selected = g.activeHero;
      for (const btn of el('roster').querySelectorAll('button'))
        btn.setAttribute('aria-pressed', String(btn.dataset.hero === g.activeHero));
    }
    const hint = this.prompt();
    el('prompt').hidden = !hint;
    if (this.hint !== hint) {
      this.hint = hint;
      el('prompt').innerHTML = `${hint === 'Estira y suelta' ? '<svg><use href="#back"/></svg>' : ''}<span>${hint}</span>`;
    }
  }

  private prompt() {
    const g = this.game;
    if (g.pan || g.hop || !g.targetsRemaining) return '';
    if (g.flying) {
      if (g.abilityUsed || g.canSkip) return '';
      return {
        rex: 'Toca para hacer ¡BUM!', raptor: 'Toca para lanzar el trío', estego: 'Toca para aplastar',
        huevo: 'Toca para picar y explotar', trini: 'Toca para embestir',
      }[g.activeHero];
    }
    if (g.pull && Math.hypot(g.pull.x, g.pull.y) >= 18) return 'Suelta para lanzar';
    return g.clock < this.tipUntil ? tips[g.activeHero] : 'Estira y suelta';
  }
}
