# GDD — Dino Mini-Karts Pop-Up

- **Slug:** `dino-karts`
- **Motor:** Phaser 3 (2D/2.5D mesa diorama de cartón corrugado y papiroflexia con paralaje multicapa)
- **Referencia base:** *Micro Machines* × *Mario Kart* en **Estilo 4: Libro Pop-Up de Papel Recortado** adaptado a **3–5 años (Arturo)**
- **Audio:** Foley táctil de cartón/motor suave/derrape/turbo + música armónica cálida (cero voces *creepy*, listo para pistas estéreo **Gemini Lyria 4** `bgm_track0..2` y `bgm_win`).

## Core Loop
1. Elige tu piloto dino de cartulina cosida (`spr_paper_host0..3`) y uno de los **3 circuitos Pop-Up de mesa** (*Selva de Cartón*, *Playa de Papel Plegado*, *Volcán de Pan de Oro*).
2. El kart **acelera automáticamente** (pensado para 3–5 años en tablet!). Controlas con **2 botones táctiles gigantes Izquierda / Derecha** (o arrastrando 1 dedo a izquierda/derecha) + botón grande **⚡ Derrape / Turbo** (y flechas/WASD + Espacio en teclado).
3. Al mantener giro + botón de derrape/curva larga entra el **estado Hop-and-Slide de Mario Kart**: el kart hace un pequeño saltito con separación de sombra, desliza su parte trasera mientras la dirección visual se separa del vector de velocidad, y carga chispas **Cian → Dorado → Arcoíris**; al soltar dispara un **mini-turbo catapulta** con humo de papel recortado!
4. Pasa sobre **bandas arcoíris turbo** (`1.4x` velocidad) y **cajas sorpresa `?` de origami** que otorgan 3 poderes vistosos y fáciles (Estrella Turbo Arcoíris, Escudo de Papel Dorado, Onda de Confeti amistosa que empuja sin frenar en seco).
5. Carreras alegres de **3 vueltas** contra 3 rivales dino amistosos con *rubber-banding* generoso para que Arturo siempre viva adelantamientos emocionantes y celebraciones de podio con trofeos/estrellas guardados en `localStorage` (`arturo_dino_karts_v1`).
