# Progress — Dino Bola Tragona 3D

- 2026-12-26: Scaffolding creado con `npm run new:game`. Listo para diseño y M1.

## 2026-12-26 · M1 listo para revisión

- Implementados Valle de Huevos (3,2 m), Selva de Palmeras (4,2 m), Volcán de Gigantes (5,2 m) y Modo Libre sin reloj. Incluye control a un dedo, teclado, turbo, lava, cámara de seguimiento, absorción, rebotes, estrellas, confeti y récords por nivel en `arturo_dino_bola_v1`.
- Integrados `GameAudio`, las cinco voces del manifest, silencio, vuelta al Arcade y el puente de depuración en desarrollo o modo de prueba.
- `npm -w games/dino-bola-3d run typecheck` pasó sin errores.
- `SHOT_DIR="/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-bola-3d-M1/screenshots" npx playwright test games/dino-bola-3d/tests/e2e/smoke.spec.ts` pasó las cuatro pruebas en Chromium (23,3 s). Se usaron el puerto 4271 y `?testMode=true&seed=12345`. Sin errores de consola, WebGL ni peticiones HTTP fallidas. El servidor temporal se cerró al terminar.
- Las pruebas cubren victorias en los tres niveles usando WASD, arrastre táctil, turbo, rebote, crecimiento, persistencia tras recargar, carga de las cinco voces y acceso al Modo Libre desde el menú y la victoria.
- Revisadas diez capturas en la carpeta indicada por `SHOT_DIR`. En 1280×720 se guardaron `m1-menu.png`, `m1-gameplay.png`, `m1-growth-win.png`, `m1-selva.png` y `m1-volcan.png`. En 768×1024 se guardaron `m1-tablet-menu.png` y `m1-tablet-gameplay.png`. En 390×844 se guardaron `m1-mobile-menu.png`, `m1-mobile-gameplay.png` y `m1-mobile-win.png`. El personaje, los controles y el progreso son legibles y el HUD queda dentro de la pantalla.
- Siguiente paso para Gemini y Alex: revisar el diff, el informe y las capturas antes del merge. Las pruebas táctiles fueron emuladas. Queda comprobar la fluidez y escuchar las voces en la tablet física.

## 26 de diciembre de 2026 · V2 lista para revisión

| Mundo | Niveles en orden y duración en segundos | Mecánica y final |
| --- | --- | --- |
| Valle de Huevos | 1. El primer nido · 162,53 / 2. Setas hasta el cielo · 162,73 / 3. La gran estampida · 165,88 / 4. Trufa y el arcoíris · 190,68 | Huevos de oro, rescate, saltos en setas y fruta en el aire. Trufa lleva corona y tres cuernos. |
| Selva de Palmeras | 5. El río cantor · 144,78 / 6. Palmeras bailarinas · 140,33 / 7. El templo flotante · 172,05 / 8. El baile de Tambor · 153,68 | La corriente arrastra y acelera. Los tambores sueltan fruta y los tótems activan el imán. Persigue a Tambor. |
| Playa de las Conchas | 9. La marea rosa · 188,67 / 10. Pinzas a la carrera · 206,43 / 11. Castillos de arena · 186,67 / 12. Coral y las olas · 208,37 | La marea trae conchas. Hay cangrejos que se escapan de lado y perlas magnéticas. Coral nada entre las olas. |
| Montaña de Nieve | 13. Bolas de algodón · 176,23 / 14. La cueva de cristal · 183,75 / 15. La pista de hielo · 181,93 / 16. El abrazo de Pompón · 183,33 | Crecimiento por distancia, deslizamiento, cristales de aceleración y muñecos que plantan pinos. Alcanza a Pompón. |
| Volcán de Gigantes | 17. Despierta, volcán · 142,48 / 18. La fuente de fuego · 157,27 / 19. Huellas gigantes · 172,05 / 20. La corona de Candela · 179,27 | Las franjas de lava y los géiseres lanzan la bola. Los volcancitos despiertan y sueltan chispas. Candela cierra el viaje. |

- Implementados los 20 niveles, las 60 islas de juego, el mapa, cinco modos libres, jefes amigos, 40 pegatinas, seis aspectos, cofres, guardado V2, voz, música y asistencia de dirección.
- Pasaron `npm -w games/dino-bola-3d run typecheck` y `npm -w games/dino-bola-3d run build`. Vite advierte del tamaño del JavaScript que incluye Three.js y Rapier.
- Pasó `node games/dino-bola-3d/scripts/sim-duration.mjs` con semilla 12345. **3.459,13 s en total, 57 min 39,13 s**. Mínimo 140,33 s y máximo 208,37 s. La entrada es dirección continua sin acciones de apuntar o disparar. El bot decide cinco veces por segundo, desplaza el dedo a un máximo de 360 px/s sobre un radio de 48 px y avanza la misma simulación a 60 Hz. Sin teletransporte, menús ni celebraciones. También pasaron 1, 77, 20261226, 420 y 87654321.
- FFmpeg decodificó los 27 archivos del manifiesto. En una comprobación auxiliar en Node con pantalla, almacenamiento y audio simulados se recorrieron los 20 niveles, los premios y los cinco modos libres. Se inspeccionaron previsualizaciones de las islas, las pegatinas y la geometría 3D fuera del navegador.
- Escritas nueve pruebas en `tests/e2e/smoke.spec.ts`. Cubren 1280×720, 1024×768, 768×1024 y 390×844, arranque, controles táctiles de Chromium, pausa, ayuda, victorias, guardado, álbum, desbloqueos, jefes, aspectos y voces. Usan 4271 y guardan capturas en `$SHOT_DIR` o `.codex-runs/dino-bola-3d-v2/screenshots`.
- **Pendiente de ejecución en el orquestador.** El intento `npx playwright test games/dino-bola-3d/tests/e2e --max-failures=1` devolvió `listen EPERM 127.0.0.1:4271` en el arranque de Vite. No se pudieron verificar Chromium, la consola, WebGL, las capturas reales, la escucha de la mezcla ni los fps en tablet. V2 queda en revisión hasta comprobarlo.
