# Validación física previa a publicar
**Este protocolo no supone que el candidato sea estable.** La 0.0.4 provocó, según el usuario, reaperturas y en una ocasión reinicio completo de la TV. No repetir deliberadamente un reinicio ni publicar una autoactualización hasta evaluar el riesgo. Usar Developer Mode normal, herramientas oficiales y sin root, firmware o modificación de servicios del sistema.

## Baseline sin instalar la nueva IPK
1. Anotar modelo exacto de LG, versión de webOS, frecuencia aproximada del reinicio observado y si estaba activa la reproducción. No compartir direcciones IP públicas, claves de Developer Mode, cookies ni credenciales.
2. En Mac, registrar el televisor con webOS CLI según la guía oficial. Con el televisor conectado en la misma red, `ares-device --device-list` muestra los nombres configurados.
3. En reposo, medir durante algunos minutos. Después, medir el funcionamiento conocido de Epic Live LAB bajo condiciones comparables con material propio o autorizado.
4. Si el dispositivo admite Resource Monitor, en Terminal usar el nombre configurado en lugar de `myTV`:
```bash
ares-device -d myTV -r -t 10 -s epic-baseline-system.csv
```
Detener con Control+C. Para listar CPU y memoria de las aplicaciones/servicios:
```bash
ares-device -d myTV -r -l
```
La compatibilidad de Resource Monitor se garantiza en webOS 6.0 o posterior según la tabla del SDK; dispositivos anteriores pueden no soportarlo.

## Candidato en una sesión supervisada (sólo si se acuerda tras analizar baseline)
- Mantener la versión funcional anterior disponible y no publicar una actualización automática. No volver a entrar si se reinicia la aplicación o televisión; si aparece una advertencia de memoria, se interrumpe el ensayo.
- Comprobar mando, rueda, OK, cambio de foco, pulsar azul para diagnóstico y observar contadores de teclas pulsadas/liberadas, rueda nativa/respaldo, errores, lotes de adaptación. La tecla Volver cierra diagnóstico. Verificar no activación duplicada, navegación normal, permanencia de la sesión cuando el sitio autoriza la misma.
- Registrar sistema y proceso según capacidad, tiempos con resolución y fotogramas de vídeo. La lista de procesos puede revelar identificadores de otras apps; compartir sólo el CSV del sistema y las filas de nuestra aplicación/servicio que sean relevantes.
```bash
ares-device -d myTV -r -id com.local.epicplus.tv.lite.compatservice -t 10 -s epic-lite-app.csv
```
Monitorizar el servicio por separado si la versión de webOS admite el identificador `com.local.epicplus.tv.lite.compatservice.bridge`. El montón JS en el diagnóstico no representa RAM del dispositivo ni memoria de vídeo. No extrapolar un número de Windows/Linux a la LG.
- Si todo es normal, comprobar progresión de vídeo, varias acciones de navegación, pausa/reanudación y sucesivas sesiones sin que reaparezca el fallo. La duración física debe superar ampliamente la ventana de cinco minutos observada. Interrumpir ante cualquier anomalía y recopilar únicamente datos de diagnóstico.

Fuentes oficiales: [CLI - Monitor resource usage](https://webostv.developer.lge.com/develop/tools/cli-dev-guide#monitor-the-resource-usage), [Resource Monitor Developer Guide](https://webostv.developer.lge.com/develop/tools/resource-monitor-dev-guide), [SDK y versiones](https://webostv.developer.lge.com/develop/tools/sdk-introduction), [soporte LG sobre memoria y reinicios](https://www.lg.com/us/support/help-library/lg-tv-troubleshooting-low-memory-notifications-and-apps-not-working--20153165912773).
