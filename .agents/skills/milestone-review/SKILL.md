---
name: milestone-review
description: >-
  Audit a completed milestone from a fresh context by inspecting the git diff,
  Astra report.json, Playwright test results, and screenshots against
  feature_list.json before merging to main. Use after Astra finishes a milestone.
---

# Revisión de Hito en Contexto Limpio

Actúa como evaluador independiente (*Default-FAIL*) antes de fusionar el trabajo de Astra en `main`.

## Procedimiento de auditoría
1. Lee `games/<slug>/docs/feature_list.json` (solo el hito evaluado) y `.codex-runs/<slug>-<ID>/report.json`.
2. Inspecciona los cambios reales en la rama/worktree:
   ```bash
   git -C .worktrees/<slug>-<ID> status --short
   git diff main...<rama> --stat
   ```
   Comprueba que no se tocaron archivos fuera de `scope_files` sin justificación y que no hay hacks ni pruebas debilitadas.
3. **Inspección visual directa:** abre y lee con `read_file` todas las capturas listadas en `screenshots_required` (y cualquier extra generada por Playwright). Verifica legibilidad, encuadre, HUD y ausencia de fallos visuales.
4. Contrasta cada ítem de `acceptance_criteria` uno por uno:
   - Si falta un criterio o una captura muestra un fallo visual, rechaza el hito con una lista breve y accionable de correcciones para re-lanzar (o `codex exec resume`).
   - Si todo pasa:
     - Presenta a Alex un resumen conciso (qué se logró, decisiones tomadas por Astra, capturas y comando para jugarlo ahora en local).
     - **Espera aprobación de Alex** antes de marcar el hito como `"verified"` en `feature_list.json` y hacer merge a `main`.
5. Tras el merge aprobado, actualiza `LEEME.md` si cambió el estado del juego y limpia el worktree temporal (`git worktree remove ...`).
