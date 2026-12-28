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

## 2026-12-28 · M3 listo para revisión

El botón **Garaje** del menú abre una peana de kraft que se puede girar con el ratón o el dedo. Permite combinar Rex, Chispa, Ola y Trini con cinco chasis y tres planeadores. Las barras de Velocidad, Giro, Turbo y Peso reflejan el ajuste del piloto y el chasis. Las piezas bloqueadas se pueden probar antes de comprarlas. El saldo, las compras y el equipo se guardan en `arturo_dino_karts_3d_v1`. Cada carrera de tres vueltas da 45 monedas.

En carrera, la mirada y el torso siguen la curva, las manos sujetan el volante, las cuatro ruedas siguen la suspensión y los escapes retroceden al impulsar. La cola, el pañuelo y los adornos reaccionan al salto y al viento. Los pilotos levantan los brazos y abren la mandíbula al recibir un impulso, desplegar el ala y cruzar la meta. Las tres alas pliegan sus paneles y varillas con una bisagra elástica. En meta se ven el piloto y las monedas ganadas.

El puente expone `driver`, `chassis`, `glider`, `coins`, `unlocked`, `garageOpen`, `garageAngle`, `preview`, `stats` y `pose`. Admite `openGarage`, `selectDriver`, `selectChassis`, `selectGlider` y `grantCoins` directamente o mediante `triggerAction`. Los identificadores de las piezas están en `src/models/catalog.ts`. La selección bloqueada se muestra en `preview` y solo se equipa tras comprarla.

### Verificación del juego

- `npm -w games/dino-karts-3d run typecheck` pasó sin errores.
- `npm -w games/dino-karts-3d run build` pasó con el aviso de Vite por tamaño registrado en el plan.
- `SHOT_DIR=/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-karts-3d-M3/screenshots npx playwright test games/dino-karts-3d/tests/e2e` pasó las 26 pruebas en Chromium, puerto 4276, con `?testMode=true&seed=12345`. Pasaron las 12 de M1, las 6 de M2 y las 8 de M3. Sin errores de consola del juego, página, peticiones ni WebGL. Se comprobó `gl.getError() === 0` al final de cada prueba.
- Las 20 combinaciones de piloto y chasis completaron una vuelta asistida con dos aros y cero rescates. Se midieron los efectos de las cuatro estadísticas y se comprobó la posición de las manos, las ruedas y los brazos de suspensión. Al avanzar 680 ms de una vez y en dos bloques se obtuvo la misma pose en vuelo.
- La prueba de compra acumuló 10, 20 y 45 monedas en tres vueltas de Peque sin conceder saldo por depuración. Compró Libélula, conservó las 15 monedas restantes y el equipo tras recargar y terminó otra carrera con Chispa. Se comprobó también la compatibilidad con el guardado de M2.

### Capturas revisadas

Directorio `/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-karts-3d-M3/screenshots/`.

| Vista | Archivos |
|---|---|
| Garaje de escritorio | `m3-garage-3d-turntable.png`, `m3-drivers-showcase.png`, `m3-avispa.png`, `m3-hoja.png`, `m3-estrella.png` |
| Carrera y meta | `m3-articulated-rex-drift.png`, `m3-rex-turbo.png`, `m3-glider-deploy-closeup.png`, `m3-finish.png` |
| Tablet y móvil | `m3-tablet.png`, `m3-tablet-portrait.png`, `m3-tablet-portrait-menu.png`, `m3-tablet-portrait-finish.png`, `m3-mobile.png` |
| Regresión | Las ocho capturas de M1 y diez de M2 enumeradas en la sección anterior |

Se revisaron las 32 imágenes. Los controles y el HUD dejan visible al corredor y caben en las vistas probadas. La comparativa reúne cuatro vistas completas de 1280 × 720. Los primeros planos del derrape y del ala usan cámaras de inspección. La tablet táctil (1024 × 768 y 768 × 1024) y la pantalla móvil (390 × 844) se emularon en Chromium. Queda pendiente comprobar el rendimiento en dispositivos físicos.

Siguiente paso para Alex y Gemini. Revisar el diff, el informe y las capturas antes de marcar M3 como `verified` e integrar la rama.

## 2026-12-28 · M4 listo para revisión

