# Dino Rebotes Mágicos · V2

Arturo recorre cinco mundos para encontrar 40 amigos. Cada nivel empieza con una figura dibujada con huevos y cristales. Al romperla descubre más cámaras. El octavo nivel de cada mundo termina haciendo cosquillas al guardián hasta que se despierta.

## Cómo se juega

En el mapa se puede tocar la próxima parada, repetir una anterior o visitar otro paisaje. El botón verde lleva a la parada disponible. El libro abre el álbum. Al tocar un dino conseguido, ese personaje acompaña al jugador en el cubo y en el mapa.

El cañón apunta donde se pone el dedo. Un toque dispara y arrastrar permite ver la trayectoria y el primer rebote antes de soltar. También funcionan las flechas, espacio y el botón del cohete. El juego admite una sola pulsación primaria a la vez. La pausa permite continuar o volver al mapa. Se guardan los niveles terminados y el inicio de la última fase alcanzada en el nivel que se está desbloqueando.

- **Lluvia triple** abre tres trayectorias. Las esmeraldas pueden añadir dos bolas hasta un máximo de siete.
- **Huevo gigante** amplía el radio de 17 a 32. El primer impacto directo en un objetivo genera una onda que recoge los vecinos a 212 unidades. Con una esmeralda atraviesa fichas durante 1,85 s.
- **Imán arcoíris** atrae la bola hacia el objetivo más próximo. Puede enlazar dos vecinos a un máximo de 360 unidades por salto. La esmeralda intensifica el tirón y aumenta el radio de acción.

En las constelaciones se respeta el orden de las estrellas. Ahí la onda y los enlaces normales dejan paso al relevo.

Las notas suben con el combo. Cada pieza suma 100 puntos si es objetivo o 25 si es auxiliar, con un multiplicador máximo de ocho. Hay una estrella por terminar, otra por encadenar al menos cuatro impactos y otra por una captura. Basta terminar para desbloquear la parada siguiente.

## Las cámaras

1. **Figura.** Cada contorno tiene su propio trazado. Los cristales azules permiten desviar el lanzamiento y los verdes amplifican el poder.
2. **Ruedas, vuelo y música.** Se alternan dos o tres ruedas que giran en sentidos opuestos, filas de cometas o luciérnagas y diez parejas de notas unidas por arcos de colores. Tocar cualquiera de los extremos de una pareja enciende los dos y hace sonar un acorde.
3. **Rescate.** Ocho bebés flotan en dos filas o dan vueltas en un carrusel. Cada bebé liberado vuela hasta el cubo. El orden de las cámaras intermedias cambia según la ruta.
4. **Enciende el cielo.** La estrella brillante activa la siguiente. Siete o nueve luces trazan polígonos y estrellas sin obligar a esperar entre aciertos.
5. **Guardianes.** En los niveles 8, 16, 24, 32 y 40 aparece una sexta cámara. Doce plumas orbitan alrededor del gigante junto con cuatro piezas del mundo. Con cuatro cosquillas el guardián se ríe y la rueda cambia de sentido. A las ocho aparecen corazones y la rueda invierte el giro más despacio. A las doce el amigo se une al álbum.

| Mundo | Niveles | Pieza y regla | Guardián |
| --- | --- | --- | --- |
| Cueva de Cristales | 1–8 | Muelles rosas que devuelven el huevo con más energía | Cuarzo |
| Cascada Jurásica | 9–16 | La corriente ondulante desvía el tiro y las flores explotan en un radio de 165 unidades | Coco |
| Lago de las Burbujas | 17–24 | Las burbujas con flecha lanzan el huevo hacia arriba | Perla |
| Bosque Nocturno | 25–32 | Cada tercera luz puede encender una vecina, una vez por tiro. Las luces quedan encendidas | Ónix |
| Cráter de las Estrellas | 33–40 | El hielo lleva el tiro hacia abajo. Los portales lo reenvían hacia el centro desde su pareja | Solán |

[Figuras de los 40 niveles](figuras-v2.png) · [Nombres, premios y tiempos por nivel](PROGRESS.md#v2)

## Juego sin derrota

A los ocho segundos sin apuntar, la mano enseña el gesto. A los once el compañero hace una demostración y sigue lanzando cada 2,5 s de puntería hasta que Arturo interviene o llega el premio. La ayuda respeta una pulsación mantenida y la pausa, y nunca elige el nivel siguiente.

Tras un fallo el cañón sugiere un blanco y el huevo gana atracción. Tras dos, el tiro sigue al objetivo, atraviesa obstáculos y puede enlazar hasta cuatro blancos más. Esta ayuda también llega tras cuatro tiros de la misma fase, seis en las constelaciones, o tras dos tiros si la fase supera los veinte segundos. Los vuelos se retiran tras dos segundos sin progreso o 5,5 s de vuelo. El cubo devuelve un huevo por captura y cada tercera captura regala otro tiro guiado. La reserva empieza en doce y se repone automáticamente de cinco en cinco. No hay partida perdida ni cuenta atrás.

Cada nivel tiene un dino ilustrado con nombre. Las paradas 2, 5 y 8 de cada mundo tienen un cofre con una estela de color sorpresa asociada al dino. El récord, las estrellas, la estela, el poder y el compañero sobreviven a la recarga en `arturo_dino_rebotes_v2`. El borrado exige mantener cuatro segundos el control de adultos durante la pausa y confirmar. Si falla el almacenamiento, se puede seguir jugando en memoria.

## Duración

Los 40 niveles suman **55 min 26,10 s con lluvia triple**, 61 min 39,72 s con huevo gigante y 62 min 49 s con imán. Cada lanzamiento incluye dos segundos de puntería y el vuelo del motor. El nivel más corto dura 61,27 s y el más largo 114,07 s en los recorridos de referencia. Se excluyen menús, pausas, cofres y celebraciones. Las pruebas de ayuda se miden por separado. La duración de una partida infantil dependerá de cómo juegue Arturo.
