/**
 * MOTUM V8 · Prepara el tractocamión con remolque del ZIP para el capítulo «02 · Conectividad» del Inicio.
 *
 * Entrada: tracto_con_remolque.glb (del ZIP «Modelo_3D_tracto_con_remolque»). Se eligió el GLB porque
 * el OBJ y el STL del mismo ZIP tienen la misma geometría; el GLB conserva los objetos y materiales.
 * El GLB original viene convertido desde FBX: no trae normales, UV ni texturas, sus materiales son colores con
 * metal/rugosidad genéricos (0.2/0.8), el frente mira hacia −X y los objetos tienen nombres genéricos (Base_xx).
 *
 * Qué hace (sin reducir triángulos):
 *  1. Hornea las transformaciones de cada objeto y orienta el modelo: frente hacia +X, Y arriba, piso en y = 0,
 *     centro lateral en z = 0 y defensa delantera en x = 0. Escala uniforme a 22.5 m de largo, el mismo largo
 *     de la composición del recorrido (las proporciones del modelo no cambian).
 *  2. Calcula normales con aristas definidas (ángulo de pliegue 40°): superficies lisas en cabina y llantas
 *     y bordes nítidos en carrocería, parrilla y caja.
 *  3. Separa las ruedas de cada eje (llanta, rin y maza) en nodos «rueda_eje_N» con pivote en el eje, para que
 *     giren con el movimiento. Entrega 2: centro y radio medidos en la llanta real de cada eje, sin fragmentos
 *     de piezas vecinas, y verificación final de que cada rueda gira sobre su propio eje (paso 8).
 *  4. Asigna materiales PBR según el tipo de material original, conservando su color base:
 *     pintura con barniz (clearcoat), cromo, aluminio de rines, caucho, cristal y espejo.
 *  5. Agrega anclas (nodos vacíos «ancla_*») sobre la geometría real, por trazado de rayos: motor, antena,
 *     cabina, remolque, quinta rueda, puertas y frente; y (V9) parabrisas, tablero, equipo y tanque, que usan los
 *     capítulos 3–7 del recorrido.
 *  6. Comprime con Meshopt (cuantización + EXT_meshopt_compression); el sitio ya incluye el decodificador.
 *
 * Uso (desde la raíz del repositorio):
 *   npm i --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer
 *   node scripts/modelo-conectividad/preparar.mjs ruta/a/tracto_con_remolque.glb public/modelos/tracto-conectividad.glb
 */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRMaterialsClearcoat } from '@gltf-transform/extensions';
