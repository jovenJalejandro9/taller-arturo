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

## V2 · 26 de diciembre de 2026 · Revisión y correcciones

Se sustituyeron las tres arenas de M1 por cinco islas, 15 fases y 90 misiones. Hay cuatro héroes, ocho poderes con tres rangos, 45 pegatinas, acompañantes, cofres, nido, elección de portales y cinco jefes. Cada mundo tiene arte vectorial, visitantes, música y comportamiento propios. Se incluyeron las 28 voces existentes, ayuda progresiva, pausa y reanudación por misión.

### Duración de juego

| Mundo | Fase | Recorrido de las seis misiones | Tiempo con Rex |
|---|---|---|---:|
| Pradera Soleada | 1 · El primer vuelo | Rescate → riego → cristales → estrellas → escolta → huevos | 221,33 s |
| | 2 · El picnic de Trini | Fruta → rescate → huevos → riego → estrellas → cristales | 218,73 s |
| | 3 · La fiesta de Tito | Riego → escolta → fruta → rescate → cristales → Tito Trébol | 178,52 s |
| Bosque de Helechos | 4 · Luces entre las hojas | Luciérnagas → cristales → riego → rescate → estrellas → escolta | 211,38 s |
| | 5 · El río de luciérnagas | Huevos → luciérnagas → escolta → fruta → rescate → estrellas | 212,25 s |
| | 6 · El baile de Luna | Cristales → riego → luciérnagas → huevos → rescate → Luna Luciérnaga | 198,93 s |
| Desierto de los Huesos | 7 · Huellas de gigante | Fósiles → escolta → rescate → estrellas → luciérnagas → cristales | 211,17 s |
| | 8 · El oasis perdido | Fruta → riego → fósiles → huevos → cristales → rescate | 211,60 s |
| | 9 · El tambor de Paco | Escolta → fósiles → estrellas → cristales → rescate → Paco Dunas | 186,87 s |
| Pico Helado | 10 · Patines de nube | Patinaje → hogueras → rescate → fósiles → estrellas → huevos | 219,87 s |
| | 11 · Refugio de estrellas | Hogueras → escolta → cristales → patinaje → luciérnagas → rescate | 226,20 s |
| | 12 · La aurora de Nina | Patinaje → hogueras → fruta → huevos → rescate → Nina Nevada | 207,03 s |
| Castillo del Rey Rex | 13 · Las llaves de oro | Portales → fósiles → cristales → escolta → luciérnagas → rescate | 201,85 s |
| | 14 · El salón de espejos | Cristales → patinaje → portales → estrellas → rescate → hogueras | 225,23 s |
| | 15 · La corona de la amistad | Rescate → portales → hogueras → cristales → escolta → Rey Rex | 192,65 s |

`node games/dino-heroe/scripts/sim-duration.mjs [héroe] [semilla]` recorre las 15 fases desde el principio. Usa la clase Battle del juego a 60 pasos por segundo. Elige el objetivo más próximo cada décima de segundo, mueve el dedo a un máximo de 360 px/s en un joystick de radio 48 px y lo suelta al abrir cartas. El disparo es automático. La prueba descuenta los menús y las celebraciones, comprueba los seis capítulos y los tres abrazos de cada jefe, y falla si el bot necesita ayuda. Límites de 150 a 360 s por fase y al menos 40 min en total.

| Héroe | Semilla | Tiempo activo | Fases dentro del intervalo |
|---|---:|---:|---:|
| 0 · Rex | 12345 | 52 min 3,62 s | 15/15 |
| 1 · Trini | 12345 | 52 min 5,82 s | 15/15 |
| 2 · Pipo | 12345 | 47 min 36,88 s | 15/15 |
| 3 · Brisa | 12345 | 52 min 5,25 s | 15/15 |

### Comprobaciones de la primera entrega

- `npm run build:assets -- dino-heroe` registró 29 archivos. FFmpeg decodificó los 28 MP3 completos sin error.
- `npm -w games/dino-heroe run check:v2` pasó el typecheck, el build, la simulación con Rex y `scripts/check-adventure.mjs`. Vite advierte del tamaño del JavaScript que incluye Phaser.
- El segundo script valida los 75 puntos de reanudación, cambios de héroe, las dos salidas del castillo, las 13 clases de misión, los ocho poderes, 45 dibujos diferentes, recuperación de datos corruptos y asistencia con el dedo parado o apuntando en sentido contrario.
- Se revisaron las cinco islas, los cuatro héroes, los cinco jefes, el catálogo y seis vistas de las órdenes de dibujo exportadas a SVG y PNG en `.codex-runs/dino-heroe-v2/art/`. Se corrigieron solapes con los visitantes, la flecha guía y el encuadre del jefe. Estas vistas son aproximaciones sin la interfaz HTML.
- Playwright descubre seis pruebas. La ejecución se detuvo al intentar escuchar en `127.0.0.1:4273` con `EPERM` antes de abrir la primera página. Quedan pendientes en el orquestador `npx playwright test games/dino-heroe/tests/e2e` y la inspección de capturas de navegador. La ruta es `$SHOT_DIR` o `.codex-runs/dino-heroe-v2/screenshots/`.
- La suite recorre portada, mapa, tacto, juego, pausa, cartas, victoria, desbloqueo, álbum, nido, persistencia, carga de audio y los cinco jefes en 1280×720, 1024×768, 768×1024 y 390×844. Comprueba también teclado, giro, mano de ayuda, reanudación y borrado para adultos. Quedan sin confirmar los controles en dispositivo, la composición HTML, la consola, la mezcla de audio y los 60 fps en tablet.

