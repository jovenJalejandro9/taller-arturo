# GDD — Dino Karts 3D (Juego Insignia al Límite de Astra)

- **Slug:** `dino-karts-3d`
- **Motor:** Three.js (`^0.175.0`) + WebGL2 + `@dimforge/rapier3d-compat` (`^0.14.0`) + TypeScript estricto (`@arturo/game-core`, `@arturo/ui-kit`)
- **Referencia base:** *Mario Kart 8 Deluxe* × *Crash Team Racing* × *Paper Mario: The Origami King* (tercera persona 3D real en maqueta Pop-Up artesanal).
- **Puerto Playwright dedicado:** `4276`.
- **Guardado (`localStorage`):** `arturo_dino_karts_3d_v1`.

---

## 1. Core Loop (15–30 s)
Acelerar sobre una pista 3D con curvas peraltadas y relieve real → saltar y clavar **derrape con contravolante** cargando **mini-turbo en 3 niveles** (Azul 0.55 s → Naranja 1.35 s → Morado/Arcoíris 2.25 s) → despegar en rampas activando el **Planeador de Papel (Ala Delta 3D)** para volar por aros térmicos y atajos elevados → usar **objetos físicos 3D** y monedas para ganar velocidad punta → cruzar meta, desbloquear chasis/planeadores y conquistar la Copa Grand Prix, Espejo, Contrarreloj Fantasma o Pantalla Partida 2P.

## 2. Parámetros concretos de física 3D (paso fijo `1/60s`)
- **Velocidad punta base por cilindrada (`difficulty`):**
  - `peque` (**50cc**): `24 u/s` (auto-aceleración en tablet + guía suave anti-salida en barrancos + botones gigantes).
  - `aventurero` (**100cc**): `31 u/s` (conducción libre 100%, IA competitiva real sin frenar en la vuelta 3).
  - `maestro` (**150cc**): `38 u/s` (derrape técnico de precisión, IA agresiva trazando curvas y usando planeador/objetos, sin auto-disparo).
- **Bono de monedas:** cada moneda dorada recogida en pista (máx. 10) suma `+1.2%` a la velocidad punta (`+12%` con 10 monedas).
- **Suspensión 4 ruedas:** cada rueda muestrea la altura y normal exacta de la superficie 3D de la pista; compresión elástica amortiguada (`k = 28`, `damping = 6.5`), cabeceo al acelerar/frenar y balanceo del chasis en curvas.
- **Derrape 3D (*Hop-and-Slide*):**
  - Salto inicial (`vy = +5.2 u/s`, gravedad `-26 u/s²`) al pulsar Derrape.
  - Al aterrizar con dirección sostenida, entra en derrape con *slip-angle* real (`14°–34°`), giro interior ampliado y contravolante suave para abrir la curva.
  - Soltar dispara Mini-Turbo: Nivel 1 Azul (`+22%` vel., `0.75 s`), Nivel 2 Naranja (`+32%` vel., `1.25 s`), Nivel 3 Morado (`+42%` vel., `1.85 s`).
- **Planeador 3D (Ala Delta de Papel):**
  - Al cruzar una rampa azul/dorada con velocidad > `14 u/s`, se despliega automáticamente el ala delta de origami sobre el kart.
  - Física aerodinámica real: gravedad reducida (`-6.8 u/s²`), planeo controlable con cabeceo (*pitch* arriba = ganar altura/frenar ligeramente, abajo = picar y acelerar) y alabeo (*roll* al girar), más **corrientes térmicas ascendentes** (`+11 u/s²`) y **aros dorados de turbo aéreo** que impulsan `+35%`.
  - Al tocar tierra se pliega con compresión elástica de suspensión y nube de partículas.
- **Superficies con coeficientes físicos reales:**
  - Pista de cartón liso: fricción lateral `1.0`, arrastre `0.02`.
  - Hierba / arena fuera de pista: arrastre `0.16` (te frena salvo que lleves turbo/estrella).
  - Hielo / papel encerado: fricción lateral `0.28`, derrape largo y resbaladizo.
  - Bandas Turbo: impulso inmediato `+38%` durante `1.15 s`.
