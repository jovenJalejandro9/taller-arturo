# Arcade de Arturo v2 — encargo común (26 dic 2026)

## Qué dijo Alex de la v1 (literal, es el criterio de aceptación)
«Los juegos no están al nivel, no has pensado en grande. Necesito que trabajes mucho más los diseños y la lógica. Además, cada nivel dura muy poco, tiene que durar más, tiene que ser más divertido. Enseguida se termina el juego. Dale una vuelta, fíjate en las referencias y hazlo de nuevo.»

Este encargo está autorizado de principio a fin: sustituye a la regla de AGENTS.md de "preguntar 5 cosas antes". No preguntes; decide y anota en PLAN.md (Decision Log). Puedes rehacer el juego desde cero si es mejor.

## Público
Arturo, 3 años, en tablet (también móvil y escritorio, horizontal y vertical). No sabe leer.
- Un solo dedo. Botones enormes (>=72px). Iconos antes que texto; toda instrucción importante, con voz.
- Nunca se pierde, sin relojes que castiguen, sin callejones sin salida. Si se atasca, ayuda automática progresiva; si no toca en 8 s, una mano animada enseña el gesto.
- Botón de pausa y de volver. Progreso guardado (localStorage, clave nueva v2; tolera datos corruptos o ausentes). Reinicio de progreso solo para adultos (pulsación larga).

## Piensa en grande
- Mapa de aventura ilustrado y animado con 5 mundos y un camino de niveles que se desbloquean (las estrellas nunca bloquean el avance). En testMode se puede saltar a cualquier nivel.
- Cada mundo: decorado, paleta, música generativa WebAudio propia, objetos/enemigos propios y al menos UNA mecánica nueva. Jefe o gran momento al final de cada mundo.
- Motivos para volver: álbum de pegatinas (>=40, dinos con nombre y dibujo propio), cofres sorpresa, dinos/aspectos desbloqueables que se eligen y se notan al jugar.
- Variedad dentro de cada nivel: varias fases/objetivos encadenados y eventos sorpresa, no lo mismo estirado. Nada de alargar con esperas o más puntos de vida.
- Juice: squash & stretch, partículas, combos, notas ascendentes, sacudida suave, celebraciones grandes al acabar nivel y mundo.
- Arte pulido y coherente (contornos, sombras, volumen, ojos con brillo, animaciones de reposo y reacción). Fondos vivos con parallax y efectos inspirados en: Liquid Chrome (reactbits.dev/backgrounds/liquid-chrome: líquido ondulante para agua/lava/portales, en shader o canvas), fondos de animate-ui.com/docs/backgrounds y shadcn.io/background (estrellas, aurora, burbujas, degradados en movimiento), héroe con profundidad de 21st.dev (responsive-hero-banner) y animaciones CSS elásticas. No tienes red: reimplementa la idea, no copies código. Si tienes generación de imágenes integrada, puedes usarla para fondos/mapa (guárdalos optimizados en public/assets); si no, arte procedural/SVG de calidad. Sin recursos externos en tiempo de ejecución.
- Referencias de juego: Katamari Damacy / Hole.io, Peggle, Vampire Survivors; y lo que hace duraderos los juegos infantiles (Toca Boca, Sago Mini, PBS Kids: descubrimiento, coleccionar, elegir, celebrar).

## Voces
Ya están generadas en castellano y en el asset-manifest (vo_*.mp3: como, mundo1..5, elige_mundo, pegatina, album, premio, mundo_nuevo, jefe, jefe_amigo, descanso, dino_nuevo, muy_bien, genial, guau, otra_vez, misiones…). Úsalas todas en su momento, sin solaparse (cola de voz). No generes otras.

## Duración (obligatoria y medida)
Separa la lógica del juego del render para que un bot determinista pueda jugarla sin navegador. Escribe games/<slug>/scripts/sim-duration.mjs (ejecutable con node; puedes usar esbuild/vite ya instalados) que juegue TODOS los niveles con un bot "avaricioso" pero con entradas realistas (velocidad de dedo humana, tiempo de apuntado >=2 s cuando haya que apuntar; sin teletransportes, sin atajos), imprima segundos por nivel y total, y falle si no se cumplen los mínimos de tu encargo. Las celebraciones y menús NO cuentan. Los mínimos se cumplen con contenido y objetivos, no con esperas. Ningún nivel puede superar 6 min con el bot.

## Verificación
- npm -w games/<slug> run typecheck y run build en verde; simulación de duración en verde.
- Reescribe tests/e2e: arranque, mapa, jugar con toques reales, completar nivel, desbloqueo, álbum, persistencia, jefe de cada mundo, voces cargan, 0 errores de consola/WebGL/assets, en 1280x720, tablet 1024x768 y 768x1024, móvil 390x844. Capturas en $SHOT_DIR (por defecto .codex-runs/<slug>-v2/screenshots).
- Rendimiento: 60 fps objetivo en tablet (reutiliza objetos, limita partículas).
- El sandbox puede impedir abrir puertos o el navegador: si pasa, NO pidas permisos ni insistas; deja las pruebas escritas, el orquestador las ejecutará. No uses los puertos 5350-5354, 5361, 5362; conserva el puerto de prueba que ya usa tu spec.
- No modifiques packages/, apps/ ni otros juegos (si necesitas algo compartido, ponlo dentro de tu juego). No instales dependencias. No hagas commit (lo hace el orquestador).
- Actualiza games/<slug>/docs/GDD.md y PROGRESS.md (lista de mundos, niveles, mecánicas, duración simulada real).

