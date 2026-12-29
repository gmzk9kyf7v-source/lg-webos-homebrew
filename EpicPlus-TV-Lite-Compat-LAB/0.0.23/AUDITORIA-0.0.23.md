# Epic+LG 0.0.23 · Auditoría de publicación

Edición independiente de refinamiento interno basada en el IPK publicado de 0.0.22. No se sustituye la versión anterior ni sus archivos, identificadores o entradas de catálogo. Los dos LAB quedan intactos.

## Identidad e integridad
- App: `com.local.epicplus.tv.lite.compatservice.refine`; servicio: `com.local.epicplus.tv.lite.compatservice.refine.bridge`; versión: 0.0.23.
- Preferencias y registros propios: prefijo separado `__epic_own_r23_`. No se importan cookies, credenciales ni datos del proveedor. El aislamiento del almacenamiento del sitio depende del firmware y no se certifica aquí.
- IPK: 121944 bytes frente a 121908 de 0.0.22 (+36 bytes).
- SHA-256 0.0.23: `dbb7e22130afd6cea19327060c856dd29709fc018d7e3887637d88a5c146b75b`.
- SHA-256 0.0.22: `333684fe79b964bce8df803df2c1ab064d043ff7d05b7c5be7b500a6301be7d5`.
- Script de inyección empaquetado: 95 716 unidades UTF-16. Se conserva el margen bajo el límite operativo de empaquetado. CSS desplegado idéntico en ambos motores de prueba (13 968 caracteres). Sin bibliotecas, permisos ni reproductor nuevos.

## Cambios (cinco)
1. Deduplicación de cambios de atributos antes de consultar el ámbito de diagnóstico, con la estructura temporal existente.
2. Filtrado temprano por nombre de atributo antes de consultar ascendencia geométrica.
3. Evitar cálculo de ámbito de vídeo y geometría cuando el documento no es visible.
4. Una sola consulta de ámbito al recuperar visibilidad, conservando el procesamiento de cambios.
5. Reutilizar la lista de vídeos existente para el diagnóstico pasivo.

No se añade una caché persistente ni se altera la elección de fuente, resolución, caudal, búfer, códecs, velocidad, controles del sitio o rutas de recuperación de vídeo. Las mejoras son de trabajo redundante del script, no del decodificador.

## Pruebas y resultados
Pruebas automatizadas locales en Chromium 79 y Chromium moderno y controlador de servicio en Node 8. Se emplean un catálogo sintético, elementos DOM representativos y vídeo propio generado para el ensayo. No es el simulador oficial LG ni una reproducción del catálogo remoto.

