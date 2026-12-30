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

// En el GLB de Home, las cuatro tapas bajo el frente de la caja forman una
// sola malla fija. Separarlas una vez para que hereden el giro de cada eje.
function montarTapas(raiz) {
  const tapas = raiz.getObjectByName('Base_03')?.children.find((m) => m.material?.name === 'Base_02');
  const ejes = [2, 3].map((n) => raiz.getObjectByName(`rueda_eje_${n}`));
  if (!tapas?.geometry.index || ejes.some((e) => !e)) return;

  raiz.updateMatrixWorld(true);
  const { index, attributes } = tapas.geometry;
  const partes = ejes.map((eje) => ({
    eje, centro: eje.getWorldPosition(new THREE.Vector3()), posiciones: [], normales: [],
  }));
  const p = new THREE.Vector3();
  const normal = new THREE.Vector3();
  for (let i = 0; i < index.count; i += 3) {
    p.fromBufferAttribute(attributes.position, index.getX(i)).applyMatrix4(tapas.matrixWorld);
    const parte = partes.find(({ centro, eje }) =>
      Math.hypot(p.x - centro.x, p.y - centro.y) < eje.userData.radio);
    if (!parte) return; // Conservar la malla original si cambia el modelo.
    for (let j = i; j < i + 3; j++) {
      const k = index.getX(j);
      p.fromBufferAttribute(attributes.position, k);
      normal.fromBufferAttribute(attributes.normal, k);
      parte.posiciones.push(p.x, p.y, p.z);
      parte.normales.push(normal.x, normal.y, normal.z);
    }
  }
  if (partes.some((parte) => !parte.posiciones.length)) return;
  for (const { eje, posiciones, normales } of partes) {
    const geometria = new THREE.BufferGeometry();
    geometria.setAttribute('position', new THREE.Float32BufferAttribute(posiciones, 3));
    geometria.setAttribute('normal', new THREE.Float32BufferAttribute(normales, 3));
    const pieza = new THREE.Mesh(geometria, tapas.material);
    pieza.name = `tapas_${eje.name}`;
    pieza.applyMatrix4(tapas.matrixWorld);
    eje.attach(pieza);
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
    montarTapas(raiz);
    raiz.traverse((o) => {
      if (o.name.startsWith('ancla_')) anclas[o.name.slice(6)] = o;
      // Un nodo por eje (sus mallas hijas pueden repetir el nombre): solo se gira el nodo del eje
      if (/^rueda_eje_\d+$/.test(o.name) && !/^rueda_eje_/.test(o.parent?.name || '')) {
        o.userData.radio = o.userData.radio || 0.57;
        if (o.name !== 'rueda_eje_1') centrarEje(o);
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