- Valle Pop-Up, Cueva de Papel Vegetal, Playa de Origami y Cráter de Pan de Oro tienen trazados, peraltes, superficies y escenografía propios. Cada uno incluye un salto principal con térmicas y aros y una rampa turquesa para recortar una curva por el aire. El Cráter usa el magma animado de M2 bajo la espiral.
- Carrera rápida, Copa Grand Prix, Espejo y Contrarreloj se eligen con teclado, mando o pantalla táctil. Las monedas giratorias suman un 1,2 % de velocidad punta por unidad hasta el 12 % y se ingresan en el Garaje al recogerlas. Se mantiene el premio de 45 monedas por completar las tres vueltas.
- La Copa encadena cuatro carreras contra tres tiempos de referencia. La tabla acumula puntos y la ceremonia muestra a los tres primeros en el podio con trofeo y confeti. Los rivales físicos quedan para M5.
- Contrarreloj guarda la mejor carrera por circuito y cilindrada en el navegador. El fantasma celeste reproduce la posición, el giro y la apertura del ala con las piezas del récord.
- El puente de depuración admite `setMode` (`quick`, `cup`, `mirror`, `timeTrial`), `setTrack` (`valle`, `cueva`, `playa`, `crater` o índice 0–3) y `finishRace`. El estado incluye `trackId`, `trackIndex`, `mode`, `mirror`, `coinsInRace`, `topSpeed`, `shortcuts`, `cupRound`, `cupStanding`, `winner`, `ghostActive` y `ghostRecord`.

### Verificación

- Pasaron `npm -w games/dino-karts-3d run typecheck` y `npm -w games/dino-karts-3d run build`. Vite mantiene el aviso sobre el tamaño del paquete de JavaScript.
- `SHOT_DIR=/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-karts-3d-M4/screenshots npx playwright test games/dino-karts-3d/tests/e2e` pasó las 36 pruebas en Chromium, puerto 4276, con `?testMode=true&seed=12345`. Pasaron las 26 de M1–M3 y las 10 de M4 en 44,3 s. Sin errores de consola del juego, página, peticiones ni WebGL.
- Comprobamos la separación de los cruces y la continuidad de los bordes. Peque completó las 24 vueltas de Copa y Espejo sin rescates. Un mando simulado completó una vuelta de cada pista nueva a 100 y 150 cc. Los cuatro atajos acortaron el recorrido y el kart recuperó el apoyo de las cuatro ruedas.
- Las pruebas cubren también el límite y el guardado de las monedas, los puntos y desempates, la victoria del jugador y de un rival, la mejora del récord, la reproducción tras recargar, la pausa del fantasma y el aislamiento por pista y cilindrada.

### Capturas revisadas

Directorio `/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-karts-3d-M4/screenshots/`.

| Vista | Archivos |
|---|---|
| Circuitos | `m4-track1-valle.png`, `m4-track2-cueva-hielo.png`, `m4-track3-playa-glider.png`, `m4-track4-crater-lava.png` |
| Escenografía y atajo | `m4-underground.png`, `m4-lighthouse.png`, `m4-coastal-bridge.png`, `m4-shortcut.png`, `m4-volcano.png`, `m4-castle.png` |
| Copa | `m4-standings.png`, `m4-podium-3d.png`, `m4-podium-tablet.png` |
| Espejo y Contrarreloj | `m4-mirror.png`, `m4-time-trial-grid.png`, `m4-time-trial-ghost.png`, `m4-mobile-menu.png`, `m4-mobile.png` |
| Regresión | Las ocho imágenes de M1, diez de M2 y catorce de M3 enumeradas en las secciones anteriores |

Revisamos las 50 capturas. El piloto y el fantasma se distinguen en la salida. En vertical la clasificación deja visibles los tres cajones y el trofeo, y el cronómetro cabe junto a los controles de carrera. La tablet y el móvil se emularon en Chromium. Queda pendiente medir el rendimiento en dispositivos físicos.

Siguiente paso para Alex y Gemini. Revisar el diff, el informe y las capturas antes de marcar M4 como `verified` e integrar la rama.

## 2026-12-28 · M5 listo para revisión

