---
name: game-visual-qa
description: >-
  Run Playwright end-to-end and visual verification on a 2D Canvas or 3D WebGL
  game using window.__GAME_DEBUG__, seeded determinism, zero console errors,
  and canvas screenshots. Use whenever validating a game milestone.
---

# QA Visual y Funcional de Juegos Web (Playwright)

Valida que el juego no solo compila, sino que arranca, responde a inputs, progresa de forma determinista y **se ve correctamente** en navegador.

## Reglas de verificación
1. **Siempre en modo determinista:** abre el juego con `?testMode=true&seed=12345` para fijar el RNG y evitar flakiness.
2. **Tolerancia cero a errores:** usa el helper `attachErrorGuards(page)` de `@arturo/qa-harness` para fallar ante cualquier `pageerror`, `console.error` o fallo de carga de assets (404).
3. **Telemetría + Visión (ambas):**
   - Usa `window.__GAME_DEBUG__.getState()` y `advanceTime(ms)` para verificar lógica, físicas, colisiones y cambios de estado sin esperas arbitrarias (`waitForTimeout` solo cuando sea imprescindible para render).
   - Toma capturas del viewport completo (canvas + HUD DOM) en los momentos clave definidos en `screenshots_required` (como mínimo: pantalla inicial/menú y gameplay activo tras simular movimiento/acción).
4. **Inspección visual obligatoria:**
   - Abre e inspecciona las capturas generadas antes de declarar éxito.
   - Comprueba explícitamente: el canvas no está negro/vacío, el jugador y los elementos clave son legibles, el HUD no tapa el área jugable ni se desborda, y la proporción funciona bien en `1280x720` (y móvil/tablet si el hito toca controles táctiles).
5. **Limpieza:** cierra siempre el servidor Vite temporal al acabar el test (usa `webServer` o arranque controlado en el test/script).
