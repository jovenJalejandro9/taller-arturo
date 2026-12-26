---
name: game-asset-pipeline
description: >-
  Generate, optimize, and register AI-created 2D sprites, backgrounds, 3D GLB
  models, and ElevenLabs sound effects or voices into asset-manifest.json.
  Use when preparing or updating visual and audio assets for a game.
---

# Pipeline de Arte y Sonido con IA

Mantiene consistencia artística, archivos ligeros para web/tablet y cero rutas hardcodeadas en código.

## Convención de nombres en `games/<slug>/raw-assets/`
Coloca siempre las salidas crudas de IA aquí antes de procesarlas:
- `raw-assets/2d/` — prefijos `spr_` (sprites/personajes), `bg_` (fondos), `ui_` (iconos/botones), `tile_` (tilesets).
- `raw-assets/3d/` — prefijo `mod_` en formato `.glb` low-poly (orientado a +Z/-Z coherente, escala en metros, pivote en la base).
- `raw-assets/audio/` — prefijos `sfx_` (efectos cortos), `vo_` (voces/narrador), `bgm_` (música en bucle).

## Flujo por tipo de asset
1. **Dirección de arte primero:** consulta `games/<slug>/docs/ART_DIRECTION.md` antes de generar cualquier imagen para mantener paleta, estilo e iluminación idénticos.
2. **Imágenes 2D:** genera con `image-generator` (en Antigravity) o herramienta acordada y guarda el original en `raw-assets/2d/`. Para sprites que requieran transparencia, especifica fondo uniforme fácil de recortar o canal alfa limpio.
3. **Sonido y voces (ElevenLabs):** usa el servidor MCP de ElevenLabs (configurado en Codex) para generar SFX y voces divertidas para Arturo en `raw-assets/audio/`.
4. **Procesado y manifiesto automático:** ejecuta siempre:
   ```bash
   npm run build:assets -- <slug>
   ```
   Este script:
   - Pasa todos los audios por `ffmpeg` para recortar silencios iniciales/finales, normalizar volumen (`loudnorm`) y exportar `.mp3` ligero a `public/assets/audio/`.
   - Copia/optimiza 2D y 3D a `public/assets/`.
   - Regenera `public/assets/asset-manifest.json` y los tipos TypeScript en `src/assets.generated.ts`.
5. **Verificación:** comprueba el resumen de tamaños (alerta si algún asset web supera 2 MB) y verifica `npm -w games/<slug> run typecheck`.
