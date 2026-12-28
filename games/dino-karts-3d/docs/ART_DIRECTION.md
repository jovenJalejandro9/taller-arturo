# Dirección de Arte — Dino Karts 3D (Maqueta 3D Papercraft / Diorama al Límite WebGL2)

## 1. Visión Visual ("Fotografiado con lente macro en un taller artesanal")
**Dino Karts 3D** lleva el **Estilo 4 (Libro Pop-Up en Papel Recortado y Papel Vegetal Retroiluminado)** al máximo nivel posible en **Three.js + WebGL2**:
- No es un 3D "plástico genérico": cada superficie debe parecer **cartón kraft corrugado, cartulina con grano prensado, madera balsa, papel vegetal retroiluminado o pan de oro metálico**, iluminado con una luz cálida de maqueta y fotografiado con **desenfoque *tilt-shift* de lente macro**.
- Referencia visual directa del taller: `games/dino-karts-3d/docs/art-reference-papercraft.jpg` (si existe) y el estándar `.agents/skills/game-design-spec/references/aaa-craft-standards.md`.

## 2. Pipeline PBR y Shaders GLSL (Hito M2)
- **Mapas procedurales en Canvas/DataTexture (albedo + normal map + roughness map):**
  - **Cartón kraft corrugado (`#c89b6e` / `#8f6239`):** estrías reales en el normal map, alta rugosidad (`0.88`), cantos acanalados visibles en los bordes de la pista y puentes.
  - **Cartulina mate con fibra (`#faf3e0` / `#558f4e` / `#3e6d7a`):** grano fino en normal map + costuras punteadas impresas en bordes de pista y banderas.
  - **Papel vegetal / hielo retroiluminado (`#8ef3ff` / `#d6fcff`):** baja rugosidad (`0.22`), emisivo suave con Fresnel en bordes para brillo interior.
  - **Pan de oro (`#ffd452` / `#c98416`):** metalness `0.85`, roughness `0.26`, reflejos cálidos en monedas, trofeos, aros aéreos y detalles del circuito volcánico.
- **Shaders GLSL propios:**
  - **Agua plisada / oleaje:** ondas triangulares suaves estilo papel plegado con espuma animada y brillos especulares.
  - **Magma volcánico:** costra oscura de cartón quemado con grietas emisivas pulsantes que disparan *bloom* real.
  - **Cielo hemisférico + rayos volumétricos cálidos** y niebla exponencial atmosférica coordinada por circuito.
- **Post-procesado (`EffectComposer` en WebGL2):**
  1. `RenderPass` + `ACESFilmicToneMapping`.
  2. `UnrealBloomPass` selectivo (umbral alto para que SOLO brillen chispas de derrape, aros dorados, cristales retroiluminados, turbo y magma — nunca lavar la escena).
  3. **Shader *Tilt-Shift* + viñeta cálida artesanal:** desenfoque suave progresivo en los bordes superior e inferior del encuadre para vender la sensación de maqueta en miniatura real.
  4. **Calidad adaptativa:** ajuste automático (o interruptor `Alta / Media` en pausa) para mantener 60 fps fluidos tanto en MacBook/PC como en iPad.

## 3. Paleta base por circuito
- **Valle Pop-Up:** cielo crema-turquesa `#d7f2e8`, pradera cartulina `#6fb35b`, pista ocre kraft `#c99863`, agua `#2aa8be`, luz solar `#fff0c4`.
- **Cueva de Papel Vegetal:** caverna índigo `#1c2d42`, cristales cian/menta `#64f5f0`, hielo `#b5f3ff`, pista pizarra `#485478`, farolillos `#ffd978`.
- **Playa de Origami:** cielo coral-turquesa `#bceeff`, arena crema `#f5ddb0`, mar `#189ad3`, acantilados terracota `#d47b52`, aros oro `#ffd447`.
- **Cráter de Pan de Oro:** cielo crepuscular `#3a2138`, roca basalto `#4a3742`, magma `#ff6324`, pista obsidiana-oro `#3d2f3a`, pan de oro `#ffcf4d`.

## 4. Personajes 3D articulados (Hito M3)
- **Prohibido usar sprites planos pegados o esferas sin gracia:** cada piloto (Rex, Chispa, Ola, Trini) y cada kart es un **ensamblaje 3D articulado de múltiples piezas de cartulina/origami** con costuras pintadas, ojos expresivos con pupilas brillantes, cabeza que mira hacia la curva, mandíbula/cola/bufanda con movimiento secundario y 4 ruedas independientes con suspensión visible + escape que vibra.
- **Ala delta desplegable:** estructura de varillas de madera balsa y lona de papel plegado que se abre por encima del kart con animación elástica al entrar en vuelo y se inclina al girar.

## 5. Audio (Hito M6)
- **Cero voces sintéticas inquietantes (ElevenLabs prohibido).**
- Motor de audio adaptativo en Web Audio (RPM del kart modulado por velocidad/turbo/salto, chirrido táctil de derrape escalando en tono por nivel de chispas, viento del planeador, impactos de madera/cartón/hielo) + soporte automático para pistas estéreo **Gemini Lyria 4** (`bgm_valle`, `bgm_cueva`, `bgm_playa`, `bgm_crater`, `bgm_menu`) cuando estén en `asset-manifest.json`.
