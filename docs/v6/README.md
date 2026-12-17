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

## 1.1 Matriz de hallazgos por página

Estado: ✔ corregido en V6 · ◐ mejorado parcialmente · ⚑ requiere un recurso o una decisión externa · — sin hallazgos relevantes.

| Página | Contenido | Diseño | Experiencia | Estado |
|---|---|---|---|---|
| Inicio | 4 bloques finales repetían Industrias, Nosotros e Innovación | Portada con render 3D desenfocado; bloque Orizaba/Ania recortado | Cierre diluido tras 4 bloques; 9 recomendaciones | ✔ Cierre único, foto real, 3 recomendaciones |
| Soluciones | 3 encabezados para las aplicaciones | Módulo ERP desbordado 40 px en 360 | Lanzador de apps duplicaba el ERP | ✔ |
| Productos | 11 equipos repetidos en 4 bloques; retos por operación duplicados con Industrias | Título encimado (1440), bloque vacío de ~1,000 px, elementos fuera de contenedor (360–390) | Demasiadas acciones repetidas | ✔ Catálogo por familias |
| Industrias | Título de Reparto igual a la portada del Inicio | Renders 3D genéricos (`v4/*.webp`) | — | ✔ Fotografía real; ⚑ fotos de Construcción, Pasajeros y Utilitarios |
| Nosotros | — | Recortes intencionales (portada animada, banda panorámica) | — | — |
| Innovación | — | Sin fotografía | — | ✔ Foto institucional con parallax |
| Tecnología | — | Render 3D como imagen de portada | — | ✔ Foto real del tablero |
| Recursos | — | Dos tarjetas oscuras entre claras (énfasis en Academy y teléfono, justificado) | — | — |
| Socios | Dos títulos casi iguales | Directorio sin nombres ni logotipos (archivos inexistentes, texto oculto) | Portada con la misma foto que Nosotros | ✔ Logotipos oficiales, títulos claros, foto propia |
| Casos de éxito | — | — | — | — |
| Cotizador | — | Puntos del 3D recortados (intencional, no se modifica) | — | — |
| Blog | Cifras no verificables en los avances de artículos («hasta 68 %», «40 % del costo») | — | — | ⚑ Verificar con la fuente o retirar la cifra (no se modificó contenido editorial sin fuente) |
| Soporte (`soporte.html`) | «Personas y protocolos» repetía las cuatro áreas; «Centro de reacción y monitoreo» contradecía al CIM («no realiza monitoreo preventivo») | Tarjetas genéricas | Sin entrada visual a las cuatro áreas | ✔ Acordeón de las cuatro áreas con nombres oficiales y textos originales |
| Centro de Soluciones | — | Portada idéntica a las otras tres | Barra de áreas cortada en móvil | ✔ |
| Customer Success | — | Portada idéntica; poca fotografía | Barra de áreas cortada en móvil | ✔ Portada editorial y fotografía grande del equipo |
| Centro de Inteligencia | — | Portada idéntica | Puntos con solo una etiqueta | ✔ Entorno oscuro y recorrido de los cinco servicios |
| Servicio Técnico | — | Portada idéntica | Barra de áreas cortada en móvil | ✔ Fotografía a sangre |
| ANIA | — | — | — | Protegida: sin cambios (ver 1.2) |
| Encabezado y pie | — | — | Pie sin acceso directo a las áreas de soporte (resuelto en V5) | — |

## 1.2 ANIA intacta (verificación)

- Archivos protegidos sin cambios frente a `main`: `ania.html`, `src/styles/ania.css`, `src/js/ania-pagina.js`, `src/js/ania/*` e `inicio.css` (diff vacío; prueba SHA-256 en la suite).
- Compilado: `ania-*.css` con el mismo hash en `main` y en la rama; el JavaScript de ANIA es idéntico al normalizar los nombres de los fragmentos. El único cambio del CSS compartido (`.rc__tabs`) es un componente que ANIA no usa.
- Renderizado: 522 elementos en 1440 y en 390 con **0 diferencias** de posición, tamaño, color, tipografía y disposición entre `main` y la rama. En captura, solo difiere un área de ~100 × 80 px en la esquina inferior derecha: el cuadro de animación de la esfera de Ania.

## 1.3 Comparativas antes / después

Rama `evidencia/v6-experiencia`, carpeta `antes-despues/`: título encimado de Productos, Productos móvil, renders de Industrias y su portada, barra de soporte cortada en móvil, portada de soporte, cierre del Inicio, ERP en 360, directorio de Socios y portada del Inicio.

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
| Customer Success | Acompañamiento y adopción | Portada editorial: titular grande y fotografía panorámica original; fotografía grande del equipo entre el acompañamiento y el plan |
| Centro de Inteligencia | Monitoreo y análisis de riesgos | Entorno marino con retícula de mapa y **recorrido de los cinco servicios del CIM** (mismas etiquetas del diseño original) con las capas `cim-servicio-1…5` |
| Servicio Técnico | Capacidad técnica en campo | Fotografía a sangre del técnico con degradado marino |

**Navegación entre áreas:** en escritorio es una barra compacta fija bajo el encabezado, con el área activa marcada. Hasta 900 px se convierte en un selector (`src/soporte/js/v6-nav.js`): un botón muestra «Soporte · área actual» y despliega las cuatro áreas en una lista vertical, sin cortes ni scroll horizontal. Se cierra con Escape o con un clic fuera; sin JavaScript se conserva la barra original.

