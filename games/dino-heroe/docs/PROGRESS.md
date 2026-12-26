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

## V2 · 26 de diciembre de 2026 · Pendiente de revisión en navegador

Se sustituyeron las tres arenas de M1 por cinco islas, 15 fases y 90 misiones. Hay cuatro héroes, ocho poderes con tres rangos, 45 pegatinas, acompañantes, cofres, nido, elección de portales y cinco jefes. Cada mundo tiene arte vectorial, visitantes, música y comportamiento propios. Se incluyeron las 28 voces existentes, ayuda progresiva, pausa y reanudación por misión.

### Duración de juego

| Mundo | Fase | Recorrido de las seis misiones | Tiempo con Rex |
|---|---|---|---:|
| Pradera Soleada | 1 · El primer vuelo | Rescate → riego → cristales → estrellas → escolta → huevos | 220,33 s |
| | 2 · El picnic de Trini | Fruta → rescate → huevos → riego → estrellas → cristales | 218,48 s |
| | 3 · La fiesta de Tito | Riego → escolta → fruta → rescate → cristales → Tito Trébol | 181,98 s |
| Bosque de Helechos | 4 · Luces entre las hojas | Luciérnagas → cristales → riego → rescate → estrellas → escolta | 212,53 s |
| | 5 · El río de luciérnagas | Huevos → luciérnagas → escolta → fruta → rescate → estrellas | 212,40 s |
| | 6 · El baile de Luna | Cristales → riego → luciérnagas → huevos → rescate → Luna Luciérnaga | 201,62 s |
| Desierto de los Huesos | 7 · Huellas de gigante | Fósiles → escolta → rescate → estrellas → luciérnagas → cristales | 208,22 s |
| | 8 · El oasis perdido | Fruta → riego → fósiles → huevos → cristales → rescate | 210,15 s |
| | 9 · El tambor de Paco | Escolta → fósiles → estrellas → cristales → rescate → Paco Dunas | 191,53 s |
| Pico Helado | 10 · Patines de nube | Patinaje → hogueras → rescate → fósiles → estrellas → huevos | 222,90 s |
| | 11 · Refugio de estrellas | Hogueras → escolta → cristales → patinaje → luciérnagas → rescate | 225,63 s |
| | 12 · La aurora de Nina | Patinaje → hogueras → fruta → huevos → rescate → Nina Nevada | 209,52 s |
| Castillo del Rey Rex | 13 · Las llaves de oro | Portales → fósiles → cristales → escolta → luciérnagas → rescate | 200,65 s |
| | 14 · El salón de espejos | Cristales → patinaje → portales → estrellas → rescate → hogueras | 227,15 s |
| | 15 · La corona de la amistad | Rescate → portales → hogueras → cristales → escolta → Rey Rex | 198,03 s |

`node games/dino-heroe/scripts/sim-duration.mjs [héroe] [semilla]` recorre las 15 fases desde el principio. Usa la clase Battle del juego a 60 pasos por segundo. Elige el objetivo más próximo cada décima de segundo, mueve el dedo a un máximo de 360 px/s en un joystick de radio 48 px y lo suelta al abrir cartas. El disparo es automático. La prueba descuenta los menús y las celebraciones, comprueba los seis capítulos y los tres abrazos de cada jefe, y falla si el bot necesita ayuda. Límites de 150 a 360 s por fase y al menos 40 min en total.

| Héroe | Semilla | Tiempo activo | Fases dentro del intervalo |
|---|---:|---:|---:|
| 0 · Rex | 12345 | 52 min 21,13 s | 15/15 |
| 1 · Trini | 12345 | 52 min 21,15 s | 15/15 |
| 2 · Pipo | 12345 | 47 min 51,25 s | 15/15 |
| 3 · Brisa | 12345 | 52 min 15,35 s | 15/15 |

### Comprobaciones

- `npm run build:assets -- dino-heroe` registró 29 archivos. FFmpeg decodificó los 28 MP3 completos sin error.
- `npm -w games/dino-heroe run check:v2` pasó el typecheck, el build, la simulación con Rex y `scripts/check-adventure.mjs`. Vite advierte del tamaño del JavaScript que incluye Phaser.
- El segundo script valida los 75 puntos de reanudación, cambios de héroe, las dos salidas del castillo, las 13 clases de misión, los ocho poderes, 45 dibujos diferentes, recuperación de datos corruptos y asistencia con el dedo parado o apuntando en sentido contrario.
- Se revisaron las cinco islas, los cuatro héroes, los cinco jefes, el catálogo y seis vistas de las órdenes de dibujo exportadas a SVG y PNG en `.codex-runs/dino-heroe-v2/art/`. Se corrigieron solapes con los visitantes, la flecha guía y el encuadre del jefe. Estas vistas son aproximaciones sin la interfaz HTML.
- Playwright descubre seis pruebas. La ejecución se detuvo al intentar escuchar en `127.0.0.1:4273` con `EPERM` antes de abrir la primera página. Quedan pendientes en el orquestador `npx playwright test games/dino-heroe/tests/e2e` y la inspección de capturas de navegador. La ruta es `$SHOT_DIR` o `.codex-runs/dino-heroe-v2/screenshots/`.
- La suite recorre portada, mapa, tacto, juego, pausa, cartas, victoria, desbloqueo, álbum, nido, persistencia, carga de audio y los cinco jefes en 1280×720, 1024×768, 768×1024 y 390×844. Comprueba también teclado, giro, mano de ayuda, reanudación y borrado para adultos. Quedan sin confirmar los controles en dispositivo, la composición HTML, la consola, la mezcla de audio y los 60 fps en tablet.
