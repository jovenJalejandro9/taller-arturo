import { createOverlayRoot } from '@arturo/ui-kit';
import { worlds } from './castles';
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

export class View {
  private records = Array<number>(9).fill(0);
  private previous = '';
  private hint = '';

  constructor(private game: Game, private art: Art, sound: Sound, start: (id: number) => void) {
    try {
      const saved = JSON.parse(localStorage.getItem(saveKey) ?? '{}').stars;
      this.records = this.records.map((_, i) => [1, 2, 3].includes(saved?.[i]) ? saved[i] : 0);
    } catch { /* The book also works in storage-restricted browsers. */ }
    const root = createOverlayRoot();
    root.style.setProperty('--grain', `url(${grain.toDataURL()})`);
    root.append((el('book') as HTMLTemplateElement).content.cloneNode(true));
    const show = (scene: 'MENU' | 'MAP') => {
      game.open(scene);
      this.sync();
    };
    el('castles').onclick = el('choose').onclick = () => show('MAP');
    el('home').onclick = () => show('MENU');
    el('restart').onclick = el('replay').onclick = () => start(game.level);
    el('play-now').onclick = () => start(this.records.findIndex(n => !n) + 1 || 1);
    el('skip-turn').onclick = () => game.next();
    el('continue').onclick = () => {
      if (game.scene === 'EXTRA') game.grantExtra();
      else if (game.level === 9) show('MAP');
      else start(game.level + 1);
    };
    el('volume').onclick = () => {
      sound.muted = !sound.muted;
      sound.volume();
      el('volume').setAttribute('aria-label', sound.muted ? 'Activar sonido' : 'Silenciar');
      el('volume').querySelector('use')!.setAttribute('href', sound.muted ? '#mute' : '#sound');
    };
    worlds.forEach(({ title, bg }, i) => {
      const section = document.createElement('section');
      section.className = 'paper ticket';
      section.innerHTML = `<div class="picture" style="background-image:url(${art(bg).src})">
        <img alt="" src="${art((['spr_paper_host0','spr_paper_host2','spr_paper_host4'] as const)[i]).src}"></div>
        <h3>${title}</h3><div class="levels"></div>`;
      for (let k = 1; k <= 3; k++) {
        const id = i * 3 + k;
        const button = document.createElement('button');
        button.className = 'level';
        button.innerHTML = `<b>${k}</b><div class="medals" id="stars-${id}"></div>`;
        button.setAttribute('aria-label', `${title}, castillo ${k}`);
        button.onclick = () => start(id);
        section.lastElementChild!.append(button);
      }
      el('worlds').append(section);
    });
  }

  private result(won: boolean) {
    const { level, score, stars } = this.game;
    if (won) {
      this.records[level - 1] = Math.max(this.records[level - 1], stars);
      try { localStorage.setItem(saveKey, JSON.stringify({ stars: this.records })); } catch { /* in-memory records */ }
    }
    el('prize').querySelector('h2')!.textContent = won ? '¡Lo lograste!' : '+3 Dinos Extra';
    el('awards').innerHTML = won ? badges(stars) : ([0, 2, 4] as const)
      .map(n => `<img alt="" src="${this.art(`spr_paper_host${n}`).src}">`).join('');
    el('prize').querySelector('p')!.textContent = won ? `${score} puntos` : '¡Llegan refuerzos!';
    label('continue', won ? level === 9 ? 'Castillos' : 'Siguiente' : 'Seguir');
    el('replay').hidden = !won;
  }

  sync() {
    const g = this.game;
    const key = g.scene + g.level;
    const menu = g.scene === 'MENU', atlas = g.scene === 'MAP', play = g.scene === 'PLAYING';
    if (key !== this.previous) {
      this.previous = key;
      el('arcade').hidden = el('cover').hidden = !menu;
      el('atlas').hidden = el('home').hidden = !atlas;
      el('choose').hidden = atlas || menu;
      el('total').hidden = !atlas && !menu;
      el('restart').hidden = el('hud').hidden = el('count').hidden = el('chapter').hidden = !play;
      el('chapter').textContent = `${worlds[g.world].title} · ${(g.level - 1) % 3 + 1}`;
      el('result').hidden = play || atlas || menu;
      if (!el('result').hidden) this.result(g.scene === 'LEVEL_CLEAR');
      label('total', this.records.reduce((n, m) => n + m, 0) + '/27');
      if (atlas) this.records.forEach((value, i) => { el(`stars-${i + 1}`).innerHTML = badges(value); });
    }
    if (!play) return;
    label('count', String(g.targetsRemaining));
    el('skip-turn').hidden = !g.canSkip;
    const hint = g.pan || g.hop || !g.targetsRemaining ? '' :
      g.flying ? g.abilityUsed || g.canSkip ? '' : {
        rex: 'Toca para hacer ¡BUM!', raptor: 'Toca para lanzar el trío', estego: 'Toca para caer en picado',
      }[g.activeHero] : g.pull && Math.hypot(g.pull.x, g.pull.y) >= 18 ? 'Suelta para lanzar' : 'Estira y suelta';
    el('prompt').hidden = !hint;
    if (this.hint !== hint) {
      this.hint = hint;
      el('prompt').innerHTML = `${hint === 'Estira y suelta' ? '<svg><use href="#back"/></svg>' : ''}<span>${hint}</span>`;
    }
  }
}
