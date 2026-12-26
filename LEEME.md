# Taller de Juegos de Arturo

Monorepo central para diseñar juegos web (2D y 3D) con **Gemini (Antigravity)** y construirlos por hitos cerrados con **GPT-6.3 Astra (Codex)**, con verificación automatizada en Playwright y pipeline de arte y sonido IA.

## Comandos principales

```bash
# Crear un juego nuevo desde plantilla (2d = Phaser 3, 3d = Three.js + Rapier)
npm run new:game -- mi-juego --engine=2d --title="Mi Juego"

# Procesar assets crudos (raw-assets/) con ffmpeg + generar asset-manifest.json
npm run build:assets -- mi-juego

# Abrir el Arcade de Arturo en local y en la red de casa (tablet/móvil)
npm run dev:hub

# Despachar un hito a GPT-6.3 Astra en worktree aislado
./scripts/dispatch-astra.sh mi-juego M1

# Compilar el Arcade + todos los juegos para GitHub Pages (salida en dist-pages/)
npm run build:pages
```

## Catálogo de juegos (Aventura Jurásica para Arturo, 3–5 años)

| Juego | Slug | Motor | Estado | Notas |
| :--- | :--- | :-: | :--- | :--- |
| **Dino Bola Tragona 3D** | `dino-bola-3d` | 3D (Three.js + Rapier) | Publicado y verificado | 3 niveles jurásicos + Modo Libre sin reloj, voces ElevenLabs |
| **Dino Rebotes Mágicos** | `dino-rebotes` | 2D (Phaser 3) | Publicado y verificado | Peggle jurásico musical, 3 niveles, 3 poderes, sin pérdida frustrante |
| **Súper Dino vs. Oleadas** | `dino-heroe` | 2D (Phaser 3) | Publicado y verificado | 1 dedo, disparo automático, 3 fases + Jefe Mega-Spino |

## Enlace público (GitHub Pages)
- **Arcade Jurásico de Arturo:** https://jovenjalejandro9.github.io/taller-arturo/
