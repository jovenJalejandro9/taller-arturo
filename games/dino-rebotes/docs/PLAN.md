# ExecPlan · Dino Rebotes Mágicos V2

El contrato vigente es M3 en `feature_list.json` y [el encargo de M3](milestones/M3.md). La campaña sigue siendo la de V2. Las comprobaciones y tiempos se registran en [PROGRESS.md](PROGRESS.md).

## Decision Log

### M3 · 27 de diciembre de 2026

- Se usan los cinco teatros, los cinco anfitriones cosidos y los cuatro accesorios de papel ya aprobados. Phaser resuelve los identificadores en el manifiesto y omite los cuatro fondos históricos. El mapa y el juego comparten el encuadre. En vertical se conservan las esquinas con nueve regiones y se estrechan los laterales para dejar espacio a las fichas.
- El mapa sigue el orden de desbloqueo original. Cada punto de costura y su botón comparten coordenadas. El anfitrión mira al tablero desde la izquierda y el amigo elegido aparece a su lado como pegatina y viaja en la cesta. Se limpian fragmentos del recorte antes de dar a los 40 cromos su borde blanco. El grano de papel se genera una vez con semilla fija para el lienzo y el DOM.
- La simulación y los gestos conservan el tablero de 800 × 826, el paso de 60 Hz y los ocho subpasos. El eje del cañón sigue un arco alrededor del origen del tiro. La curva del puente queda bajo la línea de captura y los topes de latón señalan los dos rebotes de la cesta. La luz del último objetivo se proyecta en el teatro completo y los cinco bolsillos coinciden con los divisores físicos del bonus.
- Se precalculan las fichas, las sombras de las piezas y el puente. El tinte cambia el papel vegetal según su luminosidad y respeta el soporte kraft. Phaser pinta el último estado antes de cada fotograma, incluso si llegan varios movimientos del dedo o acciones de depuración entre dos imágenes.
- El foley reutiliza un búfer corto de ruido filtrado con semilla propia. Disparo, madera y cascada comparten el volumen y silencio de Web Audio. La retirada de fichas tiene una cola de notas independiente para que un combo simultáneo no agote su margen de programación. Se conservan las pistas estéreo opcionales por mundo, alias y fiesta y la síntesis original en su ausencia.

### M2 · 27 de diciembre de 2026

- Los mundos pintados corresponden a los niveles 1–8, 9–16 y 33–40. El lago y el bosque usan sus cuadrantes de `bg_vistas`. Se mantienen los 216 tableros, las ilustraciones y el guardado V2. La cascada añade muelles junto a la corriente y el cráter hace girar la constelación completa. El acompañante elegido sigue viajando en el cubo. Pip usa el anfitrión 41–45 de cada mundo.
- La guía clona el tablero y ensaya el tiro completo a 60 Hz con ocho subpasos. Se separan el tiempo transcurrido, el movimiento a escala y los rastros permanentes de las fichas del tiro. Los huevos dorados y cristales azules encendidos siguen desviando la bola sin volver a puntuar. A los 750 ms de atasco se liberan los obstáculos cercanos. Al aterrizar se retiran por orden cada 55 ms. Se reserva parte del límite de 5,5 s para la cascada y la caída de bonus, con margen para el acercamiento al último objetivo.
- Las piezas auxiliares suman 100 puntos, los huevos de oro 250 y los objetivos especiales y esmeraldas 500. Los mensajes muestran el incremento real. Solo el último impacto de la última cámara inicia la fiesta. El huevo que acierta cae en una de cinco cestas, se suma un único bonus y se guardan las tres estrellas tras la celebración. Se respetan los antiguos récords y premios.
- El zoom máximo es 1,42×, con el encuadre limitado a los bordes. El pulso y la música siguen el reloj real mientras la bola y la escena se mueven a 0,24×. Tras 65 ms de pausa de impacto se recupera el encuadre. En vertical la mascota ocupa la esquina libre del cañón. Los marcadores de móvil ceden su espacio a los avisos breves. El premio usa `overflow: clip` para que seleccionar el dino no desplace las estrellas.
- El acompañamiento y la fanfarria son originales. Web Audio sintetiza acordes, marimba y arpa en do mayor y fa lidio. Las pistas opcionales se resuelven desde el manifiesto por `bgm_world0`…`bgm_world4` o por paisaje (`bgm_cueva`, `bgm_cascada`, `bgm_lago`, `bgm_bosque`, `bgm_crater`) y `bgm_fever`. Se funden las fuentes durante unos 700 ms y se baja el acompañamiento al 22 % en cámara lenta. La síntesis permanece disponible si falta una pista o falla su decodificación.
- En depuración, `triggerLastTargetDrama` prepara el acercamiento al último objetivo de una cámara final real y deja que la física resuelva el impacto. `clearLevel` adelanta la demostración automática. Para comprobar ambos nombres de captura del cráter, `m2-level5-crater.png` muestra el apuntado y `m2-level3-crater.png` el imán en vuelo en el nivel 33. Se actualiza el verificador local del manifiesto según el encargo de M2.

### Historial de V2

