import { createOverlayRoot } from '@arturo/ui-kit';
import { sprite, logo, icon } from './art';
import { worlds, levels, chapters, missions } from './content';
import { difficulties, duelRounds, powers, rules, type Game } from './game';
import { trails, type Progress } from './progress';
import { grain, type Gallery } from './scenery';

export const root = createOverlayRoot();
export const el = (id: string) => document.getElementById(id)!;
const canvas = (id: string) => document.getElementById(id) as HTMLCanvasElement;
const powerNames = ['Huevo gigante', 'Lluvia triple', 'Imán arcoíris'];
const badges = ['giant', 'dino', 'star'];
const player = (g: Game, n: number) => n === 2 && g.mode === 'cpu' ? 'Dino CPU' : 'Jugador ' + n;
const route = [
  [11, 71],
  [36, 82],
  [61, 64],
  [87, 78],
  [89, 27],
  [63, 14],
  [38, 31],
  [12, 17],
];
const line = route.map((p) => p.join(',')).join(' ');
const stars = (n: number) => icon('star').repeat(n) + icon('empty').repeat(3 - n);
const disc = (id: string, label: string, symbol: string) =>
  `<button id="${id}" class="disc" aria-label="${label}">${icon(symbol)}</button>`;

root.style.visibility = 'hidden';
root.innerHTML = `${sprite}
  <section id="menu" data-testid="game-menu-overlay">
    <h1 aria-label="Dino Rebotes Mágicos">${logo}</h1>
    <div id="adventure">
      <div id="hero">
        <canvas id="host"></canvas>
        <canvas id="friend" hidden></canvas>
        <button id="start" data-testid="game-menu-action" class="action"></button>
      </div>
      <div id="island">
        <h2 id="world-name"></h2>
        <div id="route">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <g stroke-linecap="round" stroke-linejoin="round" fill="none">
              <polyline vector-effect="non-scaling-stroke" points="${line}" stroke="#905725" stroke-width="6" stroke-dasharray="9 12"/>
              <polyline vector-effect="non-scaling-stroke" points="${line}" stroke="#f4bc4e" stroke-dasharray="9 12" stroke-width="3"/>
            </g>
          </svg>
          <div id="nodes"></div>
        </div>
      </div>
    </div>
    <div id="options">
      <div role="group" aria-label="Dificultad" id="difficulty">
        ${difficulties.map((d, i) => `<button data-difficulty="${d}">
          ${icon(badges[i])}<span>${rules[d].name}<small>${rules[d].age}</small></span>${icon('check')}
        </button>`).join('')}
      </div>
      <div role="group" aria-label="Duelo" id="duels">
        <button data-duel="2p">${icon('pair')}<span>Duelo<small>2 jugadores</small></span></button>
        <button data-duel="cpu">${icon('rival')}<span>Duelo<small>vs Dino CPU</small></span></button>
      </div>
    </div>
    <section id="album" hidden>
      <h2></h2>
      <div id="stickers"></div>
      <p id="worn"></p>
    </section>
    <nav id="worlds" aria-label="Mundos"></nav>
    <a class="disc" id="arcade" aria-label="Volver al Arcade" href="../../index.html">${icon('back')}</a>
    ${disc('book', 'Álbum de pegatinas', 'book')}
  </section>
  <div id="field"><div id="hand" hidden>${icon('hand')}</div></div>
  <section id="hud" data-testid="game-hud" hidden>
    <div id="status">
      <canvas id="companion" aria-label="Pip"></canvas>
      <div id="rank"></div>
      <div id="match" hidden>
        <div id="turn" role="status"></div>
        <div id="scores"></div>
        <div id="round"></div>
      </div>
      <div id="identity"><b id="level-title"></b></div>
      <div id="phase-meter"></div>
      <div id="goal"></div>
      <div id="points"></div>
    </div>
    <div id="controls">
      <div id="supply"></div>
      ${powers.map((p, i) => `<button data-power="${p}" class="disc" aria-label="${powerNames[i]}">${icon(p)}${icon('check')}</button>`).join('')}
      <button id="fire" aria-label="Lanzar" class="action">${icon('rocket')}<span>¡Lanza!</span></button>
    </div>
    ${disc('pause', 'Pausa', 'pause')}
    <div id="callout" hidden></div>
  </section>
  <section id="result" class="curtain" hidden>
    <div class="panel">
      <div id="result-icon"></div>
      <h2></h2>
      <p></p>
      <button class="action" id="retry"></button>
    </div>
  </section>
  <section id="break" class="curtain" hidden>
    <div class="panel">
      <h2>¡Un descansito!</h2>
      <button id="resume" class="action">${icon('play')} Seguir</button>
      <button id="reset">Solo adultos · Mantén 4 s<br>para borrar la aventura</button>
      <div id="confirm" hidden>
        <button id="erase">Borrar todo</button><button id="cancel">Cancelar</button>
      </div>
    </div>
  </section>
  <section id="victory" class="curtain" hidden>
    <div class="rays"></div>
    <div id="prize">
      <div class="stars"></div>
      <h2></h2>
      <button id="open" aria-label="Abrir cofre">${icon('chest')}</button>
      <div id="reward">
        <canvas id="sticker"></canvas><b id="sticker-name"></b>
      </div>
      <div id="actions">
        ${disc('wear', 'Elegir este dino', 'dino')}
        <button class="action" id="next"></button>
      </div>
    </div>
  </section>
  ${disc('home', 'Volver al mapa', 'home')}
  ${disc('sound', 'Silenciar', 'sound')}
  <div id="nudge" hidden>${icon('hand')}</div>`;

