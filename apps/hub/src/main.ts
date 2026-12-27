import rawGames from './games.json';
import { completedLevels, type HubGame } from './progress';
import './styles.css';

const games: HubGame[] = rawGames;
const grid = document.querySelector<HTMLElement>('.games')!;
const totalDoneEl = document.querySelector<HTMLElement>('#total-done')!;
const totalLevels = games.reduce((sum, g) => sum + g.levels, 0);

const updateCards = games.map((game, index) => {
  const card = document.createElement('a');
  card.className = `game-card theme-${game.theme}`;
  card.href = `./games/${game.slug}/index.html`;
  card.dataset.testid = `hub-card-${game.slug}`;
  card.style.setProperty('--delay', `${index * 0.06}s`);
  card.innerHTML = `
    <span class="card-rivet tl" aria-hidden="true"></span>
    <span class="card-rivet tr" aria-hidden="true"></span>
    <div class="diorama" aria-hidden="true">
      <img class="scene-shot" src="./art/${game.art}" width="880" height="495" alt="" draggable="false" />
      <span class="badge">${game.badge}</span>
      <img class="dino-cutout" src="./art/${game.dino}" width="320" height="320" alt="" draggable="false" />
    </div>
    <div class="panel">
      <div class="details">
        <h2>${game.title}</h2>
        <p class="subtitle">${game.subtitle}</p>
        <div class="progress" aria-hidden="true">
          <svg class="star" viewBox="0 0 32 32">
            <path d="M16 2.5 20.2 11 29.6 12.2 22.8 18.8 24.4 28.2 16 23.7 7.6 28.2 9.2 18.8 2.4 12.2 11.8 11Z" fill="#ffd447" stroke="#a65f09" stroke-width="2.5" stroke-linejoin="round"/>
            <path d="M15 8 15 15 8.5 14 13.2 13Z" fill="#fff8d6"/>
          </svg>
          <div class="track"><div class="fill"></div></div>
          <span class="score"></span>
        </div>
      </div>
      <span class="play" aria-hidden="true">
        <svg viewBox="0 0 48 48"><path d="M12 10Q12 2 20 6L41 19Q48 24 41 29L20 42Q12 46 12 38Z" fill="#fffaf0"/></svg>
      </span>
    </div>`;
  grid.append(card);

  const fill = card.querySelector<HTMLElement>('.fill')!;
  const score = card.querySelector<HTMLElement>('.score')!;

  return () => {
    const done = completedLevels(game);
    const pct = game.levels > 0 ? Math.min(100, Math.round((100 * done) / game.levels)) : 0;
    fill.style.width = `${pct}%`;
    score.textContent = `${done}/${game.levels}`;
    card.setAttribute(
      'aria-label',
      `Jugar a ${game.title}. ${game.subtitle}. ${done} de ${game.levels} ${game.unit} completados.`,
    );
    return done;
  };
});

function refreshProgress() {
  const sum = updateCards.reduce((acc, update) => acc + update(), 0);
  totalDoneEl.textContent = `${sum}/${totalLevels}`;
}

refreshProgress();
window.addEventListener('pageshow', event => {
  if (event.persisted) refreshProgress();
});
window.addEventListener('storage', refreshProgress);

// Warm theatre fairy-lights floating softly behind the papercraft book.
const fireflies = document.querySelector<HTMLElement>('.fireflies')!;
for (const [x, y, size, delay] of [
  [6, 18, 12, 0], [14, 72, 18, -2], [22, 34, 9, -4], [38, 12, 14, -1],
  [54, 86, 16, -5], [68, 16, 11, -3], [79, 64, 20, -6], [89, 26, 13, -2],
  [93, 78, 15, -4], [46, 22, 10, -7],
]) {
  const dot = document.createElement('span');
  dot.style.cssText = `left:${x}%;top:${y}%;width:${size}px;animation-delay:${delay}s`;
  fireflies.append(dot);
}

const hub = document.querySelector<HTMLElement>('.hub')!;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function resetParallax() {
  hub.style.removeProperty('--x');
  hub.style.removeProperty('--y');
}

function updateParallax(event: PointerEvent) {
  if (reducedMotion.matches) return;
  hub.style.setProperty('--x', String((2 * event.clientX) / innerWidth - 1));
  hub.style.setProperty('--y', String((2 * event.clientY) / innerHeight - 1));
}

window.addEventListener('pointerdown', updateParallax, { passive: true });
window.addEventListener('pointermove', updateParallax, { passive: true });
window.addEventListener('pointercancel', resetParallax);
document.addEventListener('pointerleave', resetParallax);
window.addEventListener('pointerup', event => {
  if (event.pointerType === 'touch') resetParallax();
});
reducedMotion.addEventListener('change', resetParallax);
