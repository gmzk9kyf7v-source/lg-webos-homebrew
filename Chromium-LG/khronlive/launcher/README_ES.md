# Epic+ TV (web) 0.6.4 — lanzador azul de Epic Live

Mismo identificador `com.local.epicplus.tv`, iconos azules originales del proyecto sin modificaciones y mismos ajustes locales (`start51`, `favorites51`). Actualiza sin desinstalar. Ahora abre exclusivamente Epic Live (`com.local.khronlive`), no Chromium original. Requiere Epic Live instalado; actualiza el navegador primero.

- Conserva cada preferencia válida al reparar únicamente los valores inválidos. Evita repetir una apertura aceptada hasta 10 s o hasta que cambie la visibilidad.
- Inicio manual por defecto en instalaciones nuevas; se conserva el modo elegido en instalaciones existentes: manual, 2 s o cuenta atrás de 5, 10 o 15 s.
- Pantalla completa, modo navegador, favoritos, conexión, diagnóstico y consulta del catálogo de ambas aplicaciones.
- Corrige la reapertura involuntaria tras un cambio lento de visibilidad. El paquete contiene únicamente los cinco archivos de ejecución y sus metadatos; publicación única mediante el flujo de Epic Live.
- Ignora repeticiones del botón verde y OK sobre botones; usa reloj monotónico para intervalos; identifica la versión de Epic Live del catálogo sin confundirla con la instalada.
- No instala otro navegador ni incorpora motor o reproductor propios.
- El lanzador negro queda retirado del catálogo; sus archivos históricos se conservan. Puedes eliminarlo de tu televisión de forma opcional después de comprobar el azul.
- Proyecto personal e independiente; sin afiliación oficial con el servicio ni garantía de acceso/compatibilidad universal.

Pruebas: `node launcher.test.js` con catálogo de 0.6.4 y `python3 build.py`. El IPK conserva el formato original. Las funciones de navegación y reproducción dependen de Epic Live. Las pruebas locales simulan las llamadas de webOS; es necesaria la prueba en la TV.
