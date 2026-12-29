# Auditoría Epic+LG 0.0.26 — estabilidad de directo
Fecha: 29/12/2026. Revisión independiente de 0.0.25.

## Objetivo y alcance
El usuario informó de congelación seguida de pérdida de imagen/sonido cerca de dos horas en Epic+LG, mientras Epic Live LAB reprodujo durante unas cuatro horas. Es evidencia de uso, no una causa probada. En la web y motor integrados no se dispone de las mismas interfaces de control que en LAB (Chromium propio) o EXU TV (reproductor HLS/Shaka propio). El volumen de datos temporales retenidos y la RAM física no son equivalentes; ni la ocupación de swap ni un aumento de caché por sí solos demuestran una fuga.

| Referencia | Adaptación incorporada | Exclusión justificada |
|---|---|---|
| LAB | Supervisión a intervalos de 10 s; bloqueo confirmado durante al menos 35 s; salto localizado de 0,25 s; enfriamiento y límite de intentos | No se cambian cuotas MSE/tamaño de caché de Chromium externo ni se reimplementa su motor, porque el de Epic+LG lo gestiona webOS. |
| EXU TV | Observación de rangos atrasados/futuros y ciclo de vida por reproductor; se suelta la referencia y el temporizador al cambiar ámbito, canal o entrar en suspensión | No se elimina SourceBuffer mediante un hook global; no se fuerzan parámetros HLS/Shaka ni se destruye un reproductor ajeno. |
| Epic+LG | Se mantienen los refinamientos de foco, geometría, CSS, política de carga y prioridad multimedia de 0.0.25 | No se agregan funciones de catálogo ni cambios de imagen. |

## Ocho decisiones de implementación
1. Supervisor con un único temporizador, únicamente en el ámbito de reproducción live conocido. Sin escaneo de catálogo adicional cada tick.
2. Confirmación previa de avance normal y naturaleza de directo: duración infinita o ventana seekable móvil en contexto live verificado. Nunca VOD, avance manual, vista previa ni reproductor oculto.
3. Detección del reloj estancado más de 35 s, dos muestras con datos reproducibles suficientes, estado listo y reproducción a velocidad normal.
4. Si el mismo reproductor está visible y activo, online, cerca del borde seekable (≤90 s) y con margen de búfer, salto de 0,25 s y solicitud play sólo si sigue sin pausa/fin/error. Enfriamiento ≥120 s y máximo dos intentos por documento. No se repite indefinidamente sin nuevo avance.
5. Protección frente a cambio de fuente, elemento, pausa, fin, error, búsqueda, interacción reciente (20 s), suspensión o salto del reloj monotónico. Se valida de nuevo la visibilidad y el estado justo antes de actuar.
6. Contadores de búfer actual/máximo, rangos, paradas, intentos; ventana de hasta 240 marcas temporales, sin retener imágenes/segmentos/URLs ni referencias de vídeos retirados.
7. Resultado del intento basado en avance posterior del reloj, no en la invocación de play; información de último evento terminal y resumen local limitado que reutiliza el guardado existente cada minuto.
8. Compactación reversible de CSS estático bajo el mismo límite de 96 Ki unidades UTF-16. Se mantiene la identidad visual y el transporte del servicio; comparación CSS byte a byte.

El guardián no interpreta una pausa o fin de directo como un fallo ni reinicia un canal desconectado. No activa recuperación con falta de datos, fuente agotada, error multimedia, reproductor oculto, posible VOD, espera larga tras suspensión o reproducción desplazada del borde. Un reloj que avanza no prueba que la imagen se presente físicamente. El análisis de diferencias de memoria reclamable y la intervención sobre el búfer del sitio quedan fuera del alcance de este wrapper.

## Identidad de entrega
- ID independiente: `com.local.epicplus.tv.lite.compatservice.longplay`; servicio `.longplay.bridge`.
- IPK: 128738 bytes; SHA-256 `4a8b9fbfe4169b5f510aeaaa51151a9a9f4bbf80fd0c4a9de774b138781bae8f`.
- 0.0.25 intacta: 123534 bytes; SHA-256 `171c612e0d5d7ce8545912292614fe9dd59cfa247781dbd25c69723c297028f2`.
- Script empaquetado: 97696 unidades UTF-16, copias idénticas; máxima preparación probada con las ocho configuraciones válidas del servicio 98013/98304 (291 unidades de margen real).
- CSS exacto en Chromium 79 y moderno: 13968 unidades, SHA-256 `ecd3f862555caaa4033ed56b22c687b6ee6713e30e8808912be231eddba1ee23`.
- Catálogo principal intacto: 0.0.22 y 0.0.25. 0.0.26 se publica en rama y catálogo de validación independientes. LAB retiradas; se mantienen sus archivos históricos.

