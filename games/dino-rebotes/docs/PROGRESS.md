# Progress — Dino Rebotes Mágicos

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

26 de diciembre de 2026 · Rama `v2/rebotes` · Implementación lista para revisión. Sigue pendiente la ejecución de Playwright en un entorno que permita escuchar en el puerto del juego.

### Contenido entregado

- 5 mundos con mapa ilustrado y camino de ocho niveles cada uno. Los 40 trazados originales se ven en [la lámina de figuras](figuras-v2.png). Se generó con las coordenadas del juego y se revisó visualmente para mejorar las siluetas.
- 205 cámaras jugables entre figuras, ruedas, cometas o luciérnagas, rescates, constelaciones y cinco finales con plumas. La cueva introduce muelles, la cascada añade corrientes y bombas flor, el lago impulsa las bolas con burbujas, el bosque encadena luces y el cráter incorpora hielo y portales.
- 320 rescates por campaña. Álbum con 40 dinos seleccionables y 15 cofres con estelas. Las estrellas nunca condicionan el avance. Se guarda el progreso con una clave V2 propia.
- Apuntado balístico de un dedo, tres poderes, cubo de captura, ayuda progresiva, mano a los ocho segundos, pausa y reposición automática. Sonido con 28 voces castellanas en cola y música generativa distinta para cada mundo.

### Comprobaciones

| Comando o revisión | Resultado |
| --- | --- |
| `npm run build:assets -- dino-rebotes` | 35 archivos locales, todos por debajo de 2 MB. Los 28 MP3 se decodificaron con FFmpeg. |
| `npm -w games/dino-rebotes run typecheck` | Correcto, incluidos los tests. |
| `npm -w games/dino-rebotes run build` | Correcto. Vite avisa del tamaño del paquete principal con Phaser, 1580 kB y 375 kB gzip. |
| `node games/dino-rebotes/scripts/check-game.mjs` | 205 tableros, 120 secuencias de mala puntería, pausa, guía, mecánicas, reposición y cinco jefes. Persistencia con datos no válidos, almacenamiento bloqueado y 40 desbloqueos con una estrella. |
| `node games/dino-rebotes/scripts/sim-duration.mjs` | 40 de 40 con los tres poderes. El comando usa lluvia triple por defecto y acepta `magnet` o `giant`. |
| `npx playwright test games/dino-rebotes/tests/e2e --list` | Detecta las cinco pruebas. |
| `npx playwright test games/dino-rebotes/tests/e2e --max-failures=1` | Bloqueado al iniciar Vite con `listen EPERM 127.0.0.1:4272`, antes de abrir Chromium. Sin capturas de navegador. |

El orquestador puede lanzar `npm -w games/dino-rebotes run check:v2`. Las pruebas ejecutan el recorrido táctil, la pausa, el álbum, la recarga y los cinco jefes en 1280 × 720, 1024 × 768, 768 × 1024 y 390 × 844. Usan la semilla 12345, comprueban las voces, los recursos, los errores de consola y el área visible del HUD. El destino de capturas es `SHOT_DIR` o `.codex-runs/dino-rebotes-v2/screenshots/`. Quedan pendientes estas verificaciones, la revisión de las capturas, la escucha del balance de música y voz y la medida de fluidez en una tablet real.

### Duración de la campaña

El bot elige grupos accesibles y flores con varios blancos, sigue la pieza durante 120 pasos a 60 Hz y limita el desplazamiento del dedo a 420 unidades de tablero por segundo. Apunta dos segundos y deja que cada disparo termine con la física del juego. Solo se miden la puntería y los vuelos hasta el último impacto. Los tiempos se redondean al presentar cada fila.

| Poder fijo | Total simulado | Más corto | Más largo |
| --- | ---: | ---: | ---: |
| Lluvia triple, predeterminado | 61 min 16,20 s | 64,27 s | 137,68 s |
| Imán arcoíris | 93 min 35,02 s | 88,35 s | 229,43 s |
| Huevo gigante | 103 min 51,93 s | 93,37 s | 224,47 s |

### Cueva de Cristales

