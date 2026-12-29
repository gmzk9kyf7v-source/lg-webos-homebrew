# Auditoría Epic+LG 0.0.24
Fecha: 29/12/2026. Candidata compilada con LG CLI. La publicación actualiza el ID independiente `com.local.epicplus.tv.lite.compatservice.refine`; conserva sin cambios el ID estable, manifiesto, IPK 0.0.22 y los dos LAB. No hay un tercer ID ni se eliminan los artefactos históricos 0.0.23.

## Código y seguridad de actualización
- Se midió el paquete extraído, no un desarrollo con dependencias adicionales. 122246 bytes; SHA-256 `9e07ad9f82ab9dbc94a922fee96254c7af63de7556fbdf01c2258c78fd4d82e9`.
- 96043 unidades UTF-16 de script compactado; más 512 de margen por debajo de 98304. Las dos copias del script inyectado son idénticas. Sintaxis Node 8.12 de todo el servicio local verificada; servicio, controlador, actividad, muestra de memoria y cliente de depuración son idénticos a 0.0.23.
- Los módulos de observación y diagnóstico solo cambian la versión. CSS estático verificado byte a byte en ambos motores: 13968 caracteres; idéntico a 0.0.22. No se toca el motor multimedia, URL de vídeo, bitrate, resolución, búfer, códecs ni política ABR. No hay nueva dependencia ni temporizador periódico.
- Preferencias locales propias conservadas en la actualización 0.0.23 → 0.0.24; no se copian sesiones ni credenciales del proveedor.

## Ocho líneas de trabajo
1. El lote geométrico no urgente cede 8 ms si hay entrada en espera, sin retrasar la lista urgente.
2. Se reutiliza por pulsación la referencia ya consultada del reproductor; se conserva el arbitraje de 35 ms. El prototipo de 20 ms falló los ocho casos de navegación nativa asíncrona (28 ms) con salto doble; descartado. La rama de 35 ms aprobó 8/8 y 40/40 escenarios adicionales a 4× de throttling.
3. Presupuesto de geometría con comprobación cada cuatro elementos ante presión de entrada, cada ocho en entrada reciente; reserva para las escrituras solo durante entrada activa/reciente; en reposo se conserva el presupuesto ordinario. No aumenta el límite de 600 referencias observadas.
4. Si hay entrada pendiente y el observador de cambios excede 8 ms, se cede mediante la reconciliación completa acotada existente, sin retener registros. No se aplica esta salida rápida al reproductor activo.
5. Se reutiliza la geometría ya leída dentro del movimiento; no se añade caché persistente susceptible de convertirse en obsoleta al variar el catálogo.
6. No se reescribe la altura inline cuando es idéntica ni se vuelve a enfocar innecesariamente el mismo elemento.
7. Si la sección actual difiere del contexto de un lote de geometría, se cancela el trabajo obsoleto; los cambios se reconcilian contra el árbol actual. Se mantiene la cancelación existente en transición del reproductor.
8. Se separa reparación de estilos y relaciones del cálculo de geometría. Es ordenación interna, no una mejora de velocidad necesariamente cuantificable por sí misma.

## Comparación de navegación
Misma página sintética representativa, mismo motor Chromium 79 y mismo equipo. No es el decodificador de LG ni una prueba contra el catálogo privado del proveedor. Cada repetición: 110 acciones normales y 420 bajo estrés; seis secciones, cambios de resolución, navegación, ruedas, cambios DOM. Los tiempos son de la acción medida, no del acceso a la red.

| Versión | Mediana estrés (ms) | P95 estrés (ms) | Pico estrés (ms) | P95 normal (ms) | Heap tras GC (bytes) |
|---|---:|---:|---:|---:|---:|
| 0.0.22 | 42.1 | 64.1 | 144.4 | 56.4 | 2311776 |
| 0.0.23 | 44.7 | 72.2 | 146.8 | 52.1 | 2315720 |
| Prototipo 0.0.24 (1) | 41.3 | 61.1 | 129.8 | 56.8 | 2314728 |
| Prototipo 0.0.24 (2) | 43.1 | 67.3 | 109.0 | 56.9 | 2314824 |

| **0.0.24 final** | 42.3 | 66.3 | 177.3 | 48.7 | 2315208 |

Las 2650 acciones completaron sin pérdida de acción ni error JS. El P95 de estrés de la compilación final mejora 8.2 % respecto a la corrida 0.0.23 y P99 baja de 97 a 82.4 ms (15 %); el pico aislado de 177.3 ms empeora respecto a esa corrida. El P95 normal es 48.7 ms frente a 52.1 ms, mejora orientativa. No se promete mejora universal de latencia; el promedio de dos corridas no es una distribución combinada. Heap JS medido exclusivamente, no RAM total, swap ni decodificador.

