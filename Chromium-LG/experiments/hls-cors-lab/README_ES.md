# KhronLive — experimento HLS/CORS (fuente, no IPK)

## Hallazgo
La firma de error de `chrome://media-internals` coincide con la combinación de origen no autorizado y peticiones parciales en el lector HLS nativo. El origen puede no estar autorizado, o el elemento puede estar usando una petición que no solicita CORS. No se puede diferenciar exclusivamente con esa captura.

El cambio oficial [Chromium 1a89be4, 16-12-2026](https://github.com/chromium/chromium/commit/1a89be456d45c975a5ef721bb2779428e9c5aeab) obliga a usar CORS cuando corresponde y rechaza manifiestos opacos entre orígenes. Sobre el tag público 151.0.7922.108, varios hunks de ese cambio no encajan debido a cambios posteriores de interfaces HLS, por lo que no se ha aplicado como si fuera compatible.

## Modificación experimental
`0001-hls-cors-lab-M151.patch` adapta **una idea** del cambio oficial a la interfaz de M151: usa el modo CORS anónimo ordinario en el obtentor de datos del lector HLS, solamente para las dos rutas del vídeo sintético de este laboratorio, si se activa explícitamente el nuevo feature de compilación/ejecución `KhronLiveHlsCorsLab`. El feature está desactivado por defecto. No cambia el modo CORS explícito elegido por una página, ni la verificación de CORS del servidor, ni los controles del lector de origen/rango, ni DRM. No altera ninguna ruta de directo habitual. No contiene reglas para servicios de terceros.

Esta es una **prueba de hipótesis**, no una corrección confirmada para VOD de terceros ni el backport completo del cambio oficial. El parche aplica sin fuzz en cuatro archivos del tag Chromium 151.0.7922.108, incluye dos pruebas C++ de selección de modo —pendientes de compilar/ejecutar—, y está fuera de `source/patches` y de la compilación normal. No se ha podido obtener por el conector el código del commit exacto del fork webOS (0baacb2b1a4b885826fed5493262f759c6a5b469). Antes de compilar, verificar su contexto contra ese commit y las modificaciones webOS. Según la guía de compilación de WebOS-Chromium, reconstruir el binario ARM requiere herramientas cruzadas, sysroot y compilación intensiva; no basta con reempaquetar la IPK existente.

No instalar ni activar el experimento en la versión publicada. Para un futuro binario de test separado, aplicar con `git apply --check` y `git apply` desde la raíz de la fuente verificada, compilar y ejecutar las pruebas C++ correspondientes. Solo ese binario experimental puede activar la nueva opción con `--enable-features=KhronLiveHlsCorsLab` para el laboratorio. No se ha compilado aquí.

## Prueba inmediata con el navegador ya instalado
La prueba no requiere instalar un navegador experimental ni modificar la televisión. Genera HLS VOD de 20 segundos con segmentos TS y rangos de bytes, sin DRM, sin terceros y sin credenciales.

En el Mac, con Python 3 y FFmpeg, ejecutar desde una carpeta que contenga este archivo:
```sh
python3 hls-origin-lab.py --host DIRECCION_IPV4_DEL_MAC
```
Abrir desde KhronLive la dirección HTTP local que imprime el script. En una red doméstica de confianza, probar las cinco opciones, una a una: mismo origen, segundo origen autorizado con/sin CORS explícito, segundo origen sin autorización con/sin CORS explícito. Anotar si avanzan imagen y contador, o el código de error. Cerrar el laboratorio con Control-C.

- Positivo: el mismo origen y el segundo origen que autoriza CORS explícito deben poder funcionar en una implementación compatible.
- Negativo: el segundo origen sin autorización, con CORS explícito, debe rechazarse. No se espera que haya que desactivar protecciones para superar la prueba.
- Si solo funciona con CORS explícito en el servidor autorizado, hay evidencia a favor de la hipótesis que se quiere comprobar con el parche experimental.
- Si también falla con CORS explícito, revisar el tratamiento del manifiesto, segmentos y decodificador antes de tocar el motor.
- Si ambos positivos funcionan, no atribuir el fallo de terceros a un defecto del motor sin verificar autorización y respuestas reales.

`python3 hls-origin-lab.py --self-test` se ejecutó correctamente: comprobación del manifiesto VOD, límites de rangos, servidor HTTP de loopback, respuestas 206 y 416 y cabecera CORS únicamente en la ruta autorizada. Esto no es una simulación de reproducción ni una evaluación de rendimiento del televisor.

## Condiciones antes de cualquier actualización del catálogo
- Validar y compilar contra el código exacto de webOS ARM, con checks de ABI y pruebas unitarias reales.
- Comparar reproducción autorizada con los resultados de la 1.2.0 y comprobar que el caso no autorizado sigue bloqueado.
- Reproducir directo en la LG durante 4–5 horas, con feature desactivado, y medir desde el Mac.
- No sustituir la 1.2.0 hasta contar con evidencias de que una corrección segura y útil es viable.

El catálogo y la IPK 1.2.0 se mantienen sin cambios.
