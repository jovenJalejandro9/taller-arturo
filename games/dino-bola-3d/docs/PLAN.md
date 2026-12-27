# ExecPlan — Dino Bola Tragona 3D

## Objetivo vigente

M3 añade relieve jugable, masa y bamboleo a las tres islas de cada nivel. Las tres dificultades, el Duelo y el Contrarreloj amplían el libro de M2. La campaña, los modos libres, el álbum y el audio sin locuciones siguen disponibles.

## Histórico de M2

M2 convierte los cinco mundos de V2 en un libro desplegable de cartulina. Conserva los 20 niveles de tres islas, un modo libre por mundo y el guardado existente. El contrato de M2 sustituye las indicaciones anteriores sobre arte y locuciones. Las mediciones por versión están en PROGRESS.md.

## Histórico de M1
Construir **Dino Bola Tragona 3D** completo y pulido: 3 niveles jurásicos + Modo Libre sin reloj, bola 3D que pega objetos y crece fluidamente a 60fps, controles 1-dedo para tablet, audio musical + voces de Arturo (ElevenLabs), guardado en `localStorage`, contrato `window.__GAME_DEBUG__` y verificación Playwright con capturas visuales.

## Decisiones de arquitectura
- Three.js para las geometrías estilizadas y Rapier para las consultas de contacto esférico. `FixedTimestepLoop` de `@arturo/game-core` ejecuta la simulación a 1/60 s, independiente del render.
- Limitar a ~45 los meshes pegados simultáneamente a la superficie de la bola (los más antiguos se reemplazan o se absorben con partículas al crecer) para rendimiento constante.
- Puerto Playwright exclusivo para este juego: **4271** (`http://127.0.0.1:4271/`).

## Decision Log

### M3 · 27 de diciembre de 2026

- Compartir una cuadrícula de alturas por isla entre Three.js y el motor de paso fijo. Cada celda se divide por la misma diagonal en ambos. Las orillas se aplanan para enlazar los puentes. Rapier mantiene los sensores en tres dimensiones a la altura de cada pieza. Las rampas se imprimen sobre la malla y se despeja el carril de obstáculos grandes.
- Aplicar la componente tangencial de la gravedad al rodar. Al salir por la cresta se conserva la velocidad vertical de subida. Las setas y los géiseres dan un impulso. En vuelo se integra la gravedad de 15,5 m/s², elegida para conservar saltos breves. La separación respecto al suelo regula la cámara y la sombra. El contacto comprime la bola y levanta polvo.
- Modelar la bola como un núcleo de masa proporcional al cubo del diámetro con carga en el borde. Usar el momento de inercia en la respuesta a los controles y amortiguar el desequilibrio en la dirección del último juguete grande. Se mantienen los 22 huecos visibles y se reutilizan las partículas.
- Conservar la clave `arturo_dino_bola_v2` y usar Peque por defecto en partidas anteriores. Peque mantiene la guía y la campaña sin reloj. Aventurero y Maestro eliminan la guía automática, añaden uno y dos objetivos por búsqueda, respectivamente, y hacen huir a las piezas móviles. Maestro aumenta el rebote y permite 225, 235, 245 o 255 segundos según la parada. En Maestro se repite el nivel completo para evitar reiniciar el reloj en cada isla. Libre siempre carece de reloj.
- Jugar los dos retos en la primera isla del Valle, accesible desde el principio. Los diámetros meta son 3, 3,6 y 4,2 m por dificultad. En Duelo gana quien llegue antes o quien absorba a los dos rivales. Las dos IA buscan piezas comestibles del mismo inventario y se orientan por distancia y tamaño. El HUD indica tamaño y rumbo de cada rival.
- Al elegir Contrarreloj se aceptan 90 segundos en cualquier dificultad. Contar pasos de simulación para detener el reloj al pausar y guardar los tres mejores tiempos de victoria por dificultad. Los retos no abren niveles ni conceden pegatinas.
- Exponer `setMode` (`campaign`, `free`, `duel`, `timeAttack`) y `setDifficulty` (`peque`, `aventurero`, `maestro`) directamente y mediante `triggerAction`. La prueba de Contrarreloj usa el joystick. El teletransporte permite repetir el mismo contacto con un gigante, una pendiente o un rival.
- Usar ANGLE con Metal en Chromium para las pruebas locales en macOS. El renderizado por CPU con SwiftShader agotó el tiempo de varias cargas WebGL. CI y las demás plataformas mantienen la configuración compartida. Dar 240 segundos de tiempo de ejecución a las pruebas con tres arranques o cuatro niveles de ayuda, igual que a los recorridos largos. Se conservan las comprobaciones y los límites del tiempo simulado.

