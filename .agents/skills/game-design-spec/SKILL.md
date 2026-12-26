---
name: game-design-spec
description: >-
  Design a new web game for Arturo from an idea or informal game reference,
  run the mandatory 5 high-impact questions gate, and generate GDD.md,
  ART_DIRECTION.md, PLAN.md, and feature_list.json. Use before planning or
  building any new game or major game expansion.
---

# Game Design & Spec (Experto en Mecánicas y Referencias)

Convierte una idea o una referencia de juego descrita a la manera de Alex en una especificación cerrada y lista para ejecutar por hitos con GPT-6.3 Astra.

> **Regla innegociable:** PROHIBIDO redactar `GDD.md`, `PLAN.md`, `feature_list.json` o escribir código antes de completar las Fases 1 y 2.

## Recursos de referencia (leer según necesidad)
- Protocolo de decodificación de referencias y selección de las 5 preguntas: [reference-and-questions-protocol.md](./references/reference-and-questions-protocol.md)
- Guía experta de mecánicas, Game Feel (*juice*), cámaras, controles y arquitectura 2D/3D: [mechanics-and-feel-guide.md](./references/mechanics-and-feel-guide.md)

## Fase 1 — Decodificador de referencias y alineación
1. Lee la idea de Alex. Si describe un juego "a su manera" (ej. *"el de la bola que pega cosas"*, *"como Mario Kart pero..."*, *"un tipo Vampire Survivors"*):
   - Identifica los 1–3 juegos reales o subgéneros más probables (usa búsqueda web si hay cualquier duda; nunca inventes mecánicas de un juego que no conoces).
   - Deconstruye en 5–8 líneas **por qué funciona esa referencia**: *Core Loop*, 2–3 mecánicas firma, cámara/controles y sensación de juego (*juice*).
   - Propón qué **tomar prestado**, qué **simplificar para web/Arturo** y qué **giro propio** darle.
2. Confirma brevemente qué has entendido (y la referencia identificada) antes o junto a la Fase 2.

## Fase 2 — Puerta obligatoria: las 5 preguntas que más cambian el plan
Haz a Alex **exactamente las 5 preguntas clave** que más bifurcan el diseño, el motor (2D vs. 3D), la arquitectura, los controles o el alcance del juego.
- Cada pregunta debe cambiar materialmente el plan (nada de preguntas cosméticas o de relleno).
- Preséntalas con opciones claras y una recomendación marcada `(Recomendada)` para que Alex pueda responder rápido (usa `ask_question` si está disponible).
- Detente y espera sus respuestas antes de pasar a la Fase 3.

## Fase 3 — Scaffolding y artefactos cerrados
Con las respuestas de Alex:
1. Si el juego aún no existe, crea su carpeta con:
   ```bash
   npm run new:game -- <slug> --engine=<2d|3d> --title="<Título>"
   ```
2. Redacta en `games/<slug>/docs/` cuatro documentos concisos y autocontenidos:
   - **`GDD.md`**: referencia base, *Core Loop*, tabla de mecánicas con parámetros concretos (velocidades, tiempos, daños/puntos, condiciones de victoria/derrota), lista de *Game Feel* (*juice*), diseño de niveles/progresión, controles (teclado + táctil) y lista de assets necesarios.
   - **`ART_DIRECTION.md`**: estilo visual fijo, paleta de colores (hex), iluminación/perspectiva, proporciones y guía de prompts para generar sprites/fondos/3D/voces consistentes.
   - **`PLAN.md`** (ExecPlan vivo): visión general, decisiones de arquitectura, hitos ordenados empezando SIEMPRE por **M1 = Greybox / Toy jugable** (validar que la mecánica central *se siente bien* con geometría simple antes de añadir niveles y arte), más secciones vivas `## Decision Log` y `## Surprises & Discoveries`.
   - **`feature_list.json`**: contrato JSON inmutable de hitos (`id`, `title`, `status: "pending"`, `effort`, `acceptance_criteria[]`, `verification_command`, `screenshots_required[]`).
3. Actualiza la tabla de juegos en `LEEME.md` y el catálogo de `apps/hub/src/games.json`.
4. Valida que `feature_list.json` sea JSON válido y que cada hito tenga criterios verificables objetivamente.
