# Progress — Dino Tirachinas

- 2026-12-27: Scaffolding creado con `npm run new:game`. Listo para diseño y M1.

## M1 — 2026-12-27

Se implementaron los nueve castillos de los tres mundos, la física Matter a 60 Hz, los cuatro materiales y las reacciones en cadena. El tirachinas admite un dedo, ratón o teclado y muestra la trayectoria prevista. Rex, Raptor y Estego cuentan con poderes en vuelo. La cámara presenta el objetivo, sigue el lanzamiento y vuelve para el siguiente turno.

El libro incluye selector, puntuación, mejores estrellas locales, rescate repetible de tres dinos y vuelta al Arcade. El sonido usa efectos táctiles y acordes de respaldo. El manifiesto actual aún no contiene grabaciones Lyria.

### Verificación del juego

- `npm -w games/dino-tirachinas run typecheck` pasó sin errores.
- `npm -w games/dino-tirachinas run build` generó el paquete de producción con rutas relativas. Vite avisó del tamaño del JavaScript que incluye Phaser (367 kB comprimidos).
- `SHOT_DIR="/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-tirachinas-M1/screenshots" npx playwright test games/dino-tirachinas/tests/e2e` pasó las nueve pruebas de Chromium en el puerto 4275 con `?testMode=true&seed=12345`. Sin errores de consola, red ni WebGL.
- Se comprobó el reposo inicial de los nueve castillos durante cuatro segundos simulados y se completó cada uno mediante tiros y poderes. El último encadenó cinco detonaciones. También se verificaron la trayectoria, cámara lenta, recarga, rescate, persistencia tras recargar, gesto táctil y cambio de orientación. El cambio entre música del manifiesto y síntesis se comprobó con un WAV silencioso de prueba.

### Capturas revisadas

Carpeta `/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-tirachinas-M1/screenshots`.

- En 1280 × 720 se revisaron `m1-menu.png`, `m1-selector.png`, `m1-world1-aim.png`, `m1-world1-impact.png`, `m1-world2-cueva.png`, `m1-world3-volcan.png`, `m1-extra.png` y `m1-victory.png`.
- En tablet emulada se revisaron `m1-tablet.png` (1024 × 768), `m1-portrait.png` y `m1-portrait-selector.png` (768 × 1024). Los controles quedan fuera de la zona de lanzamiento y los objetivos permanecen visibles.

### Siguiente paso

Revisión de la rama `milestone/dino-tirachinas-M1` con el diff, el informe y las capturas antes de marcar M1 como `verified` e integrar en `main`.
