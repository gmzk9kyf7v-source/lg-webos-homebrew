# Epic+LG 0.0.23 — edición independiente
IPK webOS de refinamiento interno, instalada separadamente de Epic+LG 0.0.22. ID `com.local.epicplus.tv.lite.compatservice.refine` y servicio privado `com.local.epicplus.tv.lite.compatservice.refine.bridge`. No requiere root. La versión 0.0.22 conserva su ID, archivo y entrada en el catálogo. Las preferencias y registros propios se guardan bajo su espacio de claves independiente; no se copian credenciales, cookies ni datos del sitio. No se garantiza el aislamiento de almacenamiento del sitio por el firmware.

## Cinco intervenciones
1. Descartar atributos duplicados usando la estructura temporal existente antes de consultar el ámbito de diagnóstico.
2. Comprobar el tipo de atributo antes de consultar ascendencia geométrica.
3. No calcular el ámbito visual en segundo plano, sin desactivar diagnóstico pasivo o modificar vídeo.
4. Revalidar una vez el ámbito al recuperar visibilidad, manteniendo el procesamiento de cambios.
5. Reutilizar la lista de vídeos del documento en la muestra pasiva.

Conserva el reproductor, el motor integrado, la calidad de origen, los estilos, las funciones y la política de recursos. La caché extra del primer prototipo se descarta. No se añaden dependencias.

## Fuentes y reconstrucción
- `app/` y `service/`: archivos extraídos del IPK.
- `source/*.js.part`: ocho módulos secuenciales del script de compatibilidad.
- `source/app/` y `source/service/`: JavaScript original previo al empaquetado.
- `compact.js`: ensamblador/compactador reversible del CSS estático.

En una copia, instalar Terser 5.48.0 (`npm install --no-save --ignore-scripts terser@5.48.0`), ejecutar `node compact.js` y comparar `app/webOSUserScripts/userScript.js` con `service/early-script.js`. Para editar el lanzador o el servicio, copiar los archivos originales modificados a su ubicación de ejecución. Empaquetar con ares-package de @webos-tools/cli 3.2.6. No incluir herramientas de desarrollo, fuentes ni pruebas en el IPK. El hash del paquete puede depender del timestamp.

Consulte [la auditoría](AUDITORIA-0.0.23.md). Las pruebas usan contenido sintético y no certifican el hardware LG ni la disponibilidad de servicios externos.
