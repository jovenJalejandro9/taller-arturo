# ExecPlan — Dino Bola Tragona 3D

## Objetivo
Construir **Dino Bola Tragona 3D** completo y pulido: 3 niveles jurásicos + Modo Libre sin reloj, bola 3D que pega objetos y crece fluidamente a 60fps, controles 1-dedo para tablet, audio musical + voces de Arturo (ElevenLabs), guardado en `localStorage`, contrato `window.__GAME_DEBUG__` y verificación Playwright con capturas visuales.

## Decisiones de arquitectura
- Usar **Three.js** puro con geometrías estilizadas compuestas (dinosaurios adorables, huevos, palmeras, volcanes, cristales) y colisión esférica/radio determinista en bucle de paso fijo `1/60s` (`FixedTimestepLoop` de `@arturo/game-core`) — evita overhead WASM innecesario y garantiza 60fps estables en tablet + SwiftShader headless.
- Limitar a ~45 los meshes pegados simultáneamente a la superficie de la bola (los más antiguos se reemplazan o se absorben con partículas al crecer) para rendimiento constante.
- Puerto Playwright exclusivo para este juego: **4271** (`http://127.0.0.1:4271/`).

## Decision Log
- 2026-12-26: Diseño cerrado tras las 5 preguntas clave con Alex (3–5 años, dinosaurios, 3 niveles + Modo Libre, voces ElevenLabs).

## Surprises & Discoveries
- *(Registrar durante ejecución)*
