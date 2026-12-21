# Diagnóstico de una lista HLS fuera del televisor

El objetivo es averiguar si el verificador de recuperación de Epic Live LAB 0.1.15 aceptaría la estructura de una lista de vídeo bajo demanda. Solo se necesita una copia local autorizada. Mantén en privado las URL, el nombre del contenido y las credenciales. No hace falta enviar la lista.

## Ejecución

Desde la raíz de esta rama de Git, con Python 3 y Node.js 22 o posterior en Linux o macOS, usa una copia de la lista de medios. Elige un nombre local sencillo con extensión .m3u8. El primer archivo es siempre la lista principal. Si se trata de una lista maestra, añade los nombres de las variantes relativas, hasta ocho ficheros distintos en total.

~~~sh
node Chromium-LG/migration/validation/hls-offline.js video.m3u8
node Chromium-LG/migration/validation/hls-offline.js master.m3u8 video.m3u8 audio.m3u8
~~~

El comprobador solo abre los archivos suministrados expresamente. No sigue enlaces simbólicos al archivo ni carga rutas indicadas por las listas. Las variantes deben tener nombres relativos simples, sin directorios, consulta o fragmento. Los archivos de medios se pueden analizar individualmente aunque no se pueda reproducir la relación entre variantes. Una ruta absoluta de la lista maestra puede quedar fuera del origen ficticio utilizado por esta prueba. Si cambias los nombres, las URI o los comentarios modificarás el tamaño y posiblemente la interpretación de los rangos. Para medir el tamaño conserva los bytes originales en tu equipo.

## Qué indica el resultado

El informe JSON solo incluye indicadores, motivos acotados, tamaños, duraciones y recuentos. Se genera el verificador con la misma función que la aplicación y se comprueba su SHA-256 antes de ejecutarlo. La prueba de integración coteja el JavaScript con el directorio de empaquetado. El transporte se simula como una respuesta correcta de tipo HLS y se mantienen las comprobaciones del contenido.

| Campo o motivo | Interpretación |
|---|---|
| diagnostic.accepted | La lista supera la comprobación manual de estructura y tamaño. El código de salida es 0 al superarla y 2 ante un rechazo o un error. |
| automaticListCheck | Resultado con las restricciones de la comprobación automática de listas. También se requieren las demás condiciones de vídeo y contexto para reintentar en la aplicación. |
| manual-long | Se superan 128 KiB en alguna lista. No se autoriza una recarga automática por esa vía. |
| encoding | La lista contiene una secuencia UTF-8 no válida o incompleta. |
| invalid-range | La longitud, el desplazamiento o la continuidad del rango no se han podido verificar. |
| limit | Se ha alcanzado un límite del verificador, por ejemplo 256 KiB por lista en manual, 512 KiB en total u ocho listas. |
| missing_offline_variant | Falta una variante local o la referencia no coincide con los nombres suministrados. |
| not-vod / protected / not-playlist | La recuperación no ha podido confirmar vídeo finalizado sin protección y con estructura admitida. Este rechazo no determina la compatibilidad del reproductor nativo. |
| maxDurationSeconds / maxSegmentCount | Máximos declarados por lista. No se suman las variantes. |
| httpVerified / playbackVerified | Siempre falsos. No se contacta con el servidor ni se solicitan segmentos o claves. |

Para el problema de la película larga, un resultado negativo permite aislar una posible condición de la recuperación. Si la lista supera la prueba, aún pueden influir las respuestas HTTP reales, las redirecciones, el tipo de contenido, la política de origen, los rangos de los segmentos o el decodificador. El siguiente dato útil sería un diagnóstico autorizado y anonimizado con el estado HTTP, el tipo de contenido, los rangos y el error del navegador. Evita adjuntar cabeceras completas, cookies, tokens o direcciones firmadas.