| Nivel | Figura | Dino | Cofre | Triple (s) | Imán (s) | Gigante (s) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| 1 | El corazón de la cueva | Brotito | — | 94,98 | 151,23 | 187,55 |
| 2 | La joya azul | Zafiro | Sí | 85,87 | 133,88 | 180,22 |
| 3 | La corona de rubíes | Rubí | — | 87,68 | 149,60 | 181,22 |
| 4 | El huevo de luna | Lila | — | 92,32 | 142,15 | 194,58 |
| 5 | Caracol de amatista | Pincho | Sí | 70,10 | 139,78 | 176,18 |
| 6 | Alas de cristal | Chispa | — | 72,22 | 165,63 | 167,92 |
| 7 | El lazo encantado | Chicle | — | 88,10 | 165,67 | 164,33 |
| 8 | El rey de la montaña | Cuarzo (jefe) | Sí | 137,68 | 197,12 | 224,08 |

### Cascada Jurásica

| Nivel | Figura | Dino | Cofre | Triple (s) | Imán (s) | Gigante (s) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| 9 | La doble ola | Flor | — | 87,15 | 138,63 | 119,33 |
| 10 | El sol que ríe | Solete | Sí | 78,30 | 129,90 | 118,80 |
| 11 | Viaje en velero | Miel | — | 84,48 | 126,20 | 145,85 |
| 12 | La piña | Fresa | — | 90,48 | 117,63 | 122,20 |
| 13 | La hoja viajera | Pluma | Sí | 77,30 | 123,85 | 128,62 |
| 14 | Fuente de colores | Dalia | — | 84,88 | 115,72 | 120,47 |
| 15 | Palmeras bailarinas | Mango | — | 111,83 | 132,22 | 140,18 |
| 16 | El gigante del río | Coco (jefe) | Sí | 87,87 | 128,98 | 186,72 |

### Lago de las Burbujas

| Nivel | Figura | Dino | Cofre | Triple (s) | Imán (s) | Gigante (s) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| 17 | El gran pez | Ola | — | 82,35 | 130,95 | 147,20 |
| 18 | La concha cantora | Nácar | Sí | 96,52 | 120,38 | 168,60 |
| 19 | Medusa bailarina | Buzo | — | 104,22 | 135,07 | 129,82 |
| 20 | Estrella de mar | Coral | — | 98,73 | 149,60 | 134,82 |
| 21 | El ancla dorada | Faro | Sí | 105,17 | 132,73 | 152,28 |
| 22 | La ballena bebé | Brisa | — | 100,65 | 143,83 | 151,25 |
| 23 | Rizos de caballito | Rizo | — | 91,67 | 141,67 | 145,33 |
| 24 | La reina del arrecife | Perla (jefe) | Sí | 85,63 | 194,27 | 198,10 |

### Bosque Nocturno

| Nivel | Figura | Dino | Cofre | Triple (s) | Imán (s) | Gigante (s) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| 25 | Luna de miel | Noche | — | 83,20 | 117,45 | 121,85 |
| 26 | La seta de las hadas | Seta | Sí | 64,27 | 124,28 | 109,98 |
| 27 | El búho | Duende | — | 89,03 | 88,35 | 139,83 |
| 28 | El árbol de luces | Ámbar | — | 76,75 | 105,53 | 117,23 |
| 29 | Dos cerezas | Mora | Sí | 102,08 | 128,95 | 110,88 |
| 30 | Murciélago feliz | Violeta | — | 71,40 | 97,53 | 93,37 |
| 31 | El candil | Lucero | — | 69,30 | 121,12 | 111,27 |
| 32 | El guardián alado | Ónix (jefe) | Sí | 96,63 | 127,15 | 136,37 |

### Cráter de las Estrellas

| Nivel | Figura | Dino | Cofre | Triple (s) | Imán (s) | Gigante (s) |
| --- | --- | --- | --- | ---: | ---: | ---: |
| 33 | El volcán arcoíris | Lumbre | — | 106,05 | 133,90 | 224,47 |
| 34 | Planeta anillado | Cosmo | Sí | 85,23 | 136,50 | 168,33 |
| 35 | El copo de hielo | Nieve | — | 102,88 | 182,48 | 205,70 |
| 36 | Despegue lunar | Astro | — | 78,27 | 150,25 | 203,90 |
| 37 | La llama mágica | Menta | Sí | 99,52 | 133,37 | 163,02 |
| 38 | Cometa veloz | Rayo | — | 125,92 | 229,43 | 165,35 |
| 39 | Dragón de las nubes | Neblina | — | 96,23 | 160,72 | 183,05 |
| 40 | El corazón del cráter | Solán (jefe) | Sí | 133,25 | 171,30 | 191,68 |
