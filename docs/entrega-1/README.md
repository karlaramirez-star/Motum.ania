# MOTUM · Ajustes por pantallas y secciones · Primera entrega

Rama `feat/motum-ajustes-pantallas-entrega-1`, creada desde `main` (`2091626`, después de la PR #11).
Solo se aplicaron los cambios pedidos. ANIA no se modificó: sus archivos y los de la bienvenida son idénticos a `main`.

## Cambios

| Punto | Pantalla | Cambio | Archivos |
|---|---|---|---|
| 1.1 | Home | La portada solo usa el video institucional V9. El respaldo estático (movimiento reducido, ahorro de datos, 2G/3G o error) ya no es la foto del camión azul: es un fotograma del mismo video. | `index.html`, `public/videos/portada.json`, `public/imagenes/entrega-1/portada-video-*.webp` |
| 1.2 | Home | El camión azul provisional ya no se dibuja en ningún capítulo ni transición. El tractocamión blanco es el único vehículo y se descarga al arrancar el escenario. Se conservan cámaras, anclas, efectos, ruedas y animaciones. La imagen fija del escenario sin WebGL ahora muestra el tractocamión blanco. | `src/js/home/escenario-3d.js`, `index.html`, `public/imagenes/entrega-1/tracto-blanco-escenario-*.webp` |
| 1.3 | Home | Con la voz de Ania desactivada (silencio o volumen en 0), «Ania te da la bienvenida» no aparece. Solo se lee el estado visible del reproductor; el motor de voz no cambia. | `src/js/home/portada-v5.js` |
| 1.4 | Home | Se retiraron «+2,000 flotas confían en MOTUM», el reproductor sobre «Tu recorrido está preparado para…» (pistas y pausa de los mensajes), «Solicita una demostración», «Conoce cómo funciona» y «Cambiar mi operación» de la portada. Se conservan la navegación de capítulos y «Desliza». | `index.html` |
| 2.1 | Industrias | Las migas «Inicio / Industrias» quedan como texto, sin enlace. | `industrias.html` |
| 2.2 | Industrias | «¿Tu operación no aparece aquí?» (botón «Cuéntanos de tu flota») abre un diálogo con Nombre, Empresa, Correo electrónico, Cantidad aproximada de unidades e Industrias o necesidades. Valida los campos obligatorios y el formato del correo. | `industrias.html`, `src/js/industrias/formulario-operacion.js`, `src/styles/industrias-v6.css` |
| 3.1 | Soluciones | El encabezado usa la imagen de Drive `1JMYBlNs04HxzydgJDNEvPzZMeCJbiz4K`, con un velo blanco a la izquierda para leer el titular. En móvil las alertas pasan a una franja bajo el texto. | `soluciones.html`, `src/styles/v4-paginas.css` |
| 3.2 | Soluciones | En «B · Maximiza ahorros» la imagen `1DL7-qTteSK0og5UPB1tw7b_GJHI_n3eZ` sustituye a las gráficas. | `soluciones.html` |
| 3.3 | Soluciones | En «C · Minimiza accidentes» el video `1Szyu5pIC39W9nZcNO53rRxNOc6U26dVy` sustituye a las dos imágenes. | `soluciones.html`, `src/js/soluciones/video-seccion.js` |
| 4.1 | Customer Success | La imagen bajo el titular sube con el desplazamiento y se sobrepone al bloque de texto solo en el espacio libre junto a las líneas. Un recorte calculado con la caja real del texto evita cubrir letras. | `customer-success.html`, `src/soporte/js/cs-entrega1.js`, `src/soporte/v6.css` |
| 4.2 | Customer Success | Los indicadores < 48 h, 92%, 100% y 99% cuentan al entrar a la vista, con una entrada escalonada y un brillo lento. Los valores finales son los originales. | mismos archivos |
| 4.3 | Customer Success | La imagen de Motum Academy es la de Drive `1tEz6J1ToQ18_UIELncp7AzEsTlZi3NnS`. | `customer-success.html`, `src/soporte/v6.css` |
| 5 | Centro de Inteligencia | Se conserva «Un solo equipo reúne…» y se retiró lo que seguía en esa sección, incluido el bloque «El CIM no realiza…». «CIM» se sustituyó por «Centro de Inteligencia Motum» en la página. | `centro-de-inteligencia.html` |
| 6 | Servicio Técnico | «+5,626 servicios realizados». El título «Garantías claras, procesos confiables» queda en blanco; el fondo no cambió. | `servicio-tecnico.html`, `src/soporte/v6.css` |

## Multimedia

Drive rechaza con 403 las peticiones que llegan de otro sitio (ver `docs/v9`). Por eso ningún enlace `/view` se usa como fuente: cada original se descargó desde `drive.usercontent.google.com` y se convirtió a formato web dentro de `public/`.

| Original (Drive) | Copia web |
|---|---|
| `Soluciones-Alertas.png` (2400 × 800, 99 KB) | `soluciones-alertas-2400.webp` (28 KB) y `-1200.webp` (11 KB) |
| imagen B (1671 × 941, 169 KB) | `maximiza-ahorros-1671/1024/640.webp` (129 / 59 / 28 KB) |
| imagen Academy (461 × 448 PNG, 188 KB) | `motum-academy-461.webp` (22 KB, con transparencia) |
| `CAMARAS.mp4` (H.264 1920 × 1080, 64 s, 89.2 MB, SHA-256 `542f7eaa…542e`) | `videos/camaras-1080.mp4` (11.8 MB) y `camaras-720.mp4` (5.1 MB): H.264, sin audio, inicio rápido. Póster `camaras-poster-1280.webp`. |

El video de Soluciones se pide solo cuando la sección se acerca a la pantalla. Se reproduce silenciado y en bucle mientras está a la vista, y se detiene fuera de ella. Con movimiento reducido o ahorro de datos queda el fotograma con controles. Usa 1080p en escritorio y 720p en pantallas de menos de 900 px.

## Limitaciones sin resolver

- **Envío del formulario de Industrias.** El sitio no tiene un canal de contacto conectado: los formularios comerciales existentes solo muestran una confirmación en pantalla y llevan la nota «PENDIENTE: conectar al CRM». No se inventó una integración ni una confirmación. Al enviar datos válidos, el formulario avisa que no se enviaron y ofrece el teléfono del sitio (800 8389 009). Cuando exista un servicio real, basta con declarar su URL HTTPS en `data-endpoint` del formulario, sin claves en el frontend: se envía por POST y solo se confirma si el servicio responde bien (probado con un servicio simulado).
- **Pausa de los mensajes de la portada.** El reproductor retirado (punto 1.4) era también el botón para pausar la alternancia de los dos titulares (criterio WCAG 2.2.2). Los titulares siguen alternando cada 6.5 s; con movimiento reducido solo cambian de opacidad.
- **Visitantes sin perfil.** En la portada sigue el texto «Cuéntanos de tu operación y ordenamos el sitio para ti.», ahora sin el botón de al lado. El botón de operación del encabezado abre el mismo formulario.
- **Imagen para redes.** `og:image` de `index.html` sigue apuntando a `imagenes/v4/tracto-portada.webp` (camión azul). No se ve en la página y no estaba en la lista, así que no se tocó.
- **Audio del video de Soluciones.** Las copias web no llevan audio porque el video se reproduce silenciado dentro de la sección, como el video de la portada.

## Pruebas

- Build: `npm run build` sin errores.
- E2E: `pruebas-e2e/e2e_e1.py` (renombrado desde `e2e_v9.py` con su historial). Corrida completa: **404/405**, con 81 pruebas nuevas de esta entrega. La única falla fue una prueba de tiempos de la bienvenida de ANIA («Control de voz: pausa y reanuda»), cuyos archivos son idénticos a `main`. Pasó en la corrida completa anterior y en dos repeticiones aisladas (9/9). Detalle en `pruebas-e2e/LEEME.md`.
- Cotizador y configurador 3D: `pruebas-e2e/e2e.py`, **31/31**.
- Integridad de ANIA: 15 archivos (los de ANIA y los de su bienvenida) son idénticos byte a byte a `origin/main`. Las huellas SHA-256 de `ania_huellas_antes.txt` coinciden. Además, la página `ania.html` renderizada en `main` y en esta rama no tiene diferencias en 1440 y 390 px (MAIN, encabezado, pie y resto).
- Enlaces internos de `dist/`: 1675 revisados, ninguno roto.
- Pruebas que cambiaron porque la entrega retiró elementos a pedido: indicador «+2,000» (ahora se comprueba que no está), botón de pausa de los mensajes, recorrido del CIM, respaldo de la portada (fotograma del video) y la composición azul del capítulo 1 (ahora se comprueba que nunca se dibuja).
