# Progress — Súper Dino vs Oleadas

- 2026-12-26: Scaffolding creado con `npm run new:game`. Listo para diseño y M1.

## M1 · 2026-12-26 · Listo para revisión

Implementadas las tres fases, el selector, Súper Rex con joystick flotante y teclado, los tres poderes automáticos, las mejoras, las gemas, la fruta, el rescate y Mega-Spino con aviso de onda. Se integraron las voces, los efectos, el guardado local y el puente de depuración.

### Verificación del juego

- `npm -w games/dino-heroe run typecheck` terminó con cero errores.
- `SHOT_DIR="/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-heroe-M1/screenshots" npx playwright test games/dino-heroe/tests/e2e/smoke.spec.ts` pasó 5 de 5 pruebas en Chromium con `?testMode=true&seed=12345` en el puerto 4273. Sin errores de consola, de página ni de carga. El recorrido completo ganó las tres fases mediante combate automático y elección de mejoras.
- Se comprobó la carga de la pradera y de las seis voces del manifiesto, el silencio persistente, el guardado de estrellas y récord, la curación, la invulnerabilidad y el rescate. El tacto se simuló en Chromium. Queda para la revisión en dispositivo físico la escucha de las voces y el ajuste de volumen.

### Capturas revisadas

Carpeta `/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-heroe-M1/screenshots`.

- Escritorio (1280×720) — `m1-menu.png`, `m1-gameplay.png`, `m1-upgrade-or-boss.png`, `m1-boss.png`, `m1-victory.png`.
- Tablet (1024×768) — `m1-tablet-menu.png`, `m1-tablet.png`.
- Móvil vertical (390×844) — `m1-mobile-menu.png`, `m1-mobile.png`, `m1-mobile-upgrade.png`.

El HUD, las tarjetas y los controles quedan dentro de pantalla. Se distinguen Rex, los poderes, las oleadas y la barra del jefe. Siguiente paso recomendado — revisión independiente de Alex y Gemini antes de marcar M1 como `verified` e integrar en `main`.