export function theme(world: number) {
  const { accent, light, ink } = worlds[world];
  root.style.setProperty('--accent', accent);
  root.style.setProperty('--light', light);
  root.style.setProperty('--ink', ink);
}

export class View {
  private lastHud = '';
  private lastScene = '';
  private lastPhase = '';
  private lastMute?: boolean;
  private game: Game;
  private data: Progress;
  private art: Gallery;
  constructor(game: Game, data: Progress, art: Gallery) {
    const fibres = grain.toDataURL();
    root.style.setProperty('--grain', 'url(' + fibres + ')');
    el('grain').setAttribute('href', fibres);
    this.game = game;
    this.data = data;
    this.art = art;
    el('worlds').innerHTML = worlds
      .map(
        (w, i) =>
          `<button data-world="${i + 1}" aria-label="${w.title}"><canvas width="288" height="162"></canvas>
        <b>${i + 1}</b>${icon('lock')}</button>`,
      )
      .join('');
    root
      .querySelectorAll<HTMLCanvasElement>('#worlds canvas')
      .forEach((item, i) => art.landscape(item.getContext('2d')!, i));
  }

  options() {
    root.querySelectorAll<HTMLButtonElement>('[data-difficulty]').forEach(b =>
      b.setAttribute('aria-pressed', String(b.dataset.difficulty === this.data.difficulty)));
  }

  map(world: number, album: boolean) {
    theme(world);
    const data = this.data;
    const visible = levels.slice(world * 8, world * 8 + 8);
    const locked = data.unlocked <= world * 8;
    this.lastHud = this.lastPhase = '';
    root.classList.toggle('album', album);
    el('album').hidden = !album;
    el('options').hidden = album;
    this.options();
    el('adventure').hidden = el('arcade').hidden = el('book').hidden = album;
    el('home').hidden = !album;
    el('worlds')
      .querySelectorAll('button')
      .forEach((b, i) => {
        b.setAttribute('aria-pressed', String(i === world));
        b.querySelector('svg')!.style.display = data.unlocked <= i * 8 ? '' : 'none';
      });
    if (album) {
      el('album').querySelector('h2')!.textContent = 'Mis dinos · ' + data.count + '/40';
      el('stickers').innerHTML = visible
        .map((l) => {
          const r = data.records[l.id];
          return `<button data-skin="${l.id}" aria-pressed="${l.id === data.skin}" ${r ? '' : 'disabled'}
          aria-label="${r ? 'Elegir ' + l.name : 'Pegatina ' + l.id + ' por descubrir'}">
          <canvas></canvas><span>${r ? l.name : '?'}</span>${r ? icon('check') : icon('lock')}
          ${r?.gift ? icon('chest') : ''}</button>`;
        })
        .join('');
      el('stickers')
        .querySelectorAll('canvas')
        .forEach((c, i) => this.art.portrait(c, visible[i].id));
      el('worn').textContent = data.skin
        ? '★ ' + levels[data.skin - 1].name + ' · Estela ' + trails[data.gift]
        : 'Elige a tu compañero';
    } else {
      const host = canvas('host');
      host.width = host.height = 512;
      const ctx = host.getContext('2d')!;
      if (world > 1) ctx.setTransform(-1, 0, 0, 1, 512, 0);
      ctx.drawImage(this.art.host(world), 0, 0);
      el('friend').hidden = !data.skin;
      if (data.skin) this.art.portrait(canvas('friend'), data.skin);
      el('world-name').textContent = worlds[world].title;
      el('start').innerHTML = locked ? icon('back') + ' Mi mundo' : icon('play') + ' ¡Jugar!';
      el('book').innerHTML = icon('book') + `<b>${data.count}</b>`;
      el('nodes').innerHTML = visible
        .map((l, i) => {
          const [x, y] = route[i];
          const record = data.records[l.id],
            next = l.id === data.unlocked && !record;
          const blocked = l.id > data.unlocked;
          return `<button data-level="${l.id}" aria-label="Nivel ${l.id} · ${l.title}" ${blocked ? 'disabled' : ''}
            class="${next ? 'current' : ''} ${l.boss ? 'boss' : ''}" style="left:${x}%;top:${y}%">
            ${l.boss ? '<canvas id="boss"></canvas>' : '<strong>' + (i + 1) + '</strong>'}
            ${l.chest && !l.boss && !record ? icon('chest') : ''}
            ${blocked ? icon('lock') : ''}
            ${record ? '<div class="stars">' + stars(record.stars) + '</div>' : ''}
          </button>`;
        })
        .join('');
      this.art.portrait(canvas('boss'), world * 8 + 8);
    }
  }