**Customer Success** suma una fotografía grande del equipo con revelado (usa el `csm.js` original). **`soporte.html`** es la entrada a las cuatro áreas: un acordeón con la fotografía de cada página, su nombre oficial y los textos originales.

Se conservaron textos, imágenes, cifras, pestañas, procedimientos, teléfonos y correos del ZIP de soporte. Los puntos `cim-pin` se sustituyeron por el recorrido, que presenta las mismas cinco etiquetas; la ilustración `cim-almacen` se conserva como franja.

## 7. Video institucional (Google Drive)

- Archivo: `HEADER.mp4` (ID `1X08LBl078jPpQeF0V6J4vDyd8rI6Tw4i`). Con el conector de Drive se comprobó: **público con el enlace (lector)**, `video/mp4`, 47.6 MB, sin restricción de descarga.
- Integración: `public/videos/portada.json` → `remoto.url` = `https://drive.usercontent.google.com/download?id=…&export=download` (archivo directo, no la vista previa ni un iframe). El archivo no se descarga ni se sube al repositorio.
- Comportamiento: solo en pantallas ≥ 900 px, sin ahorro de datos, sin conexión lenta y sin movimiento reducido. El video se muestra únicamente cuando el navegador confirma la reproducción (`playing`); con error, una página en lugar del video, bloqueo o más de 12 s sin respuesta, se aborta y queda la fotografía. El estado queda en `data-video-estado` de la portada.
- **Limitación:** desde el entorno de trabajo la red bloquea `drive.google.com` y `drive.usercontent.google.com`, así que **no se pudo comprobar la reproducción real desde Drive** (ni `Content-Type` ni peticiones `Range` del servidor real). La lógica se probó interceptando esa URL con un MP4 H.264 de prueba (respuesta `206` con `Range`): se reproduce silenciado, en bucle y en línea; y con una respuesta HTML de Drive: queda el respaldo. Drive no es un CDN: puede aplicar límites de cuota. Si en el sitio publicado no se reproduce de forma fiable, la recomendación es alojar el MP4 optimizado en un servicio de video o CDN y poner su URL en `remoto.url`.

## 8. Biblioteca visual (`imagenes.zip` y repositorio)

Las fotografías usadas se convirtieron a WebP responsivo (640 / 1024–1280 / 1400–1920 / ancho original) en `public/imagenes/v6/`, con `srcset`, dimensiones declaradas y texto alternativo; variantes y pesos en `public/imagenes/v6/manifiesto.json`. Los logotipos se copiaron sin modificar a `public/imagenes/logos/` y se muestran con su proporción original. AVIF no se generó: el WebP ya reduce las fotos a 15–260 KB y no todas las herramientas del flujo lo soportan.

**Reutilizadas (15 fotografías, 8 logotipos y 5 capas del CIM):** autotransporte, reparto y flota mixta (banners recortados), alto valor, refrigerado, cabina del operador, tablero de consumo, sesión con aliados, equipo en instalaciones, equipo en oficina (también en Customer Success) y `cim-servicio-1…5`. Logotipos: Freightliner, Cummins, Google Cloud, AT&T, Lytx, ANTP, Telcel y Nemodata.

**Descartadas y por qué:**
- Recortes sobre fondo gris (camión, pipa, gasolinera, ladrón, SUV, torre, llanta y almacén): son piezas para ilustración y, como fotografía, pierden contexto.
- Duplicados (`reto-robo-foto.jpg`, `fondo-carretera.png`) y variantes que repetirían el mismo tractocamión (`banner-refrigerado`, `banner-alto-valor`).
- `metamorfosis.gif`: 1.2 MB en GIF; el logotipo se respeta en SVG.
- `hero-poster.webp`: muy comprimido (26 KB), se ve suave a tamaño grande.
- Quálitas, Daimler Truck, Streamax y las certificaciones o reconocimientos: no se publican hasta confirmar autorización y vigencia.

### Logotipos

