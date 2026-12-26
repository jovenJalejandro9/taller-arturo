# Progress — Dino Rebotes Mágicos

- 2026-12-26: Scaffolding creado con `npm run new:game`. Listo para diseño y M1.

## M1 · 26 de diciembre de 2026

Implementación completa en `milestone/dino-rebotes-M1`, lista para revisión. Incluye los tres niveles con 10, 12 y 14 dorados, los tres poderes, controles táctiles y de teclado, cubo móvil, rescate, efectos, audio, guardado y puente de depuración.

### Verificación del juego

- `npm -w games/dino-rebotes run typecheck` terminó sin errores.
- `SHOT_DIR="/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-rebotes-M1/screenshots" npx playwright test games/dino-rebotes/tests/e2e/smoke.spec.ts` pasó las cuatro pruebas en Chromium con `?testMode=true&seed=12345` y Vite en 4272. Sin errores de consola, de ejecución ni de carga de recursos.
- Se completaron los tres niveles mediante disparos y se comprobaron las nueve estrellas tras recargar. También se verificaron la repetición determinista, la inversión de velocidad en el rebote, las gemas, la devolución de huevos, el rescate, el arrastre táctil, el teclado, la carga del fondo y de las siete voces y el botón de silencio.
- Se revisaron las ocho capturas en `SHOT_DIR`. El tablero y los controles se ven completos, sin solapes del HUD en las vistas probadas.
  - Escritorio de 1280 × 720 — `m1-menu.png`, `m1-gameplay.png`, `m1-victory.png`, `m1-rescue.png`.
  - Tablet de 1024 × 768 y 768 × 1024 — `m1-tablet.png`, `m1-tablet-menu.png`.
  - Móvil de 390 × 844 — `m1-mobile-menu.png`, `m1-mobile.png`.

Queda la revisión independiente de Alex y Gemini del diff, el informe y las capturas antes de marcar M1 como `verified` e integrar en `main`. Conviene escuchar el balance de las voces y las notas en la tablet física.
