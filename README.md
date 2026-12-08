# ARQ.A — Arquitectas y archivo

Sitio del archivo interactivo ARQ.A: entrevistas sobre mujeres, arquitectura y ciudad, organizadas como un universo 3D de temas, voces y fragmentos.

- `index.html`: el sitio (universo 3D, juego de mezclas y secuencias).
- `datos.json`: temas, personas, conceptos, 112 fragmentos y sus relaciones.
- `editor.js`: botón editor (solo se carga en modo editor).
- `config.js`: dirección de la planilla y del Apps Script.
- Librería [3d-force-graph](https://github.com/vasturiano/3d-force-graph) (MIT), desde jsDelivr.

Los videos se alojan en Vimeo. Publicado con GitHub Pages en https://arqa.dereojo.cl

Dereojo Comunicaciones.

## Agregar contenidos
El sitio tiene un botón editor (se activa entrando con `?editar`) que guarda enlaces y videos nuevos en una planilla de Google mediante Apps Script. Instrucciones en `INSTALAR.md`; el código está en `apps-script/Code.gs`.
