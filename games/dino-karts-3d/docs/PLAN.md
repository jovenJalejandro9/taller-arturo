# ExecPlan — Dino Karts 3D (6 Hitos Quirúrgicos con GPT-6.3 Astra `xhigh`)

## Objetivo
Construir **Dino Karts 3D** llevando a **GPT-6.3 Astra (`xhigh`)** al límite real de calidad técnica y visual mediante **6 hitos quirúrgicos** donde cada hito perfecciona **un único subsistema** hasta nivel estudio antes de pasar al siguiente.

## Arquitectura de módulos (`games/dino-karts-3d/src/`)
Separación estricta entre simulación fija (`1/60s`) y render WebGL2:
- `src/track/` — spline 3D cerrada con elevación y peralte (*banking*), muestreo de superficie/normal/borde, rampas de planeador, térmicas, superficies (pista/hierba/hielo/turbo) y los 4 circuitos (M1 → M4).
- `src/physics/` — dinámica 3D del kart (4 ruedas con suspensión, *slip-angle*, hop-and-drift en 3 niveles, aerodinámica del planeador 3D, colisiones kart-kart/muros y rescate) y objetos físicos 3D (M1, M5).
- `src/render/` — escena Three.js, cámara dinámica con FOV/spring, pipeline PBR/normal-maps/shaders GLSL/EffectComposer (`Bloom` + `Tilt-Shift`), partículas GPU instanciadas y pantalla partida 2P (M1 → M2 → M5).
- `src/models/` — karts 3D articulados (5 chasis), 4 pilotos dino articulados con movimiento secundario, 3 alas delta desplegables y peana del Garaje 3D (M3).
- `src/gameplay/` — máquina de estados, Copa Grand Prix, Espejo, Fantasma 3D, IA por nodos, ítems 3D y guardado `arturo_dino_karts_3d_v1` (M4, M5).
- `src/audio/` — motor de audio adaptativo (RPM, derrape, viento planeador, cuenta atrás, música por capas + hooks Lyria 4) (M6).
- `src/ui/` — HUD, menú Pop-Up, selector de 3 dificultades, garaje, podio y controles táctiles híbridos (`@arturo/ui-kit`) (M1 → M6).

## Plan de 6 Hitos Quirúrgicos
1. **M1 — Motor Físico 3D + Circuito Greybox + Planeador + Cámara Dinámica:** clavar las sensaciones de conducción 3D, suspensión 4 ruedas, derrape 3 niveles, peraltes, vuelo en planeador con térmicas, 3 dificultades y controles teclado+táctil+mando en greybox limpio.
2. **M2 — Motor Visual WebGL2 al Límite (PBR, Normal Maps, Bloom, Tilt-Shift, GLSL Agua/Lava y Partículas GPU):** transformar el motor visual en una maqueta fotográfica papercraft sin romper la física de M1.
3. **M3 — Karts y Dinos 3D Articulados + Garaje 3D Interactivo:** 4 pilotos articulados con movimiento secundario, 5 chasis 3D, 3 planeadores desplegables y garaje giratorio 3D.
4. **M4 — 4 Circuitos 3D Épicos + Copa Grand Prix + Espejo + Contrarreloj Fantasma:** Valle Pop-Up, Cueva de Papel Vegetal, Playa de Origami y Cráter de Pan de Oro con escenografía rica, atajos aéreos, Copa de 4 carreras y Fantasma 3D persistido.
5. **M5 — Objetos Físicos 3D + IA Competitiva + Pantalla Partida 2 Jugadores (2P Split-Screen):** 6 ítems 3D reales, IA competitiva de 4–6 corredores y modo 2P split-screen real (teclado/mando/iPad).
6. **M6 — Audio Adaptativo 3D, Cuenta Atrás con Salida Turbo, Pulido 60 FPS e Integración Arcade Hub:** sonido dinámico completo, Rocket Start, optimización adaptativa iPad/desktop y cierre del juego insignia.

## Decision Log
- 2026-12-28: Proyecto insignia `dino-karts-3d` creado tras confirmar las 5 decisiones clave con Alex (nuevo juego junto al 2D, Papercraft 3D al límite con normal maps + bloom + tilt-shift, híbrido 3 dificultades teclado/tablet/mando, verticalidad + planeador 3D, 6 hitos quirúrgicos).
- 2026-12-28: Puerto Playwright dedicado fijado en `4276` para no colisionar con los 5 juegos existentes (`4271`–`4275`).

## Surprises & Discoveries
- *(Registrar hallazgos técnicos durante cada hito)*
