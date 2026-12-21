# Revisión de integración de Epic Live LAB 0.1.15

El motor empaquetado es Chromium 151.0.7922.108 para ARM, del port WebOS-Chromium 1.1.38. La extensión es Epic Live Tools 3.9.19. Los cambios se aplican al navegador y lanzador LAB. [Fuentes](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/commit/2bf81a6681f79faa9a0beaa7383a9d5742180ce5) · [Pruebas y construcción](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/actions/runs/50924222503)

## Fallos reproducidos y corregidos

| En 0.1.14 | Corrección y regresión en 0.1.15 |
|---|---|
| El arranque admitía una extensión con iconos ausentes o dañados si coincidían el marcador y el código. | La comprobación compara los PNG con los del paquete. Se probaron un icono dañado, un icono ausente y daños durante la preparación de la copia. La reparación conserva la copia anterior si la nueva falla. |
| Una lista HLS accesible con bytes UTF-8 inválidos podía aparecer como un fallo CORS. | El diagnóstico separa los errores de codificación de los fallos de lectura. Se probaron bytes inválidos durante la lectura, una secuencia incompleta al terminar y un carácter válido dividido entre dos fragmentos. El reintento rechaza la lista antes de recargar el vídeo. |

## Verificación

Las regresiones incluyen las políticas de recuperación HLS, reproducción y memoria, los ajustes, el bloqueador, el lanzador, el inicio voluntario y el retorno a la pestaña nativa. Se simularon actualizaciones desde LAB 0.1.11, 0.1.12, 0.1.13 y 0.1.14 con datos representativos. El análisis local coteja su verificador con el preparado para el IPK. El flujo independiente repite las pruebas de la versión azul 1.5.6 sobre el candidato y valida las mediciones comparativas con datos simulados.

## Pendiente

Fuera del televisor, queda aislar la causa del fallo de la película larga con una lista local autorizada o un diagnóstico anonimizado de la respuesta real. La herramienta local determina si la estructura, la codificación o los límites de la lista explican un rechazo. La reproducción real requiere evidencia adicional. [Diagnóstico HLS](HLS_SIN_TV.md)

Para una migración a producción quedan las pruebas en LG y la preparación de la versión estable. El port ARM hereda el arranque con aislamiento limitado. El análisis estático del IPK y el Chromium de escritorio cubren arquitecturas y entornos distintos. La evaluación del port, la actualización de la edición estable y su recuperación forman parte de la aceptación previa a la publicación. [Protocolo de validación](PROTOCOLO_TVLG.md)

Las fuentes y la evidencia de las copias 0.1.3 y 0.1.13, además de los dos paquetes previos de LAB 0.1.14, figuran en el informe anterior. [Paquetes y respaldos previos](CI_0.1.14.md)
