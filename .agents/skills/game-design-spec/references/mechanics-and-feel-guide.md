# Guía Experta de Mecánicas, Game Feel y Arquitectura (Web 2D/3D)

## 1. Elegir motor según mecánicas (no por moda)
- **Phaser 3 (2D):** plataformas, acción cenital, *bullet heaven* (tipo Vampire Survivors), carreras 2D, puzzles con físicas, *tower defense*, *metroidvania*, arcade retro.
- **Three.js + `@dimforge/rapier3d-compat` (3D):** conducción/karts 3D, plataformas 3D, bola rodante (*Katamari*/canicas), exploración de islas, deportes/física 3D, disparos en tercera persona.
- **Regla de oro:** Si la profundidad en Z no cambia la jugabilidad, **hazlo en 2D**; se consigue 3 veces más pulido y mejor *game feel* en menos hitos.

## 2. Anatomía de un juego que engancha (MDA + Game Feel)
Todo GDD debe especificar números concretos, nunca adjetivos vacíos ("se mueve rápido" → "velocidad 340 px/s, aceleración 1800 px/s², frenado 2400 px/s²"):

### Checklist de *Game Feel* (*Juice*) obligatorio a partir del Hito 1–2
- **Respuesta instantánea de input:**
  - En plataformas: *coyote time* (90–120 ms tras salir del borde) + *jump buffering* (100–130 ms antes de tocar suelo) + salto variable según duración de pulsación.
  - En conducción/movimiento libre: aceleración progresiva, derrape con contragiro legible y fricción controlada.
- **Impacto y retroalimentación (*feedback*):**
  - *Hit-stop* breve (30–70 ms) en golpes fuertes o recolecciones clave.
  - *Screen shake* sutil y amortiguado (sin marear).
  - Partículas cortas, destellos de impacto (*flash* blanco 60 ms) y escalado *squash & stretch*.
  - Sonido sincronizado al instante del impacto (SFX variando ligeramente el pitch ±8% para no resultar repetitivo).
- **Legibilidad visual:**
  - Contraste claro entre fondo (menos saturado), terreno jugable y entidades activas (jugador, enemigos, coleccionables con silueta reconocible).
  - Sombras proyectadas bajo el jugador/objetos (crucial en plataformas 3D y vista cenital para juzgar distancias).
- **Onboarding sin muros de texto:**
  - El primer nivel enseña el control en 5 segundos mediante diseño espacial seguro (sin muerte instantánea al principio).

## 3. Reglas de arquitectura limpia para juegos ambiciosos
1. **Separar Simulación de Presentación:** la lógica del juego, física y estado viven en `/src/core/` y `/src/physics/` con paso fijo (`1/60s`); Phaser/Three.js solo renderizan el estado.
2. **Niveles como datos, no código espagueti:** define niveles, oleadas, enemigos y balance en JSON/TS tipados (`/src/data/levels.ts`, `/src/data/balance.ts`) para ajustar dificultad en segundos sin reescribir sistemas.
3. **Máquina de estados explícita:** `BOOT → MENU → PLAYING → PAUSED → LEVEL_CLEAR | GAME_OVER`. Sin banderas booleanas sueltas contradictorias (`isDead && isWinning`).
4. **Orden de hitos recomendado (siempre de dentro hacia fuera):**
   - **M1 — Greybox / Toy jugable:** una sala/pista simple con cajas/colores donde se prueba el *Core Loop* y el *Game Feel*. Si no divierte en cajas de colores, no divertirá con gráficos bonitos.
   - **M2 — Reglas completas y primer nivel:** objetivos, enemigos/obstáculos, puntuación, derrota/victoria y reinicio limpio.
   - **M3 — Progresión y contenido:** niveles 2–N, mejoras/habilidades, jefes o modos extra, guardado de progreso en `localStorage`.
   - **M4 — Arte, Audio IA y *Juice*:** integración de sprites/modelos/SFX/voces vía `asset-manifest.json`, partículas, animaciones y música.
   - **M5 — Pulido móvil/tablet + balance final:** controles táctiles cómodos, rendimiento fluido y empaquetado en el Hub.
