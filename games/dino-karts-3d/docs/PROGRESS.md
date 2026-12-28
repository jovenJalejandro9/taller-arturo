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

## 2026-12-28 · M2 listo para revisión

El circuito de M1 se renderiza como una maqueta de kraft, cartulina cosida, hielo y pan de oro. Hay relieve y rugosidad procedurales, río plisado con espuma y reflejos, cielo con niebla y haces de luz, sombras de seguimiento y sombra de contacto. La variante de magma se puede activar en depuración. El compositor aplica brillo selectivo, enfoque macro, viñeta y ACES. La pausa permite guardar Alta o Media. Los módulos de materiales, shaders, postprocesado y partículas están en `src/render/`.

Las partículas instanciadas representan las tres cargas de derrape, polvo, hierba, cristales, salpicaduras, núcleo y estela arcoíris de turbo, líneas de velocidad y confeti. El puente expone `getState().postFx`, `shadowSize`, `particleCount` y el desglose `particles`. Admite `setQuality('alta' | 'media')` y `togglePostFx(enabled?)` directamente o mediante `triggerAction`. La física, el circuito de colisión, la cámara de conducción y los controles de M1 se conservan.

### Verificación del juego

- `npm -w games/dino-karts-3d run typecheck` pasó sin errores.
- `npm -w games/dino-karts-3d run build` pasó con el aviso de tamaño anotado en el plan.
- `SHOT_DIR=/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-karts-3d-M2/screenshots npx playwright test games/dino-karts-3d/tests/e2e` pasó 18 de 18 pruebas en Chromium, puerto 4276, con `?testMode=true&seed=12345`. Pasaron las 12 de M1 y las seis de M2. Sin errores de consola del juego, página, peticiones o WebGL.
- Las pruebas nuevas cubren persistencia y resolución de sombras, cambio de calidad con el kart en pausa, partículas por superficie y estado, lectura de píxeles con efectos activados y desactivados, animación de agua y magma, vuelo, aros y tablet táctil.
- Medición adicional en Chromium con ANGLE/Metal en Mac. Tras 30 fotogramas de calentamiento se midieron 240 intervalos de `requestAnimationFrame` con un paso fijo por fotograma, pasando del peralte a la rampa y el vuelo. Alta a 1280 × 720 dio 60,0 fps de media y 16,8 ms en el percentil 95. Media a 1024 × 768 dio 60,0 fps y 16,7 ms. Ambas con `gl.getError() === 0`. La tablet se emuló en el Mac. Queda por medir el rendimiento sostenido en iPad físico.

### Capturas revisadas

Directorio `/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-karts-3d-M2/screenshots/`.

| Vista | Archivos |
|---|---|
| M2 · materiales y conducción | `m2-pbr-track-closeup.png`, `m2-bloom-drift-sparks.png`, `m2-ice.png`, `m2-turbo.png` |
| M2 · vuelo y líquidos | `m2-tiltshift-glider-vista.png`, `m2-confetti.png`, `m2-water-bridge-shader.png`, `m2-magma.png` |
| M2 · interfaz | `m2-pause.png`, `m2-tablet.png` |
| M1 · escritorio | `m1-menu.png`, `m1-greybox-track-bank.png`, `m1-drift-purple-sparks.png`, `m1-ramp.png`, `m1-glider-flight.png` |
| M1 · tablet | `m1-tablet.png`, `m1-tablet-portrait-menu.png`, `m1-tablet-portrait.png` |

En las 18 capturas se comprobó el contenido del canvas y la legibilidad del kart, del HUD y de los controles visibles. Sin recortes ni solapes de interfaz en escritorio, tablet horizontal ni tablet vertical. Las tomas de primer plano y del puente usan cámaras de inspección. El resto usa las vistas de juego.

Siguiente paso para Alex y Gemini. Auditar el diff, el informe y las capturas antes de marcar M2 como `verified` e integrar la rama.
