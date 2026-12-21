# Auditoría LAB 0.1.7

## Hallazgos y correcciones

1. Si llega `auto` durante una consulta de foco o de `keepscreen.json` de una solicitud `off`, la implementación anterior podía enviar una orden nativa `true` ya obsoleta. La nueva comprueba el modo pendiente justo antes del envío; no cancela ni solapa una escritura ya iniciada. Prueba negativa reproducida en 0.1.6 (`[true,false]` en vez de `[]`).
2. El intervalo de reintento de cinco minutos después de un error nativo podía prolongarse por una corrección hacia atrás del reloj. Se invalida la marca temporal futura. La prueba simula una restauración fallida y un reloj corregido, y exige una nueva restauración exitosa.

3. La tolerancia de 20 segundos al perder foco podía prolongarse por una hora incorrecta. Si el reloj retrocede durante la tolerancia, restaurar sin demora; cancelar el temporizador al recuperar foco o al volver a automático.
4. La prueba histórica de ráfagas exigía iniciar dos escrituras incluso si la primera era obsoleta. En el árbol generado se conserva la comparación con 1.5.3, pero para LAB se exigen dos lecturas y cero escrituras en el caso supersedido. La aserción de versión del lanzador se genera a partir de VERSION para impedir divergencias al preparar la próxima versión.

## Evidencia y límites

La suite local completa `run-tests.sh` terminó con código 0, incluyendo comparación 1.5.3, actualización 1.5.4→1.5.5, HLS sintético con FFmpeg, regresión del worker, verificaciones de identidad/perfil y construcción del companion 0.1.7. `test-measure-validation.py` terminó OK. [Registro local](LOCAL-TESTS-0.1.7.txt). En la ráfaga simulada de 1000 solicitudes: 1.5.3 realiza 1001 consultas y 1000 escrituras; LAB realiza 2 consultas y 0 escrituras. No son mediciones de consumo de TV. La integración completa y los IPK deben validar el commit 0.1.7 en GitHub Actions. No se afirma que la consulta, el servicio nativo o la protección del panel funcionen en cada versión de webOS. Un mensaje nativo ya iniciado sigue serializado, por lo que un host que nunca responde puede retrasar la restauración; no iniciar escrituras concurrentes sin conocer la semántica real del servicio.

## Aceptación presencial

Seguir el [protocolo de 0.1.6](AUDITORIA_0.1.6.md) con los dos IPK de 0.1.7 del mismo run. Con el modo automático, comprobar que el salvapantallas del televisor opera normalmente. Alternar off/auto rápidamente, y salir a otra app mientras se consultan foco y estado; confirmar restauración y no dejar imagen fija. Reiniciar LAB y comprobar ajustes, reproducción HLS/VOD, audio, control remoto, perfil aislado y mediciones comparadas con estable. No promover a Homebrew sin resultados físicos y sin validar el procedimiento de actualización y recuperación del perfil.
