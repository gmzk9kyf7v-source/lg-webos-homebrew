# Epic+LG 0.0.22 — auditoría y cambio de arquitectura
29/12/2026. Refinamiento exclusivamente interno de 0.0.21, sin funciones nuevas ni cambios en el reproductor. Paquete exacto: 121.908 bytes, SHA-256 `333684fe79b964bce8df803df2c1ab064d043ff7d05b7c5be7b500a6301be7d5`. Base: 120.396 bytes, SHA-256 `d07ff5c92f9d975b019077df059bfb4ff1c91d08d635867e39b46dea9a2be0c5`.

## Siete intervenciones
1. Navegación espacial: en grupos de 16 candidatos hermanos de una cuadrícula grande, una unión geométrica de Range permite omitir grupos enteramente fuera del viewport o del sentido de la flecha. Conserva puntuación, orden y comprobaciones de candidatos restantes; si no hay certeza, mantiene el recorrido previo. Se descartó el prototipo de hit-test aproximado como vía de confirmación de candidatos.
2. Cambios del DOM: en subárboles pequeños se inspeccionan como máximo 24 descendientes y el Map existente; en subárboles grandes, el recorrido de referencias observadas original conserva la corrección.
3. Prioridad de geometría visible: foco actual, muestreo del viewport acotado y hasta 24 elementos iniciales de un recorrido limitado a 160 nodos para portadas cuyos contenedores aún miden cero. Sin ocultar ni eliminar contenido externo.
4. Si un recálculo grande se invalida dentro de un contexto geométrico equivalente, se actualiza prioridad visible y termina el trabajo en curso antes de la pasada posterior. Cambio de sección, viewport, ajuste visual o reproductor conserva invalidación y cancelación. No se retrasa indefinidamente una modificación.
5. Cola del mando: al resolver flechas pendientes antes de OK se evita rearmar repetidamente el temporizador. Se conserva FIFO, filtros de pulsación, caducidad, cancelación, resolución de foco y entrega nativa.
6. Reutilización por operación: ámbito y controles del reproductor calculados una vez durante el evento; NodeLists estáticas sin copia/concatenación innecesaria; no se instala una caché de geometría persistente ni polling.
7. Compactación: diccionario reversible únicamente para CSS local estático. CSS expandido idéntico a 0.0.21 (13.968 caracteres y SHA-256 ecd3f862555caaa4033ed56b22c687b6ee6713e30e8808912be231eddba1ee23 en ambos motores). Los ocho módulos originales siguen legibles; Terser y ares-package ensamblan el script. 95.658 unidades UTF-16 en el IPK (2.646 hasta límite 98.304; quedan 2.134 tras reserva de 512). El tamaño de IPK sube 1.512 bytes (+1,26%); no se confunde compactación de código con ahorro de RAM.
 
## Referencias y límites de implementación
Se aplican principios del análisis previo de TiviBro (priorizar visible, acotar trabajo, cola y ciclo de vida), WebOSExuTV (evitar búsquedas repetidas, cancelación y separación de responsabilidades), Epic Live LAB (agrupar observaciones y evitar procesamiento continuo innecesario). No se incorporan binarios, UI ni código de reproductor de las referencias. No se toca HLS, MSE, selección de bitrate, resolución, búfer, códecs, tratamiento de audio, velocidad de reproducción o fuente. No se añade GC forzada, matar procesos, modificar swap, reiniciar TV ni intervención sobre decodificador. No se afirman cambios en la web remota ni ahorro de memoria de todo el televisor.

## Integridad
- ID estable `com.local.epicplus.tv.lite.compatservice`, versión 0.0.22, mismo icono, sin root, sin permisos nuevos; servicio local y dependencias sin modificaciones salvo versión y script. La clave de arranque versionada conserva la referencia al estado 0.0.21 sin interpretar un error anterior como fallo del nuevo arranque. Preferencias previas conservadas en pruebas.
- Reproducción del ensamblador portable frente al código de preparación idéntica. Dos copias empacadas del script idénticas. Node 8: control y ciclo de vida pasaron. Paquete extraído, verificado por contenido y hash.
- Catálogo privado: mantener ambos LAB y todas las versiones previas, cambiar sólo entrada de Epic+LG.

## Emulación
Chromium 79 aproximando motor antiguo y motor moderno; no es firmware webOS ni acceso al hardware LG. El arnés de prueba sólo permite documento HTML y scripts/estilos del sitio para la comprobación real; catálogo/login/vídeo remotos están bloqueados. HTTP 200, siete vistas DOM, 15/15 cambios entre cinco secciones visibles en 720p, 1080p y 4K. Otros 15/15 en copia HTML local. Sin excepciones. Pelis no estaba visible en las pestañas de la página en ese entorno, sí probado con contenido sintético. No prueba disponibilidad del contenido, autenticación ni aceptación de red de terceros.

