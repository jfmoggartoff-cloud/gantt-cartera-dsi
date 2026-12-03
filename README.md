# Gantt de cartera DSI

Gantt interactivo de la cartera de proyectos 2026–2030 de PROINVERSIÓN (periodo en transacción: Convocatoria o DI → adjudicación AD o AC). Uso interno de la Dirección de Servicios al Inversionista.

- `index.html` y `assets/`: la herramienta (HTML, CSS y JS sin compilación).
- `datos/cartera.js`: base de datos publicada, generada desde el Excel de cartera del área de origen.

## Actualizar los datos

1. Abrir la página y pulsar **Actualizar con nuevo Excel** con el Excel tal como lo envía el área.
2. Revisar el resumen de cambios y pulsar **Publicar esta versión** (queda en ese navegador).
3. Pulsar **Descargar base de datos** y subir el `cartera.js` descargado a la carpeta `datos/` de este repositorio, reemplazando el anterior.

Las notas y eventos registrados en un navegador se incluyen en esa descarga. Hasta que se suba, solo los ve quien los registró.
