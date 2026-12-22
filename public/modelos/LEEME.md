# Modelos 3D de MOTUM

| Archivo | Dónde se usa | Origen |
|---|---|---|
| `tracto-conectividad.glb` | Inicio, recorrido 3D: vehículo protagonista de los capítulos 2 a 7 (V8; persistente desde V9) | ZIP «Modelo_3D_tracto_con_remolque» entregado por MOTUM |
| `cascadia-provisional.glb` + `modelo.json` | Configurador 3D (`cotizador.html`) | Modelo provisional (ver abajo) |

## `tracto-conectividad.glb` (Inicio · capítulos 2 a 7)

Tractocamión con dormitorio y semirremolque refrigerado, del ZIP entregado para la V8. El ZIP trae el mismo
modelo en tres formatos: `tracto_con_remolque.glb` (5.2 MB), `tracto_con_remolque_OBJ/` (OBJ + MTL) y
`tracto_con_remolque.stl`. Se usó el GLB, que conserva los 13 objetos y sus 25 materiales.

**Inspección del original:** conjunto completo (tractocamión + remolque), 345,252 triángulos, 23.7 m de largo,
frente hacia −X, Y arriba, piso en y = 0. Convertido desde FBX: sin normales, sin UV ni texturas, materiales de
color con metal/rugosidad genéricos (0.2/0.8) y nombres de objeto genéricos (`Base_xx`). Las llantas están en
una sola malla: 18 ruedas en cinco ejes, una llanta de refacción bajo la caja y dos piezas pequeñas detrás de la cabina.

**Preparación para web** (`scripts/modelo-conectividad/preparar.mjs`), sin reducir triángulos:

- Orientación: frente hacia +X, defensa delantera en x = 0, piso en y = 0 y centro lateral en z = 0.
- Escala uniforme a 22.5 m de largo, el largo de la composición del recorrido; las proporciones se conservan.
- Normales con aristas definidas (pliegue de 40°). En los paneles planos de la caja, las normales casi alineadas se enderezan para que la lámina no se vea arrugada.
- Ruedas separadas por eje (`rueda_eje_1` … `rueda_eje_5`), con pivote en el eje para girar con el movimiento.
- Materiales PBR conservando el color original de cada material:
  - pintura con barniz (`KHR_materials_clearcoat`);
  - cromo y espejo metálicos;
  - aluminio en rines;
  - caucho rugoso;
  - cristal translúcido;
  - calaveras con leve emisión.
- Anclas sobre la geometría real, por trazado de rayos: `ancla_motor`, `ancla_antena`, `ancla_cabina`, `ancla_remolque`, `ancla_quintaRueda`, `ancla_puertas` y `ancla_frente`.
- V9: se añadieron `ancla_parabrisas`, `ancla_tablero`, `ancla_equipo` y `ancla_tanque`, que usan los capítulos 3 a 7. El parabrisas se mide sobre el cristal frontal real, y el tanque, en el costado visible entre los ejes. También se corrigió la medición de los asientos y la cabina: en V8 se leía sobre geometría ya transformada, así que antena, cabina y remolque se recolocaron sobre su ubicación real.
- Compresión Meshopt con cuantización (`EXT_meshopt_compression`, `KHR_mesh_quantization`): 4.8 MB, sin Git LFS.

Para regenerarlo:

```bash
npm i --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer
node scripts/modelo-conectividad/preparar.mjs ruta/tracto_con_remolque.glb public/modelos/tracto-conectividad.glb
```

**Uso en el sitio:** `src/js/home/tracto-conectividad.js` lo descarga una sola vez, en segundo plano, cuando
empieza el recorrido. `src/js/home/escenario-3d.js` lo hace entrar con una transición al llegar al capítulo 2 y,
desde V9, lo mantiene como único vehículo en los capítulos 2 a 7, con cámaras, anclas y efectos adaptados. Solo el
capítulo 1 vuelve a la composición de la portada. Si el archivo no carga, se queda la composición
anterior. Los recursos de GPU se liberan al destruir el escenario.

---

# Configurador 3D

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