## Correcciones de la auditoría
- Última revisión: los cuatro escuchadores de entrada se instalan sólo mientras se vigila un directo y se retiran en todas las transiciones. El catálogo recupera los 74 escuchadores del banco de 0.0.25, sin el incremento de cuatro de la primera candidata. El CSS se vuelve a verificar byte a byte; los ensayos del supervisor y su integración en ambos motores se repiten con el IPK revisado.
- Se descartó la identificación de reproducción a partir de cualquier vídeo que emita eventos; se verifica la visibilidad del jugador al armar la generación. Un segundo vídeo oculto no puede tomar el control de recuperación.
- Se corrigió el conteo de discontinuidades grandes del reloj y la confirmación de recuperación respecto del vídeo/generación; se protege la cancelación tras un seek ajeno.
- Se corrigió el fixture de salida live: el anterior quitaba las dimensiones inline, pero conservaba el contenedor #caja vivo con resolución de pantalla completa, por lo que no representaba cerrar el canal. La prueba final retira dicho contenedor.
- La primera pasada simultánea con otra reproducción registró 2 descartes en un vídeo de 3 s y no convergió la geometría 4K antes de 800 ms, aunque sí convergió posteriormente. Esas observaciones no se ocultan; se repiten con el IPK definitivo y sin competencia entre navegadores para distinguir una regresión de la carga del banco.
- Se corrigió el fixture de crecimiento artificial del búfer (tiempo inicial inferior a la cantidad de segundos de búfer anterior que se quería generar) y los valores de perfil del test de presupuesto, de acuerdo con los enumerados reales del servicio.

## Validación reproducible
- Supervisor aislado: seis horas continuas de reloj virtual, además de 24 horas adicionales y 1.500 generaciones/cambios (más de 6.000 eventos), un temporizador como máximo, cero intervenciones no justificadas. En fallo de dos horas, recuperación única confirmada por avance posterior. Máximo dos intentos por documento. Casos de red caída, datos insuficientes, fuente sustituida, retraso tras el borde, pausa, fin, error, seek, cambios de velocidad, suspensión, rangos malformados/excesivos y rechazo del seek/play aprobados.
- Script extraído del IPK, Chromium 79 y Chromium moderno: dos horas virtuales por motor, recuperación de directo visible, vídeo oculto excluido, avance de reloj verificado y persistencia acotada del último evento terminal. Cero excepciones.
- Primera candidata anterior a la retirada de escuchadores — prueba multimedia real sintética VP8/MSE, 1920×1080 a 25 fps, CPU emulada 2×: 300,234 s de avance en 300,643 s de pared, 7.507 frames contabilizados, 69 descartados (0,92%); 76 appends y 58 removes, 300 rotaciones de catálogo. Mismo origen del vídeo, resolución, mute y velocidad; cero errores, cero paradas observadas, cero intentos y geometría restaurada al salir. Los appends/removes son responsabilidad del fixture que controla MSE, no intervención de Epic+LG.
- Comparación en los primeros 120 s del mismo fixture: 0.0.25, 3.002 frames y 43 descartados; primera candidata 0.0.26, 3.002 frames y 19 descartados. Una pasada por versión, con variación natural del banco. No representa una medición de GPU ni decodificador LG. El vídeo corto de 75 frames pasó con cero descartes en ambas versiones al repetir las pruebas por separado.
- Primera candidata (mismo controlador, UI y algoritmos de catálogo): pruebas exactas de Node 8/servicio y UI: 44 y 38 comprobaciones aprobadas respectivamente; ciclo de vida 9; convivencia independiente y aislamiento de cierre aprobados.
- Primera candidata: eventos de mando: 40/40 en Chromium 79 y 40/40 en moderno; cero errores JS. Observadores: 16/16. Catálogo grande: 9/9. Presión de memoria: 12.000 creaciones/sustituciones de carátulas, límite de heap V8 64 MiB, sin referencias retenidas tras limpiar, nodos 614→13 y listeners estables en 67. El GC explícito sólo se usa en el ensayo, nunca en producción.
- Primera candidata: prueba extrema de 1.315 carátulas a 1280, 1920 y 3840 píxeles: ambas versiones terminan con cero carátulas incorrectas tras asentarse y al hacer scroll al final. El requisito artificial de visibilidad perfecta a los 800 ms falla intermitentemente en ambas; en la repetición 4K hay 3 carátulas visibles incorrectas inicialmente en ambas, corregidas luego (0.0.25 1,913 s; 0.0.26 2,292 s). La prueba extrema no se declara aprobada bajo ese plazo. No se altera la geometría heredada para forzar esta condición en detrimento de estabilidad; queda como limitación conocida a revisar con métricas de TV real. En 1920 ambas convergen, sin carátulas visibles incorrectas en la candidata durante las pasadas aisladas.