En Carrera rápida, Copa y Espejo compiten Rex, Chispa, Ola y Trini con suspensión, planeador, monedas, choques por masa y rebufo. Los rivales conducen con las mismas entradas que un jugador. La clasificación sigue el progreso de cada kart y la Copa puntúa las llegadas reales. Contrarreloj mantiene el fantasma de M4.

Las cajas compartidas ofrecen Concha Verde, Concha Roja, Huevo, Estrella, Confeti y Pluma. En «2 Jugadores» compiten dos personas y dos rivales. Las cámaras, objetos y controles son independientes. En la Cueva se comprobó que la primera llegada mantiene su tiempo mientras sigue corriendo el otro jugador. Los dos aportan monedas al Garaje.

El puente expone `position`, `rivals`, `item`, `roulette`, `boxes`, `spinout`, `star`, `drafting`, `activeProjectiles`, `splitScreen` y `p2`. Admite `setSplitScreen(true)`, `giveItem({ player: 2, item: 'pluma' })` y `useItem({ player: 2 })` directamente o con `triggerAction`. La acción `place` también acepta el número de piloto de la parrilla y un ángulo de giro adicional en radianes.

### Verificación del juego

- Pasaron `npm -w games/dino-karts-3d run typecheck` y `npm -w games/dino-karts-3d run build`. Vite mantiene el aviso por tamaño documentado en el plan.
- `SHOT_DIR=/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-karts-3d-M5/screenshots npx playwright test games/dino-karts-3d/tests/e2e` pasó las 50 pruebas de Chromium en el puerto 4276 con `?testMode=true&seed=12345`. Pasaron las 36 de M1–M4 y 14 nuevas. Sin errores de consola del juego, página, peticiones ni WebGL.
- Se verificaron los tres ritmos, el orden de llegada y los puntos, los atajos de Maestro en los cuatro circuitos y sus espejos, la conservación de momento en el choque y la velocidad de rebufo. Los seis objetos se probaron con impactos, inmunidad, rebotes, persecución, salto de trampa e intercepción de proyectiles. Una caja vuelve a estar disponible al paso 240 y el trompo dura 51 pasos.
- Las pruebas de 2P comparan píxeles de ambas cámaras y simulan teclado, dos mandos con desconexión y cuatro contactos táctiles simultáneos. Comprueban pausa, rotación de pantalla y revancha. En el ensayo opcional con `M5_PROFILE=1` medimos 180 intervalos tras 30 fotogramas de calentamiento en Chromium con ANGLE/Metal en Mac. En Alta a 1280 × 720 y Media a 1024 × 768 obtuvimos 60,0 fps de media con percentil 95 de 16,7 ms y 16,8 ms respectivamente. La tablet, el móvil y los mandos se emularon. Queda por medir el rendimiento sostenido en iPad físico.

### Capturas revisadas

Directorio `/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-karts-3d-M5/screenshots/`.

| Vista | Archivos |
|---|---|
| Carrera y objetos | `m5-ai-pack-race.png`, `m5-items-action.png`, `m5-projectiles.png` |
| Dos jugadores en escritorio | `m5-split-screen-2p.png`, `m5-duel-finish.png` |
| Tablet y móvil en ambas orientaciones | `m5-tablet-2p.png`, `m5-tablet-portrait-2p.png`, `m5-mobile-landscape.png`, `m5-mobile-portrait.png` |
| Regresión | Las 50 imágenes de M1–M4 enumeradas en las secciones anteriores |

Se revisaron las 59 imágenes. Las dos mitades muestran la pista y el piloto correspondiente. Los marcadores y controles dejan visible el área de conducción y caben sin solaparse en los tamaños probados.

Siguiente paso para Alex y Gemini. Auditar el diff, el informe y las capturas antes de marcar M5 como `verified` e integrar la rama.

## 2026-12-28 · M6 listo para revisión

Los cinco modos arrancan con el semáforo de cartulina y cuatro tonos ascendentes. Pulsa gas al ver el 2 para salir con impulso, chispas y llamarada arcoíris. En Peque basta con tocar la pantalla o el lado propio en 2P. En Maestro, mantener gas desde el 3 produce un bufido de humo. La vuelta final tiene aviso, jingle y percusión adicional. La meta y el podio tienen fanfarria.

