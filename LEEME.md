# Taller de Juegos de Arturo

Monorepo central para diseñar juegos web (2D y 3D) con **Gemini (Antigravity)** y construirlos por hitos cerrados con **GPT-6.3 Astra (Codex)** en dirección de arte **Papercraft Pop-Up Book & Backlit Vellum** (*Paper Mario: The Origami King / Lumino City*), con verificación automatizada en Playwright y pipeline de arte y sonido IA.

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

# Publicar en GitHub Pages (rama gh-pages)
./scripts/publish-pages.sh
```

## Catálogo de juegos (Edición Papercraft Pop-Up AAA — Arturo, 3–5 años)

| Juego | Slug | Motor | Estado | Contenido y físicas |
| :--- | :--- | :-: | :--- | :--- |
| **Dino Rebotes Mágicos** | `dino-rebotes` | 2D (Phaser 3) | Publicado y verificado | Peggle jurásico: 5 mundos, 40 niveles (216 tableros), 60 Hz × 8 subpasos, Bullet-Time y Fiesta Dino |
| **Dino Bola Tragona 3D** | `dino-bola-3d` | 3D (Three.js + Rapier) | Publicado y verificado | Katamari diorama en cartón: 5 mundos, 20 niveles + Modo Libre, sombras PCF suaves, rodado cuaterniónico |
| **Súper Dino vs. Oleadas** | `dino-heroe` | 2D (Phaser 3) | Publicado y verificado | 1 dedo + auto-disparo: 5 islas, 15 fases, 90 misiones, hit-stop, retroceso y capa de papel animada |
| **Dino Mini-Karts** | `dino-karts` | 2D/2.5D (Phaser 3) | Publicado y verificado | Micro Machines × Mario Kart: 3 circuitos en cartón extruido, 4 pilotos, derrape con chispas y mini-turbo |
| **Dino Tirachinas** | `dino-tirachinas` | 2D (Phaser 3 + Matter.js) | Publicado y verificado | Angry Birds físico: 3 mundos, 9 castillos destruibles (madera, papel vegetal, piedra, TNT-confeti), 3 poderes |

> **Audio:** Sin voces sintéticas inquietantes (ElevenLabs purgado). Todos los juegos cuentan con foley táctil armónico y ranuras `bgm_*` listas para música estéreo de **Gemini Lyria 4** al configurar `~/.local/bin/gemini-api configure --api-key "TU_CLAVE"`.

## Enlace público (GitHub Pages)
- **Arcade Pop-Up de Arturo:** https://jovenjalejandro9.github.io/taller-arturo/
