# Epic+LG 0.0.21 — Auditoría de refinamiento interno
Fecha: 29/12/2026. Base: 0.0.20. Mismo ID, icono, lanzador, dependencias, permisos, compatibilidad de motor y alcance funcional. Sin nuevas funciones, menús ni parámetros de reproducción.

## Implementación
1. Geometría: el catálogo completo usa una única lista estática del motor, sin copiarla a un array ni particionarla. El recorrido se realiza en lotes; prioriza las referencias ya observadas y las urgentes de desplazamiento, usa un WeakSet para evitar mediciones duplicadas y libera la lista al completar o cancelar su generación. La consulta inicial sigue siendo síncrona; no se elimina ni virtualiza DOM ajeno.
2. Presupuesto: máximo 240 elementos por lote grande y 120 por lote pequeño; comprueba el tiempo cada 12 elementos y adapta el objetivo 5/8/9/15 ms según cola de mando, actividad reciente y perfil/ámbito. Son presupuestos cooperativos, no límites duros: una operación de layout individual puede tardar más. No introduce sondeo periódico.
3. Geometría/mando: reutilización del rectángulo de la carátula en la misma decisión, evita calcular dos veces visibilidad del mismo modal y rectángulo del origen. No se cachean posiciones entre entradas; se evita el riesgo de coordenadas obsoletas.
4. Corrección del OK: finaliza una confirmación ordinaria al llegar el siguiente evento direccional/OK, una vez terminado el evento de liberación anterior; evita que un clic sintético posterior invalide la flecha ya encolada. Verifica objetivo, serial, foco, cancelación nativa, diálogo y edad. El OK de fallback inmediatamente posterior a flecha caduca en 500 ms aun si el primer movimiento ya se había asentado, no afecta al manejo nativo del mando.
5. Ciclo de vida: limpia temporizadores y referencias de lotes y confirmaciones al terminar/cancelar/ocultar/congelar; conserva la restauración de dimensiones y foco existente.
6. Diagnóstico: colección DOM acotada para imágenes, vídeo y audio, reutilización en selección del vídeo, omisión de cabecera redundante en recursos/última sesión. Mantiene menús, campos visibles, observación multimedia y evidencias; no añade consultas periódicas ni credenciales.
7. Código: ocho módulos legibles, compilación Terser reproducible antes del empaquetado y dos extracciones independientes equivalentes byte a byte; deduplicación puntual, no eliminación agresiva de rutas/fallback. El script crece ligeramente por la corrección del mando.
8. Mutaciones: agrupa señales de cambio de ámbito en una pasada y omite mutaciones internas del panel propio en los observadores de geometría/avisos. Mantiene las señales de contenido y reproducción, detección de variaciones de clase y visibilidad.
9. Catálogo grande: no materializa un segundo array completo ni vuelve a ordenar todas las referencias; prioridad de la zona próxima, observación fuerte limitada a 600. Lista estática temporal se libera al terminar/cancelar; no retiene nodos por sesión completa.
10. Ajuste dinámico por presión de entrada y actividad real, sin hambre de cola en los ensayos. Los trabajos pendientes continúan en lotes cooperativos.
11. Durante reproducción: conserva el ámbito verificado CSS/nativo y la deferral del catálogo de fondo de 0.0.20, reduce trabajo redundante de observadores y lotes. Mantiene controles, navegación y retorno; no altera vídeo, fuente, códec, resolución, bitrate, cadencia, buffer ni reproductor.
No se incluyen adaptación automática de calidad, GC del dispositivo, limpieza de caché, control de swap, recuperación por recarga ni servicios nuevos. No se intenta reimplementar un decodificador.

## Integridad
- IPK: 120.396 bytes frente a 119.764 (+0,53%); SHA-256 d07ff5c92f9d975b019077df059bfb4ff1c91d08d635867e39b46dea9a2be0c5. Script empaquetado 95.501 unidades UTF-16 frente a 94.704; reserva conservadora de 512, margen 2.291 dentro de 98.304. Copias de app/servicio idénticas. Sintaxis Node 8 del servicio, manifiesto, iconos, app ID y paquete verificados. El peso no es una medición de RAM.
- CSS generado exactamente igual (13.968 caracteres y SHA-256 ecd3f862555caaa4033ed56b22c687b6ee6713e30e8808912be231eddba1ee23) en Chromium 79 y moderno. Sin ajustes de interfaz nuevos.
- Catálogo conserva tres entradas e intactos ambos LAB; actualiza sólo Epic+LG, conserva versiones previas.

## Emulación y comparación A/B
La aplicación exacta se evalúa con Chromium 79 (aproximación del motor antiguo, no firmware LG) y motor moderno. Sólo se permiten HTML y scripts/estilos de la página en la prueba real; peticiones de catálogo, login y multimedia se bloquean en el arnés. HTTP 200, siete secciones presentes en DOM, cinco pestañas visibles. Se validaron 15/15 cambios de sección (Buscar, Inicio, En vivo, Canales, Perfil) a 1280×720, 1920×1080 y 3840×2160 y otros 15/15 en copia HTML local: cero excepciones. Pelis estaba oculto por el sitio; se incluye con datos sintéticos. No se verificó catálogo real o contenido audiovisual de terceros.
- 530/530 acciones, 30 combinaciones visuales, seis secciones y cinco tamaños con CPU ×2: 110 normales y 420 bajo mutaciones de catálogo (353 ciclos), cero errores JavaScript. Comparación de ejecuciones aisladas:
  