- Coexistencia: preparación de servicios distintos, rechazo de cierre cruzado, preferencias propias separadas incluso en un mismo origen y restablecimiento independiente; sin excepciones.
- Pruebas de mando: 40/40 escenarios en cada motor, 72/72 destinos de foco exactos en cada motor, repetición de entrada, rueda, OK, cambio de sección, diagnóstico, navegación y retorno.
- 35 grupos principales, 34 aprobados a la primera. 12 complementarios, 11 aprobados inicialmente. El grupo de catálogo masivo y el de presupuesto artificial fallaron por no acabar en los plazos fijos de 800 ms y 1250 ms respectivamente. No se modifica la lógica para forzar artificialmente esos plazos.
- Se vuelve a ejecutar el contrato de asentamiento con medición inicial, límite acotado y comprobación final. En los dos ensayos de 0.0.23: 9/9 verificaciones de catálogo y 13/13 de presupuesto en cada repetición. 1 315 elementos, 720p/1080p/4K; asentamiento completo entre 861 y 1738 ms. Existe variabilidad: en 4K no todo el catálogo fuera de pantalla está listo al primer punto de control. La 0.0.22 también incumple el plazo original fijo de 800 ms; uno de sus dos ensayos de presupuesto repitió un fallo de temporización de recuperación del ámbito. No se afirma que 0.0.23 sea más rápida en todos los escenarios.
- Ensayo de cambios de catálogo a 4K: 45 mutaciones y tres saltos de scroll, 12 muestras visibles correctas, 0 pendientes al final y sin excepciones. Capacidad 1 315 elementos también comprobada aisladamente en tres tamaños. Reparentado/invalidez de selectores: 6/6; retorno de documento oculto y reemplazo de reproductor: 5/5 con reproducción conservada.
- Memoria JavaScript: 12 000 creaciones/sustituciones de carátulas bajo límite de V8 de 64 MiB; 63 listeners al principio y al final, sin nodos de adaptación retenidos. La GC forzada pertenece exclusivamente al banco de pruebas.
- Reproducción sintética MSE VP8 1080p, CPU con ralentización 2x, 180.12 s reproducidos (180.48 s de pared), 45 operaciones de append, 34 de retirada, 180 rotaciones del catálogo y 362 tareas geométricas diferidas. 4503 fotogramas contabilizados, 18 descartados (~0,4 %), cero errores de reproducción observados; sin cambios de fuente, tamaño, velocidad ni silencio. Se comprueba retorno del procesamiento de geometría al finalizar. Este ensayo no certifica el decodificador LG ni horas de reproducción real.
- Sonda A/B alternada: por lote de 385 cambios repetidos, consultas al ámbito de diagnóstico 385 → 4 (−99 % en este tipo concreto de lote); estando oculta, 60 búsquedas de raíz visual y 120 lecturas de rectángulo → 0 en el escenario ensayado; al volver, 2 → 1 consultas de raíz. Los tiempos de cada lote oscilan, pero se ha verificado reducción del número de operaciones, no una reducción porcentual de CPU o RAM del televisor.

## Comparación de respuesta (mismo banco de pruebas, tres ejecuciones consecutivas)
530 acciones por ejecución, 110 normales + 420 de estrés, seis secciones y cinco resoluciones; cero fallos, cero excepciones, 74 listeners y 1482 nodos al comienzo y al final de las tres ejecuciones tras la GC de prueba.

| Medición (ms) | 0.0.22 | 0.0.23 A | 0.0.23 B |
|---|---:|---:|---:|
| Respuesta normal mediana | 40,7 | 40,7 | 40,7 |
| Respuesta normal p95 | 51,2 | 60,7 | 52,2 |
| Respuesta estrés mediana | 40,2 | 42,7 | 40,9 |
| Respuesta estrés p95 | 50,7 | 63,3 | 62,1 |
| Respuesta estrés máxima | 123,4 | 180,9 | 152,3 |
| Siguiente frame estrés p95 | 59,6 | 74,3 | 69,8 |

Heap final después de GC de prueba: 2 314 096 B / 2 312 496 B / 2 314 592 B respectivamente. No equivale a la memoria de todo el proceso. Las cifras muestran que el camino habitual es similar pero la cola de latencia de estrés no mejora (11–13 ms más en p95); no se ha establecido la causa ni garantizado la ausencia de degradación de latencia. Aunque las cinco operaciones redundantes se reducen y no se observan fallos funcionales, NO se recomienda sustituir la 0.0.22 de forma automática. La publicación es independiente para validar este comportamiento en el hardware real, y habrá que revisar los picos antes de promoverla a estable.

## Riesgos y límites de la aprobación
La web, su servidor, su red, el firmware y la disponibilidad de contenidos son factores externos. El vídeo sintético y la interfaz local prueban la capa propia; no certifican acceso al catálogo real, DRM, autenticación, RAM física, swap, temperatura, calidad visible ni estabilidad de horas. La instalación independiente permite comparar y volver a 0.0.22 conservándola. Se recomienda probar una sola edición activa y empezar con una sesión larga en el mismo televisor y red. No modificar calidad de vídeo para compensar tiempos de navegación.