import { meshopt, prune, dedup } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import * as THREE from 'three';
import { toCreasedNormals, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const [entrada, salida] = process.argv.slice(2);
if (!entrada || !salida) { console.error('Uso: node preparar.mjs entrada.glb salida.glb'); process.exit(1); }

const LARGO = 22.5;           // m, igual a la composición tractocamión + caja seca del recorrido
const PLIEGUE = THREE.MathUtils.degToRad(40);
// Ejes medidos en el modelo original (centros de los componentes de llanta): x, y, radio
const EJES_ORIGINAL = [
  { x: -6.35, y: 0.6, r: 0.62 },  // dirección
  { x: -0.54, y: 0.6, r: 0.62 },  // tracción 1
  { x: 1.01, y: 0.6, r: 0.62 },   // tracción 2
  { x: 11.15, y: 0.58, r: 0.6 },  // remolque 1
  { x: 12.52, y: 0.58, r: 0.6 },  // remolque 2
];
// Franja lateral de las ruedas en el original (fuera de los largueros del chasis)
const enRueda = (z) => (z > -2.2 && z < -1.22) || (z > -0.12 && z < 0.88);
const MATERIAL_RUEDA = new Set(['Tire Plastic', 'Metal', 'Base_01']);

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(entrada);
const raiz = doc.getRoot();

/* ---------- 1. Geometría horneada (coordenadas originales) ---------- */
const piezas = []; // { nombre, material, geo (THREE.BufferGeometry no indexada, original) }
for (const nodo of raiz.listNodes()) {
  const malla = nodo.getMesh();
  if (!malla) continue;
  const m = new THREE.Matrix4().fromArray(nodo.getWorldMatrix());
  for (const prim of malla.listPrimitives()) {
    const pos = prim.getAttribute('POSITION').getArray();
    const idx = prim.getIndices()?.getArray();
    let g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    if (idx) g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
    g.applyMatrix4(m);
    g = g.toNonIndexed();
    piezas.push({ nombre: nodo.getName(), material: prim.getMaterial(), geo: g });
  }
}
const caja0 = new THREE.Box3();
piezas.forEach((p) => { p.geo.computeBoundingBox(); caja0.union(p.geo.boundingBox); });
console.log('Original:', caja0.min.toArray().map((v) => v.toFixed(2)), caja0.max.toArray().map((v) => v.toFixed(2)));

/* ---------- 2. Separar ruedas por eje (en coordenadas originales) ---------- */
const ruedas = EJES_ORIGINAL.map(() => []); // por eje: [{ material, posiciones[] }]
const resto = [];
for (const p of piezas) {
  const nombreMat = p.material.getName();
  const a = p.geo.getAttribute('position').array;
  if (!MATERIAL_RUEDA.has(nombreMat)) { resto.push(p); continue; }
  const porEje = EJES_ORIGINAL.map(() => []);
  const otros = [];
  for (let i = 0; i < a.length; i += 9) {
    const cx = (a[i] + a[i + 3] + a[i + 6]) / 3, cy = (a[i + 1] + a[i + 4] + a[i + 7]) / 3, cz = (a[i + 2] + a[i + 5] + a[i + 8]) / 3;
    const k = EJES_ORIGINAL.findIndex((e) => enRueda(cz) && Math.hypot(cx - e.x, cy - e.y) < e.r);
    const destino = k >= 0 ? porEje[k] : otros;
    for (let j = 0; j < 9; j++) destino.push(a[i + j]);
  }
  porEje.forEach((arr, k) => { if (arr.length) ruedas[k].push({ material: p.material, pos: arr }); });
  if (otros.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(otros), 3));
    resto.push({ nombre: p.nombre, material: p.material, geo: g });
  }
}
ruedas.forEach((r, k) => console.log(`Eje ${k + 1}:`, r.map((x) => `${x.material.getName()} ${x.pos.length / 9} tri`).join(', ')));

/* ---------- 2b. Entrega 2 · Ejes medidos en la llanta real y ruedas sin fragmentos ajenos ----------
 * Antes el centro y el radio de cada eje eran valores fijos aproximados (radio × 0.97) y un triángulo se asignaba
 * a la rueda si solo su centroide caía dentro del círculo. Así entraban fragmentos de piezas vecinas: la compresión
 * (cuantización por malla) vuelve a centrar cada malla en su caja y movía el pivote hasta 0.67 m del eje real; las
 * ruedas del remolque giraban alrededor de un punto que no era su eje. Ahora:
 *  - el centro (x, y) y el radio salen de la caja de los triángulos de llanta («Tire Plastic») de cada eje;
 *  - una pieza entra a la rueda solo si sus tres vértices están dentro del radio medido (más 2 %); el resto
 *    vuelve a la carrocería fija. La malla de cada rueda queda simétrica alrededor de su eje. */