## Resultados
- Matriz principal exacta 35/35 aprobados en primera ejecución final. Complementarios 13/13. Pruebas de todos los menús, inicialización, perfiles, rueda, flechas, OK, suspensión, foco, transiciones de reproducción, diagnóstico, retorno y recursos.
- Direcciones de foco: 72/72 iguales base/candidata en Chromium 79 con 1.315 tarjetas, tres dimensiones, cuadrículas normales e irregulares (deshabilitadas, ocultas, transformaciones y spans). Range contiene los rectángulos de todos los elementos en esos casos. En cuatro repeticiones de borde grande: lecturas individuales 408→40 y 23 lecturas de grupo; evita la mayoría de las consultas puntuales, no equivale a 90% de ahorro CPU. Medición de tiempo total variable.
- Ensayo dirigido CPU ×4 exacto con 24/96/384 cambios de clase: comprobaciones contains 2760/10272/13440→24/96/384 respectivamente; máximos del callback 10,81/13,42/28,99→5,13/8,32/29,39 ms. La mejora en llamadas no garantiza menor duración de todos los callbacks. 
- 40/40 casos de mando en Chromium 79 y 40/40 moderno. 23/23 secuencias de repetición, caducidad, eventos nativos/cancelados, entrada protegida y navegación posterior en CPU ×4.
- Ensayo 12.000 sustituciones con V8 limitado a 64 MiB: heap 1.904.520→1.967.200 bytes tras GC de prueba; 614→13 nodos, 63→63 listeners. La GC forzada sólo pertenece al banco. No es RAM de sistema. 
- Catálogo de 1.315 elementos final: aprobado 3/3 a 720p, 1080p y 4K. En ensayo 4K CPU ×4 con desplazamientos largos y cambios de clase raíz (48 cambios en base, 50 candidata, ejecuciones aisladas): 26→20 recálculos completos, 31.556→26.293 lecturas, 167→140 lotes acotados. Base inicialmente 8 carátulas visibles incorrectas y después correctas; candidata 0 defectos visibles en las 12 muestras; 0 pendientes al asentarse. En una pasada previa de la candidata, la misma geometría obtuvo 22 recálculos completos y 29.031 lecturas. El número de invalidaciones y la temporización de tareas son variables.
- Cambios pequeños/grandes de subárbol, traslado, visibilidad e invalidación: 6/6 iguales en la base y 6/6 en candidata. Comprobaciones de relaciones y geometría independientes.
- Reproducción sintética VP8/MSE local aislada, 180,11 s de vídeo 1920×1080 con CPU ×2: 4.503 frames/6 descartes (0,13%), 45 anexados/34 retiradas de segmentos, 180 rotaciones de catálogo. Sin errores, detención, cambio de dimensiones, fuente, velocidad o mute; 3 lotes geométricos mientras estaba en pantalla completa (incluye preparación); 362 tareas diferidas; geometría restaurada al salir. Base 0.0.21: 180,137 s, 4.503 frames/10 descartes (0,22%). No es prueba estadística de reducción de descartes ni del descodificador LG H.264/AAC.
- Repetición final: 72/72 destinos equivalentes también en motor moderno; 40/40 casos de mando en Chromium 79 CPU ×4, y segundo ensayo de 12.000 sustituciones con 13 nodos finales y 63 listeners (sin crecimiento de listeners). Todos los grupos dirigidos terminaron sin fallos.
- Validación local con `.github/scripts/validate-catalog.py` idéntico al de main: lectura del catálogo completo y comprobación del IPK, hash, versión, identidad, servicio e icono Epic+LG aprobadas. Ambos manifiestos/entradas LAB y paginación permanecen iguales; la verificación remota de sus paquetes corresponde al flujo de GitHub Actions.

## Comparación repetida de latencia
Dos ejecuciones aisladas por versión, misma metodología (una pareja en la evaluación anterior y una repetición secuencial). Cada ejecución incluye 110 acciones normales y 420 durante mutaciones, 30 combinaciones visuales, seis secciones, cinco resoluciones, CPU ×2; 530/530 acciones aprobadas en cada una y cero errores JS.

| Medición | 0.0.21 A | 0.0.22 A | 0.0.21 B | 0.0.22 B |
|---|---:|---:|---:|---:|
| Acción normal p95 (ms) | 43,1 | 41,5 | 57,6 | 46,9 |
| Acción estrés p95 (ms) | 46,6 | 43,8 | 53,7 | 46,1 |
| Frame normal p95 (ms) | 55,9 | 53,1 | 65,1 | 56,2 |
| Frame estrés p95 (ms) | 54,9 | 54,4 | 61,3 | 56,8 |
| Máximo acción normal (ms) | 156,3 | 128,8 | 166,1 | 111,9 |
| Máximo acción estrés (ms) | 111 | 107 | 145 | 80,4 |
| Intervalo frames p95 (ms) | 16,7 | 16,7 | 16,7 | 16,7 |
| Mayor intervalo de frames (ms) | 83,3 | 133,3 | 166,7 | 100 |
| Tareas largas | 7 | 7 | 11 | 8 |
| Mayor tarea larga (ms) | 62,9 | 97,5 | 153,8 | 85,1 |
| Nodos tras GC de prueba | 1482 | 1482 | 1482 | 1482 |
| Listeners | 74 | 74 | 74 | 74 |
| Mutaciones de catálogo | 353 | 356 | 360 | 356 |

La latencia p95 de acción mejora en las dos parejas (normal y bajo estrés). La primera medición de tarea larga máxima empeora en la candidata; la repetición exhibe dispersión de la base y permite contextualizar, no eliminar, el riesgo. No hay señal reproducida de fallo funcional o incremento sostenido de latencia. Picos no erradicados. No se puede atribuir un máximo aislado a CPU, GC o GPU sin trazas específicas del equipo. No se afirma reducción global de CPU, RAM ni swap.

## Decisión y validación física aún pendiente
Aprobadas las pruebas descritas y preservado el reproductor, se publica como actualización del mismo ID, dejando 0.0.21 disponible como respaldo. Las pruebas sintéticas no acreditan estabilidad de varias horas en un LG, consumo físico (RAM/swap/temperatura/CPU/GPU), disponibilidad del sitio, red, descodificación H.264/AAC ni contenido autorizado de terceros. Validar en el LG 2–3 horas de directo y VOD autorizado, alternando 0.0.21/0.0.22 en las mismas condiciones, con diagnóstico antes/durante/final. No se incorporan técnicas invasivas de memoria o reproducción. Las futuras mejoras internas deben justificarse con mediciones reales, no añadiendo trabajo al motor por anticipado.
