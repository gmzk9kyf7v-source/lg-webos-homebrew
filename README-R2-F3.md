# Epic+LG 0.0.32 R2-F3 — experimental
Edición independiente de R2 para validar la fase 3 en LG. No sustituye a ninguna otra edición. No es una promoción a versión estable.

- Identificador: com.local.epicplus.tv.lite.compatservice.longplay.r2f3
- IPK: 162738 bytes. SHA256: 98a4d6a753d75b69bbc94496f0c5afbdb9385fcb384a48195c115f97161b1519.
- Base R2 normal: 164958 bytes; candidata F3 original: 162708 bytes.
- Solo se han cambiado identidad, rótulos y namespace de almacenamiento respecto a la F3 auditada. Los 37 archivos se verificaron por comparación normalizada. El prefijo del módulo de búfer de R2 es idéntico tras normalizar el namespace, y el proveedor CSS auxiliar es el ya auditado. Las calibraciones comienzan separadas.
- F3 elimina la reconstrucción del diccionario CSS por documento. CSS efectivo idéntico a R2; sin cambio de política de calidad o motor.
- Presupuesto de script principal en 8 configuraciones: 94516/98304 unidades UTF-16 (3788 libres); R2 normal: 98224/98304.
- Banco previo: inyección mediana 38,77 → 30,14 ms; heap retenido inicial 1667516 → 1639884 bytes. No son mediciones de RAM total. P95 inicial 300 → 355,5 ms (no supera el umbral); fase de medida posterior no reproduce consistentemente esa regresión. Prueba real en LG pendiente. No confundir simulación temporal con reproducción física.
- Fuentes: app y servicio exactos del paquete publicado (JavaScript ya empaquetado); no recompilar con minificación adicional para comparar sus bytes.
