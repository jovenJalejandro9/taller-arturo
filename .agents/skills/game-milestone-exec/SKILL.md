---
name: game-milestone-exec
description: >-
  Execute one bounded game milestone inside a dedicated branch or worktree,
  enforce fixed-timestep and window.__GAME_DEBUG__ contracts, run scoped
  verification, and update PROGRESS.md and PLAN.md. Use inside Codex when
  implementing a milestone brief.
---

# Ejecución de Hito de Juego (para GPT-6.3 Astra)

Ejecuta el hito asignado en `games/<slug>/docs/milestones/<ID>.md` de principio a fin hasta dejar el código tipado, probado y verificado visualmente.

## Protocolo de ejecución
1. **Contexto mínimo y exacto:** lee el brief del hito, `docs/feature_list.json`, `docs/PLAN.md`, `docs/PROGRESS.md`, `.agents/skills/game-design-spec/references/aaa-craft-standards.md` y solo las secciones relevantes de `docs/GDD.md`.
2. **Implementación con criterio:**
   - Respeta estrictamente `scope_files` y los límites del hito; no metas features de hitos futuros.
   - Usa las utilidades compartidas de `@arturo/game-core` (bucle *fixed-timestep* `1/60s`, RNG con semilla, `registerGameDebug`, input teclado+táctil, cargador de `asset-manifest.json`) y `@arturo/ui-kit` para HUD/menús en DOM.
   - Si encuentras una ambigüedad menor y reversible, resuélvela con buen criterio de *game dev* y anota el motivo en `docs/PLAN.md` bajo `## Decision Log`.
   - Si encuentras un bloqueo real (ej. falta un asset externo o contradicción grave en el GDD), detente limpiamente e infórmalo en el reporte final con `status: "blocked"`.
3. **Verificación obligatoria (proporcional):**
   - Ejecuta `npm -w games/<slug> run typecheck` (0 errores).
   - Ejecuta los tests Playwright del hito siguiendo la skill `game-visual-qa` (0 errores de consola/WebGL + capturas en la carpeta pedida).
   - Revisa visualmente las capturas generadas antes de cerrar el hito para confirmar que el juego se ve bien, legible y sin recortes ni solapes de HUD.
4. **Cierre limpio en disco:**
   - Actualiza `docs/PROGRESS.md` (qué se construyó, comandos pasados, capturas generadas, siguiente paso).
   - En `docs/feature_list.json`, cambia el estado del hito a `"ready_for_review"` (no borres ni cambies `acceptance_criteria`; el revisor lo marcará `"verified"` tras auditar).
   - Haz commit limpio en tu rama/worktree con mensaje claro (`feat(<slug>): complete <ID> ...`).
   - Devuelve el informe final ajustado al JSON Schema si fue invocado por `dispatch-astra.sh`.