| Archivo | Dimensiones | Orientación | Formato | Peso | Calidad | Contenido | Recorte posible | Uso en V6 (página) |
|---|---|---|---|---|---|---|---|---|
| `Logo-motum.png` | 1913×859 | Horizontal | PNG | 141 KB | Original | Logotipo institucional | Panorámico; admite recorte vertical, no lateral (unidad al centro-derecha) | Encabezado y pie (versiones ya presentes en el repositorio) |
| `Logo-motum.svg` | vectorial | — | SVG | 4 KB | Original | Logotipo institucional | No (logotipo: proporción fija) | Encabezado y pie (versiones ya presentes en el repositorio) |
| `logo-ania.png` | 2000×984 | Horizontal | PNG | 108 KB | Original | Logotipo institucional | No (logotipo: proporción fija) | Encabezado y pie (versiones ya presentes en el repositorio) |
| `logo-antp.png` | 484×140 | Horizontal | PNG | 44 KB | Original, sin deformar | Logotipo oficial de aliado | No (logotipo: proporción fija) | Socios (franja y directorio) · Inicio (aliados) |
| `logo-att.png` | 341×140 | Horizontal | PNG | 21 KB | Original, sin deformar | Logotipo oficial de aliado | No (logotipo: proporción fija) | Socios (franja y directorio) · Inicio (aliados) |
| `logo-cummins.png` | 140×140 | Cuadrada | PNG | 10 KB | Original, sin deformar | Logotipo oficial de aliado | No (logotipo: proporción fija) | Socios (franja y directorio) · Inicio (aliados) |
| `logo-daimler-truck.png` | 419×154 | Horizontal | PNG | 9 KB | Original | Logotipo de aliado o socio | No (logotipo: proporción fija) | Copiado a public/imagenes/logos; sin uso hasta confirmar autorización y ubicación |
| `logo-freightliner.png` | 693×140 | Horizontal | PNG | 39 KB | Original, sin deformar | Logotipo oficial de aliado | No (logotipo: proporción fija) | Socios (franja y directorio) · Inicio (aliados) |
| `logo-google-cloud.png` | 891×140 | Horizontal | PNG | 48 KB | Original, sin deformar | Logotipo oficial de aliado | No (logotipo: proporción fija) | Socios (franja y directorio) · Inicio (aliados) |
| `logo-lytx.png` | 265×140 | Horizontal | PNG | 10 KB | Original, sin deformar | Logotipo oficial de aliado | No (logotipo: proporción fija) | Socios (franja y directorio) · Inicio (aliados) |
| `logo-nemodata.png` | 454×68 | Horizontal | PNG | 32 KB | Original | Logotipo oficial de aliado | No (logotipo: proporción fija) | Socios (franja y directorio) |
| `logo-qualitas.png` | 337×451 | Vertical | PNG | 16 KB | Original | Logotipo de aliado o socio | No (logotipo: proporción fija) | Copiado a public/imagenes/logos; sin uso hasta confirmar autorización y ubicación |
| `logo-streamax.png` | 441×55 | Horizontal | PNG | 4 KB | Original | Logotipo de aliado o socio | No (logotipo: proporción fija) | Copiado a public/imagenes/logos; sin uso hasta confirmar autorización y ubicación |
| `logo-telcel.png` | 632×140 | Horizontal | PNG | 42 KB | Original | Logotipo oficial de aliado | No (logotipo: proporción fija) | Socios (franja y directorio) |
| `metamorfosis.gif` | 437×246 | Horizontal | GIF | 1221 KB | Baja | Animación del logotipo (GIF) | Sí: 21:9, 16:9 y 4:3 con object-position al sujeto | No se usa: 1.2 MB y formato GIF; el logotipo se respeta en SVG |

### Material institucional (certificaciones, Academy)

| Archivo | Dimensiones | Orientación | Formato | Peso | Calidad | Contenido | Recorte posible | Uso en V6 (página) |
|---|---|---|---|---|---|---|---|---|
| `iso-9001.webp` | 195×190 | Cuadrada | WEBP | 8 KB | Baja–media resolución | Certificación, reconocimiento o institución | No (logotipo: proporción fija) | Copiado a public/imagenes/logos; sin uso: requiere confirmar vigencia y autorización antes de publicarlo |
| `cesvi.webp` | 461×137 | Horizontal | WEBP | 6 KB | Baja–media resolución | Certificación, reconocimiento o institución | No (logotipo: proporción fija) | Copiado a public/imagenes/logos; sin uso: requiere confirmar vigencia y autorización antes de publicarlo |
| `sspc.webp` | 684×136 | Horizontal | WEBP | 17 KB | Baja–media resolución | Certificación, reconocimiento o institución | No (logotipo: proporción fija) | Copiado a public/imagenes/logos; sin uso: requiere confirmar vigencia y autorización antes de publicarlo |
| `gobierno-mexico.webp` | 365×137 | Horizontal | WEBP | 9 KB | Baja–media resolución | Certificación, reconocimiento o institución | No (logotipo: proporción fija) | Copiado a public/imagenes/logos; sin uso: requiere confirmar vigencia y autorización antes de publicarlo |
| `aseguradoras.webp` | 191×190 | Cuadrada | WEBP | 7 KB | Baja–media resolución | Certificación, reconocimiento o institución | No (logotipo: proporción fija) | Copiado a public/imagenes/logos; sin uso: requiere confirmar vigencia y autorización antes de publicarlo |
| `frost-sullivan.webp` | 1071×982 | Horizontal | WEBP | 57 KB | Baja–media resolución | Certificación, reconocimiento o institución | No (logotipo: proporción fija) | Copiado a public/imagenes/logos; sin uso: requiere confirmar vigencia y autorización antes de publicarlo |
| `cs-academy.webp` | 372×554 | Vertical | WEBP | 35 KB | Original | Recurso de soporte (ZIP de soporte) | No (logotipo: proporción fija) | Páginas de soporte (ya integrado en V5, sin cambios) |
| `enlace-academy-isotipo-azul.png` | 839×660 | Horizontal | PNG | 41 KB | Original | Logotipo de Academy | No (logotipo: proporción fija) | Customer Success (motum-academy-principal-color ya en uso); demás versiones en public/imagenes/academy |
| `enlace-academy-isotipo-blanco-fondo-azul.png` | 1112×1112 | Cuadrada | PNG | 52 KB | Original | Logotipo de Academy | No (logotipo: proporción fija) | Customer Success (motum-academy-principal-color ya en uso); demás versiones en public/imagenes/academy |
| `enlace-academy-principal-blanco.png` | 2292×586 | Horizontal | PNG | 143 KB | Original | Logotipo de Academy | No (logotipo: proporción fija) | Customer Success (motum-academy-principal-color ya en uso); demás versiones en public/imagenes/academy |
| `enlace-academy-principal-color.png` | 2293×586 | Horizontal | PNG | 141 KB | Original | Logotipo de Academy | No (logotipo: proporción fija) | Customer Success (motum-academy-principal-color ya en uso); demás versiones en public/imagenes/academy |
| `enlace-academy-secundario-blanco-fondo-azul.png` | 1113×1112 | Cuadrada | PNG | 51 KB | Original | Logotipo de Academy | No (logotipo: proporción fija) | Customer Success (motum-academy-principal-color ya en uso); demás versiones en public/imagenes/academy |
| `enlace-academy-secundario-color.png` | 1027×844 | Horizontal | PNG | 55 KB | Original | Logotipo de Academy | No (logotipo: proporción fija) | Customer Success (motum-academy-principal-color ya en uso); demás versiones en public/imagenes/academy |
| `motum-academy-isotipo-azul.png` | 410×267 | Horizontal | PNG | 7 KB | Original | Logotipo de Academy | No (logotipo: proporción fija) | Customer Success (motum-academy-principal-color ya en uso); demás versiones en public/imagenes/academy |
| `motum-academy-isotipo-blanco-fondo-azul.png` | 2269×2269 | Cuadrada | PNG | 70 KB | Original | Logotipo de Academy | No (logotipo: proporción fija) | Customer Success (motum-academy-principal-color ya en uso); demás versiones en public/imagenes/academy |
| `motum-academy-principal-blanco-fondo-azul.png` | 2269×2269 | Cuadrada | PNG | 41 KB | Original | Logotipo de Academy | No (logotipo: proporción fija) | Customer Success (motum-academy-principal-color ya en uso); demás versiones en public/imagenes/academy |
| `motum-academy-principal-blanco.png` | 1712×639 | Horizontal | PNG | 29 KB | Original | Logotipo de Academy | No (logotipo: proporción fija) | Customer Success (motum-academy-principal-color ya en uso); demás versiones en public/imagenes/academy |
| `motum-academy-principal-color.png` | 1713×639 | Horizontal | PNG | 29 KB | Original | Logotipo de Academy | No (logotipo: proporción fija) | Customer Success (motum-academy-principal-color ya en uso); demás versiones en public/imagenes/academy |

