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

## 2026-12-27 — M2 listo para revisión

- Conducción libre en Aventurero y Maestro, ayuda de centrado en Peque, rebufo, deslizamiento, contravolante, cinco superficies, gravedad, suspensión y choques por masa. Los rivales de 100 y 150 cc conservan su ritmo en la última vuelta.
- Seis circuitos de tres vueltas en Carrera rápida, Copa Grand Prix, Espejo y Contrarreloj. La copa suma puntos en tres carreras y la contrarreloj guarda un fantasma por pista y cilindrada.
- El álbum anterior conserva los resultados y admite seis circuitos. Se añaden banco, cuatro chasis comprables, seis objetos, medallas y récords. Los circuitos incorporan público animado, huellas, efectos por superficie, un paso elevado y un atajo en el bosque.
- El puente de depuración conserva los controles de M1 e incluye la configuración, física, clasificación, monedas y fantasma. Las decisiones y los identificadores se describen en `PLAN.md`.

### Verificación

```sh
npm -w games/dino-karts run typecheck
npm -w games/dino-karts run build
SHOT_DIR="/Users/alexhome/proyectos/taller-arturo/.codex-runs/dino-karts-M2/screenshots" npx playwright test games/dino-karts/tests/e2e
```

TypeScript pasó sin errores. Vite compiló con el aviso de tamaño del paquete que incluye Phaser (380,75 kB gzip). Pasaron 15 de 15 pruebas en Chromium en 2,0 minutos, con el servidor en el puerto 4274 y `?testMode=true&seed=12345`. Los controles de consola, ejecución, red y WebGL no detectaron errores. Vite se cerró en `afterAll`.

- Se comprobaron la selección y la persistencia, la migración de tres a seis resultados, el manejo por teclado, arrastre y dos dedos, el uso manual de objetos, las compras y el saldo al recargar.
- La copa de Cueva, Lago y Bosque terminó por distancia recorrida con 30 puntos del jugador. Se comprobó el fantasma de Playa tras recargar, con una trayectoria distinta a la del jugador y un error inferior a una unidad por eje en la muestra comparada.
- La prueba de simulación en Chromium completó tres vueltas en las 72 combinaciones de seis pistas, tres motores y cuatro modos. En Peque no se dio dirección. En 100 y 150 cc se enviaron entradas de giro desde la prueba. Se verificaron también los seis efectos, el impulso de choque, la gravedad, la suspensión y el paso por los dos niveles del lago.

### Revisión visual

Se inspeccionaron las siete capturas requeridas y cuatro adicionales de M2 guardadas en `SHOT_DIR`, junto con las diez de regresión de M1. Tras corregir el solape del rebufo en tablet y el espacio de los puntos en el podio se comprobó que los textos y mandos quedan dentro de pantalla. Se ven las huellas, el hielo, la sombra del puente, el piloto bajo el tablero translúcido y el fantasma separado del jugador.

| Vista | Capturas M2 |
| --- | --- |
| Escritorio 1280 × 720 | `m2-menu-modes.png`, `m2-free-drift-skidmarks.png`, `m2-ice-cave-track.png`, `m2-grand-prix-hud.png`, `m2-time-trial-ghost.png`, `m2-podium-cup.png`, `m2-night-shortcut.png`, `m2-underpass.png`, `m2-garage.png` |
| Tablet horizontal 1024 × 768 | `m2-tablet.png` |
| Tablet vertical 768 × 1024 | `m2-garage-vertical.png` |

La tablet se emuló en Chromium. El manifiesto carece de pistas de Lyria, por lo que se ejercitó el audio armónico de respaldo sin voces. Queda la revisión independiente de Alex y Gemini del diff, el informe y las capturas antes de marcar M2 como `verified` e integrar en `main`.