// Medición iterativa del círculo de la llanta: solo cuentan los vértices de «Tire Plastic» a menos de 1.1 radios
// del centro estimado (hay vértices sueltos del mismo material en el chasis y triángulos largos cuyo centroide cae
// dentro del círculo). Se parte del valor aproximado y se refina con la caja de esos vértices (3 pasadas).
const MEDIDOS = ruedas.map((lista, k) => {
  let c = { ...EJES_ORIGINAL[k] };
  for (let it = 0; it < 3; it++) {
    const b = new THREE.Box3();
    lista.filter((x) => x.material.getName() === 'Tire Plastic').forEach((x) => {
      for (let i = 0; i < x.pos.length; i += 3) {
        if (Math.hypot(x.pos[i] - c.x, x.pos[i + 1] - c.y) <= c.r * 1.1) b.expandByPoint(new THREE.Vector3(x.pos[i], x.pos[i + 1], x.pos[i + 2]));
      }
    });
    if (b.isEmpty()) break;
    c = { x: (b.min.x + b.max.x) / 2, y: (b.min.y + b.max.y) / 2, r: (b.max.y - b.min.y) / 2 }; // radio vertical: el que toca el piso
  }
  return c;
});
MEDIDOS.forEach((m, k) => console.log(`Eje ${k + 1} medido: x ${m.x.toFixed(3)} y ${m.y.toFixed(3)} r ${m.r.toFixed(3)} (antes x ${EJES_ORIGINAL[k].x} y ${EJES_ORIGINAL[k].y} r ${EJES_ORIGINAL[k].r})`));
let devueltos = 0;
ruedas.forEach((lista, k) => {
  const m = MEDIDOS[k], lim = m.r * 1.02;
  lista.forEach((x) => {
    const dentro = [], fuera = [];
    for (let i = 0; i < x.pos.length; i += 9) {
      let ok = true;
      for (let j = 0; j < 9 && ok; j += 3) ok = Math.hypot(x.pos[i + j] - m.x, x.pos[i + j + 1] - m.y) <= lim;
      const d = ok ? dentro : fuera;
      for (let j = 0; j < 9; j++) d.push(x.pos[i + j]);
    }
    if (fuera.length) {
      devueltos += fuera.length / 9;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(fuera), 3));
      resto.push({ nombre: `${x.material.getName()}_junto_eje_${k + 1}`, material: x.material, geo: g });
    }
    x.pos = dentro;
  });
  ruedas[k] = lista.filter((x) => x.pos.length);
});
console.log(`Fragmentos ajenos devueltos a la carrocería: ${devueltos} triángulos`);

/* ---------- 3. Transformación global: frente a +X, piso y = 0, centro z = 0, defensa en x = 0 ---------- */
const escala = LARGO / (caja0.max.x - caja0.min.x);
const zc = (caja0.min.z + caja0.max.z) / 2;
// Original: frente en x mínimo. Giro de 180° en Y: x' = −(x − xmin), z' = −(z − zc)
const T = new THREE.Matrix4()
  .makeScale(escala, escala, escala)
  .multiply(new THREE.Matrix4().makeRotationY(Math.PI))
  .multiply(new THREE.Matrix4().makeTranslation(-caja0.min.x, -caja0.min.y, -zc));
const transformar = (v) => v.clone().applyMatrix4(T);

// Paneles planos de la caja: la malla original tiene pequeñas ondulaciones que, con iluminación PBR, se leen como
// lámina arrugada. En esas piezas, las normales casi alineadas con un eje (±12°) se enderezan a ese eje.
const ENDEREZAR = Math.cos(THREE.MathUtils.degToRad(12));
function enderezar(g) {
  const n = g.getAttribute('normal');
  for (let i = 0; i < n.count; i++) {
    const v = [n.getX(i), n.getY(i), n.getZ(i)];
    const k = v.reduce((m, c, j) => (Math.abs(c) > Math.abs(v[m]) ? j : m), 0);
    if (Math.abs(v[k]) >= ENDEREZAR) { const e = [0, 0, 0]; e[k] = Math.sign(v[k]); n.setXYZ(i, e[0], e[1], e[2]); }
  }
}
function preparar(posiciones, matriz = T, { plano = false } = {}) {
  let g = new THREE.BufferGeometry();
  // Copia: la geometría original se conserva intacta para medir anclas después (V9)
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(posiciones), 3));
  g.applyMatrix4(matriz);
  g = toCreasedNormals(g, PLIEGUE);
  if (plano) enderezar(g);
  g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-5);
  return g;
}

