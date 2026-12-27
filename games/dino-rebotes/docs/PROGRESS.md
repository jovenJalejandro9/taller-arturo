# Progress — Dino Rebotes Mágicos

## M4 · 27 de diciembre de 2026

Implementado en `milestone/dino-rebotes-M4`. Estado `ready_for_review`. Los 40 niveles y 216 tableros de los cinco mundos conservan el libro, el álbum, los poderes y Extreme Fever. La simulación incorpora giro por roce, desviación Magnus, pivotes con muelle y escudos giratorios. Los cinco escenarios reaccionan a los combos y el anfitrión tiene una animación por poder.

El mapa permite elegir Peque, Aventurero o Maestro. Los dos últimos tienen reserva finita, derrota, reintento y récords propios. En Duelo se alternan tres tiros por jugador sobre el mismo tablero. Se puede compartir la pantalla o jugar contra Dino CPU. El rival espera su turno, simula disparos, apunta y lanza. La campaña y los duelos mantienen puntuaciones independientes. Las decisiones de equilibrio y las acciones del puente de depuración están en [PLAN.md](PLAN.md#decision-log).

### Verificación de M4

| Comando | Resultado |
| --- | --- |
| `npm -w games/dino-rebotes run typecheck` | Correcto, incluidos los tests. |
| `npm -w games/dino-rebotes run build` | Correcto. Vite avisa del tamaño del paquete principal con Phaser, 1619,21 kB y 389,81 kB gzip. |
| `node games/dino-rebotes/scripts/check-game.mjs` | 216 tableros, separación de escudos, 120 secuencias de ayuda, cinco finales, antiatasco, guía, pausa, guardado y 23 recursos del manifiesto. |
| `npm -w games/dino-rebotes run sim` | 480 recorridos superados en Peque. El bot de referencia tarda 64,05 min con lluvia, 68,46 con gigante y 69,50 con imán. El caso más lento de ayuda dura 155,85 s. |
| `SHOT_DIR=/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-rebotes-M4/screenshots npx playwright test games/dino-rebotes/tests/e2e` | 15/15 en Chromium con `?testMode=true&seed=12345` y Vite en 4272. Sin errores de consola, ejecución, red ni WebGL. Servidor cerrado. |

Se comprobó la aceleración lateral entre impactos, la inversión y amortiguación del muelle, la transferencia del escudo y la coincidencia entre guía y disparo. Las pruebas agotan las reservas, ganan con el último huevo de Maestro y comprueban el récord al recargar. En los dos duelos se comprueban el reparto de puntos, el cambio de turno tras la cascada y el final. El disparo de Dino CPU logra la puntuación que predijo la simulación incluso al interrumpir la puntería con una pausa.

Se revisaron 115 capturas de pantalla completa, 15 de ellas de M4. Se corrigieron el desbordamiento de la marca de selección, la esquina del primer plano, el salto de línea del turno y la duplicación del marcador de campaña en móvil. Los controles quedan fuera del área de tiro. Las cinco capturas del contrato están en la carpeta indicada por `SHOT_DIR`.

- `m4-menu-difficulty-duel.png`, `m4-duel-2p.png`, `m4-duel-cpu.png`, `m4-magnus-spring-board.png` y `m4-tablet.png` cubren menú, turnos, cálculo de la CPU, escudos en el cráter y tiro en tablet vertical.
- `m4-combo-1.png` a `m4-combo-4.png`, `m4-maestro-reintentar.png`, `m4-duel-final.png`, `m4-tablet-menu.png`, `m4-mobile-menu.png`, `m4-mobile-duel.png` y `m4-mobile-landscape.png` completan la inspección en 1280 × 720, 1024 × 768, 768 × 1024, 390 × 844 y 844 × 390.

El manifiesto sigue sin incluir pistas Lyria ni voces. Se probaron la síntesis, el foley, el silencio y el cambio de pista con la muestra estéreo silenciosa de los tests. Falta la revisión independiente de Alex y Gemini antes de integrar en `main`. Conviene probar la fluidez y el sonido en la tablet física.

## M3 · 27 de diciembre de 2026

Implementado en `milestone/dino-rebotes-M3`. Estado `ready_for_review`. Los cinco teatros, anfitriones cosidos y accesorios del manifiesto se usan en la partida y el libro. El mapa tiene costura dorada y pestañas de mundo. El HUD, la pausa, el álbum y el premio comparten cartulina, remaches y sombras. La fiesta abre un abanico plisado, con confeti y cinco bolsillos de bonus. Se conserva el guardado `arturo_dino_rebotes_v2` y la campaña de 40 niveles.

### Verificación de M3

| Comando | Resultado |
| --- | --- |
| `npm -w games/dino-rebotes run typecheck` | Correcto, incluidos los tests. |
| `npm -w games/dino-rebotes run build` | Correcto. Vite avisa del tamaño del paquete principal con Phaser, 1606,66 kB y 385,38 kB gzip. |
| `node games/dino-rebotes/scripts/check-game.mjs` | 216 tableros, 120 secuencias de ayuda, cinco finales, guía, pausa, antiatasco, progresión y 23 entradas del manifiesto. |
| `npm -w games/dino-rebotes run sim` | 480 recorridos superados. El bot de referencia tarda 65,23 min con lluvia, 68,50 min con gigante y 69,11 min con imán. El caso de ayuda más lento dura 155,37 s. |
| `SHOT_DIR="/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-rebotes-M3/screenshots" npx playwright test games/dino-rebotes/tests/e2e` | 10/10 en Chromium con semilla 12345 y puerto 4272. Sin errores de consola, ejecución, red ni WebGL. Servidor cerrado. |

Se revisaron 100 PNG del viewport completo en 1280 × 720, 1024 × 768, 768 × 1024 y 390 × 844. Se corrigieron la alineación de los medallones en vertical, las proporciones de la cesta, la iluminación durante el zoom y los fragmentos de cromos vecinos. El juego y los controles quedan visibles. Playwright comprueba también la carga de los 14 recursos de papel, la posición de la costura, el espacio del HUD, la guía, el gesto, la cascada, el bonus, la reanudación y el álbum completo.

- Las ocho capturas del contrato son `m3-menu.png`, `m3-world1-cueva.png`, `m3-world2-cascada.png`, `m3-world3-lago.png`, `m3-world4-bosque.png`, `m3-world5-crater.png`, `m3-fever.png` y `m3-tablet.png`.
- `m3-disparo.png`, `m3-triple.png`, `m3-iman.png`, `m3-huevo-gratis.png`, `m3-cascada-fichas.png` y `m3-ultimo-objetivo.png` muestran momentos del tiro. `m3-mapa-completo.png` y `m3-album-1.png` a `m3-album-5.png` usan una partida de prueba con los 40 cromos para inspeccionar cada ilustración.

El manifiesto actual carece de pistas Lyria. Se probó la síntesis, la emisión de muestras de foley y el silencio. La prueba de cambio de pistas decodifica un WAV estéreo silencioso en memoria. Queda la revisión independiente de Alex y Gemini antes de integrar en `main`. Conviene escuchar la mezcla y comprobar la fluidez en una tablet física.

## M2 · 27 de diciembre de 2026

Implementado en `milestone/dino-rebotes-M2`. Estado `ready_for_review`. Se conservan los cinco mundos, 40 niveles, 216 tableros, rescates, guardianes, cofres, álbum y la clave de progreso `arturo_dino_rebotes_v2`. Las cifras de duración y notas de audio de las secciones anteriores de desarrollo son históricas.

El apuntado y los tiros comparten la física a 60 Hz y ocho subpasos. Se han añadido giro y deformación del huevo, bordes elásticos, fichas iluminadas con cascada, efectos de los tres poderes, Pip reactivo y fondos por mundo. La última aproximación activa el zoom y la cámara lenta. Al completar la última cámara, la fiesta termina con una caída física en una de cinco cestas. Se guarda la puntuación con el bonus. El audio combina acompañamiento armónico, escalera de notas y fanfarria sin narración.

### Verificación de M2

| Comando | Resultado |
| --- | --- |
| `npm -w games/dino-rebotes run typecheck` | Correcto, incluidos los tests. |
| `npm -w games/dino-rebotes run build` | Correcto. Vite avisa del tamaño del paquete principal con Phaser, 1600,49 kB y 383 kB gzip. |
| `node games/dino-rebotes/scripts/check-game.mjs` | 216 tableros, 120 secuencias de ayuda, cinco finales, antiatasco, puntuación única, pausa, guía, progresión y nueve recursos del manifiesto. |
| `npm -w games/dino-rebotes run sim` | 480 recorridos superados. El bot de referencia tarda 65,23 min con lluvia, 68,50 min con gigante y 69,11 min con imán. El caso más lento de ayuda tarda 155,37 s. |
| `SHOT_DIR="/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-rebotes-M2/screenshots" npx playwright test games/dino-rebotes/tests/e2e` | 8/8 en Chromium, Vite 4272, semilla 12345. Sin errores de consola, red, ejecución ni WebGL. Se cerró el servidor al finalizar. |

Se revisaron 85 PNG de pantalla completa en `SHOT_DIR`. El mapa, la partida y los premios se ven completos en 1280 × 720, 1024 × 768, 768 × 1024 y 390 × 844. Se corrigió el recorte de las estrellas al elegir al guardián final y se añadió una comprobación de sus límites. Se comprobaron también el gesto mantenido, el primer rebote, la retirada escalonada, el cubo, la pausa de impacto, las cestas, el guardado y la reanudación.

- `m2-menu.png`, `m2-level1-cueva.png`, `m2-level2-cascada.png`, `m2-level5-crater.png` y `m2-level3-crater.png` muestran el mapa y los tres paisajes pintados.
- `m2-tablet.png`, `m2-huevo-gratis.png`, `m2-ultimo-objetivo.png`, `m2-fever-climax.png`, `768x1024-fiesta.png` y `390x844-fiesta.png` muestran el tiro, la captura y el final.

El manifiesto actual carece de pistas Lyria. Se probó la síntesis integrada y se usó un WAV estéreo silencioso en memoria para comprobar la decodificación y el cambio de fuentes. Queda la revisión independiente de Alex y Gemini antes de integrar en `main`. Conviene escuchar la mezcla y comprobar la fluidez en una tablet física.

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

## V2

26 de diciembre de 2026 · Rama `v2/rebotes` · Revisión independiente con correcciones. Falta que el orquestador ejecute la nueva spec y revise las nuevas capturas.

### Qué cambió en la revisión

- Las constelaciones contaban solo el blanco encendido. Cada acierto que activaba el siguiente se podía registrar como fallo. Ahora cuentan todas las estrellas pendientes y una sola se puede tocar. La guía calcula los rebotes con el mismo juego, incluidos los otros huevos de la lluvia.
- El gigante y el imán requerían demasiados tiros de limpieza. Ahora el golpe del gigante afecta a los vecinos y el imán enlaza objetivos. Se retiran los vuelos sin progreso y la ayuda aumenta por intentos y por tiempo de fase. El acompañante enseña el gesto a los 8 s, juega a partir de los 11 s y cede en cuanto se toca. Nunca pulsa Seguir.
- Hay 216 tableros en 40 niveles de cinco o seis fases. Alternan figuras, parejas de notas, ruedas, cometas, luces, dos tipos de rescate y constelaciones. Los cinco guardianes reaccionan y cambian de giro al completar cada grupo de cuatro plumas. Son 320 bebés, 40 pegatinas y 15 cofres por campaña.
- La primera partida sin completar guarda la entrada a cada fase. Mantiene puntuación, capturas, reserva, mejor combo, rescates y tiro de regalo tras una recarga. Una pulsación interrumpida suelta el control. Un fin de voz atrasado ya no puede liberar el turno de otra reproducción de la misma frase.
- Inspección de las 60 capturas anteriores de `.codex-runs/shots`. No se aprecian botones cortados en las cuatro resoluciones. En vertical la cueva perdía los bordes, el nombre del nivel desaparecía y en 390 × 844 sobraban dos franjas grandes. En algunos jefes los puntos de la guía cruzaban las letras del sueño. Se ha reencuadrado la cueva, separado el aviso del tablero, reforzado el contraste y distribuido el juego en unos 584 px de alto en móvil frente a 399. La comprobación visual de estos cambios sigue pendiente.

### Comprobaciones tras los cambios

| Comando o revisión | Resultado |
| --- | --- |
| `npm -w games/dino-rebotes run typecheck` | Correcto, incluidos los tests. |
| `npm -w games/dino-rebotes run build` | Correcto. Vite avisa del tamaño del paquete principal con Phaser, unos 1586 kB y 377 kB gzip. |
| `node games/dino-rebotes/scripts/check-game.mjs` | 216 tableros, límites y separación de las piezas, 120 secuencias de mala puntería, pausa, guía, reposición, cinco finales y 35 recursos locales. Guardado dañado, bloqueado, reanudación, borrado y desbloqueos con una estrella. |
| `npm -w games/dino-rebotes run sim` | 480 recorridos superados. Tres poderes, cuatro formas de jugar y cuarenta niveles. |
| Cola de voz | Se probaron con un dispositivo simulado la carga desordenada, las interrupciones, el fin tardío, la prioridad, el silencio y el paso a segundo plano. Falta escucha en tablet. |
| Playwright | El orquestador señaló cinco fallos por el aviso de lectura de píxeles. La nueva spec exceptúa únicamente ese aviso de rendimiento de Chromium. Conserva los demás avisos WebGL y todos los errores. Añade arrastre prolongado, reanudación y capturas del dueto, rescate, cielo y premio final. |

Quedan pendientes las E2E y las capturas posteriores a la revisión en 1280 × 720, 1024 × 768, 768 × 1024 y 390 × 844, además de medir los fps en tablet. Las cinco pruebas mantienen el puerto 4272 y el destino `SHOT_DIR`. No se ha iniciado servidor ni navegador en esta revisión.

### Duración de la campaña

El bot de referencia elige grupos o flores por alcance, sigue el objetivo durante 120 pasos a 60 Hz y mueve el dedo como máximo 420 unidades de tablero por segundo. El motor ejecuta el mismo `Game.tick()` que el juego. Tras el disparo solo se avanza hasta que acaba el vuelo o se completa el nivel. El contador de fotogramas se compara con el reloj de física y la celebración debe seguir a cero. No se suman menús, demostraciones ni pausas. Los tiros guiados incluyen regalos por captura y ayudas.

| Poder fijo | Total de referencia | Mínimo | Máximo | Guiados / tiros | Fallos |
| --- | ---: | ---: | ---: | ---: | ---: |
| Lluvia triple | 55 min 26,10 s | 61,27 s | 111,97 s | 169 / 713 | 31 |
| Imán arcoíris | 62 min 49,00 s | 71,55 s | 114,07 s | 125 / 870 | 97 |
| Huevo gigante | 61 min 39,72 s | 67,48 s | 113,98 s | 125 / 906 | 112 |

El bot errático apunta durante 2 a 4 s a puntos aleatorios con semilla fija. El de borde insiste en la esquina superior izquierda. El inactivo solo deja avanzar el motor desde el inicio del nivel. Los tres se miden por separado y fallan si tardan más de 180 s en un nivel. Es un margen de prueba interno. La experiencia real depende del ritmo de Arturo.

| Peor nivel de cada prueba | Lluvia | Imán | Gigante |
| --- | ---: | ---: | ---: |
| Errático | 131,82 s | 139,85 s | 135,80 s |
| Esquina | 127,63 s | 127,87 s | 135,08 s |
| Sin tocar | 122,23 s | 127,95 s | 136,97 s |

[Figuras de los 40 niveles](figuras-v2.png). Los tiempos de cada fila se redondean a centésimas.

### Cueva de Cristales

| Nivel | Figura | Dino | Cofre | Triple (s) | Imán (s) | Gigante (s) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| 1 | El corazón de la cueva | Brotito | — | 82,90 | 94,33 | 78,00 |
| 2 | La joya azul | Zafiro | Sí | 80,63 | 91,03 | 67,48 |
| 3 | La corona de rubíes | Rubí | — | 79,52 | 94,53 | 95,58 |
| 4 | El huevo de luna | Lila | — | 89,73 | 84,25 | 95,85 |
| 5 | Caracol de amatista | Pincho | Sí | 99,40 | 91,27 | 101,87 |
| 6 | Alas de cristal | Chispa | — | 79,47 | 114,07 | 113,98 |
| 7 | El lazo encantado | Chicle | — | 79,93 | 95,52 | 80,30 |
| 8 | El rey de la montaña | Cuarzo (jefe) | Sí | 111,97 | 107,45 | 100,00 |

### Cascada Jurásica

| Nivel | Figura | Dino | Cofre | Triple (s) | Imán (s) | Gigante (s) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| 9 | La doble ola | Flor | — | 68,05 | 100,33 | 103,60 |
| 10 | El sol que ríe | Solete | Sí | 80,83 | 100,05 | 79,10 |
| 11 | Viaje en velero | Miel | — | 84,65 | 102,37 | 109,92 |
| 12 | La piña | Fresa | — | 84,80 | 94,08 | 93,02 |
| 13 | La hoja viajera | Pluma | Sí | 75,37 | 112,18 | 106,02 |
| 14 | Fuente de colores | Dalia | — | 81,60 | 86,42 | 88,32 |
| 15 | Palmeras bailarinas | Mango | — | 77,15 | 104,48 | 97,53 |
| 16 | El gigante del río | Coco (jefe) | Sí | 89,78 | 102,57 | 107,37 |

### Lago de las Burbujas

| Nivel | Figura | Dino | Cofre | Triple (s) | Imán (s) | Gigante (s) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| 17 | El gran pez | Ola | — | 86,38 | 106,60 | 81,42 |
| 18 | La concha cantora | Nácar | Sí | 79,92 | 92,72 | 72,72 |
| 19 | Medusa bailarina | Buzo | — | 86,90 | 92,62 | 109,95 |
| 20 | Estrella de mar | Coral | — | 74,52 | 76,03 | 86,40 |
| 21 | El ancla dorada | Faro | Sí | 86,60 | 102,12 | 99,72 |
| 22 | La ballena bebé | Brisa | — | 92,87 | 106,17 | 101,87 |
| 23 | Rizos de caballito | Rizo | — | 93,97 | 95,97 | 81,20 |
| 24 | La reina del arrecife | Perla (jefe) | Sí | 79,18 | 107,78 | 108,55 |

### Bosque Nocturno

| Nivel | Figura | Dino | Cofre | Triple (s) | Imán (s) | Gigante (s) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| 25 | Luna de miel | Noche | — | 68,25 | 71,55 | 83,48 |
| 26 | La seta de las hadas | Seta | Sí | 79,25 | 83,50 | 86,43 |
| 27 | El búho | Duende | — | 72,93 | 98,43 | 101,55 |
| 28 | El árbol de luces | Ámbar | — | 63,95 | 72,65 | 82,63 |
| 29 | Dos cerezas | Mora | Sí | 97,13 | 88,15 | 103,42 |
| 30 | Murciélago feliz | Violeta | — | 61,27 | 76,90 | 73,83 |
| 31 | El candil | Lucero | — | 66,90 | 88,23 | 73,45 |
| 32 | El guardián alado | Ónix (jefe) | Sí | 83,22 | 102,50 | 103,50 |

### Cráter de las Estrellas

| Nivel | Figura | Dino | Cofre | Triple (s) | Imán (s) | Gigante (s) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| 33 | El volcán arcoíris | Lumbre | — | 89,38 | 93,98 | 102,27 |
| 34 | Planeta anillado | Cosmo | Sí | 105,45 | 95,85 | 94,57 |
| 35 | El copo de hielo | Nieve | — | 88,32 | 83,17 | 89,28 |
| 36 | Despegue lunar | Astro | — | 72,12 | 82,52 | 73,17 |
| 37 | La llama mágica | Menta | Sí | 83,47 | 93,20 | 100,57 |
| 38 | Cometa veloz | Rayo | — | 77,60 | 83,52 | 85,60 |
| 39 | Dragón de las nubes | Neblina | — | 89,12 | 97,17 | 87,08 |
| 40 | El corazón del cráter | Solán (jefe) | Sí | 101,63 | 102,75 | 99,13 |
