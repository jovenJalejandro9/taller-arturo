# Progress — Dino Bola Tragona 3D

- 2026-12-26: Scaffolding creado con `npm run new:game`. Listo para diseño y M1.

## 2026-12-26 · M1 listo para revisión

- Implementados Valle de Huevos (3,2 m), Selva de Palmeras (4,2 m), Volcán de Gigantes (5,2 m) y Modo Libre sin reloj. Incluye control a un dedo, teclado, turbo, lava, cámara de seguimiento, absorción, rebotes, estrellas, confeti y récords por nivel en `arturo_dino_bola_v1`.
- Integrados `GameAudio`, las cinco voces del manifest, silencio, vuelta al Arcade y el puente de depuración en desarrollo o modo de prueba.
- `npm -w games/dino-bola-3d run typecheck` pasó sin errores.
- `SHOT_DIR="/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-bola-3d-M1/screenshots" npx playwright test games/dino-bola-3d/tests/e2e/smoke.spec.ts` pasó las cuatro pruebas en Chromium (23,3 s). Se usaron el puerto 4271 y `?testMode=true&seed=12345`. Sin errores de consola, WebGL ni peticiones HTTP fallidas. El servidor temporal se cerró al terminar.
- Las pruebas cubren victorias en los tres niveles usando WASD, arrastre táctil, turbo, rebote, crecimiento, persistencia tras recargar, carga de las cinco voces y acceso al Modo Libre desde el menú y la victoria.
- Revisadas diez capturas en la carpeta indicada por `SHOT_DIR`. En 1280×720 se guardaron `m1-menu.png`, `m1-gameplay.png`, `m1-growth-win.png`, `m1-selva.png` y `m1-volcan.png`. En 768×1024 se guardaron `m1-tablet-menu.png` y `m1-tablet-gameplay.png`. En 390×844 se guardaron `m1-mobile-menu.png`, `m1-mobile-gameplay.png` y `m1-mobile-win.png`. El personaje, los controles y el progreso son legibles y el HUD queda dentro de la pantalla.
- Siguiente paso para Gemini y Alex: revisar el diff, el informe y las capturas antes del merge. Las pruebas táctiles fueron emuladas. Queda comprobar la fluidez y escuchar las voces en la tablet física.
