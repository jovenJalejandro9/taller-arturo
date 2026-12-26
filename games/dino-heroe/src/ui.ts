import { createOverlayRoot } from '@arturo/ui-kit';
import { drawings, uri, svg } from './art';
import { landscape, logo, sky } from './scenery';
import { Battle, bossHealth, powers, type Power } from './battle';

const key = 'arturo_dino_heroe_v1';
const names = ['Pradera Soleada', 'Bosque de Helechos', 'Cumbre del Rey Rex'];
const labels = { bolt: 'Rayo Jurásico', eggs: 'Huevos Giratorios', meteor: 'Meteoritos Arcoíris' };
const art = (source: string, cls = '') => `<img draggable="false" alt="" class="${cls}" src="${uri(source)}">`;
const speaker = (muted: boolean) => art(svg(48,48,`
  <path d="M5 17H13L25 7V41L13 31H5Z" fill="white" stroke="white" stroke-width="3"/>
  <path d="${muted?'M32 17L44 31M44 17L32 31':'M32 17Q39 24 32 31M38 10Q51 24 38 38'}"
    stroke="white" stroke-width="4" fill="none"/>`));
const home = art(svg(48,48,`<path d="M4 23L24 5L44 23H39V41H29V28H19V41H9V23Z" fill="white" stroke="white" stroke-width="3"/>`));
const play = art(svg(48,48,`<path d="M12 7L40 24L12 41Z" stroke="white" stroke-width="7" fill="white"/>`));
const arrow = art(svg(48,48,`<path d="M41 24H8L23 9M8 24L23 39" stroke="white" stroke-width="8" fill="none"/>`));

type Save = { muted: boolean; completed: number[]; stars: number; records: number[] };
function readSave(): Save {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (Array.isArray(data?.completed) && Array.isArray(data?.records) && Number.isFinite(data.stars)) return data;
  } catch { /* Storage can be disabled. */ }
  return { muted: false, completed: [], stars: 0, records: [0,0,0] };
}

interface Actions {
  start: (level: number) => void;
  choose: (power: Power) => void;
  menu: () => void;
  sound: (muted: boolean) => void;
}

export class UI {
  root = createOverlayRoot();
  save = readSave();
  private previous = '';
  private hearts = -1;
  private get = (selector: string) => this.root.querySelector<HTMLElement>(selector)!;

  constructor(actions: Actions) {
    this.root.innerHTML = `
      <section id="menu" data-testid="game-menu-overlay">
        <a class="toy arcade" href="../../index.html">${arrow} Arcade</a>
        <div class="cover">
          <h1 aria-label="Súper Dino vs. Oleadas">${art(logo)}</h1>
          <div class="hero">${art(drawings.rex)}
            ${[1,2,3].map(i=>art(drawings.star,'spark s'+i)).join('')}
          </div>
        </div>
        <div class="choices" aria-label="Elige una fase">
          ${names.map((name,i)=>`<button class="stage c${i}" data-testid="${i?'stage-'+(i+1):'game-menu-action'}">
            <span class="picture">${art(landscape(i+1))}${i===2?art(drawings.spino,'mini'):''}</span>
            <b>${i+1}</b><span class="caption">${name}${play}</span>
            ${art(drawings.star,'medal')}
          </button>`).join('')}
        </div>
      </section>
      <div id="hud" data-testid="game-hud" hidden>
        <div id="life"></div>
        <div id="xp" class="meter">${art(drawings.star)}<i></i><strong></strong></div>
        <div id="progress" class="meter"><i></i><strong></strong></div>
      </div>
      <div id="energy" hidden>¡Súper Energía!</div>
      <section class="veil" id="upgrade" hidden>
        <h2>¡Elige un poder!</h2>
        <div class="choices">
          ${powers.map((p,i)=>`<button class="power c${i}" data-testid="upgrade-${p}">
             ${art(drawings[p],'icon')}<span>${labels[p]}</span>
             <div class="rank">${art(drawings.star).repeat(3)}</div>
          </button>`).join('')}
        </div>
      </section>
      <section class="veil" id="win" hidden>
        <div class="rain">${Array.from({length:28},()=>art(drawings.star)).join('')}</div>
        ${art(drawings.rex,'winner')}
        <h2>¡Lo lograste, Arturo!</h2>
        <div class="result">${art(drawings.star)}<span></span></div>
        <button class="toy next"></button>
      </section>
      <button class="toy sound"></button>
      <button class="toy home" aria-label="Volver al menú" hidden>${home}</button>
      <div id="stick" hidden><div></div></div>`;
    this.get('#menu').style.backgroundImage = `url("${uri(sky)}")`;
    this.root.querySelectorAll<HTMLButtonElement>('.stage').forEach((el,i) => el.onclick = () => actions.start(i+1));
    this.root.querySelectorAll<HTMLButtonElement>('.power').forEach((el,i) => el.onclick = () => actions.choose(powers[i]));
    this.root.querySelectorAll<HTMLElement>('.rain img').forEach((el,i)=>{
      el.style.left = (i*37%100)+'%';
      el.style.animationDelay = -(i*.23)+'s';
    });
    this.get('.home').onclick = actions.menu;
    this.get('.next').onclick = () => {
      const next = Number(this.get('.next').dataset.level);
      if (next > 3) actions.menu();
      else actions.start(next);
    };
    this.get('.sound').onclick = () => {
      this.save.muted = !this.save.muted;
      this.store();
      actions.sound(this.save.muted);
      this.updateSound();
    };
    this.updateSound();
  }

