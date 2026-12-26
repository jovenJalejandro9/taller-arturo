import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const repoRoot = resolve(import.meta.dirname, '..');
const outDir = join(repoRoot, 'dist-pages');

rmSync(outDir, { recursive: true, force: true });
mkdirSync(join(outDir, 'games'), { recursive: true });

console.log('📦 Compilando Arcade de Arturo (apps/hub)...');
execFileSync('npm', ['-w', 'apps/hub', 'run', 'build'], { cwd: repoRoot, stdio: 'inherit' });
cpSync(join(repoRoot, 'apps/hub/dist'), outDir, { recursive: true });

const gamesDir = join(repoRoot, 'games');
if (existsSync(gamesDir)) {
  for (const slug of readdirSync(gamesDir)) {
    const gamePath = join(gamesDir, slug);
    if (!statSync(gamePath).isDirectory()) continue;
    if (!existsSync(join(gamePath, 'package.json'))) continue;
    console.log(`🎮 Compilando juego: ${slug}...`);
    execFileSync('npm', ['-w', `games/${slug}`, 'run', 'build'], { cwd: repoRoot, stdio: 'inherit' });
    cpSync(join(gamePath, 'dist'), join(outDir, 'games', slug), { recursive: true });
  }
}

console.log(`✅ Paquete listo para GitHub Pages o servidor local en: ${outDir}`);