- 2026-12-26. El encargo V2 cierra la referencia de rebotes y autoriza rehacer el juego sin repetir las preguntas. Se mantiene Phaser 3 en Canvas, con HUD DOM de UI Kit y una simulación independiente. El tablero lógico de 800 × 826 reserva espacio para el cañón y el cubo en las dos orientaciones.
- La física usa 60 pasos por segundo y cuatro subpasos de colisión. La guía comparte el integrador. El límite de 5,5 segundos por lanzamiento retira los vuelos atrapados sin penalización. Los portales tienen un periodo de salida protegido. La ayuda también está disponible para el bot.
- Cada trazo se muestrea con separación mínima. Se revisó una lámina de los 40 contornos y se corrigieron los menos legibles. Las tres rutas con poderes fijos completan cada fase. No hay una acción de victoria artificial en el puente.
- La primera prueba de cuatro cámaras quedó corta en 16 niveles con lluvia triple. Se añadió una constelación que se ilumina por orden, de nueve estrellas en la cascada y siete en los demás mundos. Es una misión jugable con el mismo integrador. Se eligió lluvia triple de inicio porque facilita los combos con un dedo.
- El progreso lo determina el primer nivel sin completar. Las estrellas miden destrezas opcionales. Se conservan las mejores marcas por separado y el premio inicial de cada cofre. No se toca el guardado de V1.
- Se conservaron las voces del manifiesto. El cargador compartido da las rutas a Howler. Su evento de fin permite serializar las frases y descartar instrucciones de la vista anterior. Los cinco acompañamientos originales se generan con WebAudio. La semilla rige efectos, variaciones musicales y premios.
- El modo de prueba admite `?testMode=true&seed=12345&level=40`, `loadLevel(1…40)`, `advanceTime`, `getState` y las acciones `aim`, `fire`, `selectPower`, `start`, `pause` y `home`. Playwright conserva el puerto 4272. El encargo reserva la ejecución al orquestador si el sandbox bloquea ese puerto.
- Revisión independiente del 26 de diciembre. Se corrige el conteo del relevo de estrellas. Se equilibra el gigante con una onda y el imán con dos enlaces. Se añaden duetos, rescates en círculo y dos cambios de giro por guardián. Hay 216 tableros. La guía ensaya el tiro en una copia del juego sin efectos.
- La ayuda aumenta por intentos y duración de fase. Ante inactividad completa el compañero enseña el gesto y puede terminar el nivel actual. Un toque le devuelve el control a Arturo. El nivel en curso se reanuda al inicio de su última fase para tolerar salidas accidentales. Los saltos de depuración cargan un nivel limpio.
- En móvil se separan las filas en vertical y se compensa la escala de los personajes al dibujar. La simulación y el gesto siguen usando el mismo tablero lógico. Las pruebas separan las tres campañas de referencia de las nueve de rescate y se conserva la revisión visual externa pendiente.

## Historial de M1


### Objetivo
Construir **Dino Rebotes Mágicos** completo y pulido con Phaser 3 (o canvas 2D de alta calidad dentro de Phaser 3) con física de rebotes determinista a paso fijo `1/60s`, 3 niveles jurásicos, 3 poderes visuales, cubo atrapa-huevos, *slow-motion* + confeti al ganar, audio musical pentatónico + voces de Arturo (ElevenLabs), guardado en `localStorage`, `window.__GAME_DEBUG__` y pruebas Playwright en puerto **4272**.

### Decisiones de arquitectura
- Simulación física de bolas y fichas con paso fijo (`1/60s`) y sub-pasos (4 substeps/frame) para evitar túneles y garantizar rebotes súper nítidos y 100% deterministas con `window.__GAME_DEBUG__.advanceTime(ms)`.
- Phaser 3 gestiona el renderizado, partículas, cámara (*shake* suave, *flash*), animaciones de fichas y fondos cargados desde `asset-manifest.json`.
- Puerto Playwright exclusivo: **4272** (`http://127.0.0.1:4272/`).

### Decisiones de M1
- 2026-12-26: Diseño cerrado tras las 5 preguntas clave con Alex (3–5 años, dinosaurios, 3 niveles, 3 poderes, sin pérdida frustrante, voces ElevenLabs).
- El 26 de diciembre de 2026 se eligió un tablero lógico de 800 × 720 sobre una textura Canvas de Phaser. El HUD de `@arturo/ui-kit` deja libres los laterales del tablero en horizontal y pasa arriba y abajo en vertical. Las ilustraciones SVG del menú se incluyen en el código. Los tres niveles comparten el fondo disponible y se distinguen por fichas, geometría, movimiento y parachoques.
- El apuntado táctil compensa la gravedad para facilitar los tiros lejanos. La guía simula el huevo central con el mismo integrador que el lanzamiento, incluida la rotación del cráter. En el puente de depuración, `aim` admite coordenadas del tablero o un ángulo en radianes desde la vertical hacia abajo.
- El poder elegido se aplica a cada tiro y se puede cambiar entre tiros. Las gemas verdes permiten al gigante atravesar fichas durante dos segundos, añaden dos huevos a la lluvia o amplían el alcance y la fuerza del imán durante dos segundos. Se limita la lluvia a nueve huevos simultáneos y cada tiro a 14 segundos para evitar esperas si un huevo queda atrapado.
- La victoria guarda tres estrellas y la mejor puntuación de cada nivel. Tras 0,85 segundos de cámara lenta se puede avanzar. Al terminar el cráter, «¡Otra vez!» vuelve a la cueva. Si el navegador bloquea el almacenamiento, se mantiene el progreso en memoria durante la sesión.
- `GameAudio.loadFromManifest()` usa el cargador compartido y devuelve el manifiesto para Phaser. Se reutiliza esa respuesta para el fondo. Las notas y la fanfarria se reproducen con los métodos de `GameAudio`.

### Surprises & Discoveries
- Las pruebas de agotamiento revelaron que el HUD debía distinguir entre el último huevo en vuelo y el rescate. La revisión móvil detectó un desplazamiento de los poderes. Ambos casos tienen cobertura de regresión.
- Playwright inicia Vite directamente con Node en el puerto 4272 para poder detener el proceso al finalizar. En el worktree, la caché temporal de Vite reside en el directorio compartido de dependencias.
