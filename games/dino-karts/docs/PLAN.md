# ExecPlan — Dino Mini-Karts

## Objetivo
M2 amplía la conducción asistida de M1 con dos cilindradas de conducción libre, seis circuitos, una copa de tres carreras, espejo y contrarreloj. El alcance y las verificaciones se mantienen en `milestones/M2.md` y `feature_list.json`.

## Hitos
Ver `feature_list.json`.

## Decision Log
- 2026-12-27: Proyecto inicializado desde plantilla (2d).
- 2026-12-27 — Phaser 3 gestiona las imágenes del manifiesto, la escena y el canvas. Un único `FixedTimestepLoop` avanza la simulación a 60 Hz y pide el render a Phaser. Con `testMode=true` solo se avanza a petición. Los identificadores de circuito y piloto empiezan en cero.
- 2026-12-27 — La maqueta se dibuja en proyección oblicua. La cartulina, los cantos, los puentes y las luces fijas se preparan una vez por carrera. El paralaje, las sombras de los karts y los recortes elevados se componen después. Se libera el tablero al salir o cambiar de circuito.
- 2026-12-27 — Las curvas Catmull-Rom se muestrean por distancia. Se integra la velocidad en los ejes longitudinal y lateral de la curva. La ayuda de dirección permite acabar sin intervenir. Tomar el interior acorta el recorrido y el ritmo de los rivales compensa parte de la desventaja del exterior.
- 2026-12-27 — Mantener el rayo o Espacio inicia el salto y la carga. Soltarlo dispara el turbo. Las flechas laterales o A/D giran. Se puede arrastrar para girar y tocar la sorpresa o usar W/S, arriba, abajo o Intro para activarla antes de los 2,5 s. Se añadieron pausa y silencio.
- 2026-12-27 — Rex, Chispa, Ola y Trini corresponden a los cuatro retratos del encargo. Cada circuito conserva su mejor resultado en `arturo_dino_karts_v1`. Ganar da tres estrellas y trofeo, el segundo puesto da dos y los demás una. El máximo conjunto es de nueve estrellas.
- 2026-12-27 — El sonido se desbloquea con un gesto. Web Audio genera motor, efectos y acompañamiento de respaldo. Se seleccionan automáticamente las pistas `bgm_track0..2` y `bgm_win` disponibles en el manifiesto.
- 2026-12-27 — Playwright inicia una instancia local de Vite en el puerto estricto 4274 y la cierra en `afterAll`. Se añadieron evidencias del salto, del menú vertical y de una curva con dos contactos táctiles simultáneos.

### M2 · 2026-12-27

- Los karts avanzan en coordenadas del mundo a 60 Hz. La proyección sobre segmentos próximos mide distancia firmada, carril y contactos. Así se puede circular en sentido contrario y pasar dos veces por el cruce del lago a alturas distintas. El sentido de la marcha se refleja en Espejo junto con las superficies y las bonificaciones.
- Peque conserva la asistencia, la activación a los 2,5 s y el ajuste de ritmo de los rivales. En Aventurero y Maestro se gira el morro con el teclado, los botones o el arrastre. El objeto se dispara al tocarlo o con W/S, arriba, abajo o Intro. En ambas cilindradas el ritmo de la IA es independiente de la vuelta. Maestro busca interiores y bandas de turbo.
- El agarre disipa la diferencia angular entre velocidad y orientación. El contravolante acelera la recuperación. El rebufo añade hasta un 9,5 % de velocidad punta. Las superficies sueltas frenan salvo en turbo. El impulso normal de los choques depende de las masas y conserva el momento. Escudo y Estrella aumentan la inercia efectiva y el rebote. La suspensión se comprime en función de la velocidad vertical al aterrizar.
- La copa empieza en el circuito elegido y sigue los dos siguientes, volviendo al primero después del sexto. Cada prueba reparte 10, 7, 4 y 1 puntos. En caso de empate decide el resultado más reciente. Al cruzar el jugador la meta cuentan las llegadas ya registradas y la distancia de los que siguen en pista. Se guarda la mejor medalla por cilindrada y circuito inicial.
- Las estrellas de M1 se amplían a seis posiciones, con un máximo de 18. Cada moneda incrementa un 1,2 % la velocidad punta hasta un máximo de diez monedas por carrera. El banco se abona al terminar las tres vueltas. Además del Clásico inicial, se pueden comprar Libélula, Cometa, Meteoro y Avispa por 10, 24, 45 y 65 monedas. La selección posterior es gratuita.
- La contrarreloj prescinde de rivales físicos y cajas. Cada combinación de pista y motor conserva el mejor tiempo y su recorrido. El fantasma interpola posición, ángulo y altura a partir de muestras de seis bytes a 10 Hz. Al alcanzar 6000 muestras se conserva una de cada dos y se duplica el intervalo para limitar el espacio utilizado.
- La maqueta reutiliza los fondos y recortes disponibles en el manifiesto. El puente proyecta sombra y se vuelve translúcido al pasar por debajo. La cámara anticipa el desplazamiento y sigue parte del salto para dejar espacio al piloto. Las siluetas de primer plano se desplazan a 1,3 veces la velocidad de la cámara. Las marcas conservan hasta 1700 segmentos por carrera.
- En el menú, el puente de depuración admite `setDifficulty` (`peque`, `aventurero`, `maestro`), `setMode` (`quick`, `cup`, `mirror`, `timeTrial`) y `selectChassis` (0 a 4) como métodos y mediante `triggerAction`. Playwright comprueba la interfaz y prueba las 72 combinaciones con el módulo de simulación cargado por Vite. El conductor de prueba solo suministra dirección.

## Surprises & Discoveries
- Phaser revocaba las URL temporales de sus texturas antes de poder usarlas en el DOM. El cargador `HTMLImageElement` permite reutilizar las imágenes y la prueba exige que se decodifiquen los retratos del menú y del podio.
- La animación de la sorpresa se aplica al icono para mantener fija la zona táctil. Las sombras se dibujan en una pasada previa a todos los pilotos, incluso durante los saltos.
- El primer atajo de playa se desplazó hacia la salida de la curva para evitar que el canto interior se cruzase en la zona de menor radio.
- M2 cambió los tiempos de paso por la primera banda, la tercera caja y la meta del volcán. Se ajustaron los instantes de muestreo de M1 y la longitud de los vectores de resultados. La revisión de capturas llevó a separar el rebufo del contador de monedas, dar más espacio a los puntos del podio y situar las monedas de la carretera inferior bajo el puente.
