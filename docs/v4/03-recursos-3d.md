# V4 · Recursos 3D

## Qué se usa

| Recurso | Dónde | Estado |
|---|---|---|
| `src/js/3d/vehiculos.js` | Portada (recorrido por scroll) y generador de imágenes | **Nuevo.** Vehículos genéricos procedurales con materiales PBR |
| `src/js/3d/estudio.js` | Portada | **Nuevo.** Renderizador, mapeo de tonos ACES, reflejos (RoomEnvironment), sombras y piso |
| `public/imagenes/v4/*.webp` | Póster sin WebGL, industrias, productos, tecnología | **Nuevo.** Generados con la herramienta interna a partir de los modelos procedurales |
| `public/modelos/cascadia-provisional.glb` | Cotizador | **Reutilizado sin cambios.** Sigue siendo provisional; no se convirtió en estándar |

## Vehículos disponibles (`COMPOSICIONES`)

| Clave | Composición | Se muestra para |
|---|---|---|
| `dormitorio-caja-seca` | Tractocamión con dormitorio + caja seca | Por defecto, autotransporte, alto valor, pasajeros, flota mixta |
| `dormitorio-refrigerado` | Tractocamión con dormitorio + remolque refrigerado | Refrigerado |
| `corta-caja-seca` | Tractocamión de cabina corta + caja seca | Construcción |
| `reparto` | Camión de reparto de cabina sobre motor | Reparto, utilitarios |
| `tracto-dormitorio`, `tracto-corta` | Solo tractocamión | Imágenes de respaldo |

- **Genéricos:** sin emblemas, logotipos, placas ni rasgos de un fabricante.
- **Escala real en metros:** X hacia el frente, Y hacia arriba.
- **Materiales PBR:** pintura metálica con barniz, cristal, cromo, aluminio y caucho con banda de rodamiento.

## Anclas (contrato para modelos definitivos)

Los puntos interactivos se proyectan desde objetos con nombre (`userData.anclas`):

- `antena`, `motor`, `cabina`, `tablero`, `equipo`, `frente`, `parabrisas`, `tanque`
- `quintaRueda`, `remolque`, `puertas`, `sensorTemperatura`, `enganche`

Cuando llegue un GLB definitivo con licencia comercial:

1. Cárguelo con `GLTFLoader` y `MeshoptDecoder`.
2. Agregue `Object3D` vacíos con esos nombres, o nodos con esos nombres en el archivo.
3. Registre una función en `COMPOSICIONES` que devuelva el grupo con `userData.anclas`, `userData.ruedas` y `userData.largo`.

La portada, los puntos y las cámaras se ajustan solos a la longitud de la unidad.

## Imágenes de respaldo

- La herramienta interna `herramientas/render-vehiculos.html` no se publica: no está en `vite.config.js`.
- Ábrala con `npx vite` y capture con fondo transparente. Ejemplo: `?c=reparto&cam=10,3.4,10&mira=-0.3,1.7,0&fov=28`.
- Se recorta y se guarda como WebP (calidad 80–82).

## Pendiente

- Modelos GLB definitivos con licencia comercial: tractocamión, remolques y camión de reparto.
- Autobús genérico para "Transporte de pasajeros". Hoy esa industria usa la composición por defecto en la portada y un diagrama en Industrias.
- Fotografías de producto reales. `productos.html` aún usa `equipo-temporal.webp`, marcado como PENDIENTE desde fases anteriores.
