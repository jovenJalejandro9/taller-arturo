# ExecPlan — Súper Dino vs. Oleadas

## Objetivo
Construir **Súper Dino vs. Oleadas** completo y pulido con Phaser 3: 3 fases jurásicas + Jefe Final Mega-Spino, joystick flotante 1-dedo en tablet, 3 poderes automáticos mejorables (Rayo Jurásico, Escudo de Huevos, Meteoritos Arcoíris), imán de gemas, protección anti-frustración para 3–5 años, audio musical + voces de Arturo (ElevenLabs), guardado en `localStorage`, `window.__GAME_DEBUG__` y tests Playwright en puerto **4273**.

## Decisiones de arquitectura
- Simulación de movimiento, poderes, oleadas, jefe y colisiones con paso fijo `1/60s` (`FixedTimestepLoop` o tick controlado por `advanceTime(ms)` dentro de Phaser 3) para 100% determinismo con `?testMode=true&seed=12345`.
- Sprites/fondos IA cargados desde `asset-manifest.json` cuando existan, con arte vectorial Phaser nítido y expresivo para enemigos, proyectiles, partículas y el Mega-Spino.
- Puerto Playwright exclusivo: **4273** (`http://127.0.0.1:4273/`).

## Decision Log
- 2026-12-26: Diseño cerrado tras las 5 preguntas clave con Alex (3–5 años, dinosaurios, 3 fases + Jefe Mega-Spino, 3 poderes, voces ElevenLabs).
- 2026-12-26 — El combate usa un paso de 1/60 s y RNG reiniciado con la semilla al entrar en cada fase. Phaser 3 presenta los sprites y efectos en Canvas. El lado corto del mundo mide 720 unidades y el giro de pantalla conserva las posiciones relativas. El HUD y los menús usan el contenedor DOM de `@arturo/ui-kit`.
- 2026-12-26 — El manifiesto aporta una ilustración y seis voces. La ilustración sirve de base para los tres terrenos, con color, charcas y cristales para distinguirlos. Los personajes, los iconos y las escenas del selector son vectores propios generados en el juego. `GameAudio` reproduce las voces, los efectos y la fanfarria.
- 2026-12-26 — Cada fase es independiente y empieza con los tres poderes a nivel 1. La pradera termina a los 25 rivales o 45 s, el bosque a los 36 o 55 s y Mega-Spino entra tras 18 rivales o 24 s. El jefe tiene 48 puntos de vida. La pausa de mejora detiene todos los temporizadores y las opciones completas se desactivan.
- 2026-12-26 — Una victoria suma una estrella. Se guardan también las fases completadas, la mejor puntuación de cada una y el silencio en `arturo_dino_heroe_v1`. Si el navegador bloquea el almacenamiento, el progreso se conserva en memoria durante la sesión.
- 2026-12-26 — Playwright inicia y cierra Vite por API en 127.0.0.1, puerto 4273. La caché se queda en el juego para evitar escrituras en el enlace compartido de dependencias. Se usa entrada táctil de Chromium y se prueba el cambio de orientación. El puente añade `hit` para comprobar el rescate sin depender de contactos aleatorios.

## Surprises & Discoveries
- El fondo del menú dejaba franjas en tablet por la proporción del SVG. Se adaptó al viewport y se revisaron las capturas en las tres resoluciones. En vertical se apilan el título y Rex y se reserva espacio para la estrella de nivel.
- Durante una mejora, el tiempo solicitado por `advanceTime` deja de consumir invulnerabilidad. La prueba de rescate consulta el tiempo restante y resuelve las mejoras antes de simular otro golpe.

## Decision Log · V2 · 26 de diciembre de 2026

- Se ejecutó el encargo cerrado de V2-COMUN.md y V2.md en el worktree dedicado. La versión anterior queda como antecedente. El contrato de M1 permanece intacto.
- Las 15 fases tienen seis capítulos de objetivos encadenados. La victoria depende de completar la ruta y los abrazos. Se eliminaron la salida por tiempo y la cuota de rivales de M1. Las posiciones del mundo son independientes de la pantalla para conservar el recorrido al girar y poder simular el mismo juego en Node.
- Un toque sigue una pista, mantener sigue enlazando destinos y arrastrar da control directo. Se permiten elecciones de destino sin exigir precisión. El contacto con el jefe concede un escudo. Se guarda cada capítulo en una clave nueva, con opción de cambiar de dino al volver.
- Se eligieron mapas y personajes vectoriales locales para compartir la ilustración exacta entre navegador, álbum y nido. Las texturas se generan una vez. Los diálogos se encadenan al recibir el evento de fin de Howler. El reloj musical usa una semilla separada para que el audio no consuma el azar de los objetivos.
- El simulador comparte clases, radio del joystick y paso fijo con el juego. La verificación adicional recorre los puntos de guardado y ambas decisiones de portal. El permiso de escucha impidió Playwright. Según V2-COMUN.md, se deja la ejecución al orquestador y el hito en revisión.

## Decision Log · Revisión de V2

- La ayuda observa el gesto original. Si el propio guía acerca al héroe, mantiene el rumbo hasta que el niño vuelve a dirigirlo. En cartas, tras la pista a los ocho segundos, el guía elige a los diez. La pausa del jugador queda fuera de esta automatización.
- Se miden por separado el juego activo y el rescate con cartas incluidas. El joystick y el dedo mantenido deben superar los mínimos sin ayuda. Para los otros cinco perfiles se exige terminar cada fase en seis minutos, dejando todas las elecciones al juego.
- La misma clave admite los guardados por capítulo anteriores y los nuevos por objetivo. Repetir y después pulsar «Siguiente fase» reanuda el progreso de esa fase. Los visitantes y avisos temporales vuelven a aparecer al cargar.
- Los toques tienen respuesta inmediata sobre visitantes, globos y patrones de jefe. Los regalos requieren llegar caminando. Las segundas fases tienen globos musicales y las terceras anuncian su fiesta con banderines. Se ha reservado espacio para los regalos y el héroe según la dimensión útil menor de la pantalla.
