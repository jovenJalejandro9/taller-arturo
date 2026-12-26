# GDD — Súper Dino vs. Oleadas

- **Slug:** `dino-heroe`
- **Motor:** Phaser 3 (2D cenital con estética vibrante de dibujos animados)
- **Referencia base:** *Vampire Survivors* / *Archero* en versión alegre para **3–5 años**
- **Público:** Arturo (3–5 años) en tablet (1 solo dedo para moverse; ataques 100% automáticos; cero frustración)

## Core Loop (10–20 segundos)
1. Mueve a **Súper Rex** (T-Rex adorable con capa roja) con **1 solo dedo** en cualquier parte de la pantalla (joystick flotante suave) o flechas/WASD.
2. Súper Rex dispara automáticamente sus poderes vistosos a los dinos traviesos / slimes jurásicos que entran desde los bordes.
3. Los enemigos vencidos explotan en confeti y sueltan **gemas arcoíris** que vuelan imantadas hacia Súper Rex con sonidos alegres.
4. Al llenar la barra de estrellas arriba, la partida se pausa y aparecen **3 tarjetas ENORMES con iconos gigantes** para elegir una mejora de poder.
5. Al final de la fase 3 aparece el **Jefe Final Mega-Spino** gracioso con barra de vida gigante; al vencerlo, fiesta de estrellas y voces celebrando a Arturo!

## 3 Fases Jurásicas + Jefe Final
1. **Pradera Soleada:** oleadas amigables de slimes verdes y mini-compys saltarines (duración ~45 s o 25 enemigos para ganar rápido y mantener atención de 3–5 años).
2. **Bosque de Helechos:** entran dinos rodadores azules y burbujas rebotonas con más gemas y frutas curativas.
3. **Cumbre del Rey Rex (con Jefe Mega-Spino):** oleada previa + llegada del **Mega-Spino** (enorme, gracioso, lanza ondas lentas muy fáciles de esquivar con aviso visual en el suelo) hasta derrotarlo con lluvia de confeti.

## 3 Poderes Vistosos (mejorables hasta nivel 3)
1. **⚡ Rayo Jurásico:** relámpagos cian automáticos que golpean y saltan entre enemigos cercanos.
2. **🥚 Escudo de Huevos Giratorios:** huevos brillantes orbitando alrededor de Súper Rex que apartan y vencen enemigos al contacto.
3. **☄️ Meteoritos Arcoíris:** meteoritos de colores que caen con círculo brillante de aviso y estallan en área.

## Adaptación 3–5 años (casi imposible perder)
- 5 corazones grandes; al tocar un enemigo, Súper Rex tiene 1.5s de invulnerabilidad + onda expansiva que empuja a los enemigos lejos.
- Frutas/corazones frecuentes en el mapa.
- Si los corazones llegaran a 0, salta un escudo arcoíris automático ("¡Súper Energía!") que recarga los 5 corazones y empuja a todos los enemigos para que Arturo nunca pierda su avance.
- Guardado de niveles completados, estrellas y récords en `localStorage` (`arturo_dino_heroe_v1`).
