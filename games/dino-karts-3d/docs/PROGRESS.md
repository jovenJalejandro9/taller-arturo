# Progress — Dino Karts 3D

- 2026-12-28: Scaffolding creado con `npm run new:game`. Listo para diseño y M1.

## 2026-12-28 · M1 listo para revisión

Se puede correr una carrera de tres vueltas en el circuito greybox de 1.091 estaciones. Incluye puente, peraltes, hierba, hielo, tres bandas, cañón, rampa y planeador con térmica y dos aros. El kart tiene cuatro suspensiones, salto, deriva con contravolante, tres cargas de mini-turbo y rescate. El menú guarda la cilindrada. Hay pausa, reinicio tras la meta, cámara de seguimiento y controles de teclado, táctiles y de mando.

### Verificación del juego

- `npm -w games/dino-karts-3d run typecheck` pasó sin errores.
- `npm -w games/dino-karts-3d run build` pasó con el aviso de tamaño registrado en el plan.
- `SHOT_DIR=/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-karts-3d-M1/screenshots npx playwright test games/dino-karts-3d/tests/e2e` pasó las 12 pruebas en Chromium, puerto 4276, con `?testMode=true&seed=12345`. Sin errores de consola, página, peticiones ni WebGL.
- Se reprodujo el mismo estado avanzando 1.800 ms de una vez y en tres bloques. Se verificaron los tres umbrales de derrape y sus impulsos, los cambios de agarre, el rescate, la respuesta de cámara, la sustentación y la compresión al aterrizar.
- Peque completó las tres vueltas y seis aros. Aventurero y Maestro completaron una vuelta cada uno con entradas analógicas simuladas por Gamepad API. Las tres pruebas de recorrido terminaron sin rescates ni teletransportes. La tablet y el mando se probaron en navegador, sin dispositivos físicos.

### Capturas revisadas

Directorio `/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-karts-3d-M1/screenshots/`.

| Vista | Archivos |
|---|---|
| Escritorio 1280 × 720 | `m1-menu.png`, `m1-greybox-track-bank.png`, `m1-drift-purple-sparks.png`, `m1-ramp.png`, `m1-glider-flight.png` |
| Tablet 1024 × 768 | `m1-tablet.png` |
| Tablet 768 × 1024 | `m1-tablet-portrait-menu.png`, `m1-tablet-portrait.png` |

El canvas muestra el kart y la pista en las ocho vistas. El HUD y los controles se mantienen dentro del viewport y dejan libre la zona de conducción. Se corrigió el encuadre vertical del menú para separar el piloto del título.

Siguiente paso pendiente de revisión de Alex y Gemini. Auditar el diff, el informe y las capturas antes de marcar M1 como `verified` e integrar la rama.
