# Chromium LG — proyecto propio

Copia de partida de [WebOS-Chromium](https://github.com/sarahahzub/WebOS-Chromium), etiqueta [v1.1.26](https://github.com/sarahahzub/WebOS-Chromium/tree/v1.1.26).

- Commit de origen: `f4f51e447cfe87f0c6de20248debbfeeb5a496cd`.
- Árbol Git de origen: `94fc50dfb1ded866dc3322f3bd0e8ed436e63547`.
- Copia verificada de los 253 archivos versionados en `Chromium-LG/`. Incluye los avisos y licencias originales.
- Estado inicial: código importado sin modificaciones. Todavía no se ha compilado ni publicado una IPK propia.
- Esta rama es independiente del catálogo de aplicaciones de la rama main y no cambia la instalación actual del televisor.
- La carpeta no incluye los binarios de las releases ni todo el motor Chromium 151. Las herramientas de compilación descargan el motor de webOS-ports/chromium151 en el commit fijado por source/config.env y sus dependencias.

## Puntos de partida

| Ruta relativa a Chromium-LG | Función |
| --- | --- |
| [source/BUILDING.md](Chromium-LG/source/BUILDING.md) | Procedimiento de compilación original |
| [source/config.env](Chromium-LG/source/config.env) | Versiones, dependencias e identificador de aplicación |
| [source/args.gn](Chromium-LG/source/args.gn) | Opciones de compilación del motor |
| [source/patches/](Chromium-LG/source/patches/) | Adaptaciones de Chromium para webOS |
| [source/package/launcher/](Chromium-LG/source/package/launcher/) | Integración nativa del navegador con el televisor |
| [source/package/ext/tvtools/](Chromium-LG/source/package/ext/tvtools/) | Configuración de vídeo y navegación |
| [source/package/mkipk.py](Chromium-LG/source/package/mkipk.py) | Empaquetado de la aplicación |

## Siguientes etapas

1. Reproducir la compilación original con las herramientas fijadas, identificando los requisitos y el coste antes de iniciar recursos de pago. Los workflows originales se conservan dentro de Chromium-LG/.github como referencia y no están habilitados como workflows de esta rama. Adaptar CI a nuestro proyecto de forma explícita antes de usarlo.
2. Asignar a la edición propia un nombre, identificador webOS, perfil de datos y rutas independientes. Revisar todas las referencias antes de crear el paquete, para que ambas versiones puedan coexistir.
3. Medir una línea base en la LG para tiempo de arranque, memoria, estabilidad de vídeo HLS autorizado, audio, rendimiento de mando y recuperación al salir. Mantener el Chromium original como respaldo.
4. Priorizar la televisión en directo: administración de pestañas y memoria, resolución y códecs compatibles, estabilidad del decodificador y recuperación de errores de red. Probar cada cambio por separado.
5. Mantener los avisos de seguridad y las licencias. La versión de origen no dispone del sandbox de Chromium ni Widevine y no debe usarse con cuentas importantes o contraseñas guardadas. No debilitar las protecciones existentes. Integrar actualizaciones de seguridad del proyecto original.
6. Solo después de validar la compilación y el funcionamiento en el televisor, preparar un manifiesto de Homebrew independiente y actualizar el lanzador si conviene.

El código original permanece bajo su licencia BSD de tres cláusulas y los componentes de terceros conservan las suyas. Esta edición es un proyecto derivado independiente.
