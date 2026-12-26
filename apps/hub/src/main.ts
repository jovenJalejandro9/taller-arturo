import games from './games.json';
import { completedLevels } from './progress';
import './styles.css';

const grid = document.querySelector<HTMLElement>('.games')!;
const updateCards = games.map(game => {
  const card = document.createElement('a');
  card.className = `game-card ${game.art}`;
  card.href = `./games/${game.slug}/index.html`;
  card.innerHTML = `
    <div class="picture" aria-hidden="true">
      <div class="character">
        <img src="./art/${game.art}.jpg" width="720" height="540" alt="" draggable="false" />
      </div>
    </div>
    <div class="panel">
      <div class="details">
        <h2>${game.title}</h2>
        <p>${game.worlds} mundos · ${game.levels} niveles</p>
        <div class="progress" aria-hidden="true">
          <svg class="star" viewBox="0 0 32 32">
            <path d="M16 3 20 11 30 12 23 19 24 29 16 24 7 29 9 19 2 12 12 11Z" fill="#ffda26" stroke="#f69310" stroke-width="2.8" stroke-linejoin="round"/>
            <path d="M15 8 15 15 8 14 13 13Z" fill="white"/>
          </svg>
          <div class="track"><div class="fill"></div></div>
          <span class="score"></span>
        </div>
      </div>
      <span class="play" aria-hidden="true">
        <svg viewBox="0 0 48 48"><path d="M10 10Q10 1 18 5L41 19Q49 24 41 29L18 43Q10 47 10 38Z" fill="white"/></svg>
      </span>
    </div>`;
  grid.append(card);

  const fill = card.querySelector<HTMLElement>('.fill')!;
  const score = card.querySelector<HTMLElement>('.score')!;
  return () => {
    const done = completedLevels(game);
    fill.style.width = `${100 * done / game.levels}%`;
    score.textContent = `${done}/${game.levels}`;
    card.setAttribute('aria-label', `Jugar a ${game.title}. ${game.worlds} mundos. ${done} de ${game.levels} niveles superados.`);
  };
});

function refreshProgress() {
  updateCards.forEach(update => update());
}

refreshProgress();
window.addEventListener('pageshow', event => {
  if (event.persisted) refreshProgress();
});
window.addEventListener('storage', refreshProgress);

const hub = document.querySelector<HTMLElement>('.hub')!;
const bubbles = hub.querySelector('.bubbles')!;
for (const [x, y, size] of [
  [5, 65, 36], [7, 85, 16], [15, 21, 21], [24, 74, 49], [27, 62, 16],
  [33, 7, 12], [72, 81, 26], [77, 42, 18], [88, 14, 33], [94, 60, 53], [91, 73, 16],
]) {
  const bubble = document.createElement('span');
  bubble.style.cssText = `left:${x}%;top:${y}%;width:${size / 10}em;animation-delay:-${x % 9}s`;
  bubbles.append(bubble);
}

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function resetSky() {
  hub.style.removeProperty('--x');
  hub.style.removeProperty('--y');
}

function moveSky(event: PointerEvent) {
  if (reducedMotion.matches) return;
  hub.style.setProperty('--x', String(2 * event.clientX / innerWidth - 1));
  hub.style.setProperty('--y', String(2 * event.clientY / innerHeight - 1));
}

window.addEventListener('pointerdown', moveSky, { passive: true });
window.addEventListener('pointermove', moveSky, { passive: true });
window.addEventListener('pointercancel', resetSky);
document.addEventListener('pointerleave', resetSky);
window.addEventListener('pointerup', event => {
  if (event.pointerType === 'touch') resetSky();
});
reducedMotion.addEventListener('change', resetSky);
