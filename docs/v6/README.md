# MOTUM V6 — Digital Experience & Art Direction

Rama: `feat/motum-experience-refinement-v6` · Base: `main` (`5397a64`, PR #7 fusionado).
Prioridad de la fase: experiencia web 2D, edición y fotografía. El 3D del Inicio y del cotizador se conserva sin cambios; no se crearon escenas 3D nuevas.

## 0. Skills utilizadas

| Skill | Cómo se aplicó |
|---|---|
| `frontend-design` (dirección de arte) | Dirección visual propia de MOTUM: la **media circunferencia** del logotipo y del Brand Board como recurso gráfico único (divisores, viñetas, máscara de revelado, arco en la portada de Centro de Soluciones). Un recurso dominante por página; se evitaron los recursos genéricos (etiquetas en mayúsculas sobre cada título, tarjetas idénticas, numeraciones decorativas). |
| `ania-marca` | Se respetó la identidad de Ania: no se tocó `ania.html` ni sus componentes; el nombre se escribe «Ania»; la presencia y las partículas solo viven en la bienvenida y en ANIA. |
| `design:design-critique` / `agentic-council:visual-audit` (criterios) | Auditoría de jerarquía, márgenes, contraste y consistencia con capturas por página (sección 1). |
| `agentic-council:a11y-audit` (criterios WCAG 2.2) | Foco visible, teclado en pestañas y acordeones, contraste ≥ 3:1 en texto grande, `prefers-reduced-motion`, controles táctiles ≥ 44 px. |
| `agentic-council:motion-design` (criterios) | Movimiento con propósito: revelado único al entrar, parallax ≤ 6 % de la altura y escala uniforme (sin deformar vehículos), transición de panel al cambiar de familia. |
| `agentic-council:e2e-testing` (criterios) | Suite Playwright V6 con barrido de 18 páginas × 8 resoluciones e intercepción de red para el video remoto. |

No se usaron skills de modelado 3D. Las skills de generación de imágenes no se usaron: todas las fotografías son del archivo `imagenes.zip`.

## 1. Auditoría inicial (resumen)

**A. Contenido**
- No había frases idénticas entre páginas (0 coincidencias de 7+ palabras), pero sí **repetición temática**: cada página volvía a explicar el ecosistema completo. Productos concentraba 2,828 palabras y repetía los mismos 11 equipos en cuatro agrupaciones (banner, pilares, promo y «Todos los equipos»).
- El panel «¿Qué tipo de operación tienes?» de Productos duplicaba a Industrias (retos por operación y combinación de equipos).
- El Inicio tenía 12 capítulos: los cuatro últimos repetían Industrias («Cada operación mueve algo distinto», el mismo título de esa página), Nosotros («Nacimos en el transporte», con las mismas cifras de la portada) e Innovación.
- Industrias usaba como título de Reparto el mismo mensaje de la portada del Inicio («Cada ruta, cada parada y cada entrega bajo control»).
- Soluciones tenía tres encabezados para las aplicaciones (introducción, lanzador y estante); Socios tenía dos títulos casi iguales («Socios comerciales…»).

**B. Diseño**
- Productos: el nombre del producto se encimaba con su descripción en el panel de familias (1440 px); un bloque vacío de ~1,000 px («Empieza por el riesgo»); pestañas de sector, tarjetas y accesorios que salían de su contenedor en 360–390 px.
- Soluciones: el módulo ERP (V5) se desbordaba 40 px en 360 px.
- Soporte: las cuatro páginas compartían la misma portada azul y se percibían como otra plataforma; la barra de áreas no se fijaba bajo el encabezado.
- Industrias y Tecnología usaban renders 3D en lugar de fotografía.
- Socios: el directorio no mostraba ningún nombre ni logotipo (los archivos no existían y el texto de respaldo estaba oculto).

**C. Experiencia**
- Recorridos redundantes: el mismo equipo se podía «descubrir» desde cuatro bloques distintos de Productos.
- Demasiadas acciones por pantalla en Productos (Cotizar / Ficha técnica en cada tarjeta repetida).
- Inicio: el cierre se diluía después de cuatro bloques informativos.

## 2. Mapa de contenidos

| Tema | Antes (dónde aparecía) | Después: página propietaria | En las demás páginas |
|---|---|---|---|
| Visión MOTUM | Inicio, Nosotros, Socios | **Inicio** | Enlace |
| Seguridad patrimonial, eficiencia, seguridad vial (problemas y resultados) | Inicio, Soluciones, Productos (pilares), Industrias | **Soluciones** | Inicio: un capítulo breve por eje con enlace |
| Qué hace cada equipo | Productos ×4 bloques, Inicio, Industrias | **Productos** (una sola ficha por equipo) | Industrias e Inicio enlazan a la ficha |
| Combinación por operación y sus retos | Productos (pestañas de sector) e Industrias | **Industrias** | Productos: `?operacion=` marca los equipos recomendados y enlaza a Industrias |
| Historia y trayectoria | Nosotros, Inicio («Nacimos en el transporte») | **Nosotros** | Inicio: enlace en el cierre |
| Orizaba Valley | Innovación, Inicio (bloque completo) | **Innovación** | Inicio: enlace en el cierre |
| Capas tecnológicas e integraciones | Tecnología, Soluciones, Productos | **Tecnología** · ERP en **Soluciones** | Enlaces |
| Aliados y socios | Socios, Inicio (lista en texto) | **Socios** | Inicio: franja de 6 logotipos oficiales con enlace |
| Evidencia y resultados | Casos de éxito | **Casos de éxito** | — |
| Atención y resolución | Soporte (4 páginas) | **Soporte** | Productos: respaldo MOTUM con enlace a Servicio Técnico |
| ANIA | ania.html | **ANIA** (sin cambios) | Inicio: enlace |

## 3. Contenido redundante retirado

- **Productos:** banner «Nuestro producto estrella», recorrido de riesgos (es de Soluciones), cuatro pestañas de pilares con tarjetas repetidas, promoción de Motum Tag, dos franjas de destacados, submenú, carrusel «Todos los equipos», sección de accesorios aparte y retos por operación (pasan a Industrias). Ningún equipo, ficha, ancla ni acción se perdió: cada equipo aparece una sola vez en su familia (1,152 → 602 líneas).
- **Inicio:** bloques «Cada operación mueve algo distinto», «Nacimos en el transporte» y la pareja Orizaba Valley / Ania; las recomendaciones pasan de 9 visibles a las 3 prioritarias del perfil.
- **Soluciones:** encabezado introductorio y lanzador de aplicaciones duplicados (queda un solo encabezado con el ancla `#apps`).
- **Industrias:** título de Reparto que repetía la portada del Inicio (ahora «Que cada entrega llegue, y que lo sepas.», tomado del catálogo).
- **Socios:** «Nuestros Socios Comerciales y Tecnológicos» → «Aliados tecnológicos y de industria» para no confundirse con «Socios comerciales y alianzas estratégicas».

No se eliminaron cifras, procedimientos, teléfonos, correos ni capacidades. No se agregaron cifras, clientes ni resultados.

Archivos que quedaron sin uso y se retiraron: `src/styles/productos-v5.css` y los renders 3D `public/imagenes/v4/{tracto-lateral,reparto,refrigerado,cabina-corta,alto-valor}.webp` (Industrias y Tecnología ahora usan fotografía). Se pueden regenerar con `herramientas/render-vehiculos.html`. Se conserva `tracto-portada.webp`, que es el respaldo del escenario 3D del Inicio cuando no hay WebGL.

## 4. Páginas rediseñadas

- **Productos:** índice de familias + panel editorial. Escritorio: familias fijas a la izquierda; tablet y móvil: barra horizontal fija bajo el encabezado. Equipo principal con mayor jerarquía, secundarios más compactos; cada uno con función, aplicación, especificaciones en acordeón y acciones (Cotizar o Agregar al carrito, y Ficha técnica). Guía rápida «¿Qué equipo necesito?» (tabla que en móvil se lee como lista) y respaldo MOTUM. Sin imágenes ni precios.
- **Industrias:** portada con acordeón de fotografías (6 operaciones) y cada operación con fotografía cinematográfica (parallax suave y revelado en media circunferencia), retos, cómo lo resuelve MOTUM, enlaces a productos y acciones. Composición ancha, dividida o tipográfica según la fotografía disponible.
- **Soporte (4 páginas):** capa `src/soporte/v6.css` encapsulada en `.motum-support-page` con identidad MOTUM y personalidad por página (ver sección 6). La barra de áreas se integra bajo el encabezado y se fija al bajar.
- **Inicio:** portada con fotografía real del tractocamión (antes un render desenfocado) y un único cierre con recomendaciones, aliados y contacto.
- **Socios, Tecnología, Innovación, Soluciones:** logotipos oficiales, fotografía real en lugar de render, foto institucional con parallax y limpieza de encabezados y desbordes.

## 5. Sistema de diseño

Se conserva `sistema.css` (paleta oficial #081E43, #0056B8, #A6DBFF, #102A50, #465D78, #F2F6FB; Poppins para títulos e Inter para texto; escala tipográfica, radios y botones). La capa `src/styles/v6.css` agrega:

- Contenedor común de 1240 px con margen adaptable (`clamp`) y ritmo vertical de sección.
- Escala editorial (`v6-titulo`, `--xl`, `--m`) y entradilla con ancho de lectura máximo de 64 caracteres.
- Etiqueta y divisor con la media circunferencia de la marca.
- Tratamiento fotográfico único (`v6-foto`): proporción fija (sin saltos de diseño), `object-position` por sujeto, ligera corrección de saturación y contraste, velo marino opcional.
- Acordeón técnico accesible (`details`/`summary`) y lista con viñeta de media circunferencia.
- Movimiento (`src/js/v6/efectos.js`): revelado, parallax y acordeón de imágenes; todo se desactiva con `prefers-reduced-motion`.

Regla aplicada: cada página tiene uno o dos recursos dominantes (Industrias: acordeón y fotografía con parallax; Productos: navegación por familias; Centro de Inteligencia: recorrido de servicios; Inicio: el 3D existente).

## 6. Soporte: personalidad por página

| Página | Función | Composición V6 |
|---|---|---|
| Centro de Soluciones | Resolución y atención | Portada clara; fotografía bajo un arco (media circunferencia) y «Línea directa, 24/7» destacada |
| Customer Success | Acompañamiento y adopción | Portada editorial: titular grande y fotografía panorámica original |
| Centro de Inteligencia | Monitoreo y análisis de riesgos | Entorno marino con retícula de mapa y **recorrido de los cinco servicios del CIM** (mismas etiquetas del diseño original) con las capas `cim-servicio-1…5` |
| Servicio Técnico | Capacidad técnica en campo | Fotografía a sangre del técnico con degradado marino |

Se conservaron textos, imágenes, cifras, pestañas, procedimientos, teléfonos y correos del ZIP de soporte. Los puntos `cim-pin` se sustituyeron por el recorrido, que presenta las mismas cinco etiquetas; la ilustración `cim-almacen` se conserva como franja.

## 7. Video institucional (Google Drive)

- Archivo: `HEADER.mp4` (ID `1X08LBl078jPpQeF0V6J4vDyd8rI6Tw4i`). Con el conector de Drive se comprobó: **público con el enlace (lector)**, `video/mp4`, 47.6 MB, sin restricción de descarga.
- Integración: `public/videos/portada.json` → `remoto.url` = `https://drive.usercontent.google.com/download?id=…&export=download` (archivo directo, no la vista previa ni un iframe). El archivo no se descarga ni se sube al repositorio.
- Comportamiento: solo en pantallas ≥ 900 px, sin ahorro de datos, sin conexión lenta y sin movimiento reducido. El video se muestra únicamente cuando el navegador confirma la reproducción (`playing`); con error, una página en lugar del video, bloqueo o más de 12 s sin respuesta, se aborta y queda la fotografía. El estado queda en `data-video-estado` de la portada.
- **Limitación:** desde el entorno de trabajo la red bloquea `drive.google.com` y `drive.usercontent.google.com`, así que **no se pudo comprobar la reproducción real desde Drive** (ni `Content-Type` ni peticiones `Range` del servidor real). La lógica se probó interceptando esa URL con un MP4 H.264 de prueba (respuesta `206` con `Range`): se reproduce silenciado, en bucle y en línea; y con una respuesta HTML de Drive: queda el respaldo. Drive no es un CDN: puede aplicar límites de cuota. Si en el sitio publicado no se reproduce de forma fiable, la recomendación es alojar el MP4 optimizado en un servicio de video o CDN y poner su URL en `remoto.url`.

## 8. Biblioteca visual (`imagenes.zip`)

Las fotografías usadas se convirtieron a WebP responsivo (640 / 1024–1280 / 1400–1920 / ancho original) en `public/imagenes/v6/` con `srcset`, dimensiones declaradas y texto alternativo. Detalle de variantes y pesos: `public/imagenes/v6/manifiesto.json`. Los logotipos se copiaron sin modificar a `public/imagenes/logos/` y se muestran con su proporción original.

| Archivo | Dimensiones | Formato | Peso | Calidad | Tema | Uso en V6 |
|---|---|---|---|---|---|---|
| `Logo-motum.png` | 1913×859 | PNG | 141 KB | Original | Logotipo institucional | Encabezado y pie (versiones ya presentes en el repositorio) |
| `Logo-motum.svg` | vectorial | SVG | 4 KB | Original | Logotipo institucional | Encabezado y pie (versiones ya presentes en el repositorio) |
| `accidente-pipa.png` | 2720×1530 | PNG | 7670 KB | Alta, pero recorte | Recorte para composición sobre fondo gris | No se usa: son piezas de ilustración para escenas; como fotografía editorial pierden contexto |
| `almacen-motum.png` | 2848×1600 | PNG | 4391 KB | Alta, pero recorte | Recorte para composición sobre fondo gris | No se usa: son piezas de ilustración para escenas; como fotografía editorial pierden contexto |
| `aseguradoras.webp` | 191×190 | WEBP | 7 KB | Baja–media resolución | Certificación, reconocimiento o institución | Copiado a public/imagenes/logos; sin uso: requiere confirmar vigencia y autorización antes de publicarlo |
| `banner-alto-valor.webp` | 2400×1000 | WEBP | 156 KB | Alta | Variante oscura del tractocamión | No se usa (repite la composición de autotransporte) |
| `banner-autotransporte-federal.webp` | 2400×1000 | WEBP | 248 KB | Alta (composición); franjas negras laterales recortadas | Tractocamión con caja seca en carretera | Inicio (portada) · Industrias (autotransporte, acordeón) |
| `banner-flota-mixta.webp` | 2400×1000 | WEBP | 272 KB | Alta; franjas recortadas | Tractocamión y camión de reparto | Industrias (flota mixta) |
| `banner-refrigerado.webp` | 2400×1000 | WEBP | 249 KB | Alta | Tractocamión con remolque en carretera | Reserva (variante generada; no se usa para no repetir el mismo camión) |
| `banner-reparto.webp` | 2400×1000 | WEBP | 266 KB | Alta; franjas recortadas | Camión de reparto en carretera | Industrias (reparto) |
| `camion-caja.webp` | 898×426 | WEBP | 33 KB | Media | Recorte de unidad o escena sin fondo | No se usa: recortes pensados para composiciones del Inicio anterior |
| `camion-motum.png` | 3456×1152 | PNG | 6586 KB | Alta, pero recorte | Recorte para composición sobre fondo gris | No se usa: son piezas de ilustración para escenas; como fotografía editorial pierden contexto |
| `camion-trailer.webp` | 1600×393 | WEBP | 90 KB | Media | Recorte de unidad o escena sin fondo | No se usa: recortes pensados para composiciones del Inicio anterior |
| `cesvi.webp` | 461×137 | WEBP | 6 KB | Baja–media resolución | Certificación, reconocimiento o institución | Copiado a public/imagenes/logos; sin uso: requiere confirmar vigencia y autorización antes de publicarlo |
| `cim-almacen.webp` | 1084×266 | WEBP | 18 KB | Original | Recurso de soporte (ZIP de soporte) | Páginas de soporte (ya integrado en V5, sin cambios) |
| `cim-mapa-robos.svg` | vectorial | SVG | 33 KB | Original | Recurso de soporte (ZIP de soporte) | Páginas de soporte (ya integrado en V5, sin cambios) |
| `cim-portada.webp` | 969×529 | WEBP | 40 KB | Original | Recurso de soporte (ZIP de soporte) | Páginas de soporte (ya integrado en V5, sin cambios) |
| `cim-reaccion.webp` | 358×548 | WEBP | 15 KB | Original | Recurso de soporte (ZIP de soporte) | Páginas de soporte (ya integrado en V5, sin cambios) |
| `cim-servicio-1.webp` | 480×440 | WEBP | 30 KB | Media (480 px) | Mapa de configuración (capa 1) | Centro de Inteligencia (recorrido) |
| `cim-servicio-2.webp` | 480×440 | WEBP | 39 KB | Media (480 px) | Capa 2: técnico en pruebas | Centro de Inteligencia (recorrido) |
| `cim-servicio-3.webp` | 480×440 | WEBP | 40 KB | Media (480 px) | Capa 3: avisos de ajustes | Centro de Inteligencia (recorrido) |
| `cim-servicio-4.webp` | 480×440 | WEBP | 49 KB | Media (480 px) | Capa 4: unidad en evento | Centro de Inteligencia (recorrido) |
| `cim-servicio-5.webp` | 480×440 | WEBP | 49 KB | Media (480 px) | Capa 5: reporte técnico | Centro de Inteligencia (recorrido) |
| `cs-academy.webp` | 372×554 | WEBP | 35 KB | Original | Recurso de soporte (ZIP de soporte) | Páginas de soporte (ya integrado en V5, sin cambios) |
| `cs-portada.webp` | 1542×900 | WEBP | 68 KB | Original | Recurso de soporte (ZIP de soporte) | Páginas de soporte (ya integrado en V5, sin cambios) |
| `csm-atencion.webp` | 1184×1108 | WEBP | 98 KB | Original | Recurso de soporte (ZIP de soporte) | Páginas de soporte (ya integrado en V5, sin cambios) |
| `csm-capacitacion.webp` | 1200×978 | WEBP | 150 KB | Original | Recurso de soporte (ZIP de soporte) | Páginas de soporte (ya integrado en V5, sin cambios) |
| `csm-portada.webp` | 1549×900 | WEBP | 91 KB | Original | Recurso de soporte (ZIP de soporte) | Páginas de soporte (ya integrado en V5, sin cambios) |
| `csm-telefono.webp` | 720×1206 | WEBP | 93 KB | Original | Recurso de soporte (ZIP de soporte) | Páginas de soporte (ya integrado en V5, sin cambios) |
| `enlace-academy-isotipo-azul.png` | 839×660 | PNG | 41 KB | Original | Logotipo de Academy | Customer Success (motum-academy-principal-color ya en uso); demás versiones en public/imagenes/academy |
| `enlace-academy-isotipo-blanco-fondo-azul.png` | 1112×1112 | PNG | 52 KB | Original | Logotipo de Academy | Customer Success (motum-academy-principal-color ya en uso); demás versiones en public/imagenes/academy |
| `enlace-academy-principal-blanco.png` | 2292×586 | PNG | 143 KB | Original | Logotipo de Academy | Customer Success (motum-academy-principal-color ya en uso); demás versiones en public/imagenes/academy |
| `enlace-academy-principal-color.png` | 2293×586 | PNG | 141 KB | Original | Logotipo de Academy | Customer Success (motum-academy-principal-color ya en uso); demás versiones en public/imagenes/academy |
| `enlace-academy-secundario-blanco-fondo-azul.png` | 1113×1112 | PNG | 51 KB | Original | Logotipo de Academy | Customer Success (motum-academy-principal-color ya en uso); demás versiones en public/imagenes/academy |
| `enlace-academy-secundario-color.png` | 1027×844 | PNG | 55 KB | Original | Logotipo de Academy | Customer Success (motum-academy-principal-color ya en uso); demás versiones en public/imagenes/academy |
| `fondo-carretera-motum.jpg` | 3061×1312 | WEBP | 723 KB | Alta | Carretera sin unidades | Ya presente en el repositorio |
| `fondo-carretera.png` | 3061×1312 | JPEG | 2679 KB | Alta | Carretera sin unidades (PNG pesado) | No se usa (duplicado pesado) |
| `frost-sullivan.webp` | 1071×982 | WEBP | 57 KB | Baja–media resolución | Certificación, reconocimiento o institución | Copiado a public/imagenes/logos; sin uso: requiere confirmar vigencia y autorización antes de publicarlo |
| `gasolinera-motum.png` | 2720×1530 | PNG | 7955 KB | Alta, pero recorte | Recorte para composición sobre fondo gris | No se usa: son piezas de ilustración para escenas; como fotografía editorial pierden contexto |
| `gobierno-mexico.webp` | 365×137 | WEBP | 9 KB | Baja–media resolución | Certificación, reconocimiento o institución | Copiado a public/imagenes/logos; sin uso: requiere confirmar vigencia y autorización antes de publicarlo |
| `hero-poster.webp` | 1920×1080 | WEBP | 26 KB | Baja (26 KB, se ve suave) | Sesión de trabajo con el equipo | Biblioteca (capacitación) |
| `instalacion.webp` | 1536×1024 | PNG | 2055 KB | Alta | Técnico con tableta en la cabina | Biblioteca (servicio técnico); el soporte conserva st-portada del ZIP original |
| `iso-9001.webp` | 195×190 | WEBP | 8 KB | Baja–media resolución | Certificación, reconocimiento o institución | Copiado a public/imagenes/logos; sin uso: requiere confirmar vigencia y autorización antes de publicarlo |
| `ladron-interceptor.png` | 1752×2336 | PNG | 6215 KB | Alta, pero recorte | Recorte para composición sobre fondo gris | No se usa: son piezas de ilustración para escenas; como fotografía editorial pierden contexto |
| `llanta-motum.png` | 2048×2048 | PNG | 10394 KB | Alta, pero recorte | Recorte para composición sobre fondo gris | No se usa: son piezas de ilustración para escenas; como fotografía editorial pierden contexto |
| `logo-ania.png` | 2000×984 | PNG | 108 KB | Original | Logotipo institucional | Encabezado y pie (versiones ya presentes en el repositorio) |
| `logo-antp.png` | 484×140 | PNG | 44 KB | Original, sin deformar | Logotipo oficial de aliado | Socios (franja y directorio) · Inicio (aliados) |
| `logo-att.png` | 341×140 | PNG | 21 KB | Original, sin deformar | Logotipo oficial de aliado | Socios (franja y directorio) · Inicio (aliados) |
| `logo-cummins.png` | 140×140 | PNG | 10 KB | Original, sin deformar | Logotipo oficial de aliado | Socios (franja y directorio) · Inicio (aliados) |
| `logo-daimler-truck.png` | 419×154 | PNG | 9 KB | Original | Logotipo de aliado o socio | Copiado a public/imagenes/logos; sin uso hasta confirmar autorización y ubicación |
| `logo-freightliner.png` | 693×140 | PNG | 39 KB | Original, sin deformar | Logotipo oficial de aliado | Socios (franja y directorio) · Inicio (aliados) |
| `logo-google-cloud.png` | 891×140 | PNG | 48 KB | Original, sin deformar | Logotipo oficial de aliado | Socios (franja y directorio) · Inicio (aliados) |
| `logo-lytx.png` | 265×140 | PNG | 10 KB | Original, sin deformar | Logotipo oficial de aliado | Socios (franja y directorio) · Inicio (aliados) |
| `logo-nemodata.png` | 454×68 | PNG | 32 KB | Original | Logotipo oficial de aliado | Socios (franja y directorio) |
| `logo-qualitas.png` | 337×451 | PNG | 16 KB | Original | Logotipo de aliado o socio | Copiado a public/imagenes/logos; sin uso hasta confirmar autorización y ubicación |
| `logo-streamax.png` | 441×55 | PNG | 4 KB | Original | Logotipo de aliado o socio | Copiado a public/imagenes/logos; sin uso hasta confirmar autorización y ubicación |
| `logo-telcel.png` | 632×140 | PNG | 42 KB | Original | Logotipo oficial de aliado | Socios (franja y directorio) |
| `mapa-puntos.svg` | vectorial | SVG | 20 KB | Original | Recurso de soporte (ZIP de soporte) | Páginas de soporte (ya integrado en V5, sin cambios) |
| `metamorfosis.gif` | 437×246 | GIF | 1221 KB | Baja | Animación del logotipo (GIF) | No se usa: 1.2 MB y formato GIF; el logotipo se respeta en SVG |
| `motum-academy-isotipo-azul.png` | 410×267 | PNG | 7 KB | Original | Logotipo de Academy | Customer Success (motum-academy-principal-color ya en uso); demás versiones en public/imagenes/academy |
| `motum-academy-isotipo-blanco-fondo-azul.png` | 2269×2269 | PNG | 70 KB | Original | Logotipo de Academy | Customer Success (motum-academy-principal-color ya en uso); demás versiones en public/imagenes/academy |
| `motum-academy-principal-blanco-fondo-azul.png` | 2269×2269 | PNG | 41 KB | Original | Logotipo de Academy | Customer Success (motum-academy-principal-color ya en uso); demás versiones en public/imagenes/academy |
| `motum-academy-principal-blanco.png` | 1712×639 | PNG | 29 KB | Original | Logotipo de Academy | Customer Success (motum-academy-principal-color ya en uso); demás versiones en public/imagenes/academy |
| `motum-academy-principal-color.png` | 1713×639 | PNG | 29 KB | Original | Logotipo de Academy | Customer Success (motum-academy-principal-color ya en uso); demás versiones en public/imagenes/academy |
| `no.jpg` | 2592×1456 | JPEG | 1313 KB | Alta | Equipo frente a las instalaciones de MOTUM | Innovación · Orizaba Valley |
| `nosotros-cultura.jpg` | 1662×946 | JPEG | 226 KB | Alta | Equipo en oficina | Nosotros (ya en uso) |
| `nosotros-equipo.jpg` | 1418×945 | JPEG | 301 KB | Alta | Ingenieros en laboratorio | Nosotros (ya en uso) |
| `nosotros-hero.jpg` | 3643×2049 | JPEG | 6509 KB | Muy alta (6.5 MB); variantes WebP | Equipo MOTUM completo en jardín | Nosotros (ya en uso como nosotros-hero.webp) |
| `reto-combustible-foto.webp` | 1671×941 | WEBP | 165 KB | Alta; franja superior recortada | Tablero con indicadores de consumo | Tecnología (portada) |
| `reto-combustible.webp` | 900×260 | WEBP | 38 KB | Media | Recorte de unidad o escena sin fondo | No se usa: recortes pensados para composiciones del Inicio anterior |
| `reto-remolques-foto.webp` | 1400×788 | WEBP | 107 KB | Alta | Interior de caja refrigerada a −18 °C | Industrias (refrigerado) |
| `reto-remolques.webp` | 1000×246 | WEBP | 39 KB | Media | Recorte de unidad o escena sin fondo | No se usa: recortes pensados para composiciones del Inicio anterior |
| `reto-robo-foto.jpg` | 1536×1024 | JPEG | 261 KB | Alta | Mismo motivo en JPG | No se usa (duplicado del WebP) |
| `reto-robo-foto.webp` | 1400×788 | WEBP | 119 KB | Alta | Tractocamión blanco con marcador de ubicación | Industrias (carga de alto valor) |
| `reto-robo.webp` | 520×1099 | WEBP | 53 KB | Media | Recorte de unidad o escena sin fondo | No se usa: recortes pensados para composiciones del Inicio anterior |
| `reto-seguridad-foto.webp` | 1670×941 | WEBP | 76 KB | Media-alta | Cámara de cabina con detección del operador | Industrias (transporte de pasajeros, seguridad del operador) |
| `socios-hero.jpg` | 2400×1600 | JPEG | 360 KB | Alta | Sesión con aliados | Socios (portada) |
| `sspc.webp` | 684×136 | WEBP | 17 KB | Baja–media resolución | Certificación, reconocimiento o institución | Copiado a public/imagenes/logos; sin uso: requiere confirmar vigencia y autorización antes de publicarlo |
| `st-portada.webp` | 1695×900 | WEBP | 84 KB | Original | Recurso de soporte (ZIP de soporte) | Páginas de soporte (ya integrado en V5, sin cambios) |
| `st-tecnico.webp` | 920×860 | WEBP | 54 KB | Original | Recurso de soporte (ZIP de soporte) | Páginas de soporte (ya integrado en V5, sin cambios) |
| `suv-interceptor.png` | 2720×1530 | PNG | 5952 KB | Alta, pero recorte | Recorte para composición sobre fondo gris | No se usa: son piezas de ilustración para escenas; como fotografía editorial pierden contexto |
| `torre-ania.png` | 1530×2720 | PNG | 6272 KB | Alta, pero recorte | Recorte para composición sobre fondo gris | No se usa: son piezas de ilustración para escenas; como fotografía editorial pierden contexto |
## 9. Pendientes que dependen de recursos externos

1. **Fotografías de Construcción, Transporte de pasajeros (autobús) y Utilitarios.** El ZIP no incluye unidades de esas operaciones; Construcción y Utilitarios usan composición tipográfica y Pasajeros usa la cámara de cabina con el operador. No se usaron imágenes al azar.
2. **Reproducción real del video desde Drive** en el sitio publicado (ver sección 7).
3. **Autorización de uso** de los logotipos de Quálitas, Daimler Truck y Streamax, y de las certificaciones o reconocimientos (ISO 9001, CESVI, SSPC, Gobierno de México, aseguradoras y Frost & Sullivan): están en la biblioteca, pero no se publicaron porque su vigencia y el permiso de uso no están confirmados.
4. **Fotografías de producto** (equipos): el catálogo sigue sin imágenes de producto, como se pidió.
5. Transcripción literal de las grabaciones de bienvenida (pendiente desde V5).
