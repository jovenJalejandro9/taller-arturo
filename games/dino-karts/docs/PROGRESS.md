# Progress — Dino Mini-Karts

- 2026-12-27: Scaffolding creado con `npm run new:game`. Listo para diseño y M1.

## 2026-12-27 — M1 listo para revisión

- Tres circuitos de tres vueltas con relieve, puentes, rampas, atajos y paralaje. Cuatro pilotos de papel, tres rivales con ajuste de ritmo, conducción asistida, salto, derrape de tres niveles, turbo y tres sorpresas.
- Menú, HUD, pausa y podio táctiles. Mejores resultados locales, motor y efectos de papel, música de respaldo y lectura de pistas de Lyria desde el manifiesto.
- Pruebas ejecutadas únicamente para Dino Mini-Karts, con Chromium, semilla 12345 y puerto 4274.

```sh
npm -w games/dino-karts run typecheck
npm -w games/dino-karts run build
SHOT_DIR="/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-karts-M1/screenshots" npx playwright test games/dino-karts/tests/e2e
```

TypeScript pasó sin errores. Vite compiló con un aviso por el tamaño del JavaScript que incluye Phaser (370,53 kB gzip). Pasaron 7 de 7 pruebas en 33,0 s sin errores de ejecución, consola, red ni WebGL. Se comprobó una victoria por distancia recorrida en la selva, las tres vueltas de playa y volcán sin intervención, la persistencia tras repetir y recargar, el teclado, el arrastre y el control con dos dedos.

### Revisión visual

Se abrieron las diez capturas guardadas en `SHOT_DIR`. Se comprobaron los retratos, la visibilidad del jugador, las sombras de salto y la estela del turbo. El HUD y los controles permanecen dentro del encuadre y dejan libre la zona central de conducción.

| Vista | Capturas |
| --- | --- |
| Escritorio 1280 × 720 | `m1-menu.png`, `m1-track1-selva.png`, `m1-track2-playa.png`, `m1-track3-volcan.png`, `m1-drift-turbo.png`, `m1-salto.png`, `m1-podium.png` |
| Tablet horizontal 1024 × 768 | `m1-tablet.png` |
| Tablet vertical 768 × 1024 | `m1-tablet-vertical.png`, `m1-curva.png` |

La tablet se emuló en Chromium. El manifiesto actual carece de MP3 de Lyria, por lo que la prueba ejercitó el acompañamiento de respaldo. Queda la revisión independiente de Alex y Gemini del diff, el informe y las capturas antes de marcar M1 como `verified` e integrar en `main`.
