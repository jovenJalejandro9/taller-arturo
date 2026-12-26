# ExecPlan — Dino Rebotes Mágicos

## Objetivo
Construir **Dino Rebotes Mágicos** completo y pulido con Phaser 3 (o canvas 2D de alta calidad dentro de Phaser 3) con física de rebotes determinista a paso fijo `1/60s`, 3 niveles jurásicos, 3 poderes visuales, cubo atrapa-huevos, *slow-motion* + confeti al ganar, audio musical pentatónico + voces de Arturo (ElevenLabs), guardado en `localStorage`, `window.__GAME_DEBUG__` y pruebas Playwright en puerto **4272**.

## Decisiones de arquitectura
- Simulación física de bolas y fichas con paso fijo (`1/60s`) y sub-pasos (4 substeps/frame) para evitar túneles y garantizar rebotes súper nítidos y 100% deterministas con `window.__GAME_DEBUG__.advanceTime(ms)`.
- Phaser 3 gestiona el renderizado, partículas, cámara (*shake* suave, *flash*), animaciones de fichas y fondos cargados desde `asset-manifest.json`.
- Puerto Playwright exclusivo: **4272** (`http://127.0.0.1:4272/`).

## Decision Log
- 2026-12-26: Diseño cerrado tras las 5 preguntas clave con Alex (3–5 años, dinosaurios, 3 niveles, 3 poderes, sin pérdida frustrante, voces ElevenLabs).

## Surprises & Discoveries
- *(Registrar durante ejecución)*