### Ráfaga específica de mutaciones del catálogo y entrada
800 cambios de clases durante una pulsación, transición inmediata a canales, cuatro repeticiones por versión, CPU simulada 4×; ejecutada con reproducción y pruebas de fondo. Pico por repetición del callback geométrico: 0.0.23 = 52.1 / 25.4 / 34.8 / 19.2 ms; 0.0.24 = 11.5 / 8.2 / 20.0 / 8.1 ms. Las ocho transiciones acabaron con geometría correcta y sin excepciones. Resultados orientativos, repetición aislada en el anexo.

## Correcciones tras la primera matriz
La candidata inicial pasó una reproducción MSE de 300.1 s efectivos, 7503 fotogramas contabilizados y 203 descartes en un equipo con pruebas simultáneas. Conservó fuente, resolución, mute, velocidad y no hubo errores de SourceBuffer. No se usa ese resultado para afirmar ausencia de descartes. Aparecieron fallos de plazo fijo (inicio, secciones, catálogo grande, memoria y navegación) y un fotograma descartado en el vídeo breve. En repetición aislada se recuperaron inicio y secciones; la prueba antigua de plazo fijo para más de 1300 carátulas falló también en la 0.0.23. El test de convergencia con límite temporal pasó en ambas versiones. El test de memoria de la candidata inicial siguió fallando y el de vídeo breve volvió a descartar un fotograma. Por ello se eliminó la reserva de escritura adicional cuando no hay interacción reciente; el paquete final es el de la huella SHA-256 de la cabecera.

En el paquete final:
- Prueba de memoria de 12000 altas/sustituciones de tarjetas, heap de V8 limitado a 64 MiB: PASS; 1,905,808 bytes de heap inicial y 1,972,104 tras GC al final, nodos 614 → 13 y listeners 63 → 63. GC forzado solo en el test.
- Vídeo breve original sintético, 75 frames, 0 descartes, fin correcto, mute intacto: 8/8 comprobaciones.
- 1315 tarjetas, 720p/1080p/4K: 3/3 pruebas, ninguna visible errónea en primera muestra; ajuste completo 824/1183/1255 ms para 1080p/720p/4K respectivamente.
- Convergencia de más de 1300 carátulas, cambios de sección y tamaño, liberación de referencias: 9/9, sin errores.
- Ráfaga aislada de 800 mutaciones: pico del callback por repetición, 0.0.23: 53.6/26.1/29.4/15.9 ms; 0.0.24 final: 10.1/9.1/26.7/8.6 ms. 4/4 transiciones correctas en ambas, sin excepciones.
- Foco espacial, equivalencia con referencia 0.0.22: Chromium 79 72/72; Chromium moderno 72/72.
- Navegación y controles en todas las secciones: 27/27; mando 40/40 a 4× de throttling, 40/40 moderno, arbitraje nativo tardío 8/8. Sin excepciones JS en esos ensayos.
- Las pruebas funcionales adicionales de la primera candidata (servicio Node 8, ciclo de vida, puente, reinicio, CSS, preferencias, compatibilidad, rueda, modal, reproducción y diagnóstico) se conservaron como evidencia complementaria; no se confunden con pruebas ejecutadas sobre el binario final. El único cambio posterior es limitar la reserva de escritura al intervalo de entrada reciente. No se altera el servicio ni el CSS.

## Reproducción del binario definitivo
Ensayo aislado MSE VP8 a 1920×1080, CPU simulada 2×, 300.635 s de tiempo de pared y 300.278 s de vídeo efectivo. 7506 fotogramas contabilizados, 50 descartados (0.67 %); 75 inserciones y 58 eliminaciones de SourceBuffer por el generador de prueba, sin errores ni interrupción del reloj. 300 rotaciones de tarjetas de fondo. La fuente original, el mute, la velocidad 1× y las dimensiones permanecieron intactas. Geometría restaurada al salir de pantalla completa simulada. El resultado no implica que el decodificador físico de LG, el HLS real, la VPN, la red o los servidores del proveedor estén validados. Se requiere comprobación en LG físico durante reproducción prolongada. El ensayo no mide swap, temperatura, RAM total ni velocidad de red.

## Decisión
El binario final pasó las 13 familias de pruebas finales ejecutadas secuencialmente; confirma mejora de percentiles de latencia frente a esa corrida de 0.0.23 y ausencia de pérdida de acciones, no eliminación de todos los picos. Se publica como actualización de la edición independiente .refine, sin tocar la 0.0.22. No se recomienda añadir funciones o cambios de reproductor sin medición física y una referencia comparable.
