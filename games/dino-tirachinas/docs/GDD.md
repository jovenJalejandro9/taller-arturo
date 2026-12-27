# GDD — Dino Tirachinas Pop-Up

- **Slug:** `dino-tirachinas`
- **Motor:** Phaser 3 + **Matter.js** (física real de cuerpos rígidos integrada en Phaser 3!)
- **Referencia base:** *Angry Birds* en **Estilo 4: Libro Pop-Up de Papel Recortado y Papel Vegetal Retroiluminado** adaptado a **3–5 años (Arturo)**
- **Audio:** Foley táctil de tirachinas de madera/goma, crujido de cartón, tintineo de cristal/papel vegetal, confeti TNT + música armónica cálida (cero voces *creepy*, listo para pistas estéreo **Gemini Lyria 4** `bgm_world0..2` y `bgm_win`).

## Core Loop
1. La cámara hace un **paneo cinematográfico inicial** desde el castillo de cartón hasta el tirachinas gigante de papel kraft.
2. Arrastras con **1 dedo** al dino héroe hacia atrás en el tirachinas (banda elástica doble real + **parábola cinemática de puntos dorados** + estiramiento con tensión sonora) y sueltas para lanzar!
3. Mientras vuela, la cámara lo sigue suavemente; **tocar la pantalla en pleno vuelo activa el poder del dino**:
   - **🦖 Rex Rojo (Boomer):** onda expansiva dorada de confeti que derriba bloques cercanos.
   - **🦕 Trío Azul (Raptor):** se divide en 3 raptors de origami veloces en abanico.
   - **🛡️ Estego Dorado (Meteorito):** cae en picado con *squash* y peso gigante aplastando piedra!
4. El impacto desata **derrumbes reales en cadena con Matter.js** (tablas de cartón acanalado, bloques de hielo de papel vegetal retroiluminado que se rompen en triángulos, piedra plegada pesada y cajas doradas de **TNT-Confeti**), con breve *bullet-time* (`0.35x`) en golpes clave, *screen shake* proporcional y explosiones de confeti cuando los objetivos traviesos caen!
5. **9 castillos diseñados a mano en 3 mundos Pop-Up** (*Bosque de Cartón*, *Cueva de Papel Vegetal*, *Fortaleza del Volcán*), con rescate amistoso **"+3 Dinos Extra"** si se acaban los tiros (cero frustración para 3–5 años!) y estrellas guardadas en `localStorage` (`arturo_dino_tirachinas_v1`).
