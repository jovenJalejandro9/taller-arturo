import games from './games.json';
import './styles.css';

interface GameEntry {
  slug: string;
  title: string;
  engine: '2d' | '3d';
  description: string;
  status: string;
  accent?: string;
}

const list = games as GameEntry[];
const app = document.querySelector<HTMLDivElement>('#app');

if (app) {
  app.innerHTML = `
    <main class="hub">
      <header class="hub-header">
        <span class="hub-badge">TALLER DE JUEGOS</span>
        <h1>Arcade de Arturo</h1>
        <p>Elige un juego para empezar a jugar en Mac, tablet o móvil.</p>
      </header>
      <section class="hub-grid" id="games-grid"></section>
    </main>
  `;

  const grid = document.querySelector<HTMLElement>('#games-grid')!;
  if (list.length === 0) {
    grid.innerHTML = `
      <div class="hub-empty">
        <h2>¡El taller está listo!</h2>
        <p>Todavía no hay juegos publicados. Diseña el primero con <code>game-design-spec</code>.</p>
      </div>
    `;
  } else {
    for (const game of list) {
      const card = document.createElement('a');
      card.className = 'game-card';
      card.href = `./games/${game.slug}/index.html`;
      card.style.setProperty('--accent', game.accent ?? (game.engine === '3d' ? '#a855f7' : '#38bdf8'));
      card.innerHTML = `
        <div class="game-card-top">
          <span class="chip">${game.engine.toUpperCase()}</span>
          <span class="status">${game.status}</span>
        </div>
        <h2>${game.title}</h2>
        <p>${game.description}</p>
        <span class="play-cta">Jugar →</span>
      `;
      grid.appendChild(card);
    }
  }
}
