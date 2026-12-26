# Taller de Juegos de Arturo

Monorepo central para diseñar juegos web (2D y 3D) con **Gemini (Antigravity)** y construirlos por hitos cerrados con **GPT-6.3 Astra (Codex)**, con verificación automatizada en Playwright y pipeline de arte y sonido IA.

## Cómo trabajar en el día a día

1. **Diseñar un juego nuevo (aquí en Antigravity):** describe tu idea o una referencia de juego a tu manera. Gemini activará la skill `game-design-spec`, identificará la referencia/mecánicas, te hará **las 5 preguntas que más cambian el plan**, y creará el juego + `GDD.md`, `PLAN.md` y `feature_list.json`.
2. **Despachar un hito a Astra:** cuando un hito esté listo, pide despacharlo (`astra-handoff`). Puedes:
   - **Lanzarlo desde aquí:** Gemini ejecuta `./scripts/dispatch-astra.sh <slug> <milestone-id>` sobre una rama/worktree dedicado con `gpt-6.3-astra`.
   - **Abrirlo tú en Codex Desktop:** abre la carpeta `.worktrees/<slug>-<milestone-id>` (o la rama creada) y pasa el archivo `games/<slug>/docs/milestones/<milestone-id>.md`.
3. **Revisar y probar:** Gemini audita el diff + `report.json` + capturas de Playwright y te abre el juego en local para probarlo antes de hacer merge a `main`.

## Comandos principales

```bash
# Crear un juego nuevo desde plantilla (2d = Phaser 3, 3d = Three.js + Rapier)
npm run new:game -- mi-juego --engine=2d --title="Mi Juego"

# Procesar assets crudos (raw-assets/) con ffmpeg + generar asset-manifest.json
npm run build:assets -- mi-juego

# Abrir el Arcade de Arturo en local y en la red de casa (tablet/móvil)
npm run dev:hub

# Despachar un hito a GPT-6.3 Astra en worktree aislado
./scripts/dispatch-astra.sh mi-juego M1

# Compilar el Arcade + todos los juegos para GitHub Pages (salida en dist-pages/)
npm run build:pages
```

## Catálogo de juegos

| Juego | Slug | Motor | Estado | Notas |
| :--- | :--- | :--- | :--- | :--- |
| *(Aún sin juegos — listo para el primero)* | — | — | — | Usa `game-design-spec` para diseñar el primero |