### Tractocamiones

| Archivo | Dimensiones | Orientación | Formato | Peso | Calidad | Contenido | Recorte posible | Uso en V6 (página) |
|---|---|---|---|---|---|---|---|---|
| `banner-autotransporte-federal.webp` | 2400×1000 | Horizontal | WEBP | 248 KB | Alta (composición); franjas negras laterales recortadas | Tractocamión con caja seca en carretera | Panorámico; admite recorte vertical, no lateral (unidad al centro-derecha) | Inicio (portada) · Industrias (autotransporte, acordeón) |
| `banner-alto-valor.webp` | 2400×1000 | Horizontal | WEBP | 156 KB | Alta | Variante oscura del tractocamión | Panorámico; admite recorte vertical, no lateral (unidad al centro-derecha) | No se usa (repite la composición de autotransporte) |
| `banner-refrigerado.webp` | 2400×1000 | Horizontal | WEBP | 249 KB | Alta | Tractocamión con remolque en carretera | Panorámico; admite recorte vertical, no lateral (unidad al centro-derecha) | Reserva (variante generada; no se usa para no repetir el mismo camión) |
| `reto-robo-foto.webp` | 1400×788 | Horizontal | WEBP | 119 KB | Alta | Tractocamión blanco con marcador de ubicación | Sí: 21:9, 16:9 y 4:3 con object-position al sujeto | Industrias (carga de alto valor) |
| `reto-robo-foto.jpg` | 1536×1024 | Horizontal | JPEG | 261 KB | Alta | Mismo motivo en JPG | Sí: 21:9, 16:9 y 4:3 con object-position al sujeto | No se usa (duplicado del WebP) |
| `camion-motum.png` | 3456×1152 | Horizontal | PNG | 6586 KB | Alta, pero recorte | Recorte para composición sobre fondo gris | Panorámico; admite recorte vertical, no lateral (unidad al centro-derecha) | No se usa: son piezas de ilustración para escenas; como fotografía editorial pierden contexto |
| `camion-trailer.webp` | 1600×393 | Horizontal | WEBP | 90 KB | Media | Recorte de unidad o escena sin fondo | Panorámico; admite recorte vertical, no lateral (unidad al centro-derecha) | No se usa: recortes pensados para composiciones del Inicio anterior |
| `reto-remolques.webp` | 1000×246 | Horizontal | WEBP | 39 KB | Media | Recorte de unidad o escena sin fondo | Panorámico; admite recorte vertical, no lateral (unidad al centro-derecha) | No se usa: recortes pensados para composiciones del Inicio anterior |

### Vehículos de reparto y flota mixta