/* ---------- 4. Materiales PBR (color original conservado) ---------- */
const clearcoat = doc.createExtension(KHRMaterialsClearcoat);
function pbr(mat) {
  const n = mat.getName();
  const [r, g, b, a] = mat.getBaseColorFactor();
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const fijar = (metal, rugosidad) => { mat.setMetallicFactor(metal); mat.setRoughnessFactor(rugosidad); };
  if (n === 'CarPaint' || (n === 'Base_02' && lum > 0.5)) {
    fijar(0.15, n === 'CarPaint' ? 0.32 : 0.5);
    mat.setExtension('KHR_materials_clearcoat', clearcoat.createClearcoat().setClearcoatFactor(n === 'CarPaint' ? 1 : 0.25).setClearcoatRoughnessFactor(n === 'CarPaint' ? 0.08 : 0.3));
  } else if (n === 'Chrome_Light') fijar(1, 0.12);
  else if (n === 'Mirror') fijar(1, 0.04);
  else if (n === 'Metal') fijar(0.9, 0.3);
  else if (n === 'Metal_02') fijar(0.6, 0.55);
  else if (n === 'Tire Plastic') fijar(0, 0.88);
  else if (n === 'Glass_01') { fijar(0, 0.04); mat.setBaseColorFactor([r, g, b, Math.max(a, 0.38)]); mat.setAlphaMode('BLEND'); }
  else if (n === 'Glass_04') { fijar(0, 0.05); mat.setBaseColorFactor([r, g, b, 0.55]); mat.setAlphaMode('BLEND'); }
  else if (n === 'Red') { fijar(0, 0.3); mat.setEmissiveFactor([r * 0.35, g * 0.35, b * 0.35]); }
  else if (n === 'Leather' || n === 'Interior') fijar(0, 0.7);
  else if (n.startsWith('Base_01') || n.startsWith('Base_04')) fijar(0.45, 0.55); // chasis y piezas metálicas pintadas
  else if (n.startsWith('Base_02')) fijar(0.2, 0.6);
  else fijar(0, lum > 0.5 ? 0.45 : 0.55); // plásticos, plafones y señalización
  mat.setDoubleSided(false);
}
raiz.listMaterials().forEach(pbr);

/* ---------- 5. Nueva escena con nodos y mallas preparadas ---------- */
const buffer = raiz.listBuffers()[0];
const escenaVieja = raiz.listScenes()[0];
const nodosViejos = raiz.listNodes();
const escena = doc.createScene('tracto_conectividad');
raiz.setDefaultScene(escena);
const modelo = doc.createNode('tracto_con_remolque');
escena.addChild(modelo);

function primitiva(g, material) {
  const p = doc.createPrimitive().setMaterial(material);
  p.setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(g.getAttribute('position').array)).setBuffer(buffer));
  p.setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(g.getAttribute('normal').array)).setBuffer(buffer));
  p.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(g.index.array)).setBuffer(buffer));
  return p;
}

// Carrocería y resto de piezas: un nodo por objeto original (agrupando sus primitivas)
const porNombre = new Map();
resto.forEach((p) => { if (!porNombre.has(p.nombre)) porNombre.set(p.nombre, []); porNombre.get(p.nombre).push(p); });
const geometrias = []; // para el trazado de rayos de las anclas (coordenadas finales)
let triangulos = 0;
for (const [nombre, lista] of porNombre) {
  const malla = doc.createMesh(nombre);
  lista.forEach((p) => {
    // Caja del remolque (paneles claros del objeto Base_012): paneles planos
    const plano = nombre === 'Base_012' && p.material.getName() === 'Base_02';
    const g = preparar(p.geo.getAttribute('position').array, T, { plano });
    triangulos += g.index.count / 3;
    malla.addPrimitive(primitiva(g, p.material));
    geometrias.push(g);
  });
  modelo.addChild(doc.createNode(nombre).setMesh(malla));
}
// Ruedas: pivote en el centro del eje (coordenadas finales)
MEDIDOS.forEach((e, k) => {
  if (!ruedas[k].length) return;
  const centro = transformar(new THREE.Vector3(e.x, e.y, zc));
  const local = T.clone().premultiply(new THREE.Matrix4().makeTranslation(-centro.x, -centro.y, -centro.z));
  const malla = doc.createMesh(`rueda_eje_${k + 1}`);
  ruedas[k].forEach((r) => {
    const g = preparar(r.pos, local);
    triangulos += g.index.count / 3;
    malla.addPrimitive(primitiva(g, r.material));
    const gm = g.clone(); gm.translate(centro.x, centro.y, centro.z); geometrias.push(gm);
  });
  const nodo = doc.createNode(`rueda_eje_${k + 1}`).setMesh(malla).setTranslation(centro.toArray());
  nodo.setExtras({ radio: e.r * escala, centro: centro.toArray() }); // radio medido en la llanta (m, escala final)
  modelo.addChild(nodo);
});

