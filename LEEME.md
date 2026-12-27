# Taller de Juegos de Arturo

Monorepo central para diseñar juegos web (2D y 3D) con **Gemini (Antigravity)** y construirlos por hitos cerrados con **GPT-6.3 Astra (Codex `xhigh`)** bajo el estándar **AAA v4 Papercraft Pop-Up** (`.agents/skills/game-design-spec/references/aaa-craft-standards.md`), con físicas reales, 3 dificultades (`Peque / Aventurero / Maestro`), modos infinitos/duelo, verificación automatizada en Playwright y pipeline de arte y sonido IA.

## Comandos principales

```bash
# Crear un juego nuevo desde plantilla (2d = Phaser 3, 3d = Three.js + Rapier)
npm run new:game -- mi-juego --engine=2d --title="Mi Juego"

# Procesar assets crudos (raw-assets/) con ffmpeg + generar asset-manifest.json
npm run build:assets -- mi-juego

# Abrir el Arcade de Arturo en local y en la red de casa (tablet/móvil)
npm run dev:hub

# Despachar un hito a GPT-6.3 Astra en worktree aislado
./scripts/dispatch-astra.sh mi-juego M1 xhigh

# Compilar el Arcade + todos los juegos para GitHub Pages (salida en dist-pages/)
npm run build:pages

# Publicar en GitHub Pages (rama gh-pages)
./scripts/publish-pages.sh
```

## Catálogo de juegos (Estándar AAA v4 — 3 dificultades + modos infinitos/duelo)

| Juego | Slug | Motor | Estado | Físicas y contenido v4 |
| :--- | :--- | :-: | :--- | :--- |
| **Dino Tirachinas** | `dino-tirachinas` | 2D (Phaser 3 + Matter.js) | Publicado y verificado | Fractura de vigas en mitades físicas, cuerdas/globos/balancines `Matter.Constraint`, matriz material×héroe, 24 castillos + **Castillos Infinitos**, 5 héroes y 3 dificultades |
| **Dino Mini-Karts** | `dino-karts` | 2D/2.5D (Phaser 3) | Publicado y verificado | Conducción libre sin raíl (*slip-angle*, hielo/arena/charcos, salto `vz` + suspensión, colisiones por masa), 6 circuitos, **Copa Grand Prix + Espejo + Fantasma**, 5 chasis y 3 cilindradas |
| **Dino Bola Tragona 3D** | `dino-bola-3d` | 3D (Three.js + Rapier) | Publicado y verificado | Relieve 3D real (*heightfield* de colinas/rampas + gravedad `vy`), inercia por masa y bamboleo Katamari, 20 niveles + Modo Libre + **Duelo vs 2 rivales IA + Contrarreloj 90s** |
| **Súper Dino vs. Oleadas** | `dino-heroe` | 2D (Phaser 3) | Publicado y verificado | Separación *boids* + empuje en cadena, **Dash con *i-frames***, 4 evoluciones de armas, 3 dificultades con corazones reales, 15 fases + **Arena Supervivencia Infinita** |
| **Dino Rebotes Mágicos** | `dino-rebotes` | 2D (Phaser 3) | Publicado y verificado | Integrador 60 Hz × 8 subpasos + **efecto Magnus**, pivotes sobre micro-muelles, escudos giratorios, 40 niveles, 3 dificultades con bolas limitadas y **Duelo 2P en la misma tablet / vs Dino CPU** |

> **Audio:** Cero voces sintéticas de ElevenLabs. Todos los juegos llevan foley táctil armónico y ranuras `bgm_*` listas para **Gemini Lyria 4** al configurar `~/.local/bin/gemini-api configure --api-key "TU_CLAVE"`.

## Enlace público (GitHub Pages)
- **Arcade Pop-Up de Arturo:** https://jovenjalejandro9.github.io/taller-arturo/
