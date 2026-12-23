# MOTUM · Segunda entrega de cambios por secciones

Rama `feat/motum-segunda-entrega`, creada desde `main` en `043d7f5` (después de la PR #12). Solo se tocaron los puntos pedidos.

## Home

### 2.1 · Video institucional nuevo · pendiente

HOME.mp4 (Drive `1MdIU5N40jN3YhCXR1c1OfwIrYVn68bpq`, 47.6 MB) no se pudo descargar desde este entorno, por dos razones:
- El archivo no está compartido públicamente: Drive responde 302 hacia el inicio de sesión de Google.
- El conector de Google Drive solo descarga archivos de hasta 10 MB.

No se tocó el video actual ni se inventó otro. En cuanto el archivo esté disponible (acceso «Cualquier persona con el enlace» o adjunto), se prepara como el de V9:
1. Copias web de 1080p y 720p, sin audio y con inicio rápido.
2. Póster con un fotograma del video nuevo.
3. Actualización de `public/videos/portada.json`.

### 2.2 · Ruedas del tractocamión blanco (capítulos 02–07)

Auditoría con la geometría real del GLB (vértices decodificados de Meshopt) y del ZIP original `Modelo_3D_tracto_con_remolque.zip` (SHA-256 `1b7dd32d…5542`).

**Causas encontradas**

| Causa | Efecto |
|---|---|
| Al separar las ruedas por eje, un triángulo entraba si su centroide caía dentro del círculo. Así entraban fragmentos de piezas vecinas (257 triángulos, más triángulos largos del chasis con el mismo material). La compresión (cuantización por malla) vuelve a centrar cada malla en su caja y movía el pivote con ella. | Ejes 4 y 5 del remolque: pivote a 0.67 m del eje real, en el mismo punto para ambos. Las ruedas giraban en círculo alrededor de ese punto. Eje delantero: pivote 6.6 cm por encima del eje (bamboleo). |
| Radios fijos aproximados (`r × 0.97`) en lugar de medidos. | Eje delantero declarado de 0.571 m contra 0.569 m reales, más la contaminación del pivote. Remolque, 0.552 m contra 0.553 m. |
| El giro dependía de una velocidad simulada, no del recorrido real. La unidad se desplaza hasta 16 m al entrar en la portada (y hacia atrás al regresar), y ese desplazamiento no hacía girar las ruedas. | Patinaba al entrar o retroceder. Además daba saltos con el scroll rápido o la navegación directa. |

**Correcciones**

- `scripts/modelo-conectividad/preparar.mjs`:
  - Mide el círculo real de la llanta de cada eje: medición iterativa de los vértices de llanta cercanos al círculo; el radio es el diámetro vertical, el que toca el piso.
  - Una pieza entra a la rueda solo si sus tres vértices están dentro del radio medido (+2 %); los fragmentos vuelven a la carrocería fija.
  - Verifica el archivo final: para cada rueda, pivote = centro de la geometría, radio declarado = radio de la llanta y llanta tocando el piso, todo a menos de 1 cm. Si algo falla, el script se detiene.
- `public/modelos/tracto-conectividad.glb` regenerado desde el ZIP original con ese script:
  - Mismos 345,252 triángulos, materiales, anclas (coordenadas idénticas) y escala.
  - Ruedas: ejes 1–3 con radio 0.569 m y ejes 4–5 con 0.553 m, pivotes a menos de 1 mm del centro.
- `src/js/home/escenario-3d.js`:
  - Cada rueda gira `recorrido / radio`. El recorrido es el avance del asfalto más el desplazamiento real de la unidad en el cuadro.
  - Sentido coherente: frente +X, giro sobre −Z; al retroceder, giran al revés.
  - La entrada de la unidad tiene inercia y un tope de 22 m/s, así que no salta.
  - Con movimiento reducido las ruedas no giran.
  - El ángulo se mantiene en [0, 2π).
  - Ya no se giran las ruedas de la composición azul, que nunca se dibuja.
- Se conservan cámaras, anclas, efectos, puntos interactivos y geometría. El asfalto ya avanzaba exactamente `avance` metros (mosaico de 24 m) y no se cambió.

Resultado medido en la página (prueba `ruedas_e2`):
- Centro geométrico de cada rueda a < 1 cm de su pivote mientras gira.
- Sin derrape (< 2 mm) en ida, regreso, navegación directa y scroll rápido.
- Giro contrario al retroceder.

### 2.3 · 04 · Prevención de riesgos: selección directa

- Cada número (y su título) se puede elegir con clic, toque o teclado (Tab, Enter y Espacio).
- El scroll sigue siendo la única fuente del paso activo: elegir un número lleva la página al punto del capítulo donde ese paso está activo. Así, selección y scroll no se separan y no hay scroll-jacking.
- Si el visitante desplaza por su cuenta, manda el visitante.
- El indicador activo es el existente (`aria-current="step"`), con foco visible.
- Los seis pasos y sus textos no cambiaron.

Archivos: `src/js/home/inicio-v4.js` y `src/styles/home-v4.css`.

### 2.4 · 05 · Reducción de incidentes: videos

| Elemento | Video | Copia web |
|---|---|---|
| «Cámara de camino · ADAS» | Drive `1F18sCFavtXtNdVc_fCY-f0BvzUdvhSRp` («Copia de 1.mp4», 1280×720, 73 s, 15 MB) | `videos/adas-720.mp4` (5.8 MB) y `videos/adas-480.mp4` (2.3 MB), H.264 sin audio, inicio rápido; póster `imagenes/entrega-2/adas-poster-*.webp` |
| «Cámara de cabina» | Drive `1Szyu5pIC39W9nZcNO53rRxNOc6U26dVy` (CAMARAS.mp4) | Se reutiliza `videos/camaras-720.mp4` de la Entrega 1: el archivo de Drive es idéntico byte a byte (SHA-256 `542f7eaa…542e`) |

- Se reproducen silenciados y en bucle cuando están a la vista, y se pausan fuera de ella.
- Con movimiento reducido o ahorro de datos queda el fotograma con controles.
- Proporción original 16:9.
- Se reutiliza `src/js/soluciones/video-seccion.js`.

## Nosotros → Somos MOTUM

El ZIP `MOTUM_Nosotros_Descarga_Selectiva` no trae los archivos: trae un script que los descarga del repositorio público `franciscorodriguez55/motum`, fijado al commit `a14deb5`.
- Se descargaron los mismos 32 archivos de su lista con `curl` (el script de PowerShell no se ejecutó). Todos respondieron 200 con el tipo real.
- Se revisaron todos.

| Material | Uso |
|---|---|
| `nosotros.html` | Nueva página completa. Secciones: animación (2000–2013, misión, visión y valores), «Así transformamos datos en decisiones rentables», reconocimiento Frost & Sullivan, presentación, propósito, especialistas, certificaciones, cultura, normativas, blindaje regulatorio y cierre. |
| `src/styles/nosotros-respaldo.css` | Agregado. |
| `motum-theme.css`, `main.js`, `header.html`, `footer.html` y demás scripts | No se usan: el sitio conserva sus propios encabezado, pie, menú y scripts compartidos. La página solo necesita dos clases globales y variables idénticas en ambos temas. |
| Fotos `nosotros-equipo.jpg` y `nosotros-cultura.jpg` | Convertidas a WebP en `imagenes/nosotros/` (1418 y 1662 px, más versiones de 960 px). |
| `nosotros-hero.jpg` | Es la misma foto que el `nosotros-hero.webp` ya optimizado del sitio: se reutiliza. |
| 6 logotipos de certificaciones | `imagenes/certificaciones/` (ya venían en WebP). |
| `Logo-motum.svg` / `.png`, `logo-ania.png` | El logotipo se ve igual que el del sitio, que es compartido con el encabezado y el pie: se conserva el del sitio. |
| 4 piezas «Diseño sin título (1–4).svg» | Idénticas a las del sitio. Se agregaron como `brand-piece-1…4.svg`, el nombre que la página carga primero: los archivos del sitio tienen el nombre codificado y no cargaban. |
| Isotipos de Motum Academy | No los usa esta página. |

Rutas absolutas `/imagenes/…` pasadas a relativas para GitHub Pages.

**Hojas compartidas.** La página conserva `sistema.css`, la hoja compartida del sitio que ya cargaba antes. Sin ella pasaban dos cosas:
1. El encabezado y el pie de Somos MOTUM perdían parte de su estilo compartido.
2. Vite separaba `sistema.css` en otro archivo y lo cargaba después de la hoja propia de cada página. Eso alteraba la cascada en las demás páginas; por ejemplo, el titular de «Esencia» en ANIA crecía de 70 a 89 px.

Con ella:
- Las demás páginas reciben exactamente los mismos CSS que en `main`, con los mismos nombres y huellas.
- El encabezado y el pie de Somos MOTUM son idénticos a los de `main`.
- La única diferencia visible en el contenido del material son dos ajustes globales del sitio: las etiquetas «pill» van en Poppins y los títulos llevan −0.015 em de interletrado.

Otros ajustes: `<main id="contenido">`, destino del enlace «Saltar al contenido» del encabezado compartido, y `main { overflow-x: clip }`. Esta regla recorta los párrafos que entran desde la derecha, igual que ya hacía la regla del `body` del material.

**Decisión de contenido.** El material nuevo contradice el contenido anterior. Trae los años 2000–2013 y «2011 · Nace Motum», y ya no trae «De TECNOMOTUM a MOTUM» ni el XV aniversario. Entregas anteriores habían retirado esos años por no estar confirmados. Siguiendo la indicación de usar solo el material nuevo, se publicó tal cual, y las pruebas que exigían la versión anterior se actualizaron al contenido nuevo.

## Cotizar → Configura tu unidad

- Al entrar, la primera etapa es «1. Solicitar propuesta», con los mismos campos, validaciones y envío.
- El botón «Volver a la configuración 3D» pasa a ser «Continuar a configurar tu unidad». Para continuar se piden los datos obligatorios y un correo válido.
- La segunda etapa es el configurador completo, sin cambios: modelo, equipos, modos, vistas, fichas, indicadores y comparación.
- «Cotizar esta configuración» regresa a la solicitud con la selección en el resumen.
- Los datos no se pierden al ir y volver.
- Las pestañas se identifican por nombre: `#solicitar` y `?producto=` siguen funcionando.

Archivos: `cotizador.html` y `src/js/scene-cotizador.js`.

## ANIA

En `ania.html` se quitaron exactamente:
1. La frase de Presencia: «En la interfaz, la presencia también muestra atención…».
2. La sección «Identidad de voz».
3. La sección «Aplicaciones».

No cambió ningún otro archivo de ANIA: motor de voz, presencia, demostración, estilos, bienvenida y grabaciones son idénticos a `main`. `ania-pagina.js` ya ignoraba la ausencia del comparador de la sección retirada.

## Pruebas

- `pruebas-e2e/e2e_e2.py`, renombrado desde `e2e_e1.py` con su historial. Agrega `medios_e2`, `ruedas_e2`, `pasos_e2`, `camaras_e2`, `nosotros_e2`, `cotizar_e2` y `ania_e2`.
- Ajustes a pruebas existentes por cambios pedidos:
  - Somos MOTUM pasa al contenido del material.
  - La integridad de ANIA acepta solo los tres cambios autorizados en `ania.html`.
  - El giro de ruedas se mide con el recorrido sin envolver.
  - En la prueba de Somos MOTUM en ventana de 390 px, el desborde se mide como desplazamiento horizontal real. El SVG de la animación sobresale dentro de su contenedor recortado y el navegador cuenta ese ancho, pero la página no se puede desplazar de lado.
- `pruebas-e2e/e2e.py` (configurador 3D): cada prueba entra por la solicitud y continúa a la configuración. La recarga usa la misma URL con referer interno: sin él, la bienvenida obligatoria se abre encima, comportamiento previo.

Resultados: ver `pruebas-e2e/LEEME.md` y el PR.

## Limitaciones

- **Video de Home (2.1) pendiente**, por el acceso al archivo de Drive (ver arriba).
- **Formulario de Cotizar.** El envío conserva su mecanismo actual: confirmación en pantalla, con la nota «PENDIENTE: conectar al CRM». No se conectó ningún servicio.

## Correcciones de la revisión del PR #13

1. **Cotizar · modificación después de un envío** (`src/js/scene-cotizador.js`).
   - Al enviar, se guarda la configuración incluida en la solicitud.
   - Si después la configuración cambia, el formulario vuelve a mostrarse con los mismos datos (no se llama a `reset()`) y se retira la confirmación anterior, con la presencia de Ania de vuelta en reposo.
   - El resumen y el campo oculto de la configuración reflejan el cambio.
   - Ir a la configuración y volver sin cambiar nada conserva la confirmación.
2. **Leyenda de 05** (`index.html`). La nota de ilustración se sustituyó por «Imágenes captadas por las cámaras de MOTUM para ejemplificar la detección de riesgos en carretera y cabina.»
3. **Historia de MOTUM** sin cambios adicionales hasta que se valide el contenido.
4. **Pruebas nuevas** (`cotizar_envio_e2`, escritorio 1440 y móvil 390):
   - sin datos no se envía;
   - el envío incluye la configuración elegida y muestra la confirmación;
   - ir y volver sin cambios la conserva;
   - al modificar la configuración vuelve el formulario sin confirmación y con los datos intactos;
   - el resumen refleja el cambio;
   - se puede reenviar con la configuración actual;
   - sin errores de JavaScript.

   `camaras_e2` comprueba la leyenda nueva.

## 6 · Identidad digital, SEO y metadatos

Se integró después de que el PR #13 se fusionara (`b6c1557`), sobre la misma rama.

| Recurso de Drive | Archivo original | SHA-256 | Copias del sitio |
|---|---|---|---|
| `1s27VFvXmGTRzQ-H9TyZkeJLl4tWOpaka` | «Logotipo MOTUM azul marino sobre franja blanca.png», 2170 × 725, 702,681 bytes | `592b854a…60e6` | `public/imagenes/social/motum-og-1200x630.png` (1200 × 630, 113 KB) |
| `1zXj3NLxGh8aU4_TytgEUN_33SxaTL8BW` | «Favicons.png», 3424 × 1599, 57,234 bytes | `eebb5ea0…e82e` | `public/favicon.ico` (16, 32 y 48), `public/favicon/motum-32.png`, `motum-192.png` y `motum-apple-180.png` |

Nombre y tamaño coinciden con los que informa Drive.

- **Imagen para compartir.** Escala uniforme y contenido centrado sobre blanco; no se deformó ni se recortó ningún elemento.
- **Favicon.** El original es azul marino con fondo transparente y casi no se ve en pestañas oscuras: se colocó sobre un fondo blanco. El isotipo conserva forma, color y proporción.
- **`src/partials/identidad.html`.** Única fuente del favicon, `og:image*` y Twitter Card; lo cargan las 19 páginas. La dirección de la imagen es absoluta, como exigen las redes: si cambia el dominio del sitio, se actualiza ahí.
- **Home.** Texto institucional exacto (en dos líneas) en `description`, `og:description` y `twitter:description`.
- **Páginas internas.** Conservan su descripción. Se agregaron `og:title` y `og:description` con su mismo título y descripción. No tenían descripción, y no se inventó: `articulo`, `blog`, `cotizador`, `nosotros`, `socios` y `soluciones`.
- **ANIA.** En `ania.html` solo cambió la línea del icono de pestaña, por el bloque compartido. Su icono de marca sigue en `public/marca/`.
- **Manifiesto.** El sitio no tiene; no se creó uno.
- **Pruebas.** `identidad_e2`. La integridad de ANIA se compara ahora con `043d7f5` (antes de la entrega), porque `main` ya incluye el PR #13. La prueba V7 que buscaba la cobertura geográfica en la metadescripción comprueba ahora el texto institucional.
