# Epic+LG 0.0.24 — refinamiento independiente
Actualiza la edición independiente 0.0.23, con el mismo identificador y servicio local. Epic+LG 0.0.22 permanece disponible como aplicación separada. No requiere root ni incluye un navegador adicional. Los archivos históricos 0.0.23 no se retiran.

## Refinamiento de latencia
- Prioridad cooperativa del mando sobre las tareas geométricas no urgentes.
- Reutilización de la consulta del reproductor por pulsación, conservando el arbitraje de entrada nativa.
- Control de presupuesto geométrico adaptado a la presión de entrada y coste de escritura.
- Reconciliación acotada de ráfagas de mutaciones costosas, sin retener registros asíncronos.
- Reutilización de rectángulos dentro de una navegación, sin cachés persistentes de posiciones.
- Evitar escrituras de altura idénticas y enfoque redundante.
- Cancelación de lote obsoleto al cambiar el contexto visual.
- Separación de reparación de estilos y relaciones del cálculo de geometría.

Se mantienen intactos los parámetros de reproducción, resolución, códecs, búfer, ABR y controles de sesión de la web. No se añaden dependencias ni nuevas funciones visibles. La autorización del contenido corresponde a su proveedor.

## Fuentes
Los directorios app y service contienen los archivos del IPK; source contiene los ocho módulos y originales del lanzador y servicio. Instalar Terser 5.48.0 en una copia (`npm install --no-save --ignore-scripts terser@5.48.0`), ejecutar `node compact.js` y comprobar que las dos copias del script generado son idénticas. Empaquetar con ares-package de @webos-tools/cli 3.2.6. No incluir pruebas ni herramientas de desarrollo en la IPK.

Consultar AUDITORIA-0.0.24.md para medidas y límites de validación.
