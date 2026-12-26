# Protocolo de Decodificación de Referencias y las 5 Preguntas Clave

## 1. Cómo identificar juegos descritos "a su manera"

Cuando Alex describa un juego por sensaciones, objetos o situaciones en vez de dar el título exacto:

1. **Detecta las pistas estructurales:**
   - **Verbo principal** (absorber, derrapar, esquivar oleadas, construir, lanzar con tirachinas, fusionar, explorar islas, defender carriles).
   - **Vista / cámara** (desde arriba, lateral, detrás del personaje, isométrica, primera persona).
   - **Objeto o fantasía icónica** (bola que crece, coches con ítems, bloques que caen, monstruos que se fusionan, naves).
2. **Verifica antes de afirmar:** si dudas del nombre o mecánicas exactas de un clásico o indie, haz una búsqueda web rápida.
3. **Presenta una ficha ultracorta de referencia:**
   - **Referencia identificada:** *Nombre del juego* (y alternativa cercana si encaja en dos).
   - **Core Loop (15–30 s):** Acción → Recompensa → Escalado.
   - **Mecánicas firma a conservar (máx. 3):** lo que hace que al jugarlo se diga "¡es igual de divertido que X!".
   - **Qué recortar para web:** sistemas pesados que no aportan en los primeros niveles (ej. tiendas complejas, 40 armas, multijugador online).
   - **Giro para Arturo:** el tema, personaje o mecánica extra que lo hace suyo.

## 2. Cómo elegir las 5 preguntas que MÁS cambian el plan

Antes de preguntar, hazte esta prueba para cada candidata: **"Si Alex elige la opción A en vez de la B, ¿cambia el motor, la estructura de datos, el bucle de físicas o los hitos del plan?"** Si la respuesta es no, descártala.

### Banco de dimensiones de alto impacto (elige las 5 más decisivas para cada juego)
1. **Dimensión y cámara (2D vs. 3D):** vista cenital/lateral 2D (Phaser 3) vs. 3D con físicas (Three.js + Rapier) vs. 2.5D isométrico.
2. **Fantasía y estilo de control principal:** arcade ágil vs. física con inercia/peso; teclado + ratón como primario vs. táctil iPad/móvil como primario (cambia HUD, tamaño de objetivos y ritmo).
3. **Estructura de partida y progresión:** niveles diseñados a mano con principio/fin vs. oleadas/arenas infinitas con mejoras (*roguelite*) vs. mundo abierto por zonas/misiones.
4. **Dificultad y perfil de reto para Arturo:** accesible y sin frustración (vidas generosas, checkpoints) vs. reto exigente con precisión, jefes y puntuaciones.
5. **Mecánica diferenciadora / "el toque especial":** elegir 1 mecánica estrella (ej. poder destructible, compañero IA, constructor de pistas, transformaciones, poderes elementales) en lugar de meter 5 a medias.
6. **Ritmo y duración de sesión:** partidas relámpago de 2–4 min muy rejugables vs. aventura por capítulos de 10–15 min con guardado en `localStorage`.
7. **Dirección de arte y sonido:** estilo cartoon brillante, pixel art nítido, low-poly estilizado, voces narradas divertidas con ElevenLabs o enfoque arcade musical.

## 3. Plantilla de `feature_list.json`

```json
{
  "game": "<slug>",
  "title": "<Título>",
  "engine": "2d",
  "reference": "<Juego de referencia>",
  "milestones": [
    {
      "id": "M1",
      "title": "Greybox jugable del Core Loop",
      "status": "pending",
      "effort": "high",
      "scope_files": ["games/<slug>/src/**"],
      "acceptance_criteria": [
        "El juego arranca sin errores de consola ni WebGL",
        "El jugador se mueve y ejecuta la mecánica principal con respuesta fluida en teclado y táctil",
        "window.__GAME_DEBUG__ expone getState(), advanceTime(ms) y triggerAction()",
        "El test E2E de M1 pasa y genera capturas del menú y del gameplay"
      ],
      "verification_command": "npm -w games/<slug> run check:m1",
      "screenshots_required": ["m1-menu.png", "m1-gameplay.png"]
    }
  ]
}
```