### Revisión independiente de V2

Las 6 pruebas originales pasaron fuera del sandbox según el orquestador. Se revisaron las 60 capturas de `.codex-runs/shots`. En móvil se cortaban regalos de los jefes y un rayo tapaba la cara del héroe. En horizontal los botones del final invadían el desfile. Se corrigieron cámara, orden de dibujo y espacios. Las vistas locales de dibujo sin DOM permitieron revisar los cinco nuevos escenarios de jefe. Queda comprobar en navegador el resultado combinado con el HUD.

La carta inicial podía dejar la fase parada indefinidamente. Antes de corregirlo, aun eligiendo las cartas al instante, el perfil errático no terminaba tres fases en 2.000 s. También se perdía el avance dentro de una misión y «Siguiente fase» podía borrar el guardado al repetir la anterior.

Con los cuatro héroes y la semilla 12345 se completaron 420 recorridos de las 15 fases. La tabla de campaña y los totales anteriores reflejan la revisión. El tiempo activo se coteja con el número de pasos. Los dos perfiles rápidos eligen al instante. Los otros cinco dejan las cartas abiertas y cuentan su espera en el límite de seis minutos.

| Entrada | Menor tiempo por fase | Mayor tiempo por fase |
|---|---:|---:|
| Joystick avaricioso | 163,43 s | 226,22 s |
| Dedo mantenido | 156,77 s | 221,55 s |
| Errática | 221,05 s | 313,18 s |
| Sin tocar | 238,82 s | 318,85 s |
| Hacia la izquierda | 237,32 s | 321,10 s |
| Recorrido corto del mando | 218,55 s | 307,38 s |
| Hacia la derecha | 218,40 s | 308,73 s |

- En verde `npm -w games/dino-heroe run check:v2` y `node games/dino-heroe/scripts/sim-duration.mjs N 12345` para N de 0 a 3. Vite mantiene el aviso de tamaño del paquete de Phaser.
- Se comprobaron 1.264 guardados, 125 de ellos con carta pendiente, los 75 guardados por capítulo, los cambios de héroe, ambos portales, globos, los cinco patrones táctiles y la gestión de errores y eventos tardíos de la cola de voces con un doble de Howler.
- La suite pasa de 6 a 9 pruebas. Comprueba también solapes, encuadre, inactividad hasta la victoria, recarga en cartas, repetición sin pérdida de progreso y globos en móvil horizontal de 844×390. Queda ejecutar la suite ampliada y revisar sus capturas con el orquestador. Pendientes la escucha y el rendimiento en tablet física.

## M2 · 27 de diciembre de 2026 · Libro de papel

Se han integrado los cinco escenarios, cinco dinos cosidos, el huevo y el cristal del manifiesto. En la arena se superponen el camino cosido, los decorados, sombras sensibles a la altura, luz de los poderes y helechos en primer plano. El héroe se inclina, da pasos con rebote y lleva una capa plegada con resorte. Los visitantes reaccionan al impacto de forma individual, con destello, retroceso, estrellas y confeti. El jefe regresa al centro tras cada abrazo.

Portada, mapa, nido, álbum, HUD, joystick, pausa, cartas y premios comparten cartulina crema y kraft, costuras y latón. Los corazones representan amistades y abrazos. Se han retirado todas las locuciones y su cola. Los impactos combinan papel, madera y un golpe grave. El acompañamiento original de Web Audio cambia con la isla. El manifiesto de esta entrega carece de MP3 musicales. La conmutación de las pistas opcionales de isla, jefe y victoria se ha verificado con un doble de Howler.

### Campaña y comprobaciones locales

- `npm -w games/dino-heroe run typecheck` terminó sin errores.
- `npm -w games/dino-heroe run build` terminó correctamente. Vite avisó del tamaño del paquete que contiene Phaser (1.620 kB antes de gzip).
- `node games/dino-heroe/scripts/check-adventure.mjs` comprobó 1.264 guardados, 125 con cartas pendientes, 75 puntos de reanudación antiguos, los dos portales, 13 tipos de misión, ocho poderes, 45 pegatinas distintas, cinco patrones de jefe y los 12 recursos de papel en disco. También verificó el aviso y el impacto retardado del meteorito.
- `node games/dino-heroe/scripts/sim-duration.mjs N 12345` pasó para N de 0 a 3. Se completaron 420 rutas de fase entre los cuatro héroes, siete perfiles de entrada y 15 fases. Se conservan las 90 misiones y la asistencia sin intervención. Con joystick, Rex completó la campaña en 52 min 18,73 s, Trini en 52 min 18,48 s, Pipo en 47 min 43,30 s y Brisa en 52 min 15,72 s.

