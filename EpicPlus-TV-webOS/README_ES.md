# Epic+ TV para LG webOS

Primera versión 0.1.0: interfaz de TV y reproductor HTML5 que entrega una URL directa al elemento de vídeo del sistema.

## Alcance real

- Interfaz manejable con mando a distancia y teclado.
- Reproductor multimedia HTML5 del propio webOS.
- Diagnóstico básico de HLS, MSE y presencia de EME.
- Entrada manual de URL HTTP/HTTPS de un flujo directo.
- Acceso de prueba al portal web oficial, sin alterar el User-Agent.

## Lo que todavía no hace

- No incorpora ExoPlayer/Media3: son bibliotecas Android y no se ejecutan dentro de una IPK webOS.
- No reproduce automáticamente el catálogo VOD de Epic+.
- No resuelve URLs indirectas ni inspecciona el tráfico de la app Android.
- No obtiene ni elude licencias DRM.
- No cambia el User-Agent del navegador integrado.

Para completar la integración VOD hace falta una interfaz/API o mecanismo de reproducción autorizado por el servicio, además de conocer el formato y las condiciones de licencia que webOS admite.