El sonido sigue la velocidad, el salto, los tres niveles de derrape, el turbo, la estrella y el planeador. Los objetos, las monedas, los aros y los golpes tienen efectos propios. El audio se activa tras un gesto y se silencia desde el menú o la pausa. El ajuste sobrevive a la recarga. El tema procedimental original funciona sin descargas ni voces. Se pueden añadir pistas estéreo de menú y circuito desde el manifiesto.

El menú incluye el enlace «← Arcade». Menú, pausa y resultados comparten cartulina crema, costuras, remaches y cantos de kraft. El minimapa sigue a los cuatro pilotos o al fantasma y se oculta en 2P y pantallas pequeñas. Para mirar atrás, mantén R, L con J2 o Y en el mando. El aviso «¡Al revés!» aparece tras más de 1,2 s de marcha en sentido contrario.

El puente expone `countdown`, `go`, `rocketArmed`, `rocketStart`, `sputter`, `finalLapNotice`, `wrongWay`, `rearView`, `muted`, `audioActive`, `audio` y `minimapVisible`. Las acciones `skipCountdown`, `toggleMute` y `setRearView(boolean)` funcionan directamente y a través de `triggerAction`.

### Verificación del juego

- Pasaron `npm -w games/dino-karts-3d run typecheck` y `npm -w games/dino-karts-3d run build`. Vite emitió el aviso de tamaño documentado en el plan.
- `SHOT_DIR=/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-karts-3d-M6/screenshots npx playwright test games/dino-karts-3d/tests/e2e` pasó 61 de 61 pruebas, las 50 de M1–M5 y 11 de M6, en Chromium en el puerto 4276 con `?testMode=true&seed=12345`. Sin errores de consola del juego, página, peticiones ni WebGL.
- Un analizador de Web Audio comprobó la señal y el silencio en la salida del mezclador. Se probó la carga de las entradas de menú y Playa con audio PCM estéreo generado por la prueba y el regreso al tema procedimental en Cráter. También se comprobaron los umbrales de salida y marcha atrás, la congelación de la parrilla y el fantasma, la pausa, los dos retrovisores, la rotación de pantalla y el podio móvil.
- La medición adicional con `M6_PROFILE=1` y `--grep "Rendimiento con audio"` pasó en Chromium con ANGLE/Metal en Mac. Tras 30 fotogramas de calentamiento medimos 180 intervalos con audio, cuatro karts, HUD y un paso fijo por fotograma. La última ejecución dio 60,0 FPS y un percentil 95 de 16,7 ms en los cuatro tamaños, Alta a 1280 × 720 y Media a 1024 × 768, 768 × 1024 y 390 × 844. La tablet y el móvil se emularon. Queda por comprobar el sonido y el rendimiento sostenido en iPad físico.

### Capturas revisadas

Directorio `/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-karts-3d-M6/screenshots/`.

| Vista | Archivos |
|---|---|
| Menú y pausa | `m6-menu-final.png`, `m6-pause.png`, `m6-tablet-menu.png` |
| Semáforo y dos salidas | `m6-countdown.png`, `m6-rocket-start.png`, `m6-split.png` |
| Mapa y conducción | `m6-minimap-race-final.png`, `m6-ghost.png`, `m6-rear.png`, `m6-wrong-way.png` |
| Tablet | `m6-tablet.png`, `m6-tablet-portrait.png` |
| Móvil vertical | `m6-mobile-menu.png`, `m6-mobile-launch.png`, `m6-mobile.png`, `m6-mobile-pause.png`, `m6-mobile-split.png`, `m6-mobile-podium.png` |
| Móvil horizontal | `m6-mobile-landscape-menu.png`, `m6-mobile-landscape.png`, `m6-landscape-podium.png` |
| Regresión | Las 59 vistas de M1–M5 enumeradas en las secciones anteriores |

Se revisaron las 80 capturas. El canvas tiene contenido, el piloto y las señales son legibles y los controles permanecen dentro del área visible. En pantalla partida se distinguen ambas cámaras y el separador queda detrás del semáforo.

Siguiente paso para Alex y Gemini. Auditar el diff, el informe y las capturas antes de marcar M6 como `verified` e integrar la rama. La tarjeta del Hub queda fuera de este hito.
