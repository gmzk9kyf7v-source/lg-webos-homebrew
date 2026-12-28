# Epic+LG 0.0.16 — auditoría de publicación

Fecha: 28 de diciembre de 2026. Base: 0.0.15 (`265708622727f54f5a50d3ca987c3541a6bdea94`). Mismo identificador y esquema de instalación; no requiere root. El catálogo conserva los dos LAB sin cambios y 0.0.15 permanece como respaldo.

## Cambios verificados

- Ámbito de reproducción: selección del reproductor principal visible (películas/series y directo), incluidas pausas y fullscreen nativo; las previsualizaciones no alteran el ámbito ni reciben el foco. Observador local acotado al reproductor y ancestros pertinentes, suspendido en cambios de ciclo de vida. No se repasan carátulas por eventos de una previsualización durante fullscreen.
- Mando: Atrás, colores y OK de diagnóstico protegidos contra repeticiones sin liberación; se preserva el segundo toque independiente para salir. El OK no inicia acciones nuevas en segundo plano. Los ajustes sin cambios no escriben ni recalculan geometría; se mantienen preferencias de 0.0.15.
- Diagnóstico selectivo: informes de reproducción, recursos y última sesión consultan sólo sus respectivos datos. Capacidades de códecs consultadas de forma diferida. Registro anterior compatible, con fase acotada y evidencia escalar sin URLs de vídeo, cookies ni credenciales.
- Incidencias del vídeo principal: observación sin intervención; hasta tres muestras breves aproximadamente a 3, 8 y 15 segundos, con enfriamiento de 30 segundos, canceladas en transiciones, ocultación o suspensión. Distingue avance consecutivo del reloj y de los contadores de frames. No demuestra visibilidad física de la imagen.
- Arranque: puerta única para preparación nativa (incluidas operaciones canceladas o agotadas que todavía terminan); limpieza de resultados tardíos una vez, reintento sólo tras completar el anterior. Diferencia preparación del motor, orden de navegación y evento de documento listo; no afirma acceso al catálogo. Control del límite de fuente de 98 304 caracteres antes de adjuntar el inspector. Pantalla de arranque estática y proporcional, sin animación añadida.
- Se preservan los controles y perfiles visuales de 0.0.15, el reproductor del sitio, resolución/ABR, fuentes, códecs, velocidad y gestión de búfer. Sin dependencias nuevas ni permisos adicionales. Inspiración arquitectónica: TiviBro (trabajo acotado y agrupado), WebOSExuTV (etapas y ciclo de vida), Epic Live LAB (aislamiento de la preparación y diagnóstico). No se trasplantó su motor ni se importaron nuevas bibliotecas.

## Empaquetado y comprobaciones

- Ares Package, extracción del IPK y pruebas sobre los scripts extraídos; mismo ID en app, paquete y manifest, icono idéntico. Tamaño: 113 306 bytes (+4 234, +3,88 % frente a 0.0.15). SHA-256: `80c266a74e71e72685b662b5f30162377e0be48f4556458cc63759f5252b6412`.
- Fuente inyectada idéntica en ambos lugares: 92 009 caracteres, margen de 6 295 antes de prefijo y límite combinado comprobado en el servicio.
- 35/35 grupos de regresión superados; controlador Node 8: 44/44, incluidos cancelación tardía, fase y límite; geometría, sesión, navegación, ruedas, medios, ciclo de vida y estrés a CPU simulada 4x incluidos.
- 16/16 nuevos casos en Chromium 79 y en motor moderno; 10/10 casos de borde en cada motor; 33/33 casos de 0.0.15 en ambos; 7/7 pruebas visuales, 4/4 de cuadrícula. Ajustes no-op: cero escrituras adicionales y cero lecturas geométricas adicionales en fixture.
- Catálogo local: tres entradas activas, manifest, tamaño, SHA, metadatos e icono verificados. No se introduce la versión Lite retirada.

## Límites

