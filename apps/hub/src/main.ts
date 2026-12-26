import games from './games.json';
import './styles.css';

interface GameEntry {
  slug: string;
  title: string;
  engine: '2d' | '3d';
  emoji?: string;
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
        <div class="hub-banner-wrap">
          <img class="hub-banner" src="./banner-jurasico.jpg" alt="Dinosaurios del Arcade de Arturo" />
        </div>
        <span class="hub-badge">🦖 AVENTURA JURÁSICA</span>
        <h1>Arcade de Arturo</h1>
        <p>Toca el dinosaurio que quieras para empezar a jugar.</p>
      </header>
      <section class="hub-grid" id="games-grid"></section>
    </main>
  `;

  const grid = document.querySelector<HTMLElement>('#games-grid')!;
  for (const game of list) {
    const card = document.createElement('a');
    card.className = 'game-card';
    card.href = `./games/${game.slug}/index.html`;
    card.style.setProperty('--accent', game.accent ?? (game.engine === '3d' ? '#22c55e' : '#38bdf8'));
    card.innerHTML = `
      <div class="game-card-top">
        <span class="game-emoji" aria-hidden="true">${game.emoji ?? '🎮'}</span>
        <span class="chip">${game.engine.toUpperCase()}</span>
      </div>
      <h2>${game.title}</h2>
      <p>${game.description}</p>
      <span class="play-cta">¡Jugar ahora! →</span>
    `;
    grid.appendChild(card);
  }
}
