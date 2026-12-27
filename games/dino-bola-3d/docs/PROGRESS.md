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

## 26 de diciembre de 2026 · Revisión crítica de V2

| Mundo | Niveles y segundos con turbo | Mecánica y final |
| --- | --- | --- |
| Valle de Huevos | 1. El primer nido · 127,78 / 2. Setas hasta el cielo · 127,72 / 3. La gran estampida · 147,98 / 4. Trufa y el arcoíris · 160,17 | Huevos, nidos, setas, fruta en el aire y una manada de triceratops que corre y se une a la fila. Trufa gira a la derecha. |
| Selva de Palmeras | 5. El río cantor · 130,03 / 6. Palmeras bailarinas · 143,93 / 7. El templo flotante · 152,75 / 8. El baile de Tambor · 133,68 | Corriente, tambores, palmeras que se sacuden y sueltan fruta y tótems magnéticos. Tambor cambia de ritmo. |
| Playa de las Conchas | 9. La marea rosa · 157,42 / 10. Pinzas a la carrera · 180,37 / 11. Castillos de arena · 163,68 / 12. Coral y las olas · 173,35 | Olas con conchas, cangrejos, perlas y cubos que levantan castillos y esparcen estrellas de mar. Coral sigue una curva ondulada. |
| Montaña de Nieve | 13. Bolas de algodón · 153,53 / 14. La cueva de cristal · 156,77 / 15. La pista de hielo · 147,72 / 16. El abrazo de Pompón · 157,65 | Crecimiento al rodar, pinos, deslizamiento y eslalon entre banderines con caminos de cristales. Pompón gira a la izquierda. |
| Volcán de Gigantes | 17. Despierta, volcán · 114,40 / 18. La fuente de fuego · 136,18 / 19. Huellas gigantes · 138,35 / 20. La corona de Candela · 142,50 | Lava, géiseres, chispas y huellas que despiertan pequeños tiranosaurios. Candela cierra el viaje con la espiral más rápida. |

- La asistencia original empezaba de cero tras cada acierto. En el primer nivel, el bot sin entrada tardaba 673,7 s. Con la derecha fija ningún nivel terminó en 900 s. La nueva ayuda mide cuánto contribuye el dedo, mantiene la dirección entre recogidas y centra la bola en los puentes. Se corrigieron saltos de posición al cruzar y la corriente lateral de la selva en las orillas.
- Rayo con recarga y arrastre largo a un dedo. Cinco recogidas en vuelo activan arcoíris, turbo e imán. Cada modo libre conserva juguetes especiales renovables. Los objetos que se comieron en la campaña también se regeneran al continuar en libre.
- Se guarda la isla al ganar la estrella, antes del cruce. Reanudar una parada pendiente parte de la siguiente isla. Repetir desde pausa empieza en la primera sin borrar estrellas. Los eventos tardíos de audio se filtran por identificador de reproducción.
- Revisadas las 108 capturas previas de `.codex-runs/shots`. La barra tapaba al gigante en tablet, el móvil lo recortaba y al comenzar la persecución quedaba fuera de plano. También había una flecha sobre el objetivo y el botón de mapa fuera de su fila en pausa. Se ajustaron cámara, señales, pausa, paisaje y premios. La proyección de los jefes se comprobó en Node en cinco tamaños. Falta inspección de capturas posteriores.
- Pasaron typecheck, build y la simulación de 20 niveles con seis controles y semillas 12345, 1, 77, 420, 87654321 y 20261226. **720 recorridos**. Con 12345, turbo 49 min 5,97 s, normal 56 min 7,15 s. En las seis semillas el peor caso asistido duró 264,33 s. La simulación rechaza saltos, detenciones largas del bot avaricioso, niveles incompletos y tiempos fuera del contrato.
- Un recorrido de integración en Node con DOM, audio y salida gráfica simulados completó las 20 paradas, 40 pegatinas, cinco desbloqueos y cinco modos libres. Vite avisa del tamaño del módulo principal de Three.js y Rapier.
- Ampliadas las pruebas de Playwright en 4271 con reanudación, ayuda, campaña completa, retos, límites del HUD, voces, encuadre y móvil horizontal. Quedan para el orquestador la ejecución E2E y las capturas nuevas. Pendientes escucha y rendimiento en tablet física. El hito sigue en revisión.

## 27 de diciembre de 2026 · M2 · Libro desplegable

- Portada y mapa con los cinco anfitriones cosidos. El libro, los rótulos, los botones, el álbum y la celebración comparten la textura de cartulina. La victoria muestra al protagonista en 3D sobre un abanico, las tres estrellas, las pegatinas obtenidas y las dos opciones para continuar.
- Las tres islas de cada nivel usan texturas procedurales, mapas de relieve, iluminación cálida con sombras PCF suaves y niebla exponencial. Hay follaje plegado con viento, nubes, luces en la orilla, agua y lava con pliegues animados.
- Giro de la esfera por cuaterniones, inercia, retroceso elástico sin pérdida, tirón magnético con salto de las piezas y cámara con muelle. El turbo aumenta el empuje y el campo de visión gradualmente y deja cintas y confeti. Siguen disponibles el arrastre a un dedo, teclado, ayudas, puntos de control, cinco modos libres, 40 pegatinas y seis aspectos. Se mantiene la clave arturo_dino_bola_v2.
- Eliminadas las locuciones y su cola del juego. La recogida combina madera, cartón y arpa según el tamaño. El rodamiento se modula por velocidad. Se añadieron el rebote, el soplido de papel y las fanfarrias con Web Audio.
- El manifiesto de esta versión contiene siete sprites y ninguna pista. Una comprobación adicional con Playwright sustituyó la respuesta del manifiesto en memoria e inyectó dos MP3 estéreo de silencio. Chromium inició bgm_world0 en bucle y bgm_win una vez, y utilizó síntesis al cargar la selva sin MP3. Los ficheros del juego no incluyen esas muestras de prueba.
- `node games/dino-bola-3d/scripts/sim-duration.mjs` pasó con 12345, 1, 77, 420, 87654321 y 20261226. Fueron 720 recorridos con seis patrones de entrada. Con 12345 la campaña sumó 49 min 13,53 s con turbo y 55 min 58,65 s con control normal. Los 20 niveles terminaron con ambos controles y con los cuatro patrones asistidos para cada semilla.
- Pasaron `npm -w games/dino-bola-3d run typecheck` y `npm -w games/dino-bola-3d run build`. Vite avisa del tamaño del módulo principal de Three.js y Rapier (2,70 MB minificado).
- Playwright en 4271 con `?testMode=true&seed=12345`. La prueba de choque ahora espera a que se peguen las piezas en vuelo antes de comparar el inventario. En otra pasada se interrumpió la conexión con Vite. Los cuatro casos afectados pasaron al repetirlos con `--last-failed`. La ejecución final completa pasó las 16 pruebas en 6,1 minutos sin errores de consola, red ni WebGL.

