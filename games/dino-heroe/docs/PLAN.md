# ExecPlan — Súper Dino vs. Oleadas

## Objetivo
Construir **Súper Dino vs. Oleadas** completo y pulido con Phaser 3: 3 fases jurásicas + Jefe Final Mega-Spino, joystick flotante 1-dedo en tablet, 3 poderes automáticos mejorables (Rayo Jurásico, Escudo de Huevos, Meteoritos Arcoíris), imán de gemas, protección anti-frustración para 3–5 años, audio musical + voces de Arturo (ElevenLabs), guardado en `localStorage`, `window.__GAME_DEBUG__` y tests Playwright en puerto **4273**.

## Decisiones de arquitectura
- Simulación de movimiento, poderes, oleadas, jefe y colisiones con paso fijo `1/60s` (`FixedTimestepLoop` o tick controlado por `advanceTime(ms)` dentro de Phaser 3) para 100% determinismo con `?testMode=true&seed=12345`.
- Sprites/fondos IA cargados desde `asset-manifest.json` cuando existan, con arte vectorial Phaser nítido y expresivo para enemigos, proyectiles, partículas y el Mega-Spino.
- Puerto Playwright exclusivo: **4273** (`http://127.0.0.1:4273/`).

## Decision Log
- 2026-12-26: Diseño cerrado tras las 5 preguntas clave con Alex (3–5 años, dinosaurios, 3 fases + Jefe Mega-Spino, 3 poderes, voces ElevenLabs).

## Surprises & Discoveries
- *(Registrar durante ejecución)*
