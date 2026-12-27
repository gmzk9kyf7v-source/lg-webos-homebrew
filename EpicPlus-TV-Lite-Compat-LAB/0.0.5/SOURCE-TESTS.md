# Reproducción del laboratorio

Empaquetado: instalar `ws` 7.5.10 en `service/` y ejecutar `ares-package app service`. Verificar ID, versión, iconos, y que los dos scripts tempranos empaquetados sean idénticos. No se distribuye el SDK, herramientas propietarias, perfiles, claves, capturas web, credenciales ni medios de terceros.

Los scripts de pruebas preservados referencian el laboratorio local anterior (Chromium 79, Chrome headless 151, Node 8.12, harness CDP, fixtures de la 0.0.4). En local se ejecutaron contra el contenido extraído del IPK, no sólo contra las fuentes. Los medios son sintéticos silenciados y pueden regenerarse con `ffmpeg` y `testsrc2` (VP8/WebM, 25 fps, 480×270 durante 3 s y 1280×720 durante 4 s, sin audio). Los scripts de prueba no deben instalarse con la aplicación.