  private updateSound() {
    this.get('.sound').innerHTML = speaker(this.save.muted);
    this.get('.sound').setAttribute('aria-label', this.save.muted ? 'Activar sonido' : 'Silenciar');
  }

  private store() {
    try { localStorage.setItem(key,JSON.stringify(this.save)); } catch { /* Keep in-memory progress. */ }
  }

  private victory(game: Battle) {
    const { level,score } = game;
    if (!this.save.completed.includes(level)) this.save.completed.push(level);
    this.save.stars++;
    this.save.records[level-1] = Math.max(this.save.records[level-1] || 0,score);
    this.store();
    this.get('.result span').textContent = `${this.save.stars}  ·  ${score} puntos`;
    this.get('.next').dataset.level = String(level+1);
    this.get('.next').innerHTML = level === 3 ? home + 'Fases' : play + 'Siguiente';
  }

  private transition(game: Battle) {
    const { scene } = game;
    this.previous = scene;
    this.get('#menu').hidden = scene !== 'MENU';
    this.get('.home').hidden = scene === 'MENU';
    this.get('#upgrade').hidden = scene !== 'UPGRADE';
    this.get('#win').hidden = scene !== 'LEVEL_CLEAR';
    this.get('#hud').hidden = scene !== 'PLAYING';
    if (scene === 'LEVEL_CLEAR') this.victory(game);
    if (scene === 'MENU') {
      this.root.querySelectorAll<HTMLElement>('.medal').forEach((el,i) => el.hidden = !this.save.completed.includes(i+1));
    }
    if (scene === 'UPGRADE') {
      this.root.querySelectorAll<HTMLButtonElement>('.power').forEach((el,i)=>{
        const rank = game.powers[powers[i]];
        el.disabled = rank >= 3;
        el.querySelectorAll('.rank img').forEach((star,j) => star.classList.toggle('empty',j>=rank));
      });
    }
  }

  render(game: Battle) {
    if (game.scene !== this.previous) this.transition(game);
    this.get('#energy').hidden = game.scene !== 'PLAYING' || !game.superTime;
    if (game.scene !== 'PLAYING') return;
    if (this.hearts !== game.hearts) {
      this.hearts = game.hearts;
      this.get('#life').innerHTML = art(drawings.heart).repeat(this.hearts) + art(drawings.heart,'empty').repeat(5-this.hearts);
    }
    const {boss,level,xp,xpGoal,xpLevel} = game;
    const rank = this.get('#xp strong');
    if (rank.textContent !== 'Nivel '+xpLevel) rank.textContent = 'Nivel '+xpLevel;
    this.get('#xp i').style.width = (xpLevel === 7 ? 100 : xp/xpGoal*100)+'%';
    this.get('#progress').classList.toggle('boss',!!boss);
    const label = this.get('#progress strong');
    const title = boss ? 'Mega-Spino' : names[level-1];
    if (label.textContent !== title) label.textContent = title;
    this.get('#progress i').style.width = (boss ? boss.hp/bossHealth : game.progress)*100+'%';
  }

  joystick(x: number, y: number, dx: number, dy: number) {
    const el = this.get('#stick');
    el.hidden = false;
    el.style.transform = `translate(${x}px,${y}px)`;
    this.get('#stick div').style.transform = `translate(${dx*39}px,${dy*39}px)`;
  }

  release() { this.get('#stick').hidden = true; }
}