Se usaron fixtures propios y un vídeo sintético VP8 con MSE, no un acceso al catálogo ni una emisión de Epic. El navegador simulado no ejecuta el decodificador/firmware, los servicios nativos ni los límites de RAM de un LG real. Las cifras de heap son sólo JavaScript; los contadores de frames no prueban imagen físicamente visible. No se declara estabilidad de horas, soporte universal ni garantía de ausencia de reinicios. Se requiere validación física con Magic Remote, directo y VOD en el televisor del usuario; conservar 0.0.15 como alternativa.

## Estrés de interacción y capacidad del catálogo (fixtures)

- Chromium 79 y motor moderno: 530 acciones por motor, 110 en pruebas de 5 tamaños (720p, 768p, 1080p, 1440p y 2160p) y 420 durante mutaciones bajo CPU 2x; 1 060/1 060 confirmadas, 0 errores JS. Se recorrieron Inicio, En vivo, Canales, Pelis, Buscar y Perfil. Latencia p95 desde entrada hasta acción en estrés: 41,7 ms / 40,7 ms; hasta siguiente frame: 53,8 ms / 52,9 ms respectivamente. Son medidas del fixture, no latencia del Magic Remote físico.
- Casos adicionales de mando: 36/36 por motor, incluyendo navegación rápida y OK ordenado. Prueba de fullscreen nativo en motor moderno aprobada.
- Se añadieron hasta 1 000 carátulas al fixture (máximo 1 047 detectadas), 25 mediciones por motor sin carátulas de altura cero ni proporción incorrecta. Al salir del estrés, nodos y listeners volvieron al mismo recuento inicial (1 482 nodos; 73/70 listeners). Variación de heap tras GC: +72 664 / +95 984 bytes. No se infiere RAM del sistema ni ausencia de fugas en sesiones de horas.
- Comparación con la ejecución histórica de 0.0.15: mismas 420 acciones de estrés sin fallos por motor; p95 de acción pasó de 40,5/39,5 a 41,7/40,7 ms (+1,2 ms en ambos). Siguiente frame de 53,0/52,5 a 53,8/52,9 ms. Tres listeners adicionales persistentes por motor, vinculados a las nuevas protecciones; recuento estable al concluir. No se afirma una reducción general de latencia ni de memoria: se elimina trabajo innecesario en los casos específicos y se preserva el comportamiento general dentro de la variabilidad de la simulación.

## Reproducción sintética

- MSE VP8 1920×1080, CPU 2x, 300,52 s de reloj / 300,17 s de avance del vídeo: 7 504 frames contabilizados, 5 descartados (0,067 %), 75 append y 58 remove del fixture, 301 rotaciones de contenido de fondo, cero errores. Fuente, ritmo, mute y dimensiones intactos. Pantalla completa CSS sostenida, geometría restaurada al salir. Cinco muestras pasivas sin estancamiento. La carga simultánea de otros ensayos puede influir en los descartes; no se atribuyen al dispositivo LG ni se garantiza calidad física.
- Ensayo adicional 1280×720, CPU 4x, 30,40 s de reloj / 30,03 s de avance: 751 frames, cero descartes, 8 append, 4 remove, sin errores, mismas dimensiones y fuente. Geometría restaurada al salir. Esta prueba no modifica ni añade degradación adaptativa a la aplicación.
- Reproducción de pruebas: `node tv016/stress.js 016` (selector explícito; el heredado por defecto ejecuta la referencia 011), `TEST_HEIGHT=1080 node tv016/test-mse-css.js 300 2`, `TEST_HEIGHT=720 node tv016/test-mse-css.js 30 4`, `bash tv016/run-final-matrix.sh`. Capacidad imprime la etiqueta histórica 013, pero los scripts cargan el `packed/service/early-script.js` extraído de 0.0.16; el diagnóstico confirma 0.0.16. La matriz necesita los binarios, harness y fixtures del entorno de desarrollo.
