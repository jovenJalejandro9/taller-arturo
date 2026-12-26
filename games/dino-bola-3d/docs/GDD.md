# Dino Bola Tragona 3D · V2

Arturo, de tres años, dirige con un dedo una bola de dinosaurio. Los objetos que caben se pegan a su superficie y ruedan con ella. Los grandes producen un rebote suave. Al crecer puede volver a recogerlos. Ningún golpe quita progreso y el tiempo nunca decide si gana.

## El viaje

La portada abre el mapa de cinco mundos. Cada mundo tiene una ruta de cuatro paradas y un modo libre. Terminar una parada abre la siguiente. La cuarta da acceso al siguiente mundo. El mapa muestra estrellas como recuerdo de las etapas.

Cada nivel tiene tres islas y dos puentes. La bola empieza con un diámetro de un metro. Los finales de etapa marcan 1,94, 3,45 y 6,4 m. En cada isla se encadenan dos búsquedas y el regreso al nido o a un cofre. Los nidos reúnen a la familia. Los cofres pueden dar salto, turbo o imán. Las dos primeras entregas abren el paso a una isla mayor. Un camino de puntos y una flecha señalan el objetivo más cercano. La ficha del HUD muestra el modelo que hay que buscar.

En los niveles 4, 8, 12, 16 y 20 el gigante se deja ver desde el inicio. Si se le toca cuando aún es grande, lanza la bola y una lluvia de piezas. Al final la bola supera su tamaño. Se le puede alcanzar en una persecución de radio decreciente. Vuelve pequeño y amigo, celebra la victoria y acompaña a la bola si se sigue en modo libre.

## Contenido y duración medida

| Mundo | Niveles y segundos con turbo | Mecánica y final |
| --- | --- | --- |
| Valle de Huevos | 1. El primer nido · 127,78 / 2. Setas hasta el cielo · 127,72 / 3. La gran estampida · 147,98 / 4. Trufa y el arcoíris · 160,17 | Huevos, nidos, setas, fruta en el aire y una manada de triceratops que corre y se une a la fila. Trufa gira a la derecha. |
| Selva de Palmeras | 5. El río cantor · 130,03 / 6. Palmeras bailarinas · 143,93 / 7. El templo flotante · 152,75 / 8. El baile de Tambor · 133,68 | Corriente, tambores, palmeras que se sacuden y sueltan fruta y tótems magnéticos. Tambor cambia de ritmo. |
| Playa de las Conchas | 9. La marea rosa · 157,42 / 10. Pinzas a la carrera · 180,37 / 11. Castillos de arena · 163,68 / 12. Coral y las olas · 173,35 | Olas con conchas, cangrejos, perlas y cubos que levantan castillos y esparcen estrellas de mar. Coral sigue una curva ondulada. |
| Montaña de Nieve | 13. Bolas de algodón · 153,53 / 14. La cueva de cristal · 156,77 / 15. La pista de hielo · 147,72 / 16. El abrazo de Pompón · 157,65 | Crecimiento al rodar, pinos, deslizamiento y eslalon entre banderines con caminos de cristales. Pompón gira a la izquierda. |
| Volcán de Gigantes | 17. Despierta, volcán · 114,40 / 18. La fuente de fuego · 136,18 / 19. Huellas gigantes · 138,35 / 20. La corona de Candela · 142,50 | Lava, géiseres, chispas y huellas que despiertan pequeños tiranosaurios. Candela cierra el viaje con la espiral más rápida. |

Con semilla 12345, el recorrido avaricioso con turbo suma **2.945,97 s (49 min 5,97 s)**. Con el arrastre normal suma 3.367,15 s (56 min 7,15 s). Cada cifra se redondea por separado. Ambos usan el mismo motor y el mismo límite de 360 píxeles por segundo. El bot corrige la dirección cinco veces por segundo mientras rueda. Solo se cuenta la simulación hasta el contacto final. No hay disparos, turnos ni tiempos de apuntado.

El guion también simula giros erráticos, arrastres breves con descansos, inactividad total y un dedo fijo a la derecha. Con esa semilla los peores niveles respectivos duraron 238,50, 230,18, 241,78 y 257,00 s. Son pruebas de asistencia. Falta observar cómo juega Arturo.

## Controles y ayudas

- Arrastrar mueve el joystick flotante. A partir de 48 px se alcanza la velocidad normal máxima. Estirar hasta 87 px activa el turbo cuando está disponible. También sirven el rayo o el espacio, con seis segundos de recarga. Flechas y WASD para el teclado.
- Recoger cinco piezas de un salto prolonga el arcoíris con turbo e imán. El imán deja que el abrazo final se gane por contacto.
- La ayuda aumenta el radio de recogida y corrige el rumbo cuando el dedo se desvía o se detiene a menudo. Se conserva entre aciertos y cede al conducir bien. A los ocho segundos sin mover aparece una mano hacia el objetivo y se recuerda la instrucción por voz. Si continúa la inactividad, la bola se guía sola.
- La pausa permite seguir, repetir, salir al mapa o cambiar el sonido. Al ocultar la página se interrumpe la partida.
- En modo libre se abren los puentes en ambos sentidos y el diámetro puede alcanzar nueve metros. En cada mundo reaparecen juguetes especiales como setas, tambores, perlas, cristales o géiseres. Al continuar tras una victoria también vuelven los objetos recogidos en campaña.

## Colección y guardado

Dos pegatinas con nombre por primera victoria completan cinco páginas de ocho. Hay seis aspectos, Lima de inicio y Cielo, Mango, Burbuja, Nube y Chispa al hacerse amigo de cada gigante. El vestidor permite elegir uno y borrar el progreso manteniendo el botón de adultos cuatro segundos. La clave `arturo_dino_bola_v2` conserva victorias, estrellas, aspecto y silencio. Tolerancia a datos corruptos y funcionamiento en memoria si no hay almacenamiento. Cada estrella de una parada pendiente permite reanudarla en la isla siguiente al volver desde el mapa. Los objetivos parciales dentro de una isla se reinician. Repetir desde pausa empieza en la primera isla y conserva el mejor resultado.

## Sonido y motor

Los cinco acompañamientos originales de Web Audio varían en pulso, timbre y patrón. La música baja durante las locuciones. Las 27 voces castellanas se cargan desde el manifiesto y se reproducen en cola. Hay sonidos de combinación, rebote, salto y fin de nivel.

Three.js dibuja los modelos, las instancias y las superficies animadas. La simulación común de navegador y Node usa un paso de 1/60 s y sensores estáticos de Rapier. El puente de desarrollo y prueba acepta semilla, lectura del estado, avance manual, carga de nivel e inyección de controles. Para reproducir la medición se ejecuta `node games/dino-bola-3d/scripts/sim-duration.mjs` en la raíz.
