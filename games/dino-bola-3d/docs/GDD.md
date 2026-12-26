# GDD — Dino Bola Tragona 3D

- **Slug:** `dino-bola-3d`
- **Motor:** Three.js (3D estilizado, 60fps en tablet, sin depender de físicas pesadas externas)
- **Referencia base:** *Katamari Damacy* / *Hole.io* adaptado a niños de **3–5 años**
- **Público:** Arturo (3–5 años) en tablet (1 solo dedo, sin presión de reloj, cero frustración)

## Core Loop (10–20 segundos)
1. Arrastra **1 solo dedo** en cualquier punto de la pantalla (o flechas/WASD) para rodar una bola jurásica adorable con carita de dinosaurio.
2. Todo objeto **más pequeño que la bola** se absorbe/pega a la superficie con partículas doradas, sonido *pop* ascendente y ligero *squash & stretch*.
3. Al absorber objetos, la bola crece suavemente y la cámara se aleja poco a poco revelando objetos mayores (bayas y huevitos → palmeras y bebés dino → coches/rocas → volcanes y T-Rex gigantes).
4. Si chocas contra algo más grande, rebotas con un *boing* gracioso y estrellitas — **nunca pierdes objetos ni hay Game Over**.

## 3 Niveles Jurásicos + Modo Libre sin reloj
1. **Valle de Huevos** (pradera verde brillante): meta de tamaño `3.2m`. Objetos en 3 tallas: bayas/flores/huevitos → arbustos/troncos/bebés triceratops → nidos grandes y árboles jurásicos.
2. **Selva de Palmeras** (isla soleada con arena y laguna turquesa): meta `4.2m`. Conchas/frutas/piedritas → helechos/estegosaurios/tambores → palmeras gigantes y tótems jurásicos.
3. **Volcán de Gigantes** (roca violeta-naranja alegre, ríos de lava brillante que dan turbo): meta `5.2m`. Cristales/huesitos/chispas → huevos de fuego/ankilosaurios/arcos → mini-volcanes y estatuas T-Rex.
- **Modo Libre:** accesible desde el menú y también tras ganar cualquier nivel ("Seguir rodando") para absorber el 100% del mapa sin prisa.

## Controles (Tablet-first)
- **Arrastrar 1 dedo en cualquier parte:** joystick flotante translúcido suave; dirección y velocidad proporcionales al arrastre.
- **Botón grande ⚡ Turbo** (esquina inferior derecha): impulso alegre de 1.5s con estela arcoíris.
- **Botón 🔊 Sonido** y **🏠 Menú / Niveles** grandes en la barra superior.
- **Teclado (fallback):** flechas / WASD + Espacio para Turbo.

## Audio y Voces (ElevenLabs + WebAudio)
- `GameAudio` de `@arturo/game-core`: carga `asset-manifest.json` con voces `vo_hola_arturo`, `vo_que_gigante`, `vo_nivel_superado`, `vo_ganaste_arturo`, `vo_increible_arturo`.
- SFX WebAudio: `playPop(combo)` ascendente al absorber, `playBoing()` al chocar con algo grande, `playFanfare()` al completar nivel.

## Guardado en tablet
- `localStorage` (`arturo_dino_bola_v1`): estrellas (1–3) y mejor tamaño por cada uno de los 3 niveles.