/* ---------- 6. Anclas sobre la geometría real ---------- */
const mallas = geometrias.map((g) => { g.computeBoundingBox(); g.computeBoundingSphere(); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); });
const caja = new THREE.Box3(); mallas.forEach((m) => caja.union(m.geometry.boundingBox));
const rayo = new THREE.Raycaster();
function impacto(origen, dir) {
  rayo.set(origen, dir.normalize());
  const h = rayo.intersectObjects(mallas, false)[0];
  return h ? h.point : null;
}
const bboxDe = (nombreMat) => {
  const b = new THREE.Box3();
  resto.filter((p) => p.material.getName() === nombreMat).forEach((p) => { const g = p.geo.clone().applyMatrix4(T); g.computeBoundingBox(); b.union(g.boundingBox); });
  return b;
};
const asientos = bboxDe('Leather');           // operador
const pintura = bboxDe('CarPaint');           // cabina y cofre
const xAsiento = (asientos.min.x + asientos.max.x) / 2;
const ejeT1 = transformar(new THREE.Vector3(EJES_ORIGINAL[1].x, 0, zc)).x, ejeT2 = transformar(new THREE.Vector3(EJES_ORIGINAL[2].x, 0, zc)).x;
const xQuinta = (ejeT1 + ejeT2) / 2;
const xFinTracto = pintura.min.x;             // parte trasera de la cabina
const largoCaja = xFinTracto - caja.min.x;
// Parabrisas: cristales (Glass_01) por delante de los asientos; su centro de altura define dónde pegar el rayo
const vidrioFrontal = new THREE.Box3();
resto.filter((p) => p.material.getName() === 'Glass_01').forEach((p) => {
  const g = p.geo.clone().applyMatrix4(T); const a = g.getAttribute('position');
  // Solo el cristal por encima del cofre y a menos de 1.8 m por delante de los asientos (no faros ni calaveras)
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), y = a.getY(i), z = a.getZ(i);
    if (x > asientos.max.x && x < asientos.max.x + 1.8 && y > pintura.max.y * 0.5 && Math.abs(z) < 0.9) vidrioFrontal.expandByPoint(new THREE.Vector3(x, y, z));
  }
});
const yParabrisas = (vidrioFrontal.min.y + vidrioFrontal.max.y) / 2;
console.log('Parabrisas (cristal):', vidrioFrontal.min.toArray().map((v) => v.toFixed(2)), vidrioFrontal.max.toArray().map((v) => v.toFixed(2)), 'asientos', asientos.min.x.toFixed(2), asientos.max.x.toFixed(2));
const parabrisas = impacto(new THREE.Vector3(20, yParabrisas, 0), new THREE.Vector3(-1, 0, 0));
const ejeD = transformar(new THREE.Vector3(EJES_ORIGINAL[0].x, 0, zc)).x;
const anclas = {
  // V9: anclas que usan los capítulos 3–7 (seguridad patrimonial, paro de motor, seguridad vial y eficiencia)
  parabrisas,
  tablero: parabrisas && new THREE.Vector3(parabrisas.x - 0.45, parabrisas.y - 0.5, 0.25),   // tablero, detrás del cristal
  equipo: parabrisas && new THREE.Vector3(parabrisas.x - 0.75, parabrisas.y - 0.95, -0.25),  // equipo MOTUM bajo el tablero
  tanque: impacto(new THREE.Vector3((ejeD + ejeT1) / 2, 0.75 * escala, 20), new THREE.Vector3(0, 0, -1)), // tanque de combustible (costado visible)
  motor: impacto(new THREE.Vector3(-1.0, 20, 0), new THREE.Vector3(0, -1, 0)),
  antena: impacto(new THREE.Vector3(xAsiento + 0.35, 20, 0), new THREE.Vector3(0, -1, 0)),
  cabina: impacto(new THREE.Vector3(xAsiento, asientos.max.y - 0.05, 20), new THREE.Vector3(0, 0, -1)),
  remolque: impacto(new THREE.Vector3(caja.min.x + largoCaja * 0.5, 20, 0), new THREE.Vector3(0, -1, 0)),
  quintaRueda: new THREE.Vector3(xQuinta, 1.25 * escala, 0),
  puertas: impacto(new THREE.Vector3(caja.min.x - 20, caja.max.y * 0.55, 0), new THREE.Vector3(1, 0, 0)),
  frente: impacto(new THREE.Vector3(20, 1.3 * escala, 0), new THREE.Vector3(-1, 0, 0)),
};
for (const [n, p] of Object.entries(anclas)) {
  if (!p) throw new Error(`No se encontró la superficie para el ancla ${n}`);
  modelo.addChild(doc.createNode(`ancla_${n}`).setTranslation(p.toArray().map((v) => Number(v.toFixed(4)))));
  console.log(`ancla_${n}`, p.toArray().map((v) => v.toFixed(2)).join(', '));
}
modelo.setExtras({
  fuente: 'Modelo_3D_tracto_con_remolque.zip · tracto_con_remolque.glb',
  largo: Number((caja.max.x - caja.min.x).toFixed(3)), alto: Number(caja.max.y.toFixed(3)), ancho: Number((caja.max.z - caja.min.z).toFixed(3)),
  frente: '+x', escala: Number(escala.toFixed(5)), triangulos,
});
console.log('Final:', caja.min.toArray().map((v) => v.toFixed(2)), caja.max.toArray().map((v) => v.toFixed(2)), 'triángulos', triangulos);

