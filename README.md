# Naju

Sala de minijuegos retro para jugar en el celular, pensada sobre todo para dos personas y, cuando el juego lo permita, hasta cuatro.

## Idea

- **Estilo:** sala de arcade retro. Fondo oscuro, neones, letra pixelada y cada juego como una máquina que se enciende al tocarla. El arte es propio, con temas colombianos.
- **Jugadores:** de 2 a 4. La IA ocupa los puestos vacíos.
- **Marcador de pareja:** guarda quién va ganando entre todos los juegos.
- **Conexión:** un solo celular, dos o más celulares cercanos sin datos (QR) u online con código.
- **Instalación:** como app (PWA) que funcione sin internet. APK opcional al final.

## Juegos

| Juego | Jugadores | IA |
|---|---|---|
| Hockey de aire | 2 | Sí |
| Duelo de reflejos | 2 a 4 | Sí |
| Cuatro en línea | 2 | Sí |
| Batalla naval | 2 | Sí |
| Huye de la Candileja | 2 a 4 | Sí |
| Espantada (tipo Uno) | 2 a 4 | Sí |
| Naipe (51, continental, tute) | 2 a 4 | Sí |
| Dominó | 2 a 4 | Sí |
| Parqués | 2 a 4 | Sí |
| Memoria | 2 a 4 | Sí |
| Stop | 2 a 4 | Por definir |
| Adivina el dibujo | 2 a 4 | No, solo personas |
| Tejo | 2 a 4 | Sí |

"Espantada" es un nombre provisional.

## Ruta

- [ ] **0. Diseño:** nombre, estilo, repo y reglas ([REGLAS.md](REGLAS.md))
- [ ] **1. Base:** menú, perfiles, marcador de pareja, ajustes, instalable
- [ ] **2. Un solo celular** (hecha, falta probarla en celulares): hockey de aire, duelo de reflejos, cuatro en línea
- [ ] **3. Conexión (hasta 4, un celular de anfitrión):** QR sin datos y online con código, probada con batalla naval (hecha, falta probarla en celulares; el hockey ya se juega entre dos celulares)
- [ ] **4. Huye de la Candileja** (hecho en un celular, falta probarlo)
- [ ] **5. Cartas:** Espantada (hecha, falta probarla) y naipe (51 hecho; faltan continental y tute)
- [ ] **6. Tablero:** dominó, Parqués, memoria (hecha, falta probarla en celulares)
- [ ] **7.** Stop, adivina el dibujo, tejo
- [ ] **8. Pulido:** logros, sonidos, animaciones, APK opcional

Cada juego se termina y se prueba en celulares reales antes de pasar al siguiente.

## Se reutiliza de Candileja

Conexión por QR, online con código, lista de amigos, instalación como app, ajustes, sonidos y logros. La conexión de Candileja es para dos; aquí hay que ampliarla a cuatro.

## Jugar juntos

`js/sala.js` lleva la sala y no sabe cómo viajan los mensajes (`js/transporte.js`: Supabase o WebRTC). Para sumar un juego por turnos, darle `{ minimo, maximo, nuevo, aplicar, vista }` y registrarlo en `EN_RED` (`js/juntos.js`).

A distancia usa el mismo proyecto de Supabase que Candileja, con canales `naju-…`.

## Probar

- En el computador: `python3 -m http.server` y abrir `http://localhost:8000`.
- Pruebas: `npm test`.
- Al cambiar cualquier archivo publicado, subir el número de `CACHE` en `sw.js`.

La letra pixelada es Press Start 2P (licencia en `lib/LICENCIA-pixel.txt`).
