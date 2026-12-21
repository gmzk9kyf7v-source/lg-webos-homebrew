# Cierre de integración de Epic Live LAB 0.1.14 fuera de LG

22 de diciembre de 2026 · [Fuentes del candidato](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/commit/44b9d6c9587bbf2c57abf066c44b696a8e217506) · [Construcción y pruebas](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/actions/runs/50921505374) · [Auditoría técnica](../lab/AUDITORIA_0.1.14.md)

Los dos trabajos del candidato terminaron correctamente. El último cambio de la rama documenta y valida desde fuera la misma aplicación. El flujo externo coteja la aplicación, la base y el fichero de construcción con el commit fijado antes de ejecutar sus pruebas. Esta entrega no publica una nueva versión en Homebrew.

## Entregables verificados

| Contenido | Artefacto de GitHub Actions | Caducidad UTC |
|---|---|---|
| LAB 0.1.14, navegador y lanzador | [Dos IPK y sus sumas](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/actions/runs/50921505374/artifacts/17490416898) | 20 de enero de 2027 |
| Integración con Chromium de escritorio | [Resultados en JSON](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/actions/runs/50921505374/artifacts/17489571804) | 20 de enero de 2027 |
| Copia 0.1.3 | [Dos IPK reconstruidos](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/actions/runs/50921505374/artifacts/17490327361) · [Fuentes](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/tree/backup/epic-lab-0.1.3) | 21 de marzo de 2027 |
| Copia 0.1.13 | [Dos IPK reconstruidos](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/actions/runs/50921505374/artifacts/17490515676) · [Fuentes](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/tree/backup/epic-lab-0.1.13) | 21 de marzo de 2027 |

Se descargaron los cuatro ZIP y se cotejaron con las sumas del servicio. Tras extraerlos, se verificaron los seis IPK. Los cuatro IPK de recuperación son idénticos byte a byte a los de sus ejecuciones originales. Las ramas de fuentes y las sumas quedan en Git. La reconstrucción requiere los insumos externos fijados por el flujo de construcción. Los artefactos requieren acceso a Actions y tienen caducidad. Ninguna de estas copias contiene datos del perfil del televisor ni acredita una bajada de versión.

| Archivo | SHA-256 |
|---|---|
| com.local.khronlive.lab_0.1.14_arm.ipk | 32170f3acc99292b9d3e63fa5f04e98cd2484ca60d894f27dd0340f4eb0e2356 |
| com.local.epicplus.tv.lab_0.1.14_all.ipk | c8d68bf5bb8c04653d548b199037b81bb4c953495e0ca51e2dc0e0660b4ea0c8 |
| ZIP de los dos paquetes LAB 0.1.14 | baf73bff092e73f8099e5db200d8f4005ce22dae734da58f56d390ac0674b886 |

## Qué se comprobó

| Área | Resultado y alcance |
|---|---|
| Motor | WebOS-Chromium 1.1.38, Chromium 151.0.7922.108. Se conservan el navegador y las bibliotecas nativas. Verificación estática de 30 archivos, 15 ELF de ARM de 32 bits con EABI5 y 20 dependencias externas declaradas. Ejecutables con modo 0755, identificadores LAB y versiones de control correctos. |
| Integración | 12 comprobaciones en Chromium 145 de escritorio, Linux x86-64. Las pruebas incluyen preferencias, pérdida de capacidad simulada, accesos persistentes, exportación de opciones, recálculo de Auto, nueva pestaña, vídeo VP8 y HLS H.264/AAC en MSE con servidores locales. Los clips cortos acreditan avance de reproducción. |
| Pestaña nueva | Se reprodujo una sustitución persistente al desactivar el experimento. La solución usa el evento de creación únicamente en el modo elegido y vuelve a comprobar el destino. Un segundo ensayo esperaba una URL virtual. Ahora se compara el documento nativo con el mismo perfil antes y después del experimento. En ambos casos fue chrome://new-tab-page/. Se probaron destinos explícitos y ausencia de permisos opcionales concedidos al arrancar. Las respuestas a las solicitudes de permiso se simularon. |
| HLS | 14 listas con rangos defectuosos o ambiguos aceptadas antes en tres modos quedaron rechazadas. Las listas válidas de tres, cuatro y cinco horas dieron 10 800, 14 400 y 18 000 segundos. Se probaron límites, lectura parcial, MIME, respuestas HTTP, cancelación, controles de origen y medios activos en otros contextos. |
| Actualización | Simulaciones sobre 0.1.11, 0.1.12 y 0.1.13 con intercambio real de la extensión en almacenamiento temporal. Se conservaron datos representativos, el bloqueador y los ajustes. Se comprobaron fallos de escritura, recuperación y un segundo arranque. |
| Azul | El [cambio entre 1.5.5 y 1.5.6](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/compare/9d5995082a9b9dea5ac465654d780d72b9749fe6...8a980d3ac37d2bfca10bc3fa8e7f1123e26ff48f) se acota en la capa de aplicación al manifiesto, el punto de entrada del worker y el límite HLS. Se ejecutaron las pruebas manuales originales de 1.5.6 sobre LAB. LAB mantiene 128 KiB en recuperación automática y hasta 256 KiB en manual, con 512 KiB en total. |
| Medición | El comparador admite estable frente a LAB y clásico frente a adaptativo dentro de LAB. Rechaza muestras duplicadas, ensayos sin cobertura del navegador, contadores mal formados, solapamiento detectado y comparaciones incompletas. Se usaron datos simulados. |

## Pendiente fuera de las comprobaciones físicas

1. **Película larga.** Se necesita una copia local autorizada de la lista o un diagnóstico anonimizado del fallo. El [analizador sin TV](HLS_SIN_TV.md) utiliza el mismo verificador del IPK. El resultado permite distinguir un rechazo de estructura o tamaño de los casos que requieren investigar la respuesta HTTP real. Quedan sin determinar la causa y la solución del título concreto.
2. **Alcance de los perfiles.** El selector exporta media.opts y permite pedir un recálculo de Auto. Para aplicar cambios sin transferir el archivo haría falta una interfaz nativa que admita esos ajustes y confirme su aplicación. Se ha conservado el contrato del port. El filtro de memoria 0080 queda desactivado porque omitiría controles de antigüedad e histéresis. La alarma de Epic sigue activa. Estas diferencias son deliberadas.
3. **Preparación de una versión estable.** Resolver el tratamiento del arranque heredado con --no-sandbox y el aislamiento de sitios limitado. No se ha certificado el modelo de seguridad del port. Para promover el candidato aún faltarían el empaquetado con los identificadores estables, la validación del catálogo, el plan de recuperación y la autorización de publicación tras la aceptación. No se debe cambiar el ID del IPK LAB manualmente.

Las pruebas de arranque, actualización, mando, NDL, GPU, reproducción continua, sonido, HDR y consumo sobre el televisor se documentan aparte en el [protocolo de validación](PROTOCOLO_TVLG.md). No se comunica una mejora porcentual de rendimiento ni una prueba de cinco horas de reproducción real.
