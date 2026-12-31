# Registro de decisiones actualizado — 31/12/2026

|ID|Estado actual|Decisión|
|---|---|---|
|C01|Recorrido redundante confirmado; candidato no supera matriz|No integrar C01R. Preservar el parche y los contadores 19356→0 coincidencias documentales adicionales; investigar coste total en marco de trabajo acotado.|
|C02|Poda de foco ensayada en sesión anterior sin mejora consistente (datos locales anteriores no conservados en la sesión nueva)|No reintroducir; función de navegación 032 exacta.|
|C03|Dos observadores reciben lotes comunes; responsabilidades diferentes|No fusionar por conteo; conservar avisos y acceso, trabajo de geometría por separado.|
|C04|Trabajo geométrico durante espera de OK identificado por pila. Aplazamiento solo mejora caso dirigido; prueba global lo bloquea.|Rechazar C04. Próxima evidencia: pilas de flechas/cambios de sección, edad de cola, número de comprobaciones por lote y coste de llamadas DOM; evitar desplazar carga con otro temporizador.|
|C05|Corrección 032 de regresión 031 preservada en base|No perderla al alterar adaptación. Prueba de limpieza masiva y restauración en catálogo asentado.|
|C06|Causa de congelaciones largas no demostrada (RAM/decodificador, red, sesión, cambio de fuente)|No modificar Buffer Control ni HLS nativo. Validación física y registro de eventos separado.|
|C07|Proceso de evidencia y rechazo aplicado|Conservar base, parches por causa, ABBA idéntico, trazas, resultados negativos y puerta de promoción. Se archivan informes y evidencia; sin merge masivo, cambio de catálogo ni nueva versión.|

**Política bloqueante:** no publicar por pasar pruebas unitarias, mejorar una métrica o reducir un contador. Identidad de carga, funcionalidad, geometría, cola, p95/p99, JS, RAM y CPU real, reproducción autorizada prolongada y calidad deben pasar. Las medianas de dos ensayos son filtro de detección, no significancia estadística. Los tests virtuales no son horas reales de emisión. No intentar otra optimización en C01/C04 sin nueva atribución de cómo se genera el exceso de trabajo.

La 0.0.32 sigue intacta en producción. Las dos candidatas locales tienen la misma identidad y no deben instalarse sobre la versión oficial. El historial y fuente reproducible quedan en `audit/architecture-0.0.32/revision-estructural/`.
