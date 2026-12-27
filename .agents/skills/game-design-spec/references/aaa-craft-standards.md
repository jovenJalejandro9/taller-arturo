# Estándar AAA v4 — Físicas Reales, Diseño de Niveles, Profundidad en 4 Planos y Rejugabilidad

Esta referencia define el nivel mínimo de oficio para cualquier hito AAA en el Taller de Juegos de Arturo. Ningún juego puede quedarse en físicas aproximadas, dificultad única permisiva o campañas que se terminen en 10 minutos.

## 1. Selector de dificultad real en 3 niveles (persistido en `localStorage`)
Todo juego debe ofrecer en su menú principal (y visible en el HUD) **3 niveles de dificultad** con consecuencias reales en físicas, IA y reglas:
- **`peque` (🐣 Peque · 3–4 años):** ayudas amables, sin muerte punitiva, ritmo relajado, ideal para Arturo pequeño.
- **`aventurero` (🦖 Aventurero · 5–7 años):** sin ayudas automáticas ni frenado artificial de la IA, daño/tiros/tiempo con tensión equilibrada, 3 estrellas exigentes, obstáculos activos.
- **`maestro` (🔥 Maestro · Reto):** vidas/tiros limitados reales (puede haber derrota de nivel y reintento), IA competitiva o contrarreloj exigente, estructuras/enemigos reforzados y tabla de récords propios.

## 2. Longevidad y rejugabilidad real (que dure semanas, no 10 minutos)
- **Curva Kishōtenketsu por mundo:** Nivel 1 introduce 1 mecánica nueva en entorno seguro → niveles intermedios la desarrollan y combinan con anteriores → nivel final del mundo la exprime en un clímax o Jefe.
- **Modo Infinito / Desafío / Duelo obligatorio:** cada juego incluye al menos un modo rejugable sin fin (Castillos Infinitos validados físicamente, Copa Grand Prix + Contrarreloj Fantasma + Espejo, Duelo vs. Bola Rival, Arena de Supervivencia Infinita o Duelo 2 Jugadores en la misma tablet).
- **Desbloqueables tangibles:** conseguir estrellas o monedas desbloquea piezas, héroes, aspectos, karts o evoluciones visibles que cambian la sensación de juego.

## 3. Físicas auténticas (prohibido el "truco plano")
- **Sin raíles ocultos ni gravedad a cero cuando el género exige peso:**
  - *Destrucción (Matter.js):* matriz real de eficacia **material × héroe**, fractura de vigas en **trozos rígidos físicos con inercia** (no simplemente borrar el bloque), y mecanismos reales con `Matter.Constraint` (cuerdas cortables, balancines con eje, ruedas, globos ascendentes).
  - *Conducción 2D/2.5D:* modelo libre con **ángulo de deriva real (*slip angle*)** separando orientación del morro y vector velocidad, fricción diferenciada por superficie (pista, hierba/arena, hielo, charcos), salto con velocidad vertical `vz` y gravedad real + compresión de suspensión al caer, choques con conservación de momento según masa.
  - *Rodado 3D (Three.js + Rapier):* terreno con relieve real (*heightfield*, cuestas, rampas), gravedad activa, inercia escalada por masa y bamboleo asimétrico temporal al absorber objetos grandes.
  - *Combate de oleadas:* separación física de masas (*boids / soft crowd*), empuje en cadena (efecto bolos), dash con *i-frames*, proyectiles con trayectoria física.
  - *Peggle / rebotes:* efecto Magnus por rotación (*spin*) en vuelo, pivotes sobre micro-muelles elásticos, bloques móviles con transferencia tangencial de velocidad.

## 4. Jerarquía óptica en 4 planos y animación con alma (Estilo 4 Papercraft Pop-Up)
1. **Plano 1 (Fondo lejano):** menor contraste, tintado atmosférico y luz volumétrica suave para que nunca compita con el primer plano.
2. **Plano 2 (Escenario):** cartón mate / corrugado 2.5D con **una dirección de luz coherente (arriba-izquierda ~35°)** y sombras proyectadas consistentes.
3. **Plano 3 (Entidades jugables):** máximo contraste, **borde troquelado crema/blanco de 2–3 px**, textura diferenciada de materiales (cartón mate, madera veteada con grietas en 3 estados, papel vegetal retroiluminado, pan de oro especular) y **sombra de contacto pegada al suelo** que se encoge y difumina al elevarse.
4. **Plano 4 (Primer plano teatral):** siluetas oscuras desenfocadas/recortadas pasando delante en paralaje `1.25×–1.35×`.
5. **Animación en 3 tiempos:** *Anticipación* (encogimiento) → *Impacto* (micro-hitstop 30–50 ms + flash blanco + deformación elástica) → *Recuperación* (*overshoot* amortiguado), más **reacciones del entorno** (expresiones de susto/burla en enemigos, árboles que tiemblan con impactos, pájaros de papel que alzan el vuelo).
6. **Cámara cinematográfica:** anticipación direccional (*look-ahead*) y zoom emocional automático al apuntar o durante reacciones en cadena.
