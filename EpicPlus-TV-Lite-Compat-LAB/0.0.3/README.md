# Epic+ TV Lite · Compat Service Lab 0.0.3 — arranque automático
Fecha: 27 de diciembre de 2026.

**Experimental: no validado en un televisor LG físico.**
Mismo ID `com.local.epicplus.tv.lite.compatservice`, sin dependencias de Epic Live LAB.
IPK: 53 244 bytes (52,0 KiB), SHA-256 `2a1e130fb8812ff01176fc647464a2daedb77932202eae2fd5424c9ce2f0a4de`.
Anterior 0.0.2: 45 756 bytes; incremento 7 488 bytes. La mayor parte corresponde a la nueva imagen.
 
## Cambios
- Arranque automático tras cargar y hacerse visible la app. Sin pulsar «Abrir ahora». Solo navega tras confirmación explícita de preparación del servicio.
- En fallo de preparación, pantalla local con causa, Diagnóstico y Reintentar si el motor y puente están disponibles. No hay bucle de reintentos silencioso.
- Se cancela la generación anterior al fallar, ocultarse o salir mientras se prepara; un acuse tardío no permite navegar. Reintento con nonce nuevo y limpieza acotada.
- Azul: diagnóstico dentro de la web; azul otra vez o Volver lo cierra. Amarillo: centrar vídeo activo. Respeta campos de autenticación. Estas funciones existentes se conservan byte a byte.
- Icono facilitado por el usuario: recorte del cuadrado negro y adaptación PNG transparente a 80 y 130 px.
- No se cambia el motor, la resolución 1920×1080, el código del servicio, sus permisos, las funciones de sesión, el reproductor ni los códecs. No se añade Chromium ni compatibilidad específica webOS 4.0.

## Validación sobre IPK empaquetado con ares-package
Comparación de archivos extraídos con 0.0.2: únicamente app.js, appinfo.json, index.html, style.css, icon.png, largeIcon.png y service/package.json cambian. Dependencias, servicio, scripts tempranos y privados, IDs y permisos conservados. 

| Suite | Aserciones aprobadas | Fallos |
|---|---:|---:|
| Controlador y permisos | 20 | 0 |
| Ciclo de vida Chromium 79 y Node 8.12 (LS2 y ActivityManager simulados) | 8 | 0 |
| Arranque automático, reintentos y casos de error | 38 | 0 |
| Modales y diagnóstico de sesión (incluye 4 controles de 0.0.1) | 22 | 0 |
| Flujo de sesión propio con cookies, almacenamiento y reapertura | 12 | 0 |
| Total | 100 (96 del candidato, 4 del control) | 0 |

Prueba integrada adicional: arranque automático, catálogo sintético propio de tres elementos, identidad y modo standalone desde el inicio, azul abre/cierra diagnóstico, Volver lo cierra, amarillo centra vídeo en reproducción, vídeo WebM sintético de 480×270 a 25 fps (75 fotogramas, 0 descartados), recarga conserva inyección, sin excepciones JS observadas. No se descargan contenidos de Epic.

Prueba externa de lectura: documento /iphone/ 200, interfaz EPIC+ TV con Buscar, Inicio, En vivo, Canales, Perfil; cero avisos visibles según el selector existente y cero excepciones JS observadas. /iphone/canales 403 y /menu 401. Se bloquearon operaciones POST, medios, externos y reintentos repetidos; no se estableció sesión autorizada de Epic. No demuestra acceso al catálogo completo ni causa exacta de denegación. Sin reproducción real.
 
LG comercial: todavía falta comprobar flags V8, puente Luna, inspector de la app, mando físico y reproducción en el televisor. El arranque directo depende de la preparación del servicio; no oculta restricciones de autorización. No se garantiza compatibilidad con webOS 4.0.

## Código y repetición
El directorio app y service contiene las fuentes del proyecto; para reconstruir, instalar dependencia exacta ws 7.5.10 y utilizar ares-package. Los scripts de pruebas y registros se conservan en el laboratorio de desarrollo; necesitan Chromium 79, Node 8.12 y los fixtures y harness locales. Los logs aquí incluidos corresponden a los bytes del IPK indicado. No contienen credenciales ni medios de Epic.
