/**
 * MOTUM V8 · Tractocamión real para «02 · Conectividad» (recorrido 3D del Inicio).
 *
 * Carga una sola vez public/modelos/tracto-conectividad.glb, preparado desde el ZIP entregado por MOTUM con
 * scripts/modelo-conectividad/preparar.mjs (ver public/modelos/LEEME.md). El GLB ya viene orientado (frente +X,
 * piso en y = 0, defensa delantera en x = 0), con materiales PBR, ruedas por eje y anclas sobre la geometría real.
 *
 * Este módulo solo:
 *  - lo descarga en segundo plano (compresión Meshopt; el decodificador ya forma parte del sitio),
 *  - expone sus anclas (motor, antena, cabina, remolque…) y sus ruedas (para girarlas con el movimiento),
 *  - permite fundirlo con el resto de la escena (opacidad) sin cargas repetidas ni parpadeos,
 *  - libera geometrías y materiales de la GPU al destruirse.
 * No toca las composiciones procedurales de src/js/3d/vehiculos.js ni el configurador 3D.
 */
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as THREE from 'three';

export const URL_TRACTO_CONECTIVIDAD = `${import.meta.env.BASE_URL}modelos/tracto-conectividad.glb`;

// La cuantización del GLB centra cada grupo en su caja completa, incluidas las
// piezas metálicas. Ajustar el pivote al neumático sin desplazar ninguna pieza.
function centrarEje(eje) {
  const goma = eje.children.find((m) => m.material?.name === 'Tire Plastic');
  if (!goma) return;
  goma.geometry.computeBoundingBox();
  const centro = goma.geometry.boundingBox.getCenter(new THREE.Vector3());
  goma.updateMatrix();
  centro.applyMatrix4(goma.matrix);
  centro.z = 0;
  eje.children.forEach((pieza) => pieza.position.sub(centro));
  eje.position.add(centro.multiply(eje.scale).applyQuaternion(eje.quaternion));
}

// El GLB agrupa ambos lados de cada eje. En Base_01 se mezclan los rines
// exteriores con el eje y los rines interiores de las llantas dobles.
// El espacio entre las dos llantas está a 0.96 m del plano central.
function separarBase(malla, exterior) {
  const geometria = malla.geometry.clone();
  const { index, attributes } = geometria;
  const limite = 0.96 / malla.parent.scale.z;
  const indices = [];
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
    const fuera = Math.abs(attributes.position.getZ(a)) > limite &&
      Math.abs(attributes.position.getZ(b)) > limite &&
      Math.abs(attributes.position.getZ(c)) > limite;
    if (fuera === exterior) indices.push(a, b, c);
  }
  geometria.setIndex(indices);
  return geometria;
}

// Reutilizar el rin delantero completo, incluido su acabado, en las cuatro
// caras exteriores bajo el frente del remolque. El giro lo da el propio eje.
function montarRines(raiz) {
  const tapas = raiz.getObjectByName('Base_03')?.children.find((m) => m.material?.name === 'Base_02');
  const ejes = [1, 2, 3].map((n) => raiz.getObjectByName(`rueda_eje_${n}`));
  const bases = ejes.map((e) => e?.children.find((m) => m.material?.name === 'Base_01'));
  const metales = ejes.map((e) => e?.children.find((m) => m.material?.name === 'Metal'));
  if (!tapas || bases.some((m) => !m?.geometry.index) || metales.some((m) => !m)) return;

  const exterior = separarBase(bases[0], true);
  for (const i of [1, 2]) {
    const eje = ejes[i];
    const interior = separarBase(bases[i], false);
    bases[i].geometry.dispose();
    bases[i].geometry = interior;
    metales[i].removeFromParent();
    metales[i].geometry.dispose();

    // Compensar la escala de cuantización del GLB para igualar el tamaño real.
    const base = new THREE.Mesh(exterior, bases[0].material);
    const metal = metales[0].clone();
    base.scale.copy(ejes[0].scale).divide(eje.scale);
    metal.scale.copy(base.scale);
    eje.add(base, metal);
  }
  tapas.removeFromParent();
  tapas.geometry.dispose();
}