### Playwright y revisión visual

- `SHOT_DIR="/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-heroe-M2/screenshots" npx playwright test games/dino-heroe/tests/e2e` pasó las 10 pruebas en Chromium en 3,1 min con Vite en el puerto 4273 y `?testMode=true&seed=12345`. Sin errores de consola, página, red ni WebGL. Se comprobó la carga de los 12 recursos, el movimiento, los dos pasos de destello, las pausas de impacto de tres y siete pasos, el retroceso y la atracción de los cristales.
- Se revisaron las 66 capturas en 1280×720, 1024×768, 768×1024, 390×844 y 844×390. Las cinco principales son `m2-menu.png`, `m2-world1-pradera.png`, `m2-upgrade.png`, `m2-boss.png` y `m2-tablet.png`. Se comprobó el encuadre de los cinco jefes, los controles de pausa y la distribución de las cartas. En `844x390-globos.png` la guía de fruta ya deja libres ambos globos visibles.
- M2 queda en `ready_for_review`. Para la revisión previa a la integración se recomienda probar el sonido y la fluidez en una tablet física. Las pruebas usaron tamaños de pantalla y entrada táctil de Chromium.

## M3 · 27 de diciembre de 2026 · Combate y Arena infinita

La portada permite elegir Peque, Aventurero o Maestro antes de entrar en la campaña o en Arena. Peque es inmortal y conserva el guía. Aventurero tiene cinco corazones y Maestro tres. Los círculos rojos anticipan el impacto. Se puede esquivar con el botón Dash, un doble toque o la barra espaciadora. En ambas dificultades con corazones, las cartas esperan al jugador y la derrota permite reintentar.

El retroceso mueve a los enemigos y puede derribar a la siguiente fila. Hay búmeranes que vuelven al héroe y cristales que rebotan. Cuatro parejas de poderes desbloquean evoluciones con aura. Los enemigos tienen nuevas siluetas y expresiones, el héroe gana una insignia, su sombra se encoge al elevarse y los helechos del primer plano se desplazan a 1,3×.

Arena cambia de oleada cada 15 s y llama a un minijefe cada minuto de juego activo. Los cofres completan evoluciones. Los récords de tiempo y puntos se guardan por dificultad. La primera prueba de dos minutos descubrió que el sonido del cofre de Arena también activaba la entrega de una pegatina. Se restringió esa entrega a los cofres de campaña.

### Verificación de la simulación

- `npm -w games/dino-heroe run typecheck` pasó sin errores. `npm -w games/dino-heroe run build` generó la versión de producción. Vite avisó del tamaño del paquete con Phaser, de 1.639,37 kB antes de gzip.
- `node games/dino-heroe/scripts/check-adventure.mjs` comprobó 1.272 guardados, 130 con carta pendiente, los 75 puntos antiguos, las 45 pegatinas, la vida al reanudar, las pistas opcionales sin locuciones y los 12 recursos de papel. En cada dificultad, la simulación de 360 s de Arena alcanzó la oleada 25, con seis minijefes, cinco cofres abiertos y las cuatro evoluciones.
- `node games/dino-heroe/scripts/sim-duration.mjs N 12345` pasó con N de 0 a 3. Se completaron 420 recorridos de fase en Peque con siete perfiles de entrada. Se mantienen los cinco mundos y las 90 misiones de las 15 fases. Con joystick, los tiempos de campaña fueron 52 min 18,58 s con Rex, 52 min 18,03 s con Trini, 47 min 43,35 s con Pipo y 52 min 17,82 s con Brisa.

### Playwright y revisión visual

- `SHOT_DIR="/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-heroe-M3/screenshots" npx playwright test games/dino-heroe/tests/e2e` pasó las 13 pruebas en Chromium en 5,7 min, con Vite en `127.0.0.1:4273` y `?testMode=true&seed=12345`. Sin errores de consola, página, WebGL ni carga de recursos. La ejecución requirió permiso para abrir el puerto local.
- Se comprobó el daño del mismo ataque con y sin dash, la separación de los rivales, la transmisión del golpe, la vuelta del búmeran, el rebote del cristal, las cartas manuales, la derrota y el reintento. Se verificaron los minijefes a los 60 y 120 s, el cofre, la recuperación del récord al recargar y el aislamiento de las pegatinas y del punto de reanudación. Se probó el segundo dedo con el joystick activo y el doble toque.
- Se revisaron las 77 capturas de `/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-heroe-M3/screenshots`, 11 de M3 y 66 de regresión. Las obligatorias son `m3-menu-modes.png`, `m3-dash-combat-boids.png`, `m3-evolution-upgrade.png`, `m3-survival-boss-telegraph.png` y `m3-tablet.png`. Se comprobó la legibilidad del héroe, las cartas, los avisos y el HUD, con los botones dentro de pantalla en 1280×720, 1024×768, 768×1024, 390×844 y 844×390.
- M3 queda en `ready_for_review`. Siguiente paso recomendado para Alex y Gemini antes de integrar en `main` — revisar el diff y las capturas, y probar el tacto, la fluidez y el sonido en una tablet física. La prueba táctil se hizo en Chromium.
