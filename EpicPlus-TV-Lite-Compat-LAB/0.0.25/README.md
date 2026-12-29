# Epic+LG 0.0.25 — refinamiento del observador y latencia
Edición independiente de Epic+LG 0.0.22, con ID `com.local.epicplus.tv.lite.compatservice.refine` y servicio privado `com.local.epicplus.tv.lite.compatservice.refine.bridge`. Actualiza la 0.0.24 de esa misma edición. El IPK anterior y la edición estable 0.0.22 permanecen disponibles. No requiere root.

## Refinamiento de las ocho intervenciones evaluadas
1. El observador general de geometría deja de escuchar cambios de texto directo; conserva un observador específico, acotado, de CSS.
2. En pantalla completa, filtra las clases del catálogo de fondo con memoria temporal de ascendencia únicamente en lotes de al menos 16 registros; excluye los ámbitos críticos.
3. Agrupa la validación del ámbito del reproductor cuando ya se ha comprobado su raíz y cadena de ancestros.
4. Reduce la observación secundaria de texto: seguimiento dedicado de avisos y de diálogo de acceso; memoria por lote solo en conjuntos de clases grandes, sin avisos ocultados pendientes.
5. En pantalla completa, descarta cambios de texto vía childList con compactación in situ antes de evaluar el umbral de ráfaga; conserva la planificación incremental original para garantizar convergencia.
6. Reutiliza el rectángulo de la raíz y evita la comprobación de ascendencia duplicada.
7. **Descartada** la nueva caché de foco y el filtrado de candidatos de la barra: se conserva la navegación de 0.0.24 después de observar peores percentiles en dos pasadas aisladas.
8. Revisión de diagnóstico: medición acotada al ámbito de pantalla completa, reloj independiente del presupuesto de navegación, fotogramas N/D si no hay evidencias fiables y separación del pie en motores sin flex-gap.

No cambia el reproductor, el motor integrado, las peticiones del sitio, el bitrate, la resolución de origen, los códecs, el búfer o la política de recuperación. No añade dependencias. Los diagnósticos miden trabajo propio y no implican acceso a estadísticas completas de temperatura, RAM o decodificador.

## Reconstrucción
- `app/` y `service/`: archivos exactos extraídos del IPK.
- `source/*.js.part`: ocho módulos secuenciales del script.
- `source/app/` y `source/service/`: fuentes originales del lanzador y servicio.
- `compact.js`: ensamblador/compactador reversible del CSS estático.

En una copia, instalar Terser 5.48.0 (`npm install --no-save --ignore-scripts terser@5.48.0`), ejecutar `node compact.js` y comparar `app/webOSUserScripts/userScript.js` con `service/early-script.js`. Para editar el lanzador o el servicio, copiar los archivos originales modificados a su ubicación de ejecución. Empaquetar con ares-package de @webos-tools/cli 3.2.6. No incluir herramientas de desarrollo, fuentes ni pruebas en el IPK. El hash del paquete puede depender del timestamp.

Consulte [la auditoría](AUDITORIA-0.0.25.md). Las pruebas sintéticas no certifican el hardware LG ni la disponibilidad de servicios externos.
