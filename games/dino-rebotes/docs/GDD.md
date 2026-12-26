# GDD — Dino Rebotes Mágicos

- **Slug:** `dino-rebotes`
- **Motor:** Phaser 3 (2D con físicas Matter/Arcade o simulación elástica determinista de precisión)
- **Referencia base:** *Peggle* jurásico adaptado a niños de **3–5 años**
- **Público:** Arturo (3–5 años) en tablet (apuntar con 1 dedo, sin perder nunca por frustración, música y confeti)

## Core Loop (10–20 segundos)
1. Arrastra **1 dedo** para apuntar el cañón-volcán mágico en la parte superior (muestra trayectoria de puntos luminosos y primer rebote).
2. Suelta (o toca el botón gigante **🚀 ¡LANZA!**) para disparar un Huevo-Estrella brillante.
3. El huevo rebota por cristales azules, **huevos dorados** (objetivo del nivel) y **gemas verdes** (activan poder). Cada rebote toca una nota musical ascendente en escala pentatónica y suelta estrellas.
4. Abajo se desliza un **cubo-dino sonriente muy ancho** que atrapa el huevo y devuelve +1 lanzamiento gratis con animación alegre.
5. Al golpear el último huevo dorado: **cámara lenta mágica**, explosión arcoíris de confeti, fanfarria y voz *"¡Increíble, Arturo!"*.

## 3 Niveles Jurásicos + 3 Poderes Vistosos
1. **Cueva de Cristales:** arcos simétricos amplios y accesibles (10 huevos dorados).
2. **Cascada Jurásica:** forma de volcán/cascada con parachoques rebotadores elásticos y gemas brillantes (12 huevos dorados).
3. **Cráter Estelar:** constelación giratoria lenta de gemas con combos espectaculares (14 huevos dorados).

**3 Poderes seleccionables con iconos gigantes (también activables al tocar gema verde):**
1. **🥚 Huevo Gigante:** duplica el tamaño del huevo para arrasar fichas a su paso.
2. **🌈 Lluvia Triple:** divide el huevo en 3 huevos-estrella arcoíris simultáneos.
3. **🧲 Imán Arcoíris:** atrae el huevo suavemente hacia los huevos dorados cercanos.

## Adaptación 3–5 años (cero frustración)
- Empieza con 12 huevos por nivel.
- Si se acaban los huevos y aún quedan dorados, aparece un botón gigante alegre **"🦕 +5 Huevos de Dino"** (con voz `vo_huevos_extra`) para seguir jugando sin reiniciar el nivel!
- Fondo ilustrado jurásico cargado desde `asset-manifest.json` (`bg_cueva_magica`, etc.) con respaldo degradado rico.
- Guardado de estrellas y mejor puntuación en `localStorage` (`arturo_dino_rebotes_v1`).