## Latencia del IPK revisado (repetición bajo CPU emulada 2×)
Cada pasada: 110 acciones normales, 420 acciones bajo mutaciones de catálogo, 30 mediciones geométricas en seis secciones y cinco tamaños. P95/P99 son percentiles de tiempo desde la tecla hasta la acción, en ms; no miden el mando físico ni webOS.

| Pasada | P95 estrés | P99 estrés | P95 normal | P99 normal | Máxima tarea larga | Acciones fallidas / excepciones |
|---|---:|---:|---:|---:|---:|---:|
| 0.0.25 A | 80,1 | 102,5 | 64,8 | 113,6 | 154,1 | 0 / 0 |
| 0.0.25 B | 85,7 | 99,8 | 54,8 | 95,1 | 330,4 | 0 / 0 |
| 0.0.26 primera candidata A | 75,0 | 115,5 | 60,4 | 71,3 | 216,0 | 0 / 0 |
| 0.0.26 primera candidata B | 72,3 | 118,9 | 74,1 | 106,4 | 225,8 | 0 / 0 |
| 0.0.26 revisada A | 70,5 | 134,9 | 60,2 | 65,1 | 201,2 | 0 / 0 |
| 0.0.25 repetición contigua | 71,9 | 111,1 | 45,1 | 50,4 | 218,1 | 0 / 0 |
| 0.0.26 revisada B, contigua | 69,8 | 87,2 | 55,5 | 77,2 | 145,9 | 0 / 0 |

La última pareja muestra menor P95/P99 bajo estrés, menor máximo de tarea larga y 22 frente a 37 intervalos entre frames superiores a 50 ms. Los 74 escuchadores no aumentan al final en ambas, el recuento de nodos permanece en 1.482, y el heap después de GC aumenta aproximadamente 94 KiB en cada una. La primera pasada revisada supera el criterio conservador de P99 de +10 ms; la segunda lo cumple bajo estrés, pero no en navegación normal. No hay evidencia consistente de que el nuevo supervisor sea responsable: no tiene temporizador ni listeners en el catálogo, y los picos no se reproducen sistemáticamente. Tampoco es correcto certificar que la latencia nunca empeora. La geometría coincidió en 30/30 en las comparaciones anteriores; en la última pareja, 29/30 coinciden exactamente, con diferencia transitoria de 2,5 px en la altura de una tarjeta de canal a 1280×720, sin tarjetas inválidas. El CSS sigue siendo byte a byte idéntico. La prueba de latencia no se declara globalmente aprobada con el criterio de +10 ms.

## Decisión de publicación y prueba física
Se conserva intacta la distribución principal. Se prepara el IPK revisado en la rama `epic-lg-0.0.26-validacion` y en un catálogo opcional que sólo contiene 0.0.26; así el usuario puede probarla de manera independiente sin reemplazar 0.0.25. No se asigna estado de versión estable mientras la latencia de cola y el directo real de varias horas sigan pendientes. El ensayo no usa el televisor LG físico, el decodificador nativo ni una sesión con autorización del sitio Epic; el tráfico MSE es sintético. Se recomienda 4 horas en el mismo canal real, monitorización con el Mac despierto y capturas del diagnóstico antes de cambiar de canal si se reproduce la incidencia. El fin de directo, error terminal o falta de datos no se recupera mediante un reinicio automático: se conserva la evidencia. La causa del incidente observado en el TV aún no está demostrada.

### Última prueba del IPK que se publica
MSE sintético real bajo 2× de ralentización CPU: 180,133 s de avance en 180,498 s de pared, 4.503 frames contabilizados, 37 descartados (0,82%), 45 incorporaciones y 34 retiradas del fixture MSE, 180 rotaciones de catálogo. Cero errores, cero paradas observadas, cero intentos de recuperación, misma fuente, 1920×1080, misma velocidad y mute; restauración de la geometría verificada al salir. En los primeros 120 s: 3.002 frames y 30 descartados, frente a 43 de la pasada de la base 0.0.25. No extrapolar a cuatro horas reales ni a GPU/decodificador LG. Esta prueba, los dos motores con bloqueo virtual a las dos horas, el presupuesto, CSS exacto y los ensayos revisados de estrés se ejecutaron sobre el script del IPK final identificado por SHA-256 arriba.
