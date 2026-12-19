# KhronLive 0.9.0 — eficiencia interna

Actualización conservadora de la 0.8.0. Misma base nativa ARM WebOS-Chromium 1.1.26 (Chromium 151.0.7922.108), modelo de referencia LG 55NANO866PA, webOS 6.5.3, ARM32. Conserva com.local.khronlive, el perfil, marcadores, ajustes, clave de TV Tools y extensiones instaladas. Actualizar desde Homebrew Channel sin desinstalar. Chromium original y los dos lanzadores permanecen intactos.

## Mejoras automáticas
- Una lectura conjunta de los registros pequeños del monitor, presión de memoria y reproducción dentro de cada ciclo serial de protección. Sin caché persistente ni lectura de historiales completos por cada alarma. No se agrupan reservas críticas de recuperación y descarte. Una lectura de sesión no confirmada impide descarte en ese ciclo.
- Agrupación del cambio de presión con la muestra de recursos, y de la calidad con los eventos y registro de reproducción. Se reutiliza el registro actual de calidad leído junto a la reproducción. Se mantienen los datos, intervalos y ventana de historial. Si una escritura combinada falla se intenta guardar por separado el registro de presión o el de reproducción una sola vez; la alternativa de RAM y los límites de recuperación de 0.8.0 se mantienen.
- Búsqueda acotada a tres candidatos elegibles para descarte: una pestaña protegida, vídeo silenciado en marcha o respuesta de medios no verificada se omite; se puede considerar la siguiente. Máximo un descarte y una reserva confirmada por ciclo, con comprobación final de actividad y protección de las pestañas. No se cierran pestañas ni se aumenta la frecuencia; no se descarta una pestaña si su respuesta de vídeo es desconocida, por lo que a veces se puede liberar menos RAM.
- Se evita consultar el presupuesto de descarte si no hay candidatos. Sin temporizadores adicionales, sin reducción de las muestras y sin cambios de umbrales.
- Se mantienen recuperación automática prudente, monitor de 24 h, salud del worker, detección de calidad, comparación local, informe compatible y los perfiles. Se preservan preferencias explícitas del usuario.

## Resultados reproducibles de la lógica en dos simulaciones de 72 h
Mismas entradas para 0.8.0 y 0.9.0 (RAM inicial de referencia 608 MiB de 1838 MiB, swap 487 MiB ocupados de 600 MiB; CPU/GPU no medidas). Alarma de protección cada 30 s, informe de reproducción cada 60 s. No es reproducción real.
| Escenario | Lecturas 0.8 → 0.9 | Escrituras 0.8 → 0.9 |
| --- | --- | --- |
| El mismo directo estable simulado (sin contadores de calidad) | 31.109 → 13.827 (−55,6 %) | 6.484 → 6.483 |
| Directo simulado con lotes de calidad válidos | 36.293 → 14.691 (−59,5 %) | 10.804 → 6.483 (−40,0 %) |

En ambos se conservaron los mismos resúmenes de recursos, calidad, cobertura, 721 muestras retenidas, 8641 comprobaciones del recurso de memoria y ninguna descarga de la pestaña activa. Son llamadas a storage.session en RAM simuladas, no porcentajes de ahorro real de CPU, RAM o disco. El volumen JSON escrito es prácticamente idéntico: se agrupan operaciones, no se pierden muestras. La comparación de recursos físicos necesita Resource Monitor y la LG real.

## Estabilidad y actualización
Motor nativo, script de arranque, GPU, decodificación, caché, flags, perfiles, protecciones HLS, paquete español, pantalla inmersiva, puntero y almacenamiento del perfil idénticos a la 0.8.0. Sin bloqueadores preinstalados ni tema forzado; no se restablecen preferencias. El port original mantiene sus limitaciones de seguridad, incluido Chromium sin sandbox; no usar con datos sensibles.

Regresiones anteriores, cinco escenarios de 72 h con valores de RAM/swap, dos escenarios de eficiencia adicionales, pruebas de presupuesto y fallo de almacenamiento, selección acotada de pestañas, respuesta desconocida de medios, preservación de la sesión, comparaciones de hashes binarios y perfil de actualización simulado. No se ha ejecutado el emulador oficial ni se ha probado reproducción física desde este entorno; verificar arranque, mando, reproducción y estabilidad prolongada en LG.

Base y licencias: WebOS-Chromium v1.1.26 https://github.com/sarahahzub/WebOS-Chromium/tree/v1.1.26 y recursos de localización de Debian Snapshot Chromium 151.0.7922.108-2, con hash exacto de la 0.8.0. Avisos y licencias dentro de la IPK. El flujo de GitHub verifica hashes de los insumos y recompone el paquete.