| Archivo | Dimensiones | Orientación | Formato | Peso | Calidad | Contenido | Recorte posible | Uso en V6 (página) |
|---|---|---|---|---|---|---|---|---|
| `banner-reparto.webp` | 2400×1000 | Horizontal | WEBP | 266 KB | Alta; franjas recortadas | Camión de reparto en carretera | Panorámico; admite recorte vertical, no lateral (unidad al centro-derecha) | Industrias (reparto) |
| `banner-flota-mixta.webp` | 2400×1000 | Horizontal | WEBP | 272 KB | Alta; franjas recortadas | Tractocamión y camión de reparto | Panorámico; admite recorte vertical, no lateral (unidad al centro-derecha) | Industrias (flota mixta) |
| `camion-caja.webp` | 898×426 | Horizontal | WEBP | 33 KB | Media | Recorte de unidad o escena sin fondo | Sí: 21:9, 16:9 y 4:3 con object-position al sujeto | No se usa: recortes pensados para composiciones del Inicio anterior |
| `suv-interceptor.png` | 2720×1530 | Horizontal | PNG | 5952 KB | Alta, pero recorte | Recorte para composición sobre fondo gris | Sí: 21:9, 16:9 y 4:3 con object-position al sujeto | No se usa: son piezas de ilustración para escenas; como fotografía editorial pierden contexto |

### Refrigerado y carga

| Archivo | Dimensiones | Orientación | Formato | Peso | Calidad | Contenido | Recorte posible | Uso en V6 (página) |
|---|---|---|---|---|---|---|---|---|
| `reto-remolques-foto.webp` | 1400×788 | Horizontal | WEBP | 107 KB | Alta | Interior de caja refrigerada a −18 °C | Sí: 21:9, 16:9 y 4:3 con object-position al sujeto | Industrias (refrigerado) |

### Operadores

| Archivo | Dimensiones | Orientación | Formato | Peso | Calidad | Contenido | Recorte posible | Uso en V6 (página) |
|---|---|---|---|---|---|---|---|---|
| `reto-seguridad-foto.webp` | 1670×941 | Horizontal | WEBP | 76 KB | Media-alta | Cámara de cabina con detección del operador | Sí: 21:9, 16:9 y 4:3 con object-position al sujeto | Industrias (transporte de pasajeros, seguridad del operador) |

### Tecnología

| Archivo | Dimensiones | Orientación | Formato | Peso | Calidad | Contenido | Recorte posible | Uso en V6 (página) |
|---|---|---|---|---|---|---|---|---|
| `reto-combustible-foto.webp` | 1671×941 | Horizontal | WEBP | 165 KB | Alta; franja superior recortada | Tablero con indicadores de consumo | Sí: 21:9, 16:9 y 4:3 con object-position al sujeto | Tecnología (portada) |
| `reto-combustible.webp` | 900×260 | Horizontal | WEBP | 38 KB | Media | Recorte de unidad o escena sin fondo | Panorámico; admite recorte vertical, no lateral (unidad al centro-derecha) | No se usa: recortes pensados para composiciones del Inicio anterior |
| `llanta-motum.png` | 2048×2048 | Cuadrada | PNG | 10394 KB | Alta, pero recorte | Recorte para composición sobre fondo gris | Sí: 1:1 y 4:3 | No se usa: son piezas de ilustración para escenas; como fotografía editorial pierden contexto |

### Monitoreo

| Archivo | Dimensiones | Orientación | Formato | Peso | Calidad | Contenido | Recorte posible | Uso en V6 (página) |
|---|---|---|---|---|---|---|---|---|
| `cim-servicio-1.webp` | 480×440 | Horizontal | WEBP | 30 KB | Media (480 px) | Mapa de configuración (capa 1) | Sí: 1:1 y 4:3 | Centro de Inteligencia (recorrido) |
| `cim-servicio-2.webp` | 480×440 | Horizontal | WEBP | 39 KB | Media (480 px) | Capa 2: técnico en pruebas | Sí: 1:1 y 4:3 | Centro de Inteligencia (recorrido) |
| `cim-servicio-3.webp` | 480×440 | Horizontal | WEBP | 40 KB | Media (480 px) | Capa 3: avisos de ajustes | Sí: 1:1 y 4:3 | Centro de Inteligencia (recorrido) |
| `cim-servicio-4.webp` | 480×440 | Horizontal | WEBP | 49 KB | Media (480 px) | Capa 4: unidad en evento | Sí: 1:1 y 4:3 | Centro de Inteligencia (recorrido) |
| `cim-servicio-5.webp` | 480×440 | Horizontal | WEBP | 49 KB | Media (480 px) | Capa 5: reporte técnico | Sí: 1:1 y 4:3 | Centro de Inteligencia (recorrido) |
| `cim-portada.webp` | 969×529 | Horizontal | WEBP | 40 KB | Original | Recurso de soporte (ZIP de soporte) | Sí: 21:9, 16:9 y 4:3 con object-position al sujeto | Páginas de soporte (ya integrado en V5, sin cambios) |
| `cim-reaccion.webp` | 358×548 | Vertical | WEBP | 15 KB | Original | Recurso de soporte (ZIP de soporte) | Solo vertical (4:5, 3:4) | Páginas de soporte (ya integrado en V5, sin cambios) |
| `cim-almacen.webp` | 1084×266 | Horizontal | WEBP | 18 KB | Original | Recurso de soporte (ZIP de soporte) | Panorámico; admite recorte vertical, no lateral (unidad al centro-derecha) | Páginas de soporte (ya integrado en V5, sin cambios) |
| `cim-mapa-robos.svg` | vectorial | — | SVG | 33 KB | Original | Recurso de soporte (ZIP de soporte) | No (logotipo: proporción fija) | Páginas de soporte (ya integrado en V5, sin cambios) |
| `mapa-puntos.svg` | vectorial | — | SVG | 20 KB | Original | Recurso de soporte (ZIP de soporte) | No (logotipo: proporción fija) | Páginas de soporte (ya integrado en V5, sin cambios) |

