# ExecPlan — Dino Mini-Karts

## Objetivo
Completar M1 según `milestones/M1.md` y el GDD. Arturo puede elegir piloto y circuito, conducir con uno o dos dedos durante tres vueltas y celebrar el resultado en el podio.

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

## Surprises & Discoveries
- Phaser revocaba las URL temporales de sus texturas antes de poder usarlas en el DOM. El cargador `HTMLImageElement` permite reutilizar las imágenes y la prueba exige que se decodifiquen los retratos del menú y del podio.
- La animación de la sorpresa se aplica al icono para mantener fija la zona táctil. Las sombras se dibujan en una pasada previa a todos los pilotos, incluso durante los saltos.
- El primer atajo de playa se desplazó hacia la salida de la curva para evitar que el canto interior se cruzase en la zona de menor radio.
