# Modelos 3D del Configurador MOTUM

## Estado actual: modelo PROVISIONAL

`cascadia-provisional.glb` es un modelo **provisional**. El archivo de referencia en Google Drive
(`Cascadia blanco con semirremolque en cuatro vistas.png`) es una imagen PNG con cuatro vistas
planas, no un modelo 3D. A partir de esas vistas se construyó esta geometría para que el
configurador pueda probarse de punta a punta. La interfaz la identifica como "Modelo provisional".

No debe considerarse el resultado final. Se generó con `scripts/modelo-provisional/generar_cascadia.py`.

## Qué se necesita para el modelo definitivo

Un archivo 3D real del tractocamión de referencia (Freightliner Cascadia con dormitorio y caja seca),
por ejemplo con licencia comercial de un catálogo especializado o del área de diseño:

| Requisito | Valor recomendado |
|---|---|
| Formato fuente | GLB / glTF 2.0 (también sirven FBX u OBJ+MTL para convertir) |
| Escala | Metros reales (1 unidad = 1 m) |
| Orientación | Y hacia arriba; frente de la cabina hacia +X (o indicarlo en `modelo.json`) |
| Geometría | 150 000 – 400 000 triángulos para web; ruedas y cristales como mallas separadas |
| Materiales | PBR (metal/rugosidad): pintura, cristal, cromo, aluminio, caucho, faros |
| Texturas | Máximo 2048 px, preferentemente WebP/KTX2 |
| Licencia | Debe permitir uso comercial en web |

## Cómo sustituir el modelo

1. Optimizar y comprimir con Meshopt (el visor incluye el decodificador; no requiere archivos externos):

   ```bash
   npx @gltf-transform/cli optimize origen.glb public/modelos/cascadia.glb \
     --compress meshopt --texture-compress webp --texture-size 2048
   ```

2. Editar `modelo.json`:
   - `archivo`: nombre del nuevo GLB y `bytes`: su tamaño.
   - `provisional`: `false` (retira el aviso de la interfaz).
   - `mejorarMateriales`: `false` si el modelo ya trae materiales PBR finales.
   - `orientacion.frente`: `+x`, `-x`, `+z` o `-z` según el archivo.
   - `anclas`: revisar las posiciones ilustrativas de los equipos (metros desde la defensa delantera
     o desde la parte trasera). Las anclas con `ajustar` se pegan automáticamente a la superficie.

3. Ejecutar `npm run build` y revisar el configurador.

## Alojamiento

Los modelos se sirven desde este directorio (`public/modelos/`) en GitHub Pages, bajo la misma ruta
del sitio. Google Drive no se utiliza para el GLB porque su descarga directa pasa por una página
intermedia de análisis antivirus y no envía cabeceras CORS, lo que impide que el navegador cargue el
archivo de forma confiable. Mantener el GLB por debajo de ~25 MB y **sin Git LFS** (GitHub Pages no
publica archivos LFS).