- **Rescate instantáneo:** si un kart cae por un barranco o fuera de límites, un gancho de papel artesanal (estilo Lakitu) lo devuelve suavemente al último nodo seguro de la pista en `< 1.1 s` sin bloqueo.

## 3. Controles híbridos (Teclado + Tablet Táctil + Mando Gamepad)
- **Teclado J1:** `W/S` o `↑/↓` (acelerar/frenar y cabeceo en planeador), `A/D` o `←/→` (girar/alabeo), `Espacio` / `Shift` (saltar + derrapar), `E` / `F` / `Enter` (usar objeto), `R` (mirar atrás).
- **Teclado J2 (Pantalla Partida M5):** `I/K/J/L` + `O` (derrape) + `U` (objeto) o Gamepad conectado.
- **Tablet / Móvil:** botones táctiles grandes estilo papercraft (Izquierda / Derecha, Derrape/Turbo, Objeto; en `Peque` auto-acelera y en `Aventurero/Maestro` añade opción de pedal o auto-aceleración con freno). En 2P en iPad, controles táctiles divididos.
- **Gamepad API:** stick izquierdo girar/planear, gatillo R2/A acelerar, L2/R1 derrapar, X/B usar objeto.

## 4. Contenido completo (6 Hitos Quirúrgicos)
- **4 Circuitos 3D épicos (3 vueltas cada uno):**
  1. **Valle Pop-Up:** colinas suaves de cartón, puente de madera sobre río plisado GLSL, gran salto con planeador sobre el cañón y gradas animadas.
  2. **Cueva de Papel Vegetal:** cristales retroiluminados con *bloom*, horquillas de hielo resbaladizo y vuelo subterráneo entre estalactitas con aros térmicos.
  3. **Playa de Origami:** acantilados curvos peraltados, oleaje GLSL reflectante, atajo aéreo desde el faro atravesando aros dorados.
  4. **Cráter de Pan de Oro:** espiral volcánica peraltada, lago de magma GLSL con grietas brillantes, cadenas de térmicas de lava para vuelos largos y meta en el castillo dorado.
- **Modos de juego:** Carrera Rápida, **Copa Grand Prix** (4 circuitos encadenados con clasificación por puntos y podio 3D), **Modo Espejo**, **Contrarreloj contra tu Fantasma 3D** y **Pantalla Partida 2 Jugadores (2P Split-Screen)**.
- **4 Pilotos 3D articulados:** `Rex` (pesado), `Chispa` (ligero), `Ola` (equilibrado), `Trini` (resistente).
- **Garaje 3D interactivo:** 5 chasis de kart 3D + 3 alas delta de origami desbloqueables con monedas, visibles en una peana giratoria 3D.
- **6 Objetos físicos 3D:** Concha Verde (rebota en muros), Concha Roja (persigue al rival por la pista 3D), Huevo Resbaladizo (trampa en pista), Estrella Arcoíris (invencible + velocidad), Onda Confeti (empuje radial 3D) y Pluma Dorada (salto + mini-planeo instantáneo).

## 5. Contrato `window.__GAME_DEBUG__`
Debe exponer en todos los hitos:
- `getState()` con: `game: 'dino-karts-3d'`, `scene`, `difficulty`, `mode`, `trackIndex`, `lap`, `position`, `speed`, `slipAngle`, `driftTier`, `airborne`, `gliding`, `pitch`, `roll`, `suspensionCompression`, `surface`, `coins`, `item`, `postFx`, `splitScreen`, `fps`, `playerPos`, `rivals`, `ghostActive`.
- `advanceTime(ms)` (bucle determinista `1/60s` con `?testMode=true&seed=12345`).
- `loadLevel(id)` / `setTrack(id)`, `setDifficulty(d)`, `setMode(m)`, `triggerAction(name, payload)` (incluyendo `start`, `teleportToRamp`, `teleportToBank`, `giveItem`, `useItem`, `finishRace`, `openGarage`, `setSplitScreen`, `togglePostFx`).
