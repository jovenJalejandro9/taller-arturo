# ExecPlan — Dino Rebotes Mágicos

## Objetivo
Construir **Dino Rebotes Mágicos** completo y pulido con Phaser 3 (o canvas 2D de alta calidad dentro de Phaser 3) con física de rebotes determinista a paso fijo `1/60s`, 3 niveles jurásicos, 3 poderes visuales, cubo atrapa-huevos, *slow-motion* + confeti al ganar, audio musical pentatónico + voces de Arturo (ElevenLabs), guardado en `localStorage`, `window.__GAME_DEBUG__` y pruebas Playwright en puerto **4272**.

## Decisiones de arquitectura
- Simulación física de bolas y fichas con paso fijo (`1/60s`) y sub-pasos (4 substeps/frame) para evitar túneles y garantizar rebotes súper nítidos y 100% deterministas con `window.__GAME_DEBUG__.advanceTime(ms)`.
- Phaser 3 gestiona el renderizado, partículas, cámara (*shake* suave, *flash*), animaciones de fichas y fondos cargados desde `asset-manifest.json`.
- Puerto Playwright exclusivo: **4272** (`http://127.0.0.1:4272/`).

## Decision Log
- 2026-12-26: Diseño cerrado tras las 5 preguntas clave con Alex (3–5 años, dinosaurios, 3 niveles, 3 poderes, sin pérdida frustrante, voces ElevenLabs).
- El 26 de diciembre de 2026 se eligió un tablero lógico de 800 × 720 sobre una textura Canvas de Phaser. El HUD de `@arturo/ui-kit` deja libres los laterales del tablero en horizontal y pasa arriba y abajo en vertical. Las ilustraciones SVG del menú se incluyen en el código. Los tres niveles comparten el fondo disponible y se distinguen por fichas, geometría, movimiento y parachoques.
- El apuntado táctil compensa la gravedad para facilitar los tiros lejanos. La guía simula el huevo central con el mismo integrador que el lanzamiento, incluida la rotación del cráter. En el puente de depuración, `aim` admite coordenadas del tablero o un ángulo en radianes desde la vertical hacia abajo.
- El poder elegido se aplica a cada tiro y se puede cambiar entre tiros. Las gemas verdes permiten al gigante atravesar fichas durante dos segundos, añaden dos huevos a la lluvia o amplían el alcance y la fuerza del imán durante dos segundos. Se limita la lluvia a nueve huevos simultáneos y cada tiro a 14 segundos para evitar esperas si un huevo queda atrapado.
- La victoria guarda tres estrellas y la mejor puntuación de cada nivel. Tras 0,85 segundos de cámara lenta se puede avanzar. Al terminar el cráter, «¡Otra vez!» vuelve a la cueva. Si el navegador bloquea el almacenamiento, se mantiene el progreso en memoria durante la sesión.
- `GameAudio.loadFromManifest()` usa el cargador compartido y devuelve el manifiesto para Phaser. Se reutiliza esa respuesta para el fondo. Las notas y la fanfarria se reproducen con los métodos de `GameAudio`.

## Surprises & Discoveries
- Las pruebas de agotamiento revelaron que el HUD debía distinguir entre el último huevo en vuelo y el rescate. La revisión móvil detectó un desplazamiento de los poderes. Ambos casos tienen cobertura de regresión.
- Playwright inicia Vite directamente con Node en el puerto 4272 para poder detener el proceso al finalizar. En el worktree, la caché temporal de Vite reside en el directorio compartido de dependencias.
