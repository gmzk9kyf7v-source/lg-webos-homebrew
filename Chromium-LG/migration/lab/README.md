# Epic Live LAB 0.1.0 — primera integración de Chromium 1.1.38

**Experimental, no distribuido por Homebrew Channel.** Solo rama
`epic-live-chromium-migration`; el árbol heredado de 1.5.5 se mantiene
intacto. El workflow solo tiene permiso de lectura y sube artefactos, no
modifica releases, manifiestos, catálogo ni ramas estables.

- Motor ARM de WebOS-Chromium 1.1.38 exacto (SHA-256 fijado, commit
  c383f9721b2aebfa71d5aafa1aa424e7a1cd8eba). Empaquetador valida cada
  archivo nativo conservado y cada archivo de nuestra extensión.
- IPK navegador `com.local.khronlive.lab`; companion
  `com.local.epicplus.tv.lab`. Ambos 0.1.0. No cruzan perfiles,
  temporales, caché, extensiones ni datos persistentes de Epic Live.
  El bloque de traspaso entre IDs de upstream se ha retirado.
- Conserva sin modificaciones todos los scripts de TV Tools 3.9.5
  incluidos los de HLS, VOD, DNR, UA por sitio, puntero, ahorro,
  protecciones de pestañas y diagnóstico. No elimina ni desactiva
  globalmente CORS, aislamiento o validaciones para reproducir.
- La extensión bloqueadora, si se necesita en el portal, debe volver a
  instalarse/configurarse en el perfil LAB; no se copia automáticamente.
  No probar los dos navegadores simultáneamente al medir memoria.

## Controles de prueba (no son ajustes de la versión estable)

En Developer Mode, antes de iniciar LAB, escribir las opciones deseadas
como líneas exactas de `/tmp/com.local.khronlive.lab/media.opts` y
reiniciar LAB. Sin opciones se conserva la política de 1.5.5; el
motor nativo distinto requiere validar reproducción de nuevo.
La carpeta temporal puede perderse tras reinicio. No tocar las rutas
de producción. Conserva las opciones de diagnóstico preexistentes.

| Opción | Por defecto | Experimento |
|---|---|---|
| memprofile=legacy/auto/full/medium/saver | legacy (Lite antiguo) | Auto empieza por RAM total válida (1700/1000 MiB); baja un nivel tras dos arranques con RAM insuficiente, sin contar reintento de cnrun. Saver activa Lite solo si no existe una selección explícita. Los perfiles no alteran límites de vídeo ni buffers. |
| memreset=32 caracteres hexadecimales | sin reset | Cambiar ID reinicia decisión Auto, consumo atómico. |
| storage=separate/in-process | separate | Almacenamiento en proceso del navegador; medir bloqueo del hilo IO y persistencia. |
| navtrim=off/on | off | Recuperación nativa diferida de heap al navegar; comprobar páginas con iframes y vídeo. |
| cachetrim=legacy/saver | legacy | Purga a 250 MiB; verificar ausencia de pausas. |
| hdr=off/on | no anuncio HDR | Solo HDR si NDL nuevo y la consulta de capacidades devuelve soporte real; si respuesta tardía/ausente, SDR. |
| dolby=off/on | no nuevos códecs Dolby anunciados | Respeta capacidades AAC/Opus existentes; opt-in AC3/EAC3 si cnrun los anuncia. No demuestra decodificación real. |
| newtab=classic/lite | classic | Opción lite desactiva componentes pesados de NTP nativo; no sustituye la página ni amplía permisos. |

No habilitamos el filtro de alarma 0080: el JSON rico de Epic puede
superar 128 bytes, una muestra obsoleta puede bloquear el despertar, y
la histéresis 100/120 de Epic necesita ejecutar recuperación aunque la
RAM haya vuelto a valores normales. Se conserva la alarma clásica de
30 s y sus comprobaciones conservadoras. El nuevo programador de
upstream, NTP completo con sitios frecuentes/favicon y una interfaz
para los perfiles requieren una fase separada; no deben importar el
descarte directo ni ampliar permisos de forma silenciosa.

## Criterios de validación

El CI ejecuta las 18 suites JS de regresión, pruebas de shell,
fallos de intercambio de extensión; HLS sintético (verificado localmente, repetido en CI cuando FFmpeg está disponible) con segmentos
y respuesta HTTP Range, control de Dolby/HDR, muestras RAM
inválidas, reset y reintento, launcher aislado; empaqueta solo si
pasan. Validar in situ webOS y NDL antes de activar cualquier novedad:
control 1.5.5 vs LAB con mismos streams legales, mismas condiciones y
mando; directamente HLS en vivo, VOD HLS/DASH/MP4, seeking, pausa,
reanudación, cambios de calidad, AAC/AC3/EAC3, SDR/HDR/SDR, retorno
de suspensión, 2 h continuas de directo/VOD, cierre/arranque en frío,
3 pestañas y reproducción en segundo plano. Medir RAM disponible y
RSS, CPU, GPU/fallback, fotogramas perdidos, buffering y errores,
tiempo de carga y navegación, con recolección externa. Activar cada
opción por separado, no simultáneamente. No considerar aceptada
ninguna mejora si perjudica reproducción; volver a baseline LAB
quitando sus líneas y reiniciando; para volver a producción abrir
Epic Live 1.5.5 / Launcher 0.6.4 sin desinstalar nada.
