# MOTUM V7 — Nueva experiencia corporativa

Rama: `feat/motum-experiencia-corporativa-v7` · Base: `main` (`cfe44cf`, PR #8 fusionado).
Alcance: los ocho puntos de la «Actualización estratégica del sitio web MOTUM». La pestaña de Ania queda protegida (sección 9).

## 1. Indicadores y presencia geográfica

| Antes (main) | Después (V7) | Decisión |
|---|---|---|
| «XV aniversario» | **+15 años** · trabajando para el transporte | Es el indicador de trayectoria. El XV aniversario sigue en la cronología de Nosotros. |
| (no existía) | **+100 millones** · de kilómetros analizados | En `main` no había un indicador de «unidades conectadas» (se retiró en una versión anterior). La cifra entregada se añadió como dato nuevo y no sustituye a ningún otro. |
| +2,000 flotas confían en MOTUM | Sin cambios | Se conserva. |
| Chile | **México, Estados Unidos y Latinoamérica** · presencia | Aparece en la portada y en `<meta name="description">`. Ninguna página publicada menciona Chile. |

No se inventaron cifras. `customer-success.html` conserva su texto original («más de 1,900 clientes y 62,500 unidades activas»), que no forma parte de la portada.

## 2. Bienvenida: barras de voz oficiales de Ania

- `src/js/bienvenida/barras-voz.js` (nuevo) dibuja el estado **Hablando** del manual de marca (pág. 18): siete barras redondeadas y simétricas, la central más alta, blanca al centro y lavanda/azul en los extremos. También incluye las poses de reposo, atención, escucha, pensando, éxito y alerta (ámbar solo en alerta).
- **Las barras se sincronizan con el audio real.** Solo se mueven con el nivel y las bandas que mide el analizador de Web Audio sobre la grabación. Si no hay señal reciente, vuelven a reposo y nunca simulan voz.
  - Inicio y pausa: el estado sigue los eventos `playing`, `pause` y `ended` del medio.
  - Intensidad: siete bandas de frecuencia, una por barra, ponderadas por el perfil oficial.
  - Interrupción: al pausar, las barras vuelven a reposo.
  - Fin: las barras pasan a éxito y después a reposo.
  - Movimiento reducido: pose fija.
- La ventana de «señal reciente» se ajusta al ritmo real de cuadros (mínimo 450 ms), para que los equipos lentos no confundan un cuadro tardío con silencio.
- Se corrigió un error previo en `src/js/ania/presentacion.js`: con reproducción automática, la medición empezaba antes de conectar el analizador y la visualización no recibía nivel.
- **Aislamiento.** La esfera se ocultó solo en la escena de bienvenida, con el parámetro `conPresencia:false` de `escena-bienvenida.js`; las partículas se conservan. Las barras usan clases nuevas (`.bv-barras*`). No se usa `<ania-presencia>` en la bienvenida ni en el reproductor de entrada, y `presencia.js` no se modificó.
- **«Bienvenido a MOTUM»** se reproduce después de enviar correctamente el formulario, con la grabación oficial `public/audio/bienvenido-a-motum.wav`. La grabación no se modificó, recortó ni sintetizó, y no se usa el proxy de ElevenLabs.
  - El clic en «Entrar a MOTUM» es la interacción que permite reproducirla según la política de reproducción automática.
  - Antes de empezar se detiene la voz del formulario: nunca suenan las dos.
  - Un nuevo envío destruye el reproductor anterior, así que no hay duplicados.
  - Cuando el visitante solo cambia su operación desde el menú, la bienvenida no vuelve a sonar.

## 3. Inicio: de «Soluciones» a «Impacto»

- Los capítulos 03–06 se presentan como **Impacto**, con titulares de resultado:
  - «Más seguridad patrimonial, menos pérdidas.»
  - «Prevención con protocolo…»
  - «Menos incidentes…»
  - «Mejores decisiones…»
- El capítulo 07 conserva «Soluciones» como puente al catálogo.
- No se crearon capítulos nuevos: la escena 3D depende de los identificadores `data-cap` 0–6, que se conservan.
- La página comercial `soluciones.html` mantiene su nombre, sus secciones y sus anclas. No se hizo un reemplazo global de «Soluciones».

## 4. Soluciones: cotizador integrado y auditoría de llamados a la acción

**«Configura tu solución» (`#configura`)** es el primer paso del cotizador dentro de la página, sin iframe y sin duplicar lógica:

- Usa el mismo catálogo del configurador 3D (`src/js/configurador/catalogo.js`): nombre, función y riesgos de cada equipo.
- Guarda la selección con la misma clave de sesión del cotizador (`motum-configuracion-3d`).
- «Continuar en el configurador 3D» abre `cotizador.html?productos=…` con esos equipos ya elegidos. «Solicitar propuesta con esta selección» lleva a `cotizador.html#solicitar`.
- Con el perfil del visitante se preseleccionan los equipos de su operación. Los kits están en `src/js/configurador/kits.js` y son los mismos de `productos.html`.
- Sin equipos elegidos, las acciones quedan inactivas (`aria-disabled`).
- `cotizador.html` no cambió: el visor 3D, los cálculos y la solicitud comercial siguen ahí.

**Auditoría de los llamados a la acción** (19 acciones en Soluciones, más el encabezado y el pie):

| CTA | Antes | Ahora |
|---|---|---|
| Portada, secundario | «Ver catálogo en Google Play» (búsqueda genérica) | «Configura tu solución» → `#configura` |
| Enlace en el cuadro de solicitud | «Ir al Cotizador 3D» | «Configura tu solución» → `#configura` |
| Formulario de acceso | `alert()` del navegador | Confirmación en la página, con el foco en el mensaje. Si se elige otro «Solicitar…», el formulario vuelve a aparecer. |
| Campos del formulario | Sin nombre accesible | Etiqueta para el `select` y `aria-label` en los campos |
| Flechas del estante de apps | «Anterior» / «Siguiente» | «Ver aplicaciones anteriores» / «Ver más aplicaciones» |
| «Solicitar acceso» / «Solicitar licencias» (8) | — | Se verificó que cada opción existe en el `select` |

Comprobaciones automáticas:

- Se revisaron los 1,506 enlaces del sitio compilado (`dist/`, 19 páginas). Todos los internos llevan a un archivo existente y, cuando tienen ancla, a un `id` presente.
- Ningún enlace de las 6 páginas auditadas tiene «#» vacío.
- Ningún botón de Soluciones carece de acción.
- Los botones del sistema y del configurador tienen foco visible.

## 5. «Dime qué industria eres» (conversación guiada con Ania)

**Acceso.** El elemento «Industrias» del menú se sustituyó por el botón «Dime qué industria eres», con el punto de presencia de Ania. Funciona en escritorio y en el menú móvil, que se cierra antes de abrir el chat.

**Conversación.** El botón abre el chat de Ania del sitio (`ania-widget.js`), que se usa tal cual a través de su API pública (`open`, `addMessage`, `setState`). Desde ahí, `src/js/industria/conversacion.js` guía tres pasos:

1. **Industria:** «¡Claro! Cuéntame, ¿en qué tipo de operación trabajas?…» Ofrece las 8 operaciones publicadas en `industrias.html` y «Otra operación».
2. **Operación y necesidad:** los cuatro retos que publica `industrias.html` para esa operación, más «Varios de estos».
3. **Recomendación:**
   - Qué propone MOTUM para esa operación, con el texto de «Cómo lo resuelve MOTUM».
   - Los equipos sugeridos, todos existentes en el catálogo.
   - El siguiente paso: ver la solución (`industrias.html#…`), ver los equipos (`productos.html?operacion=…`), configurar y cotizar (`cotizador.html?productos=…`) o solicitar una demostración.

**Texto libre.** Si el visitante escribe en lugar de elegir, Ania reconoce la industria por palabras clave (por ejemplo, «carga refrigerada» → Refrigerado). Si no la reconoce, lo dice y vuelve a ofrecer las opciones. Fuera del recorrido, el chat responde como antes.

**Dependencia documentada.** Es un flujo guiado y determinista, **no un modelo de IA**: el sitio no tiene un backend de inteligencia artificial configurado, y no se simuló uno. Para una conversación abierta haría falta un servicio con backend propio; las claves nunca deben ir en el frontend.

**Industrias sigue disponible** desde la propia conversación, el menú Nosotros, el pie de página («Industrias») y los enlaces de Productos.

## 6. Nosotros

- El menú «Empresa» ahora se llama **Nosotros** en el encabezado y el pie. Su primer enlace es «Somos MOTUM».
- El encabezado principal de `nosotros.html` es **«Somos MOTUM»**. El lema institucional («Transformamos cada kilómetro en decisiones rentables y seguras.») queda debajo, con la jerarquía del titular anterior.
- La narrativa, la cronología y la URL `nosotros.html` no cambiaron.

## 7. DAIMLER (revisión caso por caso, sin reemplazo global)

| Referencia | Decisión |
|---|---|
| Inicio, «Socios y aliados»: logotipo y nombre de Freightliner | **DAIMLER**, con el logotipo oficial del repositorio `public/imagenes/logos/logo-daimler-truck.png` (de `imagenes.zip`, «Daimler Truck») |
| Socios: logotipo de la cinta, banda de la alianza, miniatura de la historia y ficha de alianza | **DAIMLER**, con el logotipo de Daimler Truck. No se reutiliza el logotipo de Freightliner. |
| «Enlace Freightliner», «Enlace Freightliner OEM», «Enlace Freightliner (EFL)», «Enlace Freightliner Academy» | **Sin cambios** (nombre del producto) |
| «Telemática de fábrica para Freightliner», «tractocamiones Freightliner» | **Sin cambios**: describen la marca de los vehículos compatibles, no la alianza |
| «en alianza con Daimler Truck México», «Daimler Trucks®» | Sin cambios: ya nombran a Daimler |
| Identificadores y rutas (`#socio-freightliner`, `#enlace-freightliner`, `#oem-freightliner`, `data-partner="freightliner"`) | Sin cambios |

Ninguna página publicada usa ya el archivo `logo-freightliner.png`. El archivo se conserva en el repositorio, sin uso.

## 8. Identidad y responsive

- Se conservaron las tipografías (Poppins/Inter), los colores, los logotipos y el concepto V6.
- Las piezas nuevas usan los tokens existentes: la media circunferencia de MOTUM como viñeta en el configurador y la paleta de Ania en el chat.
- No se añadieron tarjetas decorativas.
- Validación:
  - Encabezado sin cruces en 1181–1920 px.
  - «Configura tu solución» sin desbordes en 8 resoluciones (360–1920 px).
  - Indicadores en 360, 390, 768 y 1440 px. En móvil forman una rejilla de 2 columnas.
  - Chat guiado en 390 px.
  - Barrido de 18 páginas × 8 resoluciones heredado de la V6.

## 9. Pestaña de Ania protegida

**Archivos de la pestaña, sin cambios.** El SHA-256 es idéntico al de `main`:

| Archivo | SHA-256 (prefijo) |
|---|---|
| `ania.html` | `3e72b7365090b74f` |
| `src/js/ania-pagina.js` | `87f7fbf3a5905420` |
| `src/styles/ania.css` | `d34f7c8bb4a7406d` |
| `src/js/ania/presencia.js` | `ce6ad6602780fc1e` |
| `src/js/ania/demo.js` | `e1b4fafc3aec8985` |
| `src/js/ania/escucha.js` | `37ea4f0787418363` |
| `src/js/ania/voz.js` | `cc05c6add754a783` |
| `src/styles/inicio.css` | `f5f6450e006b520e` |

**Archivos que solo usa la bienvenida** (excepción controlada). `ania.html` no carga ninguno de estos dos:

- `src/js/ania/escena-bienvenida.js`: nuevo parámetro `conPresencia`, para ocultar la esfera solo en la bienvenida.
- `src/js/ania/presentacion.js`: la medición empieza al conectar el analizador.

**Archivos compartidos.** `bienvenida.css` y `main.js` también se cargan en `ania.html`:

- En `bienvenida.css` solo se añadieron clases nuevas.
- En `main.js` se registró la conversación guiada.

**Regresión visual de `ania.html` frente a `main`** (geometría, estilos y texto de cada elemento, en 1440 y 390 px):

- Contenido propio (`<main>`): **177 elementos, 0 diferencias** en ambos anchos.
- Encabezado y pie compartidos: difieren solo por los nombres de navegación pedidos («Dime qué industria eres», «Nosotros») y los enlaces nuevos («Configura tu solución», «Industrias»).
- En `ania.html`, el acceso del encabezado abre el mismo chat guiado sin alterar el contenido de la página.

## 10. Pruebas ejecutadas

Todas se ejecutaron en esta rama, sobre el sitio compilado (`npm run build` + `vite preview`), con Chrome y WebGL por software.

| Prueba | Resultado |
|---|---|
| `npm run build` | Correcto |
| `pruebas-e2e/e2e_v7.py`: regresión V5/V6 más las pruebas V7 | **259/259** ([registro](../../pruebas-e2e/resultado-e2e_v7.txt)) |
| `pruebas-e2e/e2e.py`: cotizador y configurador 3D | **31/31** ([registro](../../pruebas-e2e/resultado-e2e-cotizador.txt)) |
| Enlaces del sitio compilado (archivo y ancla) | 1,506 revisados, 0 rotos |
| Regresión visual de `ania.html` frente a `main` | `<main>`: 177 elementos, 0 diferencias (1440 y 390 px) |
| SHA-256 de los archivos protegidos de Ania | Idénticos |

La primera ejecución completa dio 258/259. El fallo era una carrera de la propia prueba: un clic tardío en «Continuar» coincidía con el avance automático del paso. Se corrigió el ayudante de la prueba para esperar ese avance, sin cambiar el sitio. La ejecución final dio 259/259.

## 11. Archivos

**Nuevos**

- `src/js/bienvenida/barras-voz.js`
- `src/js/industria/conversacion.js`
- `src/js/soluciones/configura.js`
- `src/js/configurador/kits.js`
- `src/styles/configura.css`
- `src/styles/ania-industria.css`
- `docs/v7/README.md`

**Modificados**

- `index.html`
- `soluciones.html`
- `nosotros.html`
- `socios.html`
- `src/partials/header.html`
- `src/partials/footer.html`
- `src/js/bienvenida.js`
- `src/js/main.js`
- `src/js/ania/escena-bienvenida.js`
- `src/js/ania/presentacion.js`
- `src/styles/bienvenida.css`
- `src/styles/home-v4.css`
- `pruebas-e2e/e2e_v6.py` → `pruebas-e2e/e2e_v7.py` (renombrado con su historial)
- `pruebas-e2e/LEEME.md`
- `pruebas-e2e/resultado-e2e_v7.txt` (nuevo) y `pruebas-e2e/resultado-e2e-cotizador.txt`

## 12. Pendientes y limitaciones

- **Transcripción de `bienvenido-a-motum.wav`.** No se pudo verificar automáticamente que la grabación diga exactamente «Bienvenido a MOTUM»: el entorno bloquea la descarga de modelos de reconocimiento de voz. Se usa la grabación oficial entregada en la V5 (11.9 s).
- **Indicador de «unidades conectadas».** No existía en `main`, así que no hubo un indicador que sustituir. «+100 millones de kilómetros analizados» se añadió como dato nuevo.
- **Sin backend.**
  - La conversación de industrias es un flujo guiado, no un modelo de IA.
  - El formulario de acceso de Soluciones y la solicitud del cotizador confirman en pantalla, pero no envían a un CRM.
  - Las dos integraciones necesitan un servicio con backend y credenciales fuera del frontend.
- **«Dime qué industria eres» sin chat.** Si el chat de Ania no llegara a montarse (por ejemplo, por un error de JavaScript), el botón lleva a `industrias.html`.
