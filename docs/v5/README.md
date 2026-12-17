# MOTUM — Institutional Digital Experience V5

Rama: `feat/motum-institutional-experience-v5` · Base: `main` (`9f37a65`, PR #6 fusionado).

## 1. Recursos reutilizados e incorporados

| Recurso | Origen | Uso en V5 | Notas |
|---|---|---|---|
| `public/audio/formulario-ania.wav` | Archivo entregado `Formulario_ANIA.wav` | Voz de la ventana de bienvenida | Copia byte a byte (SHA-256 `c0c67449aacaea8c…`). WAV PCM 16 bit, mono, 24 kHz, 5.66 s. Sin recortes ni conversión. |
| `public/audio/bienvenido-a-motum.wav` | Archivo entregado `Bienvenido_a_Motum.wav` | Voz al pulsar «Entrar a MOTUM» | Copia byte a byte (SHA-256 `af92d9ed2295ff70…`). 11.86 s. |
| Formulario del PR #4 | `git show 4e1acbb:src/js/bienvenida.js` | Pasos, catálogos (tipo, industria, estado con «Fuera de México») y progreso «Paso N de 3» | Recuperado sobre la composición V4 (partículas, vidrio y presencia de Ania). |
| 4 páginas de soporte | `motum-soporte.zip` | `centro-de-soluciones.html`, `customer-success.html`, `centro-de-inteligencia.html`, `servicio-tecnico.html` | Textos, imágenes, navegación interna y scripts originales. Ver §3. |
| Imágenes de soporte | ZIP `imagenes/soporte/*`, `imagenes/academy/*` | `public/imagenes/soporte/`, `public/imagenes/academy/` | Sin cambios. |
| Modelos 3D | `src/js/3d/vehiculos.js` (procedurales PBR propios) | Portada, escenas 02–07 e imágenes WebP de respaldo | Más detalle de cabina, chasis, rines y remolque. Sin marcas ni logotipos. `cascadia-provisional.glb` sigue sin usarse como modelo final. |
| Póster y renders WebP | Generados desde los modelos 3D del repositorio | `public/imagenes/v4/*.webp` | Regenerados con los modelos mejorados. |

Los recursos que ya no usa la bienvenida (`public/audio/ania-bienvenida.mp3`, `public/ania/presentacion.json`) se conservan en el repositorio sin cambios.

## 2. Recursos externos no descargables (pendientes)

| Recurso | Estado | Qué se necesita |
|---|---|---|
| Video `HEADER.mp4` (Drive `1X08LBl078jPpQeF0V6J4vDyd8rI6Tw4i`, 47.6 MB) | No se pudo descargar: el conector de Drive solo entrega archivos ≤10 MB y la red de este entorno bloquea `drive.usercontent.google.com`. | Adjuntar el MP4 (o permitir ese dominio). Después: convertir a H.264 sin audio, copiarlo a `public/videos/` y escribir su nombre en `public/videos/portada.json` → `"src": "videos/portada.mp4"`. |
| Transcripción literal de los dos audios | No se pudo transcribir automáticamente (descarga del modelo bloqueada). | Texto exacto de cada grabación. Mientras tanto, los titulares de la portada **no** se sincronizan con la voz (no se inventan frases). |
| Logotipos oficiales de socios | No hay archivos oficiales en el repositorio (las rutas `imagenes/logo-*.png` daban 404). | Archivos autorizados por cada marca. Hoy se muestran como texto. |

Mientras `portada.json` tenga `"src": ""`, la portada muestra el póster estático desenfocado con el velo azul marino. No se usa iframe, captura ni video simulado.

## 3. Páginas de soporte (ZIP)

- **Ubicación:** en la raíz del sitio, con sus nombres originales, para que los enlaces internos del ZIP (`customer-success.html`, etc.) y los parciales compartidos (rutas relativas) funcionen sin reescribirlos.
- **Encabezado y pie:** los parciales de MOTUM (`<load src="/src/partials/…">`); no se duplican.
- **Estilos:** `src/soporte/base.css` y `src/soporte/soporte.css` se generaron con un encapsulador que antepone `.motum-support-page` a cada selector (`:root`, `html` y `body` pasan a ser la propia envoltura). Las reglas originales no cambian. Las animaciones (`@keyframes`) quedan intactas.
- **Scripts:** `src/soporte/soporte.js` carga los CSS y los scripts originales `iconos.js`, `nav.js` y `csm.js`; `soporte-tabs.js` se carga solo en Customer Success, como en el ZIP.
- **Decisión sobre `iconos.js`:** se conserva el script del ZIP con su conjunto de 19 íconos Lucide, pero ahora procesa solo los íconos dentro de `.motum-support-page`. El encabezado y el pie siguen generando sus íconos con `main.js`. Así no se procesa dos veces ningún elemento ni aparecen advertencias por íconos del encabezado.
- Las cifras y textos de las páginas («más de 1,900 clientes», porcentajes, etc.) son contenido original del ZIP y no se modificaron.

## 4. Comportamiento de la bienvenida

- Obligatoria: sin botón de cerrar; no se cierra con Escape ni con un clic fuera; la página queda inerte detrás.
- Se muestra en cada recarga, en una entrada externa y en una sesión nueva, en todas las páginas institucionales. No se muestra en la navegación interna ni en `ania.html`.
- Con perfil guardado, el formulario aparece precargado y se confirma de nuevo. El perfil nunca se borra; `motum-visitante` conserva su estructura (se añade `confirmado`).
- Audio: Formulario_ANIA intenta reproducirse al abrir. Si el navegador lo bloquea (`NotAllowedError`), queda visible un control y la voz empieza con la primera interacción válida. Nunca se silencia para forzar la reproducción. Al pulsar «Entrar a MOTUM» se detiene y suena Bienvenido a MOTUM junto a la presencia de Ania. Nunca suenan las dos a la vez.

## 5. Pruebas

- `pruebas-e2e/e2e_v5.py` (antes `e2e_v4.py`): bienvenida, apertura, audio, portada, video, productos, soporte, socios, ERP, menú, nomenclatura, historia y protección de ANIA.
- `pruebas-e2e/e2e.py`: regresión del cotizador.
- Resultados en `pruebas-e2e/resultado-e2e_v5.txt` y `pruebas-e2e/resultado-e2e-cotizador.txt`.
