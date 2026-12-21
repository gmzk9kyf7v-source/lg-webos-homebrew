# Epic Live — migración experimental

Esta rama no es un catálogo de instalación. Su repo.json histórico apunta a main; no añadirlo a Homebrew Channel para instalar LAB.

## Estado: LAB 0.1.6

Motor WebOS-Chromium 1.1.38, IDs com.local.khronlive.lab y com.local.epicplus.tv.lab, perfiles aislados. Producción permanece en main (Epic Live 1.5.5 y Epic+ TV 0.6.4).

- [Documentación LAB](Chromium-LG/migration/lab/README.md)
- [Auditoría 0.1.6](Chromium-LG/migration/lab/AUDITORIA_0.1.6.md)
- [Estudio de integración](Chromium-LG/migration/ESTUDIO_INTEGRACION_1.1.38.md)
- [CI 50818960721](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/actions/runs/50818960721): ambos trabajos completados con éxito; no equivalen a ejecución ARM en TV.

## Puertas pendientes

1. Verificar SHA256SUMS de los artefactos temporales e instalar solo LAB, sin desinstalar producción. Confirmar aislamiento y destino del lanzador.
2. Comparar estable y LAB sin experimentos, con fuentes autorizadas, misma calidad y red. Validar mando, foco, suspensión, HLS/VOD, audio y sesiones prolongadas.
3. Medir RAM/CPU externamente y GPU solo con telemetría fiable. Evaluar cada experimento por separado, incluyendo NDL, HDR/SDR y Dolby.
4. Validar seguridad, compatibilidad del perfil y restauración real antes de preparar candidato con IDs de producción. No asumir que un downgrade del perfil es seguro.
5. Integrar selectivamente; no fusionar toda la rama ni publicar catálogo hasta superar las puertas.

Para instalaciones estables consultar [main](https://github.com/gmzk9kyf7v-source/lg-webos-homebrew/tree/main).
