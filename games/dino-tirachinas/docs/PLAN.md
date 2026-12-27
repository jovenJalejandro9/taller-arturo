# ExecPlan — Dino Tirachinas

## Objetivo
Arturo puede elegir un dino, lanzarlo con un dedo y tocar en vuelo para activar su poder. El libro conserva las estrellas de los 24 castillos y ofrece partidas infinitas por semilla. Peque siempre ofrece refuerzos. Los encargos están en `milestones/M1.md` y `milestones/M2.md`. La referencia visual es `art-reference-papercraft.jpg`.

## Hitos
- M1 abarca el juego, la campaña y la verificación visual. Los criterios y el estado de revisión están en `feature_list.json`.
- M2 amplía los tres mundos, añade las dificultades y los castillos infinitos, y da peso a las piezas rotas, cuerdas, globos y balancines.

## Decision Log
- 2026-12-27 — Proyecto inicializado desde plantilla (2d).
- 2026-12-27 — Phaser 3 presenta la escena en Canvas. Las piezas, los pliegues, la horquilla y los recortes de paralaje se dibujan sobre texturas reutilizables. Los fondos y los personajes se cargan desde el manifiesto con `HTMLImageElement` para poder compartirlos con el selector DOM.
- 2026-12-27 — El reloj de `@arturo/game-core` controla Matter a 60 Hz con `autoUpdate` desactivado. La cámara lenta acumula pasos al 35 % durante 180 ms sin variar el paso de integración. La gravedad vale 1,44 y la velocidad inicial compensa medio paso de gravedad para alinear la guía con Verlet.
- 2026-12-27 — Los soportes se colocan borde con borde y comienzan dormidos. La destrucción se procesa al terminar cada paso físico y despierta las piezas que pueden haber perdido apoyo. La explosión de TNT transmite impulso según distancia y masa.
- 2026-12-27 — Los nueve castillos se pueden elegir desde el principio. Bosque empieza con Rex, Cueva con Raptor y Volcán con Estego. Los tres se relevan en ese orden circular. El gesto mide el desplazamiento desde cualquier punto del tablero, con radio máximo de 144 unidades. Las flechas y el espacio permiten jugar con teclado.
- 2026-12-27 — El rescate repone tres turnos y preserva los daños del castillo. Hasta tres lanzamientos dan tres estrellas, hasta seis dan dos y a partir de siete siempre se consigue una. Se conserva el máximo de cada nivel en `arturo_dino_tirachinas_v1`. Jugar abre el primer castillo pendiente y vuelve al primero al completar el libro.
- 2026-12-27 — El sonido se habilita con el primer gesto. Web Audio genera los efectos y el acompañamiento hasta que el manifiesto ofrezca la pista `bgm_world0`, `bgm_world1`, `bgm_world2` o `bgm_win` correspondiente. No se han añadido dependencias ni archivos multimedia.
- 2026-12-27 — En el puente de depuración, niveles y mundos empiezan en 1. `pull` acepta desplazamientos `{dx, dy}` o `{x, y}`. La prueba de campaña solo usa gestos de tiro, poderes y rescates. La acción `clearLevel` queda para probar transiciones aisladas.

### M2 · 2026-12-27

