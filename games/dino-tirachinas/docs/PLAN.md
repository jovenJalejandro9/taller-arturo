# ExecPlan — Dino Tirachinas

## Objetivo
Arturo puede lanzar un dino con un dedo, tocar en vuelo para activar su poder y derribar los objetivos de nueve castillos de papel. El juego conserva las estrellas y siempre ofrece otra oportunidad. El encargo y la referencia visual están en `milestones/M1.md` y `art-reference-papercraft.jpg`.

## Hitos
- M1 abarca el juego, la campaña y la verificación visual. Los criterios y el estado de revisión están en `feature_list.json`.

## Decision Log
- 2026-12-27 — Proyecto inicializado desde plantilla (2d).
- 2026-12-27 — Phaser 3 presenta la escena en Canvas. Las piezas, los pliegues, la horquilla y los recortes de paralaje se dibujan sobre texturas reutilizables. Los fondos y los personajes se cargan desde el manifiesto con `HTMLImageElement` para poder compartirlos con el selector DOM.
- 2026-12-27 — El reloj de `@arturo/game-core` controla Matter a 60 Hz con `autoUpdate` desactivado. La cámara lenta acumula pasos al 35 % durante 180 ms sin variar el paso de integración. La gravedad vale 1,44 y la velocidad inicial compensa medio paso de gravedad para alinear la guía con Verlet.
- 2026-12-27 — Los soportes se colocan borde con borde y comienzan dormidos. La destrucción se procesa al terminar cada paso físico y despierta las piezas que pueden haber perdido apoyo. La explosión de TNT transmite impulso según distancia y masa.
- 2026-12-27 — Los nueve castillos se pueden elegir desde el principio. Bosque empieza con Rex, Cueva con Raptor y Volcán con Estego. Los tres se relevan en ese orden circular. El gesto mide el desplazamiento desde cualquier punto del tablero, con radio máximo de 144 unidades. Las flechas y el espacio permiten jugar con teclado.
- 2026-12-27 — El rescate repone tres turnos y preserva los daños del castillo. Hasta tres lanzamientos dan tres estrellas, hasta seis dan dos y a partir de siete siempre se consigue una. Se conserva el máximo de cada nivel en `arturo_dino_tirachinas_v1`. Jugar abre el primer castillo pendiente y vuelve al primero al completar el libro.
- 2026-12-27 — El sonido se habilita con el primer gesto. Web Audio genera los efectos y el acompañamiento hasta que el manifiesto ofrezca la pista `bgm_world0`, `bgm_world1`, `bgm_world2` o `bgm_win` correspondiente. No se han añadido dependencias ni archivos multimedia.
- 2026-12-27 — En el puente de depuración, niveles y mundos empiezan en 1. `pull` acepta desplazamientos `{dx, dy}` o `{x, y}`. La prueba de campaña solo usa gestos de tiro, poderes y rescates. La acción `clearLevel` queda para probar transiciones aisladas.

## Surprises & Discoveries
- Phaser liberaba las URL temporales de los sprites antes de que el selector pudiera mostrarlos. La carga mediante elementos de imagen mantiene las rutas del manifiesto disponibles para el DOM.
- Vite escribe sus temporales en el `node_modules` compartido del worktree. El build y Playwright necesitaron acceso a esa carpeta. Las pruebas arrancan Vite en `127.0.0.1:4275` y cierran el servidor al finalizar.
- El manifiesto de M1 contiene únicamente imágenes. Playwright prueba el cambio de pista y la vuelta al sintetizador con un WAV silencioso en memoria. La mezcla de las grabaciones Lyria queda pendiente de disponer de ellas.