| Indicador | 0.0.20 | 0.0.21 |
|---|---:|---:|
| Acción normal p95 (ms) | 55,2 | 43,1 |
| Frame siguiente normal p95 (ms) | 68,5 | 55,9 |
| Acción estrés p95 (ms) | 46,5 | 46,6 |
| Frame siguiente estrés p95 (ms) | 56,0 | 54,9 |
| Máx acción normal (ms) | 129 | 156,3 |
| Máx frame normal (ms) | 171,5 | 158,9 |
| Máx acción estrés (ms) | 77 | 111 |
| Máx frame estrés (ms) | 105,5 | 115 |
| Tareas largas | 9 | 7 |
| Mayor tarea larga (ms) | 82,8 | 62,9 |
| Frames intervalo p95 (ms) | 16,7 | 16,7 |
| Frames intervalo mayor (ms) | 100 | 83,3 |
| Nodos tras recogida de prueba | 1482 | 1482 |
| Listeners | 74 | 74 |

La mejora de p95 normal es 21,9% y 18,4% a siguiente frame; p95 estrés esencialmente equivalente. Picos individuales de acción no desaparecen y algunos aumentan. No demostrar equivalencia absoluta ni convertir métricas de banco en mediciones LG. El heap tras GC de prueba fue 2.273.344→2.297.024 bytes, con incremento desde inicio 78.808→80.312; sin evidencia de ahorro de RAM de hardware.
- 1.315 carátulas: 1080p 851→816 ms, 720p 886→811 ms, 4K 1176→1115 ms; a 800 ms en 4K 649→409 pendientes, todas fuera de pantalla; 0 defectos visibles, 0 pendientes al asentarse o saltar al final. Las tres resoluciones pasaron. 9/9 checks independientes de catálogo de 1.347, foco profundo, resize, cambio rápido, salida y liberación.
- Mando: reproducido fallo base (secuencia flecha asentada, OK, flecha: 0/4 en 0.0.20; 4/4 tras corregir). En el artefacto final, 40/40 en Chromium 79, 40/40 en moderno y 40/40 a CPU ×4; repetición, ráfagas, caducidad de OK, eventos nativos/cancelados, entrada protegida, navegación tras timeout (23/23 a ×1 y ×4). No se tocó el soporte nativo del mando.
- Matriz de 35 grupos: 33 aprobaron en primera ejecución final concurrente; catálogo grande y memoria fallaron en comprobaciones de geometría con plazo fijo (800 y 130 ms). Catálogo: 9/9 aislado, dos repetidos A/B simultáneos aprobados por candidata, uno de dos por 0.0.20 (4K). Memoria: un intento aislado inmediatamente después del ensayo multimedia también falló el plazo; cinco repeticiones finales completas de la candidata (tres aisladas y dos A/B simultáneas) aprobaron, igual que las cinco de la base. No se suprimieron assertions ni se alteraron límites; no se garantiza ese plazo rígido bajo cualquier carga. Tras 12.000 sustituciones con V8 limitado a 64 MiB: candidata 1.903.184→1.956.104 bytes de heap con GC de prueba; 614→13 nodos, 63→63 listeners. La GC forzada se usa únicamente en el banco. Los 35 grupos tienen al menos un aprobado del paquete exacto en ejecución pertinente; no se afirma 35/35 en una única ejecución concurrente.
- 13 grupos adicionales aprobados: 015, 016, 017-retained, 018, launch-layout018, 020-edge (19 checks), cancel020 (10), memory-sample (20), local-memory (2), upgrade018 (2), css-equivalence (dos motores), play-generation y 018 moderno (24).
- Reproducción sintética local 180,137 segundos a 1920×1080 VP8/MSE y CPU ×2, sin otras pruebas del banco en paralelo: 4.503 frames/10 descartes (0,22%), 45 anexados/34 retiradas de segmentos, 180 rotaciones de catálogo de fondo. Sin error, detención, cambio de fuente, rate, mute, dimensiones. Tres lotes geométricos durante el ensayo de pantalla completa, 362 tareas diferidas, geometría restaurada al salir. En la base 0.0.20, prueba previa aislada de 90 s: 2250 frames y 4 descartes (0,18%); la distinta duración y variabilidad no permiten afirmar ahorro de descartes ni atribuir la pequeña diferencia a la aplicación. La prueba previa concurrente de la 0.0.20 obtuvo 89 descartes en 4503 frames y no es una comparación justa con el ensayo aislado.

## Decisión y límites
Se publica como refinamiento conservador tras las repeticiones, con respaldo 0.0.20 disponible. Los 11 puntos se abordaron dentro de una versión; no implican haber eliminado todos los picos ni haber implementado cada posible técnica de optimización. Se mantienen los observadores diferenciados, consultas iniciales y fallback donde eliminarlos supondría riesgo. La siguiente mejora, si se justifica, debe partir de medidas reales del LG y de los picos puntuales: no añadir funciones ni alterar el reproductor. No queda demostrado un ahorro de RAM/swap, GPU, temperatura ni estabilidad de horas en hardware. La emulación no prueba el descodificador LG H.264/AAC, ni servicios, restricciones, contenido real o autenticación que dependan del sitio. Probar con fuente autorizada en LG durante 2–3 horas, mismas condiciones y señal, incluye navegación, cambio canal/VOD, suspensión y recuperación. Si aparece lentitud, pérdida de imagen o reinicio, recoger diagnóstico durante el fallo y comparar con 0.0.20. No activar políticas invasivas de memoria o reproducción sin pruebas físicas.
