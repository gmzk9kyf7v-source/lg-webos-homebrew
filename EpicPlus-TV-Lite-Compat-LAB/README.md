# Epic+ TV Lite · Compat Service Lab 0.0.1

**Edición experimental, no certificada para una LG física.** Publicada para pruebas voluntarias mediante el catálogo personal de Homebrew Channel. Conserva Lite 0.1.1 y los dos LAB 0.1.16 sin cambios; se instala de forma independiente.

- Identificador: `com.local.epicplus.tv.lite.compatservice`
- IPK: [com.local.epicplus.tv.lite.compatservice_0.0.1_all.ipk](https://raw.githubusercontent.com/gmzk9kyf7v-source/lg-webos-homebrew/main/com.local.epicplus.tv.lite.compatservice_0.0.1_all.ipk)
- Tamaño: 40258 bytes. SHA-256: `3f47392e60109b5a6b7ed5f331aaac8459d6b5df713b22315b7596aa6915b96e`.
- Usa el motor web del televisor, no incorpora Chromium ni instala root. El servicio local se limita a su propia aplicación y requiere que exista un inspector local accesible; no activa un puerto ni modifica el firmware.
- Si faltan los operadores de JavaScript o el servicio no confirma la preparación, la pantalla de diagnóstico impide navegar. No se afirma que la identificación, la carga o el vídeo funcionen en una LG real.

## Evidencia del laboratorio

En Chromium 79 Linux, las opciones experimentales de V8 y las funciones de compatibilidad temprana permitieron ejecutar JavaScript moderno. Se observó el arranque HTTPS de la web sin excepciones en esa prueba, con las conexiones de contenidos y medios bloqueadas. Sin validación de catálogo, reproducción, DRM ni mando en la LG.

Se repitieron 40 comprobaciones sobre el contenido extraído de esta IPK: 20 de controlador, 8 de integración Chromium 79/Node 8.12 (Luna y ActivityManager simulados), 12 de interfaz. Los registros están en tests/. El emulador oficial TV 6.0 arrancó y aceptó la instalación de dos IPK diagnósticas independientes, pero no llegó a iniciar ninguna interfaz gráfica (ni siquiera el control). No se verificaron las opciones V8, el inspector ni el servicio Luna en el firmware comercial. La reproducción de un vídeo sintético WebM en Chromium de laboratorio fue correcta (75 imágenes, 0 descartadas), no en el emulador de LG.

## Instalación y diagnóstico

Actualiza el catálogo de Homebrew Channel y selecciona esta edición experimental. En la primera pantalla consulta Diagnóstico y, solo si está habilitado, prueba Abrir. Si la aplicación no inicia o la preparación falla, cierra y desinstala solo este prototipo si lo deseas. No actives root ni alteres ajustes del sistema.

El IPK conserva los bytes exactos del artefacto de laboratorio empaquetado con `@webos-tools/cli` 3.2.6. El texto «No publicado» en el appDescription es una etiqueta histórica del prototipo, mantenida para no alterar esos bytes. Para reconstruir, instala la dependencia fijada en service/package.json (ws 7.5.10, licencia MIT incluida en el IPK) y usa ares-package con app y service. No se distribuye el SDK, imagen del emulador, material multimedia ni capturas de terceros.

Publicación experimental a petición del usuario, 27 de diciembre de 2026.
