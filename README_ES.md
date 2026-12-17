# TV Media Check — proyecto de diagnóstico webOS

Proyecto inicial de una aplicación web empaquetable como IPK para diagnosticar las capacidades multimedia del LG 55NANO866PA (webOS 6.x).

## Qué hace

- Muestra `navigator.userAgent`, plataforma, vendor, idioma y datos de pantalla.
- Comprueba `HTMLMediaElement.canPlayType()` para tipos MIME habituales.
- Comprueba `MediaSource.isTypeSupported()` para combinaciones de códecs de ejemplo.
- Comprueba si existen las API MSE, EME y MediaCapabilities.
- Permite consultar la disponibilidad de Widevine y PlayReady mediante EME. Esta consulta no pide licencias ni claves y no intenta reproducir ni descifrar contenido protegido.
- No inicia sesión, no envía datos, no contacta con Epic+ y no modifica los ajustes del televisor.

## Estructura

- `appinfo.json`: metadatos de la app.
- `index.html`: interfaz.
- `style.css`: diseño de TV.
- `app.js`: diagnóstico.
- `icon.png`, `largeIcon.png`: iconos.

## Crear el IPK

Instala el webOS CLI recomendado por LG en un ordenador (Node.js y npm):

```bash
npm install -g @webos-tools/cli
```

Comprueba que `ares` está disponible:

```bash
ares -V
```

Empaqueta el proyecto sin minificar para facilitar el diagnóstico:

```bash
ares-package --no-minify ./TV-Media-Check-webOS
```

LG documenta `ares-package` para generar IPK y `ares-install` para desplegarlos en un dispositivo registrado. Consulta la guía oficial antes de conectar el televisor.

## Atención: Homebrew / root / Developer Mode

Antes de instalar herramientas de conexión, confirma si el televisor está rooteado o si únicamente utiliza la aplicación Developer Mode de LG. La guía de webOS Homebrew advierte que **no se debe instalar la aplicación Developer Mode de LG en un televisor rooteado**, porque puede romper el entorno y requerir un restablecimiento de fábrica. En equipos rooteados se utiliza el acceso SSH de Homebrew en lugar de Developer Mode.

No actives root, no instales Developer Mode y no ejecutes comandos SSH todavía hasta identificar cuál es la situación de tu televisor.

## Qué resultados necesitamos

1. Abre TV Media Check en el televisor.
2. Fotografía las secciones «Identificación del navegador», «Vídeo HTML5», «Media Source Extensions» y «DRM / EME».
3. Pulsa «Comprobar compatibilidad DRM» y fotografía el resultado.
4. Comparte las fotos o el informe en pantalla.

## Limitación importante para el diseño posterior

LG indica que el `User-Agent` de una aplicación web de webOS es fijo y no se puede cambiar desde la app de forma soportada. Por tanto, este IPK de diagnóstico no intenta fingir ser Safari de iPhone. La prueba de Safari personalizada seguirá realizándose en WebOS Chromium/TV Tools, donde ya funciona la reproducción en directo.

Además, LG indica que las cookies no están soportadas en las aplicaciones empaquetadas que ejecutan desde `file:`; los hosted web apps cargan su contenido desde un servidor HTTP/HTTPS. Para una futura app Epic+ habrá que elegir el tipo de app según cómo Epic+ maneje sesiones y cookies.

## Fuentes técnicas

- LG webOS TV CLI: https://webostv.developer.lge.com/develop/tools/cli-installation
- LG webOS app types: https://webostv.developer.lge.com/develop/getting-started/web-app-types
- LG webOS Web API and Web Engine: https://webostv.developer.lge.com/develop/specifications/web-api-and-web-engine
- LG Streaming Protocol and DRM: https://webostv.developer.lge.com/develop/specifications/streaming-protocol-drm
- webOS Homebrew SDK configuration: https://www.webosbrew.org/pages/sdk-configuration