### Personal técnico

| Archivo | Dimensiones | Orientación | Formato | Peso | Calidad | Contenido | Recorte posible | Uso en V6 (página) |
|---|---|---|---|---|---|---|---|---|
| `instalacion.webp` | 1536×1024 | Horizontal | PNG | 2055 KB | Alta | Técnico con tableta en la cabina | Sí: 21:9, 16:9 y 4:3 con object-position al sujeto | Biblioteca (servicio técnico); el soporte conserva st-portada del ZIP original |
| `st-portada.webp` | 1695×900 | Horizontal | WEBP | 84 KB | Original | Recurso de soporte (ZIP de soporte) | Sí: 21:9, 16:9 y 4:3 con object-position al sujeto | Páginas de soporte (ya integrado en V5, sin cambios) |
| `st-tecnico.webp` | 920×860 | Horizontal | WEBP | 54 KB | Original | Recurso de soporte (ZIP de soporte) | Sí: 1:1 y 4:3 | Páginas de soporte (ya integrado en V5, sin cambios) |

### Atención y clientes (soporte)

| Archivo | Dimensiones | Orientación | Formato | Peso | Calidad | Contenido | Recorte posible | Uso en V6 (página) |
|---|---|---|---|---|---|---|---|---|
| `csm-portada.webp` | 1549×900 | Horizontal | WEBP | 91 KB | Original | Recurso de soporte (ZIP de soporte) | Sí: 21:9, 16:9 y 4:3 con object-position al sujeto | Páginas de soporte (ya integrado en V5, sin cambios) |
| `csm-atencion.webp` | 1184×1108 | Horizontal | WEBP | 98 KB | Original | Recurso de soporte (ZIP de soporte) | Sí: 1:1 y 4:3 | Páginas de soporte (ya integrado en V5, sin cambios) |
| `csm-telefono.webp` | 720×1206 | Vertical | WEBP | 93 KB | Original | Recurso de soporte (ZIP de soporte) | Solo vertical (4:5, 3:4) | Páginas de soporte (ya integrado en V5, sin cambios) |
| `csm-capacitacion.webp` | 1200×978 | Horizontal | WEBP | 150 KB | Original | Recurso de soporte (ZIP de soporte) | Sí: 1:1 y 4:3 | Páginas de soporte (ya integrado en V5, sin cambios) |
| `cs-portada.webp` | 1542×900 | Horizontal | WEBP | 68 KB | Original | Recurso de soporte (ZIP de soporte) | Sí: 21:9, 16:9 y 4:3 con object-position al sujeto | Páginas de soporte (ya integrado en V5, sin cambios) |
| `cs-academy.webp` | 372×554 | Vertical | WEBP | 35 KB | Original | Recurso de soporte (ZIP de soporte) | No (logotipo: proporción fija) | Páginas de soporte (ya integrado en V5, sin cambios) |
| `hero-poster.webp` | 1920×1080 | Horizontal | WEBP | 26 KB | Baja (26 KB, se ve suave) | Sesión de trabajo con el equipo | Sí: 21:9, 16:9 y 4:3 con object-position al sujeto | Biblioteca (capacitación) |
| `socios-hero.jpg` | 2400×1600 | Horizontal | JPEG | 360 KB | Alta | Sesión con aliados | Sí: 21:9, 16:9 y 4:3 con object-position al sujeto | Socios (portada) |

### Instalaciones y equipo MOTUM

| Archivo | Dimensiones | Orientación | Formato | Peso | Calidad | Contenido | Recorte posible | Uso en V6 (página) |
|---|---|---|---|---|---|---|---|---|
| `nosotros-hero.jpg` | 3643×2049 | Horizontal | JPEG | 6509 KB | Muy alta (6.5 MB); variantes WebP | Equipo MOTUM completo en jardín | Sí: 21:9, 16:9 y 4:3 con object-position al sujeto | Nosotros (ya en uso como nosotros-hero.webp) |
| `nosotros-equipo.jpg` | 1418×945 | Horizontal | JPEG | 301 KB | Alta | Ingenieros en laboratorio | Sí: 21:9, 16:9 y 4:3 con object-position al sujeto | Nosotros (ya en uso) |
| `nosotros-cultura.jpg` | 1662×946 | Horizontal | JPEG | 226 KB | Alta | Equipo en oficina | Sí: 21:9, 16:9 y 4:3 con object-position al sujeto | Nosotros (ya en uso) |
| `no.jpg` | 2592×1456 | Horizontal | JPEG | 1313 KB | Alta | Equipo frente a las instalaciones de MOTUM | Sí: 21:9, 16:9 y 4:3 con object-position al sujeto | Innovación · Orizaba Valley |
| `almacen-motum.png` | 2848×1600 | Horizontal | PNG | 4391 KB | Alta, pero recorte | Recorte para composición sobre fondo gris | Sí: 21:9, 16:9 y 4:3 con object-position al sujeto | No se usa: son piezas de ilustración para escenas; como fotografía editorial pierden contexto |

### Escenas y recortes para ilustración