/* ---------- 7. Limpieza y compresión ---------- */
escenaVieja.dispose();
nodosViejos.forEach((n) => n.dispose());
await doc.transform(prune({ keepLeaves: true }), dedup(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(salida, doc);
console.log('Escrito', salida);

/* ---------- 8. Entrega 2 · Verificación de las ruedas en el archivo final ----------
 * Lee el GLB escrito (ya cuantizado) y comprueba que cada rueda gira sobre su propio eje: el pivote del nodo
 * coincide con el centro de su geometría, el radio declarado coincide con el de la llanta y la llanta toca el piso. */
const { MeshoptDecoder } = await import('meshoptimizer');
await MeshoptDecoder.ready;
const final = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read(salida);
const TOL = 0.01; // m
let fallas = 0;
for (const n of final.getRoot().listNodes().filter((x) => /^rueda_eje_\d+$/.test(x.getName()))) {
  const W = new THREE.Matrix4().fromArray(n.getWorldMatrix());
  const b = new THREE.Box3(); const v = new THREE.Vector3(); const e = [0, 0, 0];
  n.getMesh().listPrimitives().forEach((p) => { const a = p.getAttribute('POSITION'); for (let i = 0; i < a.getCount(); i++) { a.getElement(i, e); b.expandByPoint(v.fromArray(e).applyMatrix4(W)); } });
  const [px, py] = n.getTranslation();
  const cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2, rGeo = (b.max.y - b.min.y) / 2, r = n.getExtras().radio;
  const ok = Math.abs(px - cx) < TOL && Math.abs(py - cy) < TOL && Math.abs(r - rGeo) < TOL && Math.abs(py - r) < TOL;
  if (!ok) fallas++;
  console.log(`${ok ? 'OK ' : 'MAL'} ${n.getName()}: pivote (${px.toFixed(3)}, ${py.toFixed(3)}) · centro (${cx.toFixed(3)}, ${cy.toFixed(3)}) · radio ${r.toFixed(3)} / llanta ${rGeo.toFixed(3)}`);
}
if (fallas) { console.error(`${fallas} rueda(s) no giran sobre su eje`); process.exit(2); }
