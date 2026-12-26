---
name: astra-handoff
description: >-
  Package one bounded game milestone from feature_list.json into a GCB brief
  for GPT-6.3 Astra and dispatch it via scripts/dispatch-astra.sh or prepare
  the branch/worktree for Codex Desktop. Use when Alex approves executing a
  specific milestone.
---

# Astra Handoff (Despacho de Hitos a GPT-6.3 Astra)

Empaqueta **exactamente 1 hito** cerrado de `games/<slug>/docs/feature_list.json` siguiendo las mejores prácticas de prompting para **GPT-6.3 Astra** y lo despacha (o lo deja listo para Codex Desktop).

## Reglas de prompting para GPT-6.3 Astra
1. **Formato GCB (Goal – Context – Boundaries):** define el resultado verificable, los archivos/contratos relevantes y lo que NO debe tocarse. **No micromanagees** paso a paso cómo escribir el código.
2. **Directiva *bias-to-action*:** incluye orden explícita de implementar, probar y corregir hasta cumplir todos los criterios sin pararse a pedir permiso en decisiones técnicas reversibles (registrándolas en `PLAN.md`).
3. **Esfuerzo fijo adecuado al hito:** usa `--effort medium` (ajustes/UI), `--effort high` (hitos estándar) o `--effort xhigh` (físicas 3D/arquitectura compleja). **Nunca** combines esfuerzo fijo con modo persistente.
4. **Verificación proporcional:** indica exactamente el comando de validación del hito (no toda la suite del monorepo).

## Procedimiento
1. Lee `games/<slug>/docs/feature_list.json`, `PLAN.md`, `GDD.md` (sección relevante) y `PROGRESS.md`.
2. Verifica que los prerrequisitos del hito estén en `"verified"` (o avisa a Alex si falta alguno, como assets IA sin generar).
3. Escribe el encargo autocontenido en `games/<slug>/docs/milestones/<ID>.md` con esta estructura:
   - **Goal:** qué debe funcionar al terminar el hito.
   - **Context:** rutas clave (`GDD.md`, `PLAN.md`, `asset-manifest.json`, `@arturo/game-core`) y qué existe ya.
   - **Boundaries:** qué carpetas/archivos puede tocar y qué queda explícitamente fuera de alcance.
   - **Acceptance Criteria:** copia literal de `feature_list.json`.
   - **Verification (exact scope):** comando exacto + capturas requeridas en `.codex-runs/<slug>-<ID>/screenshots/`.
   - **Execution Directive:** *"Activa las skills `game-milestone-exec` y `game-visual-qa`. Lleva el hito hasta implementación completa y verificación en verde sin detenerte a pedir permiso por decisiones técnicas reversibles; regístralas en `PLAN.md` y actualiza `PROGRESS.md`."*
4. Según indique Alex:
   - **Ejecución directa desde Antigravity:** corre `./scripts/dispatch-astra.sh <slug> <ID> [effort]` (crea rama + worktree en `.worktrees/<slug>-<ID>`, lanza `codex exec -m gpt-6.3-astra` y guarda `report.json`).
   - **Ejecución manual en Codex Desktop:** corre `./scripts/dispatch-astra.sh <slug> <ID> --prepare-only` y entrega a Alex la ruta del worktree + la ruta del archivo `docs/milestones/<ID>.md` para abrirlo en la app.
5. Cuando termine la ejecución, activa la skill `milestone-review` antes de proponer el merge.
