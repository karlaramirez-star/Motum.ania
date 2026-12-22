# MOTUM V9 — Tractocamión blanco continuo y video institucional

Rama: `feat/motum-home-video-tracto-continuo-v9` · Base: `main` (`baefedd`, PR #10 fusionado).
Esta versión cambia dos cosas del Inicio: el vehículo del recorrido 3D y el fondo del capítulo 01. El resto de la V8 se conserva.

## 1. Tractocamión blanco en los puntos 2 a 7

| Capítulo | V8 | V9 |
|---|---|---|
| 01 · Movimiento | Composición de la portada | Composición de la portada |
| 02 · Conectividad | Blanco | Blanco |
| 03 · Seguridad patrimonial | Azul | **Blanco** |
| 04 · Paro de motor | Azul | **Blanco** |
| 05 · Seguridad vial | Azul | **Blanco** |
| 06 · Eficiencia | Azul | **Blanco** |
| 07 · Ecosistema | Azul | **Blanco** |

**Persistencia** (`src/js/home/escenario-3d.js`):

- La máscara de presencia de V8 tenía una segunda rampa que bajaba el modelo después del capítulo 2. Se sustituyó por `mascaraReal(t)`, que solo tiene la rampa de entrada durante el paso del capítulo 1 al 2 (t de 0.45 a 0.85).
- Desde ahí la presencia queda en 100 % hasta el capítulo 7. Al regresar, el blanco se mantiene hasta el punto 2 y solo el punto 1 recupera la composición de la portada, con la transición inversa.
- Con el blanco completo, la composición procedural queda oculta (`visible = false`). Los dos vehículos nunca se ven juntos fuera de la transición 1 ↔ 2.

**Cámaras:**

- `POSES_REALES` define las poses 2–7 para el tractocamión blanco: defensa en x = 6.62, 22.5 m de largo y 4.39 m de alto, con la cabina más alta y el parabrisas en x ≈ 4.85.
- Se ajustaron la altura de cámara y mira en Paro de motor y Eficiencia, la altura y distancia en Seguridad vial (que encuadra el parabrisas) y la altura de la mira en Seguridad patrimonial.
- Cuando el modelo está listo, las poses 2–7 se mezclan suavemente hacia estas (`poseReal`). Cada capítulo usa su propio objeto de pose, para que la interpolación entre dos capítulos no comparta memoria.

**Anclas** (`scripts/modelo-conectividad/preparar.mjs` → `public/modelos/tracto-conectividad.glb`):

- Se auditaron todos los `data-ancla` de `index.html`: motor, antena, remolque, cabina, puertas, quinta rueda, equipo, tablero, parabrisas, tanque y frente.
- Al modelo le faltaban `parabrisas`, `tablero`, `equipo` y `tanque`, y se crearon sobre su geometría:
  - parabrisas: rayo sobre el cristal frontal real;
  - tablero y equipo: detrás de ese cristal;
  - tanque: rayo sobre el costado visible, entre el eje delantero y el primer eje de tracción.
- Se corrigió un error del script V8: medía asientos y cabina sobre geometría ya transformada, porque el arreglo de posiciones se compartía. Antena, cabina y remolque se recolocaron sobre su ubicación real (antena en el techo de la cabina, cabina en la ventana del operador y remolque al centro de la caja).

**Efectos:**

- El haz de comando del paro de motor toma la antena del vehículo visible.
- La geocerca, el pulso ámbar, los carriles ADAS y la luz principal se centran con las medidas del vehículo visible (`infoActiva()`).

**Animaciones:**

- Las ruedas del blanco giran con la velocidad del recorrido y se detienen cuando la unidad se detiene (pasos 5 y 6 del paro de motor).
- Con `prefers-reduced-motion` las ruedas no giran y el cambio de vehículo es directo, sin animación.
- Sombras, reflejos, anotaciones y cámara sincronizada con el scroll se conservan.

El configurador 3D no cambia: `src/js/3d/` y `src/js/configurador/` quedan sin modificaciones y su modelo sigue siendo `cascadia-provisional.glb`.

## 2. Video institucional en el capítulo 01

**Archivo:** `VPB-ESP.mp4`, ID de Google Drive **`1wOrUNmyYq7bPuPiQ_DQSku3wLF4_iKe4`**. El ID anterior (HEADER.mp4) ya no aparece en el sitio.

**Inspección:**

| Dato | Valor |
|---|---|
| Acceso | Público con el enlace (`anyoneWithLink: reader`), sin restricción de descarga |
| Formato | MP4 (`video/mp4`); H.264 High @ 4.1, 1920×1080 (16:9), 30 fps, AAC estéreo 44.1 kHz |
| Duración y peso | 73.8 s, 95.3 MB (10.3 Mb/s) |
| Estructura | `ftyp` → `mdat` → `moov`: el índice está **al final**, sin inicio rápido |
| URL directa | `drive.usercontent.google.com/download?id=…&export=download` responde `206 Partial Content`, `video/mp4` y `Accept-Ranges: bytes`, con CORS `*` |

**Por qué no se reproduce desde Drive:**

- El servidor de descargas de Drive responde **`403` con una página HTML** a toda petición marcada como de otro sitio (`Sec-Fetch-Site: cross-site`). Además declara `Cross-Origin-Resource-Policy: same-site`.
- Los navegadores modernos envían esa cabecera siempre que una página de otro dominio, como GitHub Pages, carga un `<video>`. Chrome lo reporta como `ERR_BLOCKED_BY_ORB` sin `crossorigin` y como error de CORS con `crossorigin`.
- Se comprobó con Chrome sobre el sitio compilado y con peticiones directas: la misma URL da 206 sin esa cabecera y 403 con ella.
- **No es un problema de permisos:** ningún ajuste de compartir en Drive lo resuelve. El video anterior (HEADER.mp4) tenía el mismo bloqueo, así que en V6–V8 la portada siempre mostraba la fotografía de respaldo.

**Solución aprobada por MOTUM** (copia web en el sitio):

- Desde el original de Drive se generaron dos copias para fondo, sin audio (el video de portada siempre va silenciado) y con inicio rápido (`moov` al principio):

  | Archivo | Formato | Peso |
  |---|---|---|
  | `public/videos/vpb-esp-1080.mp4` | H.264 High 1920×1080, 30 fps | 18.2 MB |
  | `public/videos/vpb-esp-720.mp4` | H.264 High 1280×720, para pantallas de menos de 900 px | 8.1 MB |

- La 1080p, comparada con el original, tiene SSIM de 0.991.
- Se publican en GitHub Pages sin Git LFS. El original de 95 MB no se agregó al repositorio.
- `public/videos/portada.json` registra el origen: proveedor, ID, URL directa, SHA-256 del original y características de las copias.

**Integración** (mismo reproductor de V5/V6: `src/js/home/portada-v5.js`):

- **Reproducción:** automática cuando el navegador lo permite, silenciada, en bucle, con `playsinline`, sin controles y con `object-fit: cover`.
- **Apariencia:** el video se ve nítido (se quitó el desenfoque del render V5) y conserva el velo oscuro y los degradados para la legibilidad.
- **Fondo completo:** al confirmarse el evento `playing`, el video ocupa todo el fondo y la fotografía de respaldo se desvanece. Antes de ese momento, la fotografía y el fondo azul evitan cualquier pantalla negra.
- **Móviles compatibles:** ahora también se reproduce en ellos, con la copia de 720p. Antes no se descargaba en pantallas de menos de 900 px.
- **Pausa y reanudación:** se pausa al salir de la portada (menos del 15 % a la vista) o al ocultar la pestaña, y se reanuda al volver.
- **Respaldo estático:** se queda la fotografía con movimiento reducido, ahorro de datos, conexión 2G/3G o error de la fuente.
- **Sin cambios:** titulares, botones, indicadores, cifras y bienvenida de Ania.

## 3. Pestaña de Ania y versión estable

- Los archivos protegidos de Ania tienen el mismo SHA-256 que en `main` y no se modificó `ania.html`.
- También se conservan sin regresiones:
  - el menú de Industrias y «Cambiar mi industria»;
  - la bienvenida y su perfil;
  - los estados reposo/hablando;
  - el retiro del chat flotante;
  - productos, cotizador y configurador;
  - la navegación móvil;
  - DAIMLER.

## 4. Pruebas ejecutadas

Todas se ejecutaron en esta rama, sobre el sitio compilado (`npm run build` + `vite preview`), con Chrome y WebGL por software:

| Prueba | Resultado |
|---|---|
| `npm run build` | Correcto |
| `pruebas-e2e/e2e_v9.py`: regresión V5–V8 más las pruebas V9 | **333/333** ([registro](../../pruebas-e2e/resultado-e2e_v9.txt)) |
| `pruebas-e2e/e2e.py`: cotizador y configurador 3D | **31/31** ([registro](../../pruebas-e2e/resultado-e2e-cotizador.txt)) |
| Enlaces del sitio compilado | 1,678 revisados, 0 rotos |
| Regresión visual de `ania.html` frente a `main` | 0 diferencias (contenido, encabezado y pie; 1440 y 390 px) |
| SHA-256 de los archivos protegidos de Ania | Idénticos |

**Tractocamión** (`persistencia_v9`, más la prueba V8 de Conectividad adaptada):

- Modelo visible registrado en cada uno de los 7 puntos al avanzar de 1 a 7, al regresar de 7 a 1 y al entrar directo desde la navegación en orden salteado.
- Recorrido continuo de 1 a 7 en 41 muestras, sin regreso al azul ni escena vacía.
- Encuadre de los puntos 2–7.
- Las 11 anclas de `index.html` sobre la silueta blanca, y las anotaciones sobre ellas.
- Haz de comando y geocerca sobre el vehículo visible.
- Ruedas que giran y se detienen con la unidad.
- Repetido en 390 px y con movimiento reducido.

**Video** (`video_portada_v9` y `portada_v5`):

- ID nuevo configurado y ausencia del ID anterior en el sitio.
- Prueba real contra Drive: 206 directo y 403 entre sitios.
- Evento `playing` con la resolución detectada: 1920×1080 en escritorio y 1280×720 en móvil, sin errores.
- Silenciado, en bucle, `playsinline`, sin controles, `object-fit: cover` y sin desenfoque.
- El respaldo se oculta al reproducir, y no hay pantalla negra antes.
- Peticiones `Range` respondidas con 206.
- Legibilidad del titular: luminancia de 0.31 a 0.34 bajo el velo.
- Bucle, pausa fuera de la portada o con la pestaña oculta, y reanudación al volver.
- Respaldo estático con movimiento reducido, ahorro de datos, 3G y archivo no disponible.

**Cobertura:**

- Se retiró la prueba V6 `video_remoto` (6 comprobaciones), que simulaba la respuesta de Drive, y se sustituyó por las comprobaciones reales de arriba.
- La regla de «una sola voz» excluye ahora el video silenciado de la portada, que no tiene audio.
- No se quitó ninguna otra prueba.

## 5. Archivos

**Nuevos**

- `public/videos/vpb-esp-1080.mp4`
- `public/videos/vpb-esp-720.mp4`
- `docs/v9/README.md`

**Modificados**

- `src/js/home/escenario-3d.js`: persistencia, poses 2–7, efectos con el vehículo visible y diagnóstico de pruebas.
- `src/js/home/portada-v5.js`: copias web, móvil, pausa y reanudación.
- `src/styles/home-v4.css`: video nítido y respaldo que se desvanece.
- `public/videos/portada.json`: nuevo origen; sin el ID anterior.
- `scripts/modelo-conectividad/preparar.mjs` y `public/modelos/tracto-conectividad.glb`: anclas nuevas y medición corregida.
- `public/modelos/LEEME.md`
- `pruebas-e2e/e2e_v8.py` → `pruebas-e2e/e2e_v9.py` (renombrado con su historial)
- `pruebas-e2e/LEEME.md`

## 6. Pendientes y observaciones

- **Drive como fuente directa.** No es posible mientras Google mantenga el bloqueo de peticiones entre sitios en `drive.usercontent.google.com`. Si se quiere servir el video desde fuera del repositorio, hace falta un alojamiento que permita la reproducción desde otro dominio (CDN propio, almacenamiento con CORS o una plataforma de video). Para cambiarlo basta con apuntar `src`/`srcMovil` de `public/videos/portada.json` a esa URL.
- **Contenido del video.** Empieza en un cuadro blanco y trae textos propios («Cada día, el transporte mantiene…», «Un accidente», «En tiempo real»). Bajo el velo, los titulares de MOTUM siguen siendo legibles, aunque en algunos momentos ambos textos coinciden en pantalla.
- **Caja del remolque.** Las líneas en los paneles que vienen de la malla original, ya descritas en la V8, se ven más en los acercamientos de Paro de motor y Seguridad vial.