| Archivo | Dimensiones | Orientación | Formato | Peso | Calidad | Contenido | Recorte posible | Uso en V6 (página) |
|---|---|---|---|---|---|---|---|---|
| `accidente-pipa.png` | 2720×1530 | Horizontal | PNG | 7670 KB | Alta, pero recorte | Recorte para composición sobre fondo gris | Sí: 21:9, 16:9 y 4:3 con object-position al sujeto | No se usa: son piezas de ilustración para escenas; como fotografía editorial pierden contexto |
| `gasolinera-motum.png` | 2720×1530 | Horizontal | PNG | 7955 KB | Alta, pero recorte | Recorte para composición sobre fondo gris | Sí: 21:9, 16:9 y 4:3 con object-position al sujeto | No se usa: son piezas de ilustración para escenas; como fotografía editorial pierden contexto |
| `ladron-interceptor.png` | 1752×2336 | Vertical | PNG | 6215 KB | Alta, pero recorte | Recorte para composición sobre fondo gris | Solo vertical (4:5, 3:4) | No se usa: son piezas de ilustración para escenas; como fotografía editorial pierden contexto |
| `torre-ania.png` | 1530×2720 | Vertical | PNG | 6272 KB | Alta, pero recorte | Recorte para composición sobre fondo gris | Solo vertical (4:5, 3:4) | No se usa: son piezas de ilustración para escenas; como fotografía editorial pierden contexto |
| `reto-robo.webp` | 520×1099 | Vertical | WEBP | 53 KB | Media | Recorte de unidad o escena sin fondo | Solo vertical (4:5, 3:4) | No se usa: recortes pensados para composiciones del Inicio anterior |
| `fondo-carretera-motum.jpg` | 3061×1312 | Horizontal | WEBP | 723 KB | Alta | Carretera sin unidades | Panorámico; admite recorte vertical, no lateral (unidad al centro-derecha) | Ya presente en el repositorio |
| `fondo-carretera.png` | 3061×1312 | Horizontal | JPEG | 2679 KB | Alta | Carretera sin unidades (PNG pesado) | Panorámico; admite recorte vertical, no lateral (unidad al centro-derecha) | No se usa (duplicado pesado) |

## 8.2 Recursos que ya existían en el repositorio

Revisión de `public/imagenes/` (sin las carpetas `v6/`, `logos/` ni variantes generadas en esta fase). «Referencias» cuenta en cuántas páginas, estilos o scripts aparece el archivo.

