# MOTUM V8 — Navegación, modelo 3D y presencia de Ania

Rama: `feat/motum-navegacion-modelo-ania-v8` · Base: `main` (`fc39c47`, PR #9 fusionado).
Esta versión ajusta la V7 sin reconstruirla. No cambian:

- el cotizador 3D ni sus cálculos (`src/js/configurador/`, `scene-cotizador.js`, `cotizador.html`);
- los productos y sus fichas;
- las páginas institucionales;
- los indicadores de impacto;
- Nosotros;
- las referencias a DAIMLER;
- la bienvenida de tres pasos y su perfil;
- la pestaña de Ania.

## 1. Menú desplegable de Industrias

- **Menú recuperado.** «Industrias» vuelve al encabezado con el menú desplegable del historial anterior al PR #9 (`cfe44cf:src/partials/header.html`). Conserva sus íconos, descripciones, columnas, jerarquía, efectos y distribución.
- **Industrias del menú:**
  - Las 7 del menú anterior: Autotransporte federal, Reparto y última milla, Refrigerado, Carga de alto valor, Flota mixta, Construcción y Transporte de pasajeros.
  - **Utilitarios y servicios**, que ya existe en `industrias.html#utilitarios` (ícono `wrench`). No se crearon rutas nuevas.
  - «Ver todas las industrias».
- **Recuadro azul** («Tu recorrido»):
  - Título y llamado a la acción: **«Cambiar mi industria»**.
  - Descripción: **«Actualiza tu industria y personalizamos tu recorrido en MOTUM»**.
  - Lleva `data-welcome-open="industria"` y reutiliza la bienvenida de `src/js/bienvenida.js`; no hay formulario nuevo.
- **Comportamiento** (probado en escritorio y móvil):
  - Con perfil guardado, abre la bienvenida directamente en el **paso 2 (industria)**. Tipo de visitante y estado quedan precargados.
  - La industria actual queda seleccionada y a la vista.
  - Al elegir otra industria, el formulario avanza al paso 3 con el estado ya marcado. «Entrar a MOTUM» guarda el cambio en `motum-visitante` y conserva tipo, estado y fecha original.
  - La personalización (recomendaciones, composición del Inicio, marcas «Tu operación») se actualiza con los eventos existentes `motum:visitante` y `motum:personalizado`.
  - La voz de entrada no vuelve a sonar.
  - En visitas siguientes, el mismo recuadro abre la bienvenida con la industria nueva.
  - En móvil, el menú lateral se cierra al abrir la bienvenida (`src/js/main.js`).
- **Ania ya no se activa desde el menú.** «Industrias» es navegación y ya no abre el chat.
- **Retirado:** el acceso «Dime qué industria eres» de la V7. También se retiró su conversación (`src/js/industria/conversacion.js`, `src/styles/ania-industria.css`), que dependía del chat flotante (punto 4).

## 2. Tractocamión del ZIP en «02 · Conectividad»

**Inspección del ZIP** `Modelo_3D_tracto_con_remolque.zip`:

| Archivo | Contenido |
|---|---|
| `tracto_con_remolque.glb` (5.2 MB) | 13 objetos, 25 materiales, 345,252 triángulos; glTF 2.0 generado con glTF-Transform desde FBX |
| `tracto_con_remolque_OBJ/` | El mismo modelo en OBJ + MTL (13.9 MB) |
| `tracto_con_remolque.stl` | El mismo modelo en STL, sin materiales (17.3 MB) |

**Características del modelo:**

- Conjunto completo: tractocamión con dormitorio y semirremolque refrigerado, con ruedas, cristales, espejos, faros, parrilla, chasis y caja.
- 23.7 m de largo, frente hacia −X, Y arriba y piso en y = 0.
- Las llantas están en una sola malla. Se identificaron 18 ruedas en cinco ejes, una refacción y dos piezas pequeñas detrás de la cabina.
- No trae normales, UV ni texturas.
- Sus materiales son colores con metal/rugosidad genéricos, y los objetos tienen nombres genéricos (`Base_xx`).

**Preparación para web** (`scripts/modelo-conectividad/preparar.mjs`, documentado en `public/modelos/LEEME.md`):

- **Geometría:** sin reducir triángulos (345,252).
  - Frente hacia +X, defensa en x = 0, piso en y = 0.
  - Escala uniforme a 22.5 m, el largo de la composición del recorrido; las proporciones se conservan (largo/alto 5.12).
- **Normales:** con aristas definidas. En los paneles planos de la caja se enderezan las normales para evitar el aspecto de lámina arrugada.
- **Ruedas:** separadas por eje, con pivote propio, para que giren con el movimiento.
- **Materiales PBR** con el color original de cada material:
  - pintura con barniz;
  - cromo y espejo;
  - aluminio de rines;
  - caucho;
  - cristal translúcido;
  - calaveras.
- **Anclas** trazadas sobre la geometría real: motor (cofre), antena (techo de la cabina sobre el operador), cabina (ventana lateral del operador), remolque (techo de la caja), quinta rueda, puertas y frente.
- **Archivo final:** `public/modelos/tracto-conectividad.glb`, de 4.8 MB, con Meshopt y sin Git LFS.

**Integración** (`src/js/home/tracto-conectividad.js` y `src/js/home/escenario-3d.js`):

- **Carga:** el modelo se descarga **una sola vez**, en segundo plano, cuando empieza el recorrido. Se conserva en memoria mientras exista el escenario y se libera al destruirlo; la prueba de memoria baja de 458 a 1 geometría en GPU.
- **Transición:**
  - Solo alrededor de «02 · Conectividad» se funde con la composición procedural, durante el movimiento de cámara de entrada y de salida. No hay cortes, pantallas negras ni cargas repetidas.
  - En cada instante hay un modelo visible.
  - Si el GLB no carga, se queda la composición anterior.
- **Otros capítulos:** Movimiento, Seguridad patrimonial, Paro de motor, Seguridad vial, Eficiencia y Ecosistema conservan sus modelos.
- **Configurador:** no cambia (`src/js/3d/vehiculos.js` y `src/js/configurador/` sin modificaciones).
- **Cámara:** se usa la pose original del capítulo 2, que encuadra el conjunto completo con la defensa en la misma posición.
- **Anotaciones:** Motor, Unidad, Remolque y Operador se proyectan desde las anclas del modelo nuevo. La red de líneas hacia Plataforma y Centro de monitoreo se conserva.
- **Ruedas:** giran con la velocidad del recorrido. Con movimiento reducido no giran y el cambio de modelo es directo, sin animación.
- **Rendimiento:**
  - Fuera del capítulo 2 el modelo no se dibuja (`visible = false`).
  - Dentro del capítulo se oculta la composición procedural, así que nunca se dibujan ambos salvo durante la transición.
  - Proyecta sombras con la luz existente del estudio.

## 3. Estados de Ania en la bienvenida

En la bienvenida (`src/js/bienvenida.js`, solo este archivo y el componente V7 `src/js/bienvenida/barras-voz.js`), Ania tiene **dos estados visibles**:

| Evento de audio | Estado |
|---|---|
| Formulario abierto sin audio | Reposo |
| Audio cargando | Reposo |
| Audio reproduciéndose | **Hablando** (barras oficiales que reaccionan al nivel y las frecuencias reales) |
| Audio pausado | Reposo |
| Audio bloqueado por el navegador | Reposo |
| Audio terminado | Reposo |
| Error de reproducción | Reposo |

- **Ambas grabaciones:** el criterio aplica al formulario (`Formulario_ANIA.wav`) y a «Bienvenido a MOTUM» (`bienvenido-a-motum.wav`).
- **Sin estados intermedios:** atención, escucha, pensando y éxito ya no se muestran en esta pantalla, ni al responder el formulario ni al terminar.
- **Sin señal, sin movimiento:** las barras no se mueven si no llega señal de audio.
- **Movimiento reducido:** las barras quedan en pose fija.
- **Una voz a la vez:** se conserva la regla de no reproducir dos audios simultáneos.
- **Ajuste en `barras-voz.js`:** el atributo `data-estado` se actualiza al instante (antes esperaba al siguiente cuadro). Las barras no se reconstruyeron.
- La pestaña de Ania no usa estos archivos.

## 4. Chat flotante de Ania retirado

- **Inicialización eliminada:** se quitó `initAniaWidget` de `src/js/main.js` y, con ella, su montaje automático. Desaparecen en todas las páginas, incluido el Inicio:
  - el botón flotante;
  - la burbuja;
  - el panel inferior derecho;
  - los ciclos de atención (cada 5 s);
  - el lienzo animado.
- **No es CSS:** el componente ya no se carga. Las pruebas confirman que su código no está en `dist/`.
- **Código conservado:** `src/js/ania-widget.js` se conserva como referencia histórica, con una nota en la cabecera; ningún módulo lo importa. `src/data/ania-preguntas.js` también queda sin uso.
- **Reglas de CSS:** se retiraron de `motum-theme.css` las reglas que ocultaban el widget. La de `bienvenida.css` se dejó intacta porque ese archivo también lo carga `ania.html`; ya no aplica a ningún elemento.
- **Soporte:** el bloque «Ania está disponible · Preguntar a Ania» abría el chat. Ahora dice «Ania, en la plataforma MOTUM» y enlaza a `ania.html#experiencia`, sin prometer una conversación que ya no está en esa página.
- **Pestaña de Ania intacta:** su demostración conversacional, estados, presencia, audios y contenido siguen igual. La prueba elige «Tráfico» y Ania responde dentro de su página.

## 5. Pestaña de Ania

**Archivos protegidos sin cambios.** El SHA-256 es idéntico al de `main`:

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

**Regresión visual de `ania.html` frente a `main`** (1440 y 390 px):

- `<main>`: **177 elementos, 0 diferencias**.
- Pie: 0 diferencias.
- Encabezado: cambia solo por el menú de Industrias recuperado.

## 6. Pruebas ejecutadas

Todas se ejecutaron en esta rama, sobre el sitio compilado (`npm run build` + `vite preview`), con Chrome y WebGL por software:

| Prueba | Resultado |
|---|---|
| `npm run build` | Correcto |
| `pruebas-e2e/e2e_v8.py`: regresión V5/V6/V7 más las pruebas V8 | **300/300** ([registro](../../pruebas-e2e/resultado-e2e_v8.txt)) |
| `pruebas-e2e/e2e.py`: cotizador y configurador 3D | **31/31** ([registro](../../pruebas-e2e/resultado-e2e-cotizador.txt)) |
| Enlaces del sitio compilado (archivo y ancla) | 1,678 revisados, 0 rotos |
| Regresión visual de `ania.html` frente a `main` | `<main>`: 177 elementos, 0 diferencias (1440 y 390 px) |
| SHA-256 de los archivos protegidos de Ania | Idénticos |

Las pruebas V8 cubren:

- **Menú de Industrias** en 1440 y 390 px: enlaces existentes, recuadro azul, bienvenida en el paso de industria con datos precargados, guardado en `motum-visitante`, personalización inmediata, nueva visita y cierre del menú móvil.
- **Conectividad:**
  - modelo del ZIP visible y procedural oculto;
  - proporciones;
  - cinco ejes;
  - anclas dentro de la silueta y anotaciones sobre ellas;
  - red de líneas;
  - encuadre;
  - giro de ruedas;
  - transición sin vacío;
  - los otros seis capítulos con su modelo;
  - una sola descarga;
  - liberación de GPU;
  - móvil y movimiento reducido.
- **Estados de Ania:** audio bloqueado, carga, reproducción, pausa, fin, respuesta sin audio, «Bienvenido a MOTUM», una sola voz, móvil y movimiento reducido.
- **Chat flotante:** ausente del sitio compilado y de 8 páginas (también pasados 5 s); enlace de Soporte; demostración de `ania.html`.
- **Responsive:** 360, 390, 768, 1024, 1440 y 1920 px.

## 7. Archivos

**Nuevos**

- `public/modelos/tracto-conectividad.glb`
- `src/js/home/tracto-conectividad.js`
- `scripts/modelo-conectividad/preparar.mjs`
- `docs/v8/README.md`

**Modificados**

- `src/partials/header.html`
- `src/js/main.js`
- `src/js/bienvenida.js`
- `src/js/bienvenida/barras-voz.js`
- `src/js/home/escenario-3d.js`
- `soporte.html`
- `src/styles/motum-theme.css`
- `src/js/ania-widget.js` (solo la nota de cabecera)
- `public/modelos/LEEME.md`
- `pruebas-e2e/e2e_v7.py` → `pruebas-e2e/e2e_v8.py` (renombrado con su historial)
- `pruebas-e2e/LEEME.md`
- `pruebas-e2e/resultado-e2e_v8.txt` (nuevo) y `pruebas-e2e/resultado-e2e-cotizador.txt`

**Retirados**

- `src/js/industria/conversacion.js`
- `src/styles/ania-industria.css`

## 8. Pendientes y observaciones

- **Paneles de la caja.** La malla original tiene pequeñas irregularidades y uniones entre paneles. Para no degradar la geometría se conservaron. Las normales se enderezaron y el barniz se redujo, pero de cerca aún se aprecian líneas horizontales en los paneles; a la distancia del capítulo 2 se leen como paneles de una caja refrigerada.
- **Ruedas.** Las ruedas giran por eje. La refacción bajo la caja y dos piezas detrás de la cabina comparten material con las llantas y quedan fijas.
- **Encuadre en móvil.** En 390 px, la etiqueta «Motor» queda en el borde derecho, igual que en `main` con la composición anterior. No es un cambio de esta versión.
- **Código sin uso.** `src/js/ania-widget.js` y `src/data/ania-preguntas.js` se conservan como referencia, sin importarse. Pueden borrarse cuando MOTUM lo decida.
- **«Cambiar mi operación».** Los botones del encabezado, de la portada del Inicio, de la barra de cliente y de Productos conservan ese nombre y abren la misma bienvenida; la solicitud solo pedía renombrar el recuadro del menú.