```bash
SHOT_DIR="/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-bola-3d-M2/screenshots" caffeinate -i npx playwright test games/dino-bola-3d/tests/e2e --trace off
```

- Revisadas en esa carpeta `m2-menu.png`, `m2-world1-valle.png`, `m2-world2-selva.png`, `m2-world5-volcan.png`, `m2-win.png` y `m2-tablet.png`. Las capturas muestran el diorama iluminado y el objetivo despejado, con el medidor y los controles dentro del marco. También se revisaron `m2-turbo.png` y `m2-rebote.png`. Se corrigió la posición de los cierres sobre las tarjetas y la alineación de los botones de pausa. Playwright comprueba que los nombres de los cinco mundos quedan libres en portada y mapa a 1280×720, 1024×768, 768×1024, 390×844 y 844×390.
- M2 queda en `ready_for_review`. Gemini y Alex revisarán el diff, el informe y las capturas antes de integrar. Quedan por medir los FPS y escuchar la mezcla en una tablet física.

## 27 de diciembre de 2026 · M3 · Relieve, dificultades y retos

- Los cinco mundos comparten el nuevo terreno. Los contactos de Rapier, las señales, los juguetes y la bola siguen las alturas de la malla. El rodamiento responde al desnivel, la masa y las piezas recogidas. Se añadieron saltos balísticos, sombra de contacto, compresión y polvo al caer, además de empuje de gigantes, vibración de juguetes y contraste entre cartón, oro y celofán.
- El libro permite elegir Peque, Aventurero o Maestro y guarda la selección. Los dos últimos exigen búsquedas más largas, con piezas que escapan y sin corrección automática. Maestro añade choques más fuertes y límite de tiempo a la campaña. Se conservan las cinco zonas libres, las 40 pegatinas, los aspectos y el audio táctil sin locuciones.
- Duelo enfrenta a dos bolas rivales que buscan y recogen piezas del escenario y se pueden absorber al superarlas en tamaño. Contrarreloj permite 90 segundos para alcanzar la meta. Hay reintento y clasificación local de los tres mejores tiempos de cada dificultad. La pausa congela la simulación.
- El puente de desarrollo y prueba expone `difficulty`, `mode`, `terrainHeight`, `vy`, `massInertia`, `wobble`, `rivals`, `timer`, `setDifficulty` y `setMode`. Se añadieron también altura sobre el suelo, aterrizajes, resultado y récords.
- `node games/dino-bola-3d/scripts/sim-duration.mjs` pasó en Peque con semilla 12345. Los 20 niveles terminaron con los seis controles (120 recorridos). La campaña sumó 52 min 39,30 s con turbo y 58 min 48,15 s con arrastre normal. En una simulación adicional del mismo motor, el joystick con turbo completó las 20 paradas en Maestro dentro del límite de cada una.
- Pasaron el typecheck y la compilación. Vite mantiene el aviso por tamaño del módulo principal de Three.js y Rapier (2,72 MB minificado).
- En Chromium con SwiftShader hubo esperas de más de 100 s al recrear WebGL. La primera pasada terminó con 19 de 20 casos y en la segunda se repitieron los tiempos de espera. Tras comprobar el Valle en Metal, se activó ese motor en las pruebas locales de macOS. Se amplió el tiempo de ejecución de los dos casos de reanudación y ayuda, manteniendo sus aserciones. La verificación final completa pasó las **20 pruebas en 5,6 minutos** en el puerto 4271 con `?testMode=true&seed=12345`, sin errores de ejecución, consola, red ni WebGL.

```bash
npm -w games/dino-bola-3d run typecheck
npm -w games/dino-bola-3d run build
SHOT_DIR="/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-bola-3d-M3/screenshots" caffeinate -i npx playwright test games/dino-bola-3d/tests/e2e --trace off
```

- Revisadas las cinco capturas obligatorias en esa carpeta (`m3-menu-modes.png`, `m3-hills-ramps.png`, `m3-duel-rivals.png`, `m3-time-attack.png` y `m3-tablet.png`). También se revisaron `m3-air.png`, `m3-landing.png`, `m3-records.png` y `m3-time-{390,768,844}.png`. El aro se adaptó al relieve para que las cuestas no lo corten. La bola, las rivales, la meta y el reloj son legibles y los controles quedan dentro de la pantalla en las cinco resoluciones.
- M3 queda en `ready_for_review`. Siguiente paso para Gemini y Alex, revisar el diff, el informe y las capturas antes de integrar. La prueba táctil fue emulada. Quedan la escucha y la medición de fluidez en una tablet física.