  prize(open: boolean) {
    const g = this.game;
    const record = this.data.records[g.level];
    const chest = g.info.chest && !open;
    el('victory').classList.toggle('finale', g.info.boss);
    el('prize').querySelector('.stars')!.innerHTML = stars(record.stars);
    el('prize').querySelector('h2')!.textContent = chest
      ? '¡Sorpresa!'
      : g.level === 40
        ? '¡Lo lograste, Arturo!'
        : g.info.boss
          ? '¡Un nuevo amigo!'
          : '¡Genial, Arturo!';
    el('open').hidden = !chest;
    el('reward').hidden = el('actions').hidden = chest;
    if (chest) return;
    this.art.portrait(canvas('sticker'), g.level, 432);
    el('sticker-name').textContent = g.info.name + (record.gift ? ' · ' + trails[record.gift] : '');
    el('wear').setAttribute('aria-pressed', String(this.data.skin === g.level));
    el('wear').innerHTML = icon(this.data.skin === g.level ? 'check' : 'dino');
    el('next').innerHTML =
      g.level === 40 ? icon('book') + ' Álbum' : icon('play') + (g.info.boss ? ' ¡Vamos!' : ' Seguir');
  }

  private result() {
    const g = this.game;
    const duel = g.mode !== 'campaign';
    const [a, b] = g.duelScores;
    const title = a === b ? '¡Empate!' : '¡Gana ' + player(g, a > b ? 1 : 2) + '!';
    el('result-icon').innerHTML = icon(duel ? 'star' : 'giant');
    el('result').querySelector('h2')!.textContent = duel ? title : '¡Sin huevos!';
    el('result').querySelector('p')!.textContent = duel
      ? 'Jugador 1 · ' + a + '   /   ' + player(g, 2) + ' · ' + b
      : rules[g.difficulty].name + ' · Nivel ' + g.level + ' · ' + g.score + ' puntos';
    el('retry').innerHTML = icon('play') + (duel ? 'Revancha' : 'Reintentar');
  }

  private scoreboard() {
    const g = this.game;
    const n = g.duelTurn;
    const name = player(g, n);
    el('match').dataset.turn = String(n);
    el('turn').textContent = g.cpuAiming ? 'Dino CPU apunta…' : 'Turno de ' + name;
    el('scores').innerHTML = g.duelScores.map((score, i) => {
      const active = i + 1 === n;
      const gain = active ? g.turnScore : g.lastTurnScore;
      return `<div class="${active ? 'active' : ''}">${player(g, i + 1)}<b>${score}</b>${gain ? '<small>+' + gain + '</small>' : ''}</div>`;
    }).join('');
    el('round').textContent = 'Ronda ' + (1 + Math.floor((g.shots - Number(!g.ready)) / 2)) + ' de ' + duelRounds;
  }