export function crearTractoConectividad({ url = URL_TRACTO_CONECTIVIDAD, frente = 0 } = {}) {
  const grupo = new THREE.Group();
  grupo.name = 'tracto-conectividad';
  grupo.visible = false;
  const anclas = {};
  const ruedas = [];
  const materiales = []; // { m, transparente, opacidad, escrituraProfundidad }
  let estado = 'pendiente'; // pendiente | cargando | listo | error
  let opacidadActual = 0;
  let promesa = null;
  let medidas = null; // largo, alto, ancho, escala y triángulos (extras del GLB)

  function preparar(raiz) {
    raiz.traverse((o) => {
      if (/^rueda_eje_[2-5]$/.test(o.name)) centrarEje(o);
    });
    montarRines(raiz);
    raiz.traverse((o) => {
      if (o.name.startsWith('ancla_')) anclas[o.name.slice(6)] = o;
      // Un nodo por eje (sus mallas hijas pueden repetir el nombre): solo se gira el nodo del eje
      if (/^rueda_eje_\d+$/.test(o.name) && !/^rueda_eje_/.test(o.parent?.name || '')) {
        o.userData.radio = o.userData.radio || 0.57;
        ruedas.push(o);
      }
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
        if (materiales.some((x) => x.m === m)) return;
        materiales.push({ m, transparente: m.transparent, opacidad: m.opacity, escrituraProfundidad: m.depthWrite });
      });
    });
    medidas = raiz.getObjectByName('tracto_con_remolque')?.userData || null;
    raiz.position.x = frente;
    grupo.add(raiz);
    aplicarOpacidad(opacidadActual, true);
  }

  function aplicarOpacidad(a, forzar = false) {
    a = Math.min(1, Math.max(0, a));
    if (!forzar && Math.abs(a - opacidadActual) < 0.002) return;
    opacidadActual = a;
    grupo.visible = estado === 'listo' && a > 0.002;
    for (const x of materiales) {
      if (a >= 0.998) {
        x.m.transparent = x.transparente;
        x.m.opacity = x.opacidad;
        x.m.depthWrite = x.escrituraProfundidad;
      } else {
        x.m.transparent = true;
        x.m.opacity = x.opacidad * a;
        x.m.depthWrite = x.escrituraProfundidad && a > 0.35;
      }
    }
  }

  return {
    grupo,
    anclas,
    ruedas,
    get estado() { return estado; },
    get listo() { return estado === 'listo'; },
    get opacidad() { return opacidadActual; },
    get medidas() { return medidas; },
    /** Descarga y prepara el modelo una sola vez. Las llamadas siguientes devuelven la misma promesa. */
    cargar() {
      if (promesa) return promesa;
      estado = 'cargando';
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(MeshoptDecoder);
      promesa = loader.loadAsync(url).then((gltf) => {
        if (estado === 'destruido') return false;
        preparar(gltf.scene);
        estado = 'listo';
        aplicarOpacidad(opacidadActual, true);
        return true;
      }).catch((err) => {
        if (estado !== 'destruido') estado = 'error';
        console.warn('[Motum] No se pudo cargar el tractocamión de Conectividad; se conserva la composición actual.', err);
        return false;
      });
      return promesa;
    },
    /** Opacidad de 0 a 1 para fundirlo con la composición procedural (fuera de 0 y 1, transparente). */
    fundir: aplicarOpacidad,
    destruir() {
      estado = 'destruido';
      grupo.traverse((o) => {
        if (!o.isMesh) return;
        o.geometry?.dispose();
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
          Object.values(m).forEach((v) => { if (v && v.isTexture) v.dispose(); });
          m.dispose();
        });
      });
      grupo.removeFromParent();
      grupo.clear();
    },
  };
}