- Los 24 castillos están abiertos desde el principio. En el Bosque se aprende a quitar apoyos, hacer rodar pesos y cortar cuerdas. En la Cueva se enlazan cristales y mechas, luego se equilibran balancines y se pinchan globos. En el Volcán se combinan blindajes, rebotes y mecanismos. Los jefes de 8, 16 y 24 tienen tres veces la resistencia de un objetivo normal y protección de otras piezas.
- Peque da tres tiros y rescates de tres. Aventurero da cinco por intento y duplica la resistencia de los objetivos. Maestro da tres, cuatro en los jefes, y triplica la resistencia. Aventurero y Maestro refuerzan las estructuras un 18 % y un 52 %. Para tres o dos estrellas, los límites de tiros son 3/6, 2/3 y 1/2 respectivamente. Agotar los tiros en los dos retos abre Reintentar tras el derrumbe.
- La clave `arturo_dino_tirachinas_v1` conserva `stars` con los 24 máximos y añade `byDifficulty`, `difficulty` e `infiniteBest`. Las nueve puntuaciones antiguas corresponden a los castillos 1–3, 9–11, 17, 18 y 24 en Peque. Cada dificultad muestra su propio total sobre 72. Seis estrellas acumuladas desbloquean la estela dorada.
- Infinitos usa `SeededRng` independiente de las partículas. Dos módulos de anchura limitada comparten el suelo y conservan sus apoyos al variar altura, materiales y mecanismos. Avanzar suma 0x9e3779b9 a la semilla de 32 bits. Reiniciar repite el castillo desde racha cero. El récord es común y el modo no concede estrellas de campaña.
- La cola rota desde el héroe elegido. Se mantienen los tres sprites de M1 y se asignan los restantes a Huevo (picado con explosión al contacto) y Trini (impulso horizontal). Se puede elegir mientras el tirachinas está listo. El HUD distingue tiros y coronas y muestra un consejo tras la selección. La guía de tiro usa los bordes de los polígonos de Matter para tener en cuenta tejados y ruedas.
- Matter arranca con los cuerpos despiertos. El daño directo usa la componente normal del choque y la matriz de afinidad. Los contactos entre piezas por debajo de tres unidades por paso no dañan el papel durante el asentamiento. Cada viga larga de madera o piedra produce dos cuerpos de media longitud con velocidad lineal y angular heredada. El mismo proyectil no vuelve a romper las mitades recién creadas en ese turno.
- La cuerda se corta al cruzar el proyectil su segmento. El balancín gira sobre una unión de longitud cero. Cada globo compensa su peso y la mitad del peso de plataforma y pasajero. Se mantiene la gravedad de Matter durante todo el vuelo. El muelle de la goma se integra a 60 Hz. Los golpes fuertes detienen la física dos pasos (33 ms) antes de la cámara lenta.
- Los recortes de las esquinas avanzan a 1,3 veces la cámara. Las texturas de cada material se reutilizan por forma, tamaño y grado de grieta, con caché limitada para las partidas largas. Las reacciones de árboles y aves se animan aparte del fondo.
- El puente admite `selectHero`, `setDifficulty` y `startInfinite` con nombre o semilla, también como `{hero}`, `{difficulty}` o `{seed}`. `constraints` describe las uniones y sus extremos. `fragments` cuenta las mitades presentes y `bodies` permite consultar su movimiento, daño y forma.

## Surprises & Discoveries
- Phaser liberaba las URL temporales de los sprites antes de que el selector pudiera mostrarlos. La carga mediante elementos de imagen mantiene las rutas del manifiesto disponibles para el DOM.
- Vite escribe sus temporales en el `node_modules` compartido del worktree. El build y Playwright necesitaron acceso a esa carpeta. Las pruebas arrancan Vite en `127.0.0.1:4275` y cierran el servidor al finalizar.
- El manifiesto de M1 contiene únicamente imágenes. Playwright prueba el cambio de pista y la vuelta al sintetizador con un WAV silencioso en memoria. La mezcla de las grabaciones Lyria queda pendiente de disponer de ellas.
- En M2 el pasajero libre sobre una plataforma de globos introducía deriva vertical al resolver contactos. Sujetarlo con una articulación y elevar los puntos de amarre estabilizó el conjunto sin inmovilizarlo. Matter también reinicia la restitución de los cuerpos estáticos, así que se restablece la de la goma después de crearla.
- En los balancines el motor informa de velocidades instantáneas al resolver las cargas sobre el eje. Para comprobar el reposo se comparan la posición y el ángulo de cada pieza al cabo de siete y ocho segundos. También se limita el desplazamiento respecto al montaje original y se comprueba que las piezas conserven toda su resistencia.