  sync(muted: boolean, hint: boolean) {
    const g = this.game;
    const playing = g.scene === 'PLAYING',
      menu = g.scene === 'MENU',
      paused = g.scene === 'PAUSED';
    const won = g.scene === 'LEVEL_CLEAR' && g.victoryTime >= 0.5;
    const key = g.scene + won;
    if (this.lastScene !== key) {
      this.lastScene = key;
      el('menu').hidden = !menu;
      el('hud').hidden = !playing;
      el('break').hidden = !paused;
      el('victory').hidden = !won;
      el('result').hidden = g.scene !== 'DUEL_OVER' && g.scene !== 'GAME_OVER';
      if (!el('result').hidden) this.result();
      el('home').hidden = menu && !root.classList.contains('album');
      el('sound').hidden = playing;
    }
    if (this.lastMute !== muted) {
      this.lastMute = muted;
      el('sound').innerHTML = icon(muted ? 'silent' : 'sound');
      el('sound').setAttribute('aria-label', muted ? 'Activar sonido' : 'Silenciar');
    }
    const show = hint && g.ready;
    if (el('hand').hidden === show) el('hand').hidden = !show;
    if (show) {
      const p = g.suggestion();
      el('hand').classList.toggle('from-left', p.x > 640);
      el('hand').style.left = p.x / 8 + '%';
      el('hand').style.top = (p.y + g.scrollOffset) / 8.26 + '%';
    }
    const target = menu
      ? root.classList.contains('album')
        ? 'home'
        : 'start'
      : paused
        ? 'resume'
        : won
          ? el('open').hidden
            ? 'next'
            : 'open'
          : '';
    const nudge = hint && Boolean(target);
    if (el('nudge').hidden === nudge) el('nudge').hidden = !nudge;
    if (hint && target) {
      const rect = el(target).getBoundingClientRect();
      el('nudge').style.left = rect.x + rect.width / 2 + 'px';
      el('nudge').style.top = rect.y + rect.height / 2 + 'px';
    }
    if (!playing) return;
    const duel = g.mode !== 'campaign';
    const phaseKey = [g.level, g.phase, g.mode, g.difficulty].join('-');
    if (this.lastPhase !== phaseKey) {
      this.lastPhase = phaseKey;
      el('hud').classList.toggle('duel', duel);
      el('match').hidden = !duel;
      el('points').hidden = duel;
      const best = this.data.best[g.difficulty][g.level];
      el('rank').innerHTML = icon(badges[difficulties.indexOf(g.difficulty)]) + rules[g.difficulty].name
        + (!duel && best ? '<small>Récord · ' + best + '</small>' : '');
      el('level-title').textContent = g.level + ' · ' + g.info.title;
      el('phase-meter').innerHTML = chapters(g.level)
        .map((_, i) => `<i class="${i <= g.phase ? 'on' : ''}"></i>`)
        .join('');
    }
    const hud = [phaseKey, g.power, g.score, g.ballsLeft, g.ready, g.assisted, g.remaining, g.feverActive, g.duelTurn].join('-');
    if (this.lastHud === hud) return;
    this.lastHud = hud;
    if (duel) this.scoreboard();
    const symbol = {
      figure: 'gold',
      rescue: 'dino',
      wheels: 'gold',
      sky: 'star',
      flight: 'star',
      lights: 'light',
      duet: 'note',
      tickle: 'feather',
    }[g.board.mission];
    el('goal').innerHTML =
      icon(g.feverActive ? 'star' : symbol) +
      (g.feverActive ? '<b>×3</b><span>¡Fiesta!</span>' : `<b>${g.remaining}</b><span>${missions[g.board.mission]}</span>`);
    el('points').innerHTML = icon('star') + g.score;
    const spent = g.duelTurn === 1 ? Math.ceil(g.shots / 2) : Math.floor(g.shots / 2);
    el('supply').innerHTML = icon('giant') + (duel ? duelRounds - spent : g.ballsLeft);
    el('field').classList.toggle('aim', g.canFire);
    el('fire').toggleAttribute('disabled', !g.canFire);
    el('fire').querySelector('span')!.textContent = duel && g.mode === 'cpu' && g.duelTurn === 2 ? 'Dino CPU' : '¡Lanza!';
    el('fire').classList.toggle('boost', g.assisted);
    root.querySelectorAll<HTMLButtonElement>('[data-power]').forEach((b) => {
      b.disabled = !g.canFire;
      b.setAttribute('aria-pressed', String(b.dataset.power === g.power));
    });
  }
}
