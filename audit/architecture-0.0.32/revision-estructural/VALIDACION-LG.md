# Protocolo físico posterior a laboratorio (sin publicación)
No instalar las IPK de laboratorio: mantienen la identidad de 032. Sólo después de pasar el filtro A/B y revisar los resultados, generar una candidata de identidad única o un método de retorno explícito. Mantener la 032 oficial intacta y comprobar que la calibración se conserva. No solicitar ni compartir credenciales; usar la sesión normal autorizada del usuario.

## 1. Navegación real
Misma TV, firmware, red y perfil visual. 10 min reposo; luego 15 min pasando sucesivamente por Inicio, Directo, Canales, Películas, Buscar y Perfil, con número fijo de flechas/OK, rueda, cambios de sección, ida/vuelta de vídeo y apertura/cierre de aviso normal. Registrar CPU total y app (medias/picos), RSS/swap/GPU, errores de foco, tiempo percibido de respuesta. Mantener despierto el Mac que recoge Resource Monitor, no desactivar protecciones del televisor. Comparar orden A/B y B/A; limitar cambios a una sola hipótesis.

## 2. Directo y películas
Directo autorizado: 6 horas reales mismo canal, calidad y audio. Película larga hasta terminar. Si quedan dudas, 12 y 24 horas reales de directo. Cada 15–30 min: estado reproducción, inicio/fin de rangos, reserva posterior/futura, evicción por fuente, contador fotogramas si disponible, RAM/swap, CPU, y cambios de fuente. Abrir diagnóstico para captura, cerrar durante el resto de la visualización. Confirmar motor real asociado, HLS.js activo frente a HLS nativo probable; no confundir avance de rango con memoria liberada. No cambiar calidad, no calibrar agresivamente ni intervenir en HLS nativo durante esta comparación.

## 3. En caso de congelación
Registrar hora relativa, si imagen/audio siguen o desaparecen, readyState, reloj, rango posterior/futuro, último evento, cambios de fuente/red sin URL ni tokens, memoria RSS/swap/GPU del dispositivo y captura del monitor. Si aparece negro tras t≈2 h, no inferir automáticamente saturación; la muestra diagnóstica no mide el decodificador. Anotar si reinicia la aplicación, cambia sólo elemento de vídeo, o se necesita interacción. Volver de manera normal si no recupera. No recargar ni borrar caché durante la prueba comparativa sólo para forzar una mejora.

## 4. Condición de aceptación
Sin pérdida funcional, calidad/fluidéz visible, regresión consistente CPU/RAM/p95/p99, pérdida de calibración ni reinicios inexplicados. Una prueba virtual de 6/12/24 h no equivale a una emisión real. Si no se conoce causa de un síntoma, se mantiene incidencia abierta y no se cambia código para esconderlo.
