# Epic+ TV (web) 0.5.0 — lanzador de directos

Abre Chromium Browser (io.github.sarahahzub.chromium) con los parámetros target y fullscreen ya utilizados en 0.4.0. No incluye motor propio ni modifica la web, identificación, cookies, DRM o controles de acceso del proveedor.

## Uso

- Al lanzar la aplicación, solicita abrir el portal a pantalla completa. Elige En vivo en el portal.
- Abrir portal: vuelve a solicitar la dirección y pantalla completa.
- Volver a Chromium: solicita la aplicación sin URL nueva; el navegador decide si conserva o restaura pestañas. Si estaba cerrado puede abrir su página de inicio.
- Diagnóstico: muestra disponibilidad de la interfaz webOS, resultado y duración de la última solicitud, número de intentos y recomendaciones de TV Tools. La aceptación de la solicitud no implica que la web se cargue o reproduzca vídeo.
- Los botones admiten puntero, OK y flechas. No se repiten solicitudes mientras haya otra pendiente; se ofrece recuperación manual ante error o timeout.

El launcher no cambia los ajustes de Chromium ni la calidad real de los canales. No corrige la reproducción de películas o series bajo demanda. La navegación y los directos de la 0.4.0 fueron comprobados por el usuario; la 0.5.0 requiere una prueba en el televisor.

## Pruebas y compilación local

Desde este directorio:

```sh
node launcher.test.js
python3 build.py
```

El paquete mantiene el formato e identificador de 0.4.0; build.py incluye solamente los cinco archivos necesarios de la app. Las pruebas simulan la interfaz PalmServiceBridge. No sustituyen una instalación y prueba de reproducción real.

## Respaldo

Se conserva com.local.epicplus.tv_0.4.0_all.ipk y su manifiesto versionado en el repositorio. La entrada del catálogo apunta a 0.5.0.