### M2 · 27 de diciembre de 2026

- Compartir una carga del manifiesto entre el libro y el sonido. Decodificar los cinco anfitriones, el huevo y el cristal al arrancar. La portada permite tocar un mundo abierto directamente y «Jugar» abre el mapa con los totales de estrellas. Se mantienen los bloqueos de V2.
- Generar las fibras, estrías, pliegues y láminas de oro con semilla fija. El shader del suelo modifica la tinta del material estándar para conservar la iluminación, la niebla y las sombras de Three.js. La cámara de sombras sigue la zona de juego para no repartir la resolución entre las tres islas.
- Integrar empuje, fricción y rebote en el paso de 1/60 s compartido con la simulación. El choque devuelve la componente normal y conserva la tangencial. Tras el golpe se puede empujar para pasar. La colisión vuelve a activarse al alejarse, para que un obstáculo no bloquee a Arturo.
- Usar el desplazamiento efectivo tras limitar la posición y el radio al comenzar el paso para acumular el giro. La cara se orienta hacia el jugador. La recogida cuenta al entrar en el radio de Rapier y el objeto termina su salto visual en 11 pasos. Se reutilizan 22 posiciones sobre la esfera y un máximo de 48 partículas. La cámara usa un muelle con amortiguación crítica, adelanto limitado por tamaño y zoom logarítmico.
- Enviar la síntesis y las pistas por la salida común de Howler para que el silencio de GameAudio afecte también al rodamiento. Solo se reconocen bgm_world0 a bgm_world4 y bgm_win. Se usa el acompañamiento de Web Audio de cada mundo mientras falta la pista. Los hitos históricos conservan su descripción original.
- Medir el cuaternión en Modo Libre para aislar el movimiento recto de la corrección hacia objetivos. Usar el teletransporte solo para preparar un contacto reproducible con el triceratops. Las victorias siguen jugando las rutas con entradas del joystick.

### M1 · Histórico
- 2026-12-26: Diseño cerrado tras las 5 preguntas clave con Alex (3–5 años, dinosaurios, 3 niveles + Modo Libre, voces ElevenLabs).

- 2026-12-26 · La guía del repositorio exige Rapier para 3D. Sustituí la propuesta inicial de prescindir de WASM por sensores esféricos estáticos y una consulta de esfera creciente en el plano XZ. El movimiento y el rebote son deterministas, sin dinámica de cuerpos apilados. El puente calcula la altura de la bola a partir de su diámetro.
- 2026-12-26 · Cada partida regenera el nivel con la semilla de arranque y el número de mundo. Una fila de objetos accesibles junto al inicio permite aprender a rodar. Las estrellas corresponden a un tercio, dos tercios y toda la distancia entre 1 m y la meta. Se conserva el máximo de cada nivel al recoger y al ganar estrellas.
- 2026-12-26 · Modo Libre desde el menú abre el Valle. Tras ganar, conserva el nivel, el tamaño y los objetos pendientes. El crecimiento se suaviza después de la meta para mantener la cámara manejable. Al ganar el tercer nivel, «Volver a jugar» reinicia el recorrido en el Valle.
- 2026-12-26 · Las piezas de cada modelo comparten una geometría con colores por vértice. Objetos repetidos, sombras, destellos, partículas y estela se dibujan por instancias. La cara se mantiene orientada a la cámara y la colección gira con el desplazamiento, con un máximo de 45 mallas. El menú y la victoria reutilizan los modelos 3D con cámara ortográfica, paisaje SVG y controles DOM.
- 2026-12-26 · Playwright gestiona Vite directamente en el puerto 4271 y lo cierra al terminar. Las pruebas avanzan el reloj manualmente y usan eventos táctiles de Chromium para probar el arrastre.

