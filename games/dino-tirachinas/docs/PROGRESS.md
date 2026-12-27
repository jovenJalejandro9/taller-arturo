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

## M2 — 2026-12-27

El libro reúne 24 castillos con jefes en el 8, 16 y 24. Peque ofrece refuerzos y conserva el derrumbe. Aventurero y Maestro limitan los tiros y ajustan la resistencia y las estrellas. Las estrellas antiguas se trasladan a las construcciones correspondientes. Castillos Infinitos genera un tablero por semilla y conserva el récord de racha.

Se pueden elegir cinco dinos y activar su poder con un toque en vuelo. Matter simula los fragmentos de madera y piedra, las rocas suspendidas, las plataformas de globos, los balancines y los rebotes. La guía sigue los bordes de las piezas. Se añadieron el muelle amortiguado, la pausa de impacto, las expresiones, las grietas y las reacciones del escenario en cuatro planos. Los detalles del guardado y las reglas por dificultad están en el registro de decisiones de `PLAN.md`.

### Verificación de Dino Tirachinas

- `npm -w games/dino-tirachinas run typecheck` pasó en modo estricto.
- `npm -w games/dino-tirachinas run build` generó el paquete de producción. Vite avisó del tamaño del JavaScript que incluye Phaser (373,92 kB comprimidos).
- `SHOT_DIR="/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-tirachinas-M2/screenshots" npx playwright test games/dino-tirachinas/tests/e2e` pasó las 17 pruebas de Chromium en el puerto 4275 con `?testMode=true&seed=12345`. Sin errores de consola, red ni WebGL. El servidor temporal se cerró al terminar.
- Se comprobó el reposo durante ocho segundos con gravedad en 152 estructuras distintas, los 24 castillos y las semillas 25 a 152 de Infinitos. Las piezas mantuvieron su resistencia. El desplazamiento final respecto al montaje fue inferior a 3,5 unidades y el cambio en el último segundo fue inferior a 0,05 unidades.
- Se completaron los 24 niveles en Peque y en Maestro y dos rondas consecutivas de Infinitos mediante lanzamientos y poderes. Se verificaron la afinidad por material, la inercia de las mitades, la pausa de dos pasos, el corte de cuerda, la caída al pinchar globos, el eje del balancín y el rebote de goma.
- Se comprobaron la migración del guardado de M1, las estrellas, el rescate, la derrota con reintento, la racha y su persistencia. El manifiesto sigue sin grabaciones Lyria. Se probó el cambio entre síntesis y pistas de manifiesto con un WAV silencioso en memoria.

### Capturas revisadas

Carpeta `/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-tirachinas-M2/screenshots`.

- Escritorio (1280 × 720) — `m2-menu-difficulty.png`, `m2-selector.png`, `m2-world1-aim.png`, `m2-world1-impact.png`, `m2-mechanisms-rope-balloon.png`, `m2-fracture-impact.png`, `m2-boss-castle.png`, `m2-infinite-mode.png`, `m2-extra.png`, `m2-retry.png` y `m2-victory.png`.
- Tablet emulada (1024 × 768 y 768 × 1024) — `m2-tablet.png`, `m2-portrait-menu.png`, `m2-portrait-selector.png` y `m2-portrait.png`. Se desplazó el selector vertical para despejar la cara de Rex y se comprobó el cambio de orientación.
- Móvil horizontal emulado (844 × 390) — `m2-mobile.png`. Se comprobó que la dificultad, los contadores, la cola y el consejo del héroe quedaran separados y que el jefe y los mecanismos fueran visibles.

### Siguiente paso

Revisar el diff, el informe y las capturas de la rama `milestone/dino-tirachinas-M2` antes de marcar M2 como `verified` e integrar en `main`.
