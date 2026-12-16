# V4 · Arquitectura actual (punto de partida)

Estado de `main` al iniciar la rama `feat/motum-institutional-evolution` (merge del PR #5, `e558876`).

## Stack

- Vite 6 (MPA, `base: './'`) con `vite-plugin-html-inject` para incluir `src/partials/header.html` y `footer.html` con `<load src=…>`.
- Three.js 0.170 (solo cotizador y bienvenida, con carga diferida) y Lucide para iconos. No hay más dependencias.
- Publicación: GitHub Actions (`.github/workflows/main.yml`) → GitHub Pages. El punto de entrada es `index.html`.

## Páginas (entradas de Rollup)

| Página | Rol | Scripts / estilos clave |
|---|---|---|
| `index.html` | Inicio (portada Ania, flujo, demo, contextos, ecosistema, respaldo) | `main.js`, `inicio.js`, `inicio.css` |
| `productos.html` | Banner por operación (`?operacion=`), catálogo, tienda | `productos.css`, script en línea, `src/data/tienda.js` |
| `soluciones.html` | Recorrido del riesgo, apps, Web Services, ERP/TMS, OEM Freightliner | `sistema/recorrido.js` |
| `nosotros.html`, `socios.html` | Institucional | `motum-theme.css` |
| `casos-exito.html` | Casos con cifras "Por validar" | `paginas.css` |
| `blog.html`, `articulo.html` | Blog | `blog.js`, `src/data/blog-*.js` |
| `soporte.html` | Rutas de ayuda, FAQ, Ania | `paginas.css` |
| `cotizador.html` | Configurador 3D + carrito + solicitud | `scene-cotizador.js`, `configurador/`, `configurador-3d.css` |
| `ania.html` | **Experiencia protegida de Ania** | `ania-pagina.js`, `ania.css`, `ania/*` |

Prototipos fuera del build: `INDEX 3D.html` y `INDEX D animation.html` (usan `home.css`, `home-pro.css` y `scene-inicio.js`).

## Módulos globales (`src/js/main.js`)

- Encabezado: mega-menús (Productos, Soluciones, Recursos, Nosotros), enlace a Ania, Academy, Iniciar sesión, Cotizar y carrito.
- `initBienvenida` (perfil del visitante), `initRiesgos`, `initParallax`, `initCart`, `initAniaWidget`, `initRecorridos` e `initMovimiento`.
- `<ania-presencia>`: componente 2D de la presencia (siete estados). Lo comparten la página de Ania, el inicio y la bienvenida.

## Bienvenida (PR #3 → #5)

| Versión | Qué hizo |
|---|---|
| PR #3 | Recuperó la bienvenida (`.pg-inicio`/`.in-portada`) y la llevó a pantalla completa. Escena 3D: partículas → logotipo → el punto se vuelve presencia (orbe con halos concéntricos). Formulario en 3 pasos. |
| PR #4 | Voz oficial `public/audio/ania-bienvenida.mp3` (SHA-256 `d1e513a0…42930a1`). Control de voz con identidad; el núcleo late con la intensidad real. Atributo opcional `nucleo-voz`. |
| PR #5 | Logotipo de partículas inclinado bajo la presencia (**rechazado en V4**). Núcleo con degradado radial y halos gaussianos. Espectro radial de 32 bandas, ondas por sílaba y anillo de avance (**se conservan en V4**). Ruta de pasos y columna de luz. |

Persistencia: `localStorage['motum-visitante'] = { tipo, industria, estado, fecha }`. Hasta V3, el formulario solo se abría si no había perfil.

## Hallazgos previos a V4

- `productos.html` usa rutas absolutas `/imagenes/...` en estilos en línea. Con `base: './'` en GitHub Pages (`/Motum.ania/`) esas imágenes no cargan.
  - **Actualización (fase 3):** se verificó en `dist/productos.html` que Vite reescribe esas rutas a relativas (`./imagenes/...` e `imagenes/...`). No requiere cambio.
- Los formularios no tienen backend (marcados `PENDIENTE CRM`).
- `cascadia-provisional.glb` es procedural y provisional (ver `public/modelos/LEEME.md`).
- Las fotos de `public/imagenes` muestran unidades de un fabricante identificable. No sirven como "tractocamión genérico".
