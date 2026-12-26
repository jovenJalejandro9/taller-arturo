# Dino Bola Tragona 3D · V2

Arturo, de tres años, dirige con un dedo una bola de dinosaurio. Los objetos que caben se pegan a su superficie y ruedan con ella. Los grandes producen un rebote suave. Al crecer puede volver a recogerlos. Ningún golpe quita progreso y el tiempo nunca decide si gana.

## El viaje

La portada abre el mapa de cinco mundos. Cada mundo tiene una ruta de cuatro paradas y un modo libre. Terminar una parada abre la siguiente. La cuarta da acceso al siguiente mundo. El mapa muestra estrellas como recuerdo de las etapas.

Cada nivel tiene tres islas y dos puentes. La bola empieza con un diámetro de un metro. Los finales de etapa marcan 1,94, 3,45 y 6,4 m. En cada isla se encadenan dos búsquedas y el regreso al nido o a un cofre. Los nidos reúnen a la familia. Los cofres pueden dar salto, turbo o imán. Las dos primeras entregas abren el paso a una isla mayor. Un camino de puntos y una flecha señalan el objetivo más cercano. La ficha del HUD muestra el modelo que hay que buscar.

En los niveles 4, 8, 12, 16 y 20 el gigante se deja ver desde el inicio. Si se le toca cuando aún es grande, lanza la bola y una lluvia de piezas. Al final la bola supera su tamaño. Se le puede alcanzar en una persecución de radio decreciente. Vuelve pequeño y amigo, celebra la victoria y acompaña a la bola si se sigue en modo libre.

## Contenido y duración medida

| Mundo | Niveles en orden y duración en segundos | Mecánica y final |
| --- | --- | --- |
| Valle de Huevos | 1. El primer nido · 162,53 / 2. Setas hasta el cielo · 162,73 / 3. La gran estampida · 165,88 / 4. Trufa y el arcoíris · 190,68 | Huevos de oro, rescate, saltos en setas y fruta en el aire. Trufa lleva corona y tres cuernos. |
| Selva de Palmeras | 5. El río cantor · 144,78 / 6. Palmeras bailarinas · 140,33 / 7. El templo flotante · 172,05 / 8. El baile de Tambor · 153,68 | La corriente arrastra y acelera. Los tambores sueltan fruta y los tótems activan el imán. Persigue a Tambor. |
| Playa de las Conchas | 9. La marea rosa · 188,67 / 10. Pinzas a la carrera · 206,43 / 11. Castillos de arena · 186,67 / 12. Coral y las olas · 208,37 | La marea trae conchas. Hay cangrejos que se escapan de lado y perlas magnéticas. Coral nada entre las olas. |
| Montaña de Nieve | 13. Bolas de algodón · 176,23 / 14. La cueva de cristal · 183,75 / 15. La pista de hielo · 181,93 / 16. El abrazo de Pompón · 183,33 | Crecimiento por distancia, deslizamiento, cristales de aceleración y muñecos que plantan pinos. Alcanza a Pompón. |
| Volcán de Gigantes | 17. Despierta, volcán · 142,48 / 18. La fuente de fuego · 157,27 / 19. Huellas gigantes · 172,05 / 20. La corona de Candela · 179,27 | Las franjas de lava y los géiseres lanzan la bola. Los volcancitos despiertan y sueltan chispas. Candela cierra el viaje. |

El bot completó el recorrido en **3.459,13 s, unos 57 min 39 s**, con la semilla 12345. Cada cifra se redondea por separado. El tiempo de un niño puede ser distinto. La medición excluye menús, pausas, fiestas y modo libre.

## Controles y ayudas

- Arrastrar en el lienzo mueve el joystick flotante. Las flechas o WASD permiten jugar con teclado. Rayo o espacio dan turbo.
- Al tardar en alcanzar una pieza de misión aumenta la ayuda de dirección y el radio de recogida. A los ocho segundos sin mover aparece el gesto y se recuerda la instrucción por voz. Al seguir inactivo la bola empieza a guiarse sola.
- La pausa permite seguir, repetir, salir al mapa o cambiar el sonido. Al ocultar la página se interrumpe la partida.
- En modo libre no hay misiones obligatorias. Se abren los puentes en ambos sentidos, los juguetes recogidos vuelven a aparecer y el diámetro puede alcanzar nueve metros.

## Colección y guardado

Dos pegatinas con nombre por primera victoria completan cinco páginas de ocho. Hay seis aspectos, Lima de inicio y Cielo, Mango, Burbuja, Nube y Chispa al hacerse amigo de cada gigante. El vestidor permite elegir uno y borrar el progreso manteniendo el botón de adultos cuatro segundos. La clave `arturo_dino_bola_v2` conserva victorias, estrellas, aspecto y silencio. Tolerancia a datos corruptos y funcionamiento en memoria si no hay almacenamiento. El nivel en curso se reinicia al recargar.

## Sonido y motor

Los cinco acompañamientos originales de Web Audio varían en pulso, timbre y patrón. La música baja durante las locuciones. Las 27 voces castellanas se cargan desde el manifiesto y se reproducen en cola. Hay sonidos de combinación, rebote, salto y fin de nivel.

Three.js dibuja los modelos, las instancias y las superficies animadas. La simulación común de navegador y Node usa un paso de 1/60 s y sensores estáticos de Rapier. El puente de desarrollo y prueba acepta semilla, lectura del estado, avance manual, carga de nivel e inyección de controles. Para reproducir la medición se ejecuta `node games/dino-bola-3d/scripts/sim-duration.mjs` en la raíz.