| Archivo | Dimensiones | Peso | Referencias | Estado |
|---|---|---|---|---|
| `imagenes/Dise#U00f1o sin t#U00edtulo (1).svg` | vectorial | 1 KB | 0 | Sin referencias (candidato a limpieza en otra fase; no se borra sin confirmar) |
| `imagenes/Dise#U00f1o sin t#U00edtulo (2).svg` | vectorial | 1 KB | 0 | Sin referencias (candidato a limpieza en otra fase; no se borra sin confirmar) |
| `imagenes/Dise#U00f1o sin t#U00edtulo (3).svg` | vectorial | 1 KB | 0 | Sin referencias (candidato a limpieza en otra fase; no se borra sin confirmar) |
| `imagenes/Dise#U00f1o sin t#U00edtulo (4).svg` | vectorial | 3 KB | 0 | Sin referencias (candidato a limpieza en otra fase; no se borra sin confirmar) |
| `imagenes/Logo-motum.png` | 1913×859 | 141 KB | 2 | En uso |
| `imagenes/Logo-motum.svg` | vectorial | 124 KB | 5 | En uso |
| `imagenes/README_IMAGENES.txt` | vectorial | 0 KB | 0 | Sin referencias (candidato a limpieza en otra fase; no se borra sin confirmar) |
| `imagenes/academy/enlace-academy-principal-blanco.png` | 2292×586 | 143 KB | 0 | Sin referencias (candidato a limpieza en otra fase; no se borra sin confirmar) |
| `imagenes/academy/enlace-academy-principal-color.png` | 2293×586 | 141 KB | 0 | Sin referencias (candidato a limpieza en otra fase; no se borra sin confirmar) |
| `imagenes/academy/motum-academy-principal-blanco.png` | 1712×639 | 29 KB | 0 | Sin referencias (candidato a limpieza en otra fase; no se borra sin confirmar) |
| `imagenes/academy/motum-academy-principal-color.png` | 1713×639 | 29 KB | 1 | En uso |
| `imagenes/accidente-pipa.webp` | 1800×1012 | 83 KB | 1 | En uso |
| `imagenes/almacen-motum.webp` | 1800×1011 | 99 KB | 1 | En uso |
| `imagenes/camion-motum.webp` | 2200×733 | 148 KB | 1 | En uso |
| `imagenes/enlace-jossua.docx` | vectorial | 178 KB | 0 | Sin referencias (candidato a limpieza en otra fase; no se borra sin confirmar) |
| `imagenes/enlace-prueba-dos.docx` | vectorial | 407 KB | 0 | Sin referencias (candidato a limpieza en otra fase; no se borra sin confirmar) |
| `imagenes/fondo-carretera-motum.jpg` | 3061×1312 | 723 KB | 1 | En uso |
| `imagenes/gasolinera-motum.webp` | 1800×1012 | 101 KB | 1 | En uso |
| `imagenes/home/hero-poster.webp` | 1920×823 | 216 KB | 0 | Sin referencias (candidato a limpieza en otra fase; no se borra sin confirmar) |
| `imagenes/home/instalacion.webp` | 1200×800 | 71 KB | 0 | Sin referencias (candidato a limpieza en otra fase; no se borra sin confirmar) |
| `imagenes/home/reto-combustible-foto.webp` | 1400×788 | 144 KB | 0 | Sin referencias (candidato a limpieza en otra fase; no se borra sin confirmar) |
| `imagenes/home/reto-remolques-foto.webp` | 1400×788 | 107 KB | 0 | Sin referencias (candidato a limpieza en otra fase; no se borra sin confirmar) |
| `imagenes/home/reto-robo-foto.webp` | 1400×788 | 119 KB | 0 | Sin referencias (candidato a limpieza en otra fase; no se borra sin confirmar) |
| `imagenes/home/reto-seguridad-foto.webp` | 1400×788 | 102 KB | 0 | Sin referencias (candidato a limpieza en otra fase; no se borra sin confirmar) |
| `imagenes/ladron-interceptor.webp` | 1350×1800 | 119 KB | 1 | En uso |
| `imagenes/llanta-motum.webp` | 1600×1600 | 1032 KB | 1 | En uso |
| `imagenes/logo-ania.png` | 2000×984 | 108 KB | 12 | En uso |
| `imagenes/nosotros-cultura.webp` | 2200×1467 | 206 KB | 1 | En uso |
| `imagenes/nosotros-equipo.webp` | 1920×1280 | 176 KB | 2 | En uso |
| `imagenes/nosotros-hero.webp` | 2200×1237 | 1039 KB | 1 | En uso |
| `imagenes/productos/equipo-temporal.webp` | 433×425 | 19 KB | 2 | En uso |
| `imagenes/productos/operaciones/banner-alto-valor.webp` | 2400×1000 | 156 KB | 0 | Sin referencias (candidato a limpieza en otra fase; no se borra sin confirmar) |
| `imagenes/productos/operaciones/banner-autotransporte-federal.webp` | 2400×1000 | 248 KB | 0 | Sin referencias (candidato a limpieza en otra fase; no se borra sin confirmar) |
| `imagenes/productos/operaciones/banner-refrigerado.webp` | 2400×1000 | 249 KB | 0 | Sin referencias (candidato a limpieza en otra fase; no se borra sin confirmar) |
| `imagenes/soporte/cim-almacen.webp` | 1084×266 | 18 KB | 1 | En uso |
| `imagenes/soporte/cim-mapa-robos.svg` | vectorial | 33 KB | 1 | En uso |
| `imagenes/soporte/cim-portada.webp` | 969×529 | 40 KB | 2 | En uso |
| `imagenes/soporte/cim-reaccion.webp` | 358×548 | 15 KB | 1 | En uso |
| `imagenes/soporte/cim-servicio-1.webp` | 480×440 | 30 KB | 1 | En uso |
| `imagenes/soporte/cim-servicio-2.webp` | 480×440 | 39 KB | 1 | En uso |
| `imagenes/soporte/cim-servicio-3.webp` | 480×440 | 40 KB | 1 | En uso |
| `imagenes/soporte/cim-servicio-4.webp` | 480×440 | 49 KB | 1 | En uso |
| `imagenes/soporte/cim-servicio-5.webp` | 480×440 | 49 KB | 1 | En uso |
| `imagenes/soporte/cs-academy.webp` | 372×554 | 35 KB | 1 | En uso |
| `imagenes/soporte/cs-portada.webp` | 1542×900 | 68 KB | 2 | En uso |
| `imagenes/soporte/csm-atencion.webp` | 1184×1108 | 98 KB | 1 | En uso |
| `imagenes/soporte/csm-capacitacion.webp` | 1200×978 | 150 KB | 1 | En uso |
| `imagenes/soporte/csm-portada.webp` | 1549×900 | 91 KB | 2 | En uso |
| `imagenes/soporte/csm-telefono.webp` | 720×1206 | 93 KB | 1 | En uso |
| `imagenes/soporte/mapa-puntos.svg` | vectorial | 20 KB | 1 | En uso |
| `imagenes/soporte/st-portada.webp` | 1695×900 | 84 KB | 2 | En uso |
| `imagenes/soporte/st-tecnico.webp` | 920×860 | 54 KB | 1 | En uso |
| `imagenes/suv-interceptor.webp` | 1800×1012 | 94 KB | 1 | En uso |
| `imagenes/torre-ania.webp` | 1012×1800 | 89 KB | 1 | En uso |
| `imagenes/v4/tracto-portada.webp` | 1600×900 | 22 KB | 2 | En uso |

## 9. Pendientes que dependen de recursos externos

1. **Fotografías de Construcción, Transporte de pasajeros (autobús) y Utilitarios.** El ZIP no incluye unidades de esas operaciones; Construcción y Utilitarios usan composición tipográfica y Pasajeros usa la cámara de cabina con el operador. No se usaron imágenes al azar.
2. **Reproducción real del video desde Drive** en el sitio publicado (ver sección 7).
3. **Autorización de uso** de los logotipos de Quálitas, Daimler Truck y Streamax, y de las certificaciones o reconocimientos (ISO 9001, CESVI, SSPC, Gobierno de México, aseguradoras y Frost & Sullivan): están en la biblioteca, pero no se publicaron porque su vigencia y el permiso de uso no están confirmados.
4. **Fotografías de producto** (equipos): el catálogo sigue sin imágenes de producto, como se pidió.
5. Transcripción literal de las grabaciones de bienvenida (pendiente desde V5).
6. **Blog:** verificar con su fuente las cifras de los avances de artículos («hasta 68 % los siniestros», «40 % del costo operativo»); si no hay respaldo, retirarlas.
