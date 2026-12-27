# Epic+ TV Lite · Compat Service Lab — archivo histórico 0.0.1

**0.0.1 retirada el 27 de diciembre de 2026 a petición del usuario por no funcionar en su LG.** Se han retirado su IPK y manifiesto de la rama de distribución; este código y resultados quedan únicamente como historia de desarrollo. No instalar esta versión.

La versión actual es [0.0.5](0.0.5/), experimental y pendiente de validación física. La 0.0.4 produjo reinicios reportados y no se recomienda. La [0.0.3](0.0.3/) se conserva como respaldo histórico. Consultar [resultados y advertencias](0.0.5/REVISION-3.md) antes de actualizar desde Homebrew Channel; probar sólo de forma supervisada.

## Registro histórico

## Evidencia del laboratorio

En Chromium 79 Linux, las opciones experimentales de V8 y las funciones de compatibilidad temprana permitieron ejecutar JavaScript moderno. Se observó el arranque HTTPS de la web sin excepciones en esa prueba, con las conexiones de contenidos y medios bloqueadas. Sin validación de catálogo, reproducción, DRM ni mando en la LG.

Se repitieron 40 comprobaciones sobre el contenido extraído de esta IPK: 20 de controlador, 8 de integración Chromium 79/Node 8.12 (Luna y ActivityManager simulados), 12 de interfaz. Los registros están en tests/. El emulador oficial TV 6.0 arrancó y aceptó la instalación de dos IPK diagnósticas independientes, pero no llegó a iniciar ninguna interfaz gráfica (ni siquiera el control). No se verificaron las opciones V8, el inspector ni el servicio Luna en el firmware comercial. La reproducción de un vídeo sintético WebM en Chromium de laboratorio fue correcta (75 imágenes, 0 descartadas), no en el emulador de LG.


