#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 2 ]]; then
  echo "Uso: ./scripts/dispatch-astra.sh <slug> <milestone-id> [effort=high] [--prepare-only]"
  exit 1
fi

SLUG="$1"
MILESTONE="$2"
EFFORT="high"
PREPARE_ONLY="false"

shift 2
for arg in "$@"; do
  case "$arg" in
    --prepare-only)
      PREPARE_ONLY="true"
      ;;
    low|medium|high|xhigh)
      EFFORT="$arg"
      ;;
    *)
      echo "Argumento no reconocido: $arg"
      exit 1
      ;;
  esac
done

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BRIEF_REL="games/${SLUG}/docs/milestones/${MILESTONE}.md"
BRIEF_ABS="${REPO_ROOT}/${BRIEF_REL}"

if [[ ! -f "$BRIEF_ABS" ]]; then
  echo "Error: no existe el encargo del hito en ${BRIEF_REL}"
  exit 1
fi

BRANCH="milestone/${SLUG}-${MILESTONE}"
WORKTREE_DIR="${REPO_ROOT}/.worktrees/${SLUG}-${MILESTONE}"
RUN_DIR="${REPO_ROOT}/.codex-runs/${SLUG}-${MILESTONE}"
SCREENSHOT_DIR="${RUN_DIR}/screenshots"
REPORT_FILE="${RUN_DIR}/report.json"
PROMPT_FILE="${RUN_DIR}/prompt.md"

mkdir -p "${REPO_ROOT}/.worktrees" "${SCREENSHOT_DIR}"

if [[ ! -d "$WORKTREE_DIR" ]]; then
  if git -C "$REPO_ROOT" show-ref --verify --quiet "refs/heads/${BRANCH}"; then
    git -C "$REPO_ROOT" worktree add "$WORKTREE_DIR" "$BRANCH"
  else
    git -C "$REPO_ROOT" worktree add -b "$BRANCH" "$WORKTREE_DIR" HEAD
  fi
fi

# Ensure root node_modules is available inside the worktree without reinstalling
if [[ -d "${REPO_ROOT}/node_modules" && ! -e "${WORKTREE_DIR}/node_modules" ]]; then
  ln -s "${REPO_ROOT}/node_modules" "${WORKTREE_DIR}/node_modules"
fi

# Sync the milestone brief into the worktree in case it wasn't committed on main yet
mkdir -p "${WORKTREE_DIR}/games/${SLUG}/docs/milestones"
cp "$BRIEF_ABS" "${WORKTREE_DIR}/${BRIEF_REL}"

cat > "$PROMPT_FILE" <<EOF
Ejecuta el hito ${MILESTONE} del juego \`${SLUG}\`.

Lee primero \`AGENTS.md\`, el encargo en \`${BRIEF_REL}\`, \`games/${SLUG}/docs/feature_list.json\`, \`games/${SLUG}/docs/PLAN.md\` y \`games/${SLUG}/docs/PROGRESS.md\`.
Sigue las skills \`.agents/skills/game-milestone-exec/SKILL.md\` y \`.agents/skills/game-visual-qa/SKILL.md\`.

Guarda las capturas de verificación en \`${SCREENSHOT_DIR}\`.

Directiva de ejecución:
Lleva este hito autorizado hasta implementación completa, typecheck en verde y pruebas Playwright con capturas revisadas. No te detengas a proponer un plan ni a pedir confirmación en decisiones técnicas reversibles; tómalas con buen criterio y regístralas en \`games/${SLUG}/docs/PLAN.md\` bajo \`## Decision Log\`. Ejecuta únicamente las verificaciones del juego \`${SLUG}\`. Al terminar, haz commit en la rama \`${BRANCH}\` y devuelve el informe siguiendo exactamente el JSON Schema configurado.
EOF

if [[ "$PREPARE_ONLY" == "true" ]]; then
  echo "✅ Worktree listo para abrir en Codex Desktop:"
  echo "   Carpeta:  ${WORKTREE_DIR}"
  echo "   Rama:     ${BRANCH}"
  echo "   Encargo:  ${WORKTREE_DIR}/${BRIEF_REL}"
  echo "   Prompt:   ${PROMPT_FILE}"
  exit 0
fi

echo "🚀 Despachando hito ${MILESTONE} (${SLUG}) a GPT-6.3 Astra (effort=${EFFORT})..."
echo "   Worktree: ${WORKTREE_DIR}"
echo "   Reporte:  ${REPORT_FILE}"

codex exec \
  -m gpt-6.3-astra \
  --effort "$EFFORT" \
  -s workspace-write \
  --approve-for-me \
  -C "$WORKTREE_DIR" \
  --add-dir "$RUN_DIR" \
  --output-schema "${REPO_ROOT}/scripts/handoff-report.schema.json" \
  -o "$REPORT_FILE" \
  - < "$PROMPT_FILE"

echo "✅ Ejecución finalizada. Informe guardado en: ${REPORT_FILE}"