## Surprises & Discoveries
- Al probar el contacto con el triceratops, el rebote conduce a una baya. La prueba aísla el contacto en el primer paso de simulación para comprobar que se mantiene el tamaño.
- El worktree enlaza `node_modules` del repositorio principal. La caché temporal de Vite en ese enlace necesitó ejecución autorizada fuera del sandbox.

## Decision Log · V2 (26 de diciembre)

El encargo V2-COMUN y V2 sustituye el objetivo de M1. Un solo hito para los 20 niveles de aventura, cinco finales y cinco zonas libres. Se conserva el puerto 4271 y la revisión previa al merge. Sin dependencias ni recursos remotos.

- Hacer tres islas por nivel. Cada una tiene dos búsquedas de distinta naturaleza y un destino. El tamaño ganado abre el puente hasta la siguiente. La brújula, las pistas en el suelo y la ayuda gradual siempre comparten el objetivo de juego.
- Resolver en un único motor de paso fijo tanto la partida de navegador como la medición en Node. Rapier consulta el escenario estático. Los objetivos animados y los seguidores se calculan sobre el plano de juego.
- Impedir que el azar bloquee el álbum. Cada primera victoria otorga dos dibujos únicos y cada jefe, un aspecto. Las estrellas miden las etapas, nunca se gastan. Separar el guardado de M1.
- Usar las voces del manifiesto con una cola que escucha el fin de cada audio, y componer los ambientes en Web Audio. Ilustrar el mapa y las pegatinas en SVG y modelar la partida con geometría local.

- Los recorridos de prueba mostraron que nueve piezas en cada grupo hacían demasiado parecidos los rescates, los saltos y los ritmos. Se distribuyen entre cinco y nueve según la acción, con premios aéreos, estallidos y sorpresas de marea.
- Limitar la colección visible a 22 juguetes y los destellos de contacto a 48 partículas. Combinar cada puente en una malla por instancias y descartar piezas fuera de la cámara antes de enviar las transformaciones.
- En modo libre se puede volver por ambos puentes y las piezas recogidas durante el paseo se regeneran. La victoria en aventura es el único evento que abre otra parada o entrega pegatinas.
- En Chromium las pruebas de recorrido agrupan el dibujo mientras el reloj sigue avanzando fotograma a fotograma. La entrada pasa por el joystick. El guion de duración en Node funciona sin DOM ni motores de dibujo o sonido.

## Decision Log · Revisión crítica V2

- Medir también el arrastre largo que activa turbo. Aplicar los mínimos tanto con ese gesto como con el normal. Comprobar inactividad, dirección fija, giros erráticos y arrastres intermitentes en el mismo motor.
- Conservar la ayuda entre objetivos y centrar más al cruzar. Guardar la entrega antes de cruzar el puente. Al volver, reanudar únicamente niveles pendientes y ofrecer el reinicio en pausa.
- Distinguir las rutas con manada, palmeras, construcción, eslalon y huellas. Premiar las recogidas en vuelo y dejar juguetes renovables en los cinco modos libres.
- Abrir el encuadre en la presentación y la persecución. Evitar que la flecha tape un objetivo cercano. Mantener el hito en revisión hasta comprobar las nuevas capturas y los E2E del orquestador.
