# Taller de Juegos de Arturo — Guía para Agentes (Gemini + GPT-6.3 Astra)

Monorepo de videojuegos web (2D y 3D) para Arturo. **Misma fuente de verdad para Antigravity (Gemini) y Codex (GPT-6.3 Astra).**

## Roles y flujo obligatorio
- **Planificación y diseño (Gemini / Antigravity):** decodificar referencias descritas por Alex, hacer las **5 preguntas de mayor impacto** antes de planificar, y generar `docs/GDD.md`, `docs/ART_DIRECTION.md`, `docs/PLAN.md` (ExecPlan) y `docs/feature_list.json`.
- **Ejecución acotada (GPT-6.3 Astra / Codex):** implementar **1 hito cerrado** a la vez en rama o worktree dedicado, verificar con TypeScript + Playwright + capturas, actualizar `docs/PROGRESS.md` y entregar informe estructurado.
- **Revisión en contexto limpio (Gemini + Alex):** auditar `git diff`, `report.json` y capturas antes de hacer merge a `main`.

## Reglas innegociables
1. **Puerta previa al diseño:** nunca redactar `GDD.md`, `PLAN.md` ni despachar código sin haber (a) identificado/confirmado la referencia de juego si aplica y (b) hecho a Alex **las 5 preguntas que más pueden cambiar el plan**.
2. **Estado en disco, nunca en el chat:** `games/<slug>/docs/feature_list.json` es el contrato maestro. Los hitos empiezan en `"pending"` y solo pasan a `"verified"` tras pasar sus verificaciones reales (*Default-FAIL*). Nunca borres ni reescribas criterios de aceptación existentes.
3. **Arquitectura de juegos (2D y 3D):**
   - **2D:** Phaser 3 + TypeScript estricto (`packages/game-core`).
   - **3D:** Three.js + `@dimforge/rapier3d-compat` con bucle de paso fijo (`1/60s`) desacoplado del render.
   - **Menús y HUD:** HTML/DOM superpuesto al `<canvas>` (`@arturo/ui-kit`) para soporte táctil/móvil y Playwright fiable.
   - **Assets:** nunca hardcodear rutas; usar `public/assets/asset-manifest.json` generado por `npm run build:assets -- <slug>`.
4. **Contrato obligatorio `window.__GAME_DEBUG__`:** todo juego debe registrar el puente estándar de `@arturo/game-core` en modo `dev` o con `?testMode=true` (`getState`, `advanceTime`, `loadLevel`, `triggerAction` + RNG con `?seed=`).
5. **Verificación proporcional:** tras ejecutar un hito, corre **solo** el typecheck y los tests E2E del juego afectado (no la suite completa del monorepo salvo que hayas tocado `packages/`).
6. **Rutas relativas:** todos los juegos y `apps/hub` usan `base: './'` en Vite para funcionar en local y en GitHub Pages.

## Mapa del repositorio
- `.agents/skills/` — skills compartidas (carga bajo demanda):
  - `game-design-spec` (referencias, mecánicas, 5 preguntas clave, GDD y ExecPlan)
  - `astra-handoff` (empaquetar hito GCB y lanzar/preparar `codex exec`)
  - `game-milestone-exec` (ejecutar 1 hito en Codex sin micromanagement)
  - `game-visual-qa` (Playwright + `__GAME_DEBUG__` + capturas visuales)
  - `game-asset-pipeline` (imágenes IA, 3D GLB, ElevenLabs + `ffmpeg` + manifest)
  - `milestone-review` (auditoría limpia previa al merge)
- `packages/game-core` — bucle fijo, RNG con semilla, `__GAME_DEBUG__`, input teclado/táctil/mando, loader de assets y audio.
- `packages/ui-kit` — componentes DOM ligeros para HUD, menús y controles táctiles.
- `packages/qa-harness` — helpers Playwright (cero errores consola/WebGL, espera de canvas, snapshots).
- `apps/hub` — Arcade web de Arturo (lanzador de juegos).
- `games/<slug>/` — cada juego autocontenido (`docs/`, `raw-assets/`, `public/assets/`, `src/`, `tests/e2e/`).
- `scripts/` — `new-game.mjs`, `build-assets.mjs`, `dispatch-astra.sh`, `build-pages.mjs`.

## Comandos rápidos
- Crear juego nuevo: `npm run new:game -- <slug> --engine=2d|3d --title="Nombre"`
- Procesar assets + manifest: `npm run build:assets -- <slug>`
- Levantar Arcade (red local): `npm run dev:hub`
- Typecheck de un juego: `npm -w games/<slug> run typecheck`
- Tests E2E de un juego: `npx playwright test games/<slug>/tests/e2e`
- Compilar Arcade + juegos para GitHub Pages: `npm run build:pages`
