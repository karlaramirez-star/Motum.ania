/**
 * Escenario 3D del inicio V4 (se carga de forma diferida, solo con WebGL)
 *
 * - Vehículos genéricos procedurales (src/js/3d/vehiculos.js) en el estudio compartido (src/js/3d/estudio.js).
 * - La cámara sigue el scroll mediante poses clave por capítulo; nunca intercepta el scroll.
 * - Proyecta puntos del modelo (anclas) a la capa DOM de anotaciones: nodos, puntos y datos.
 * - Efectos conceptuales: geocerca, pulso de alerta (ámbar), señal de comando y carriles ADAS.
 *   Son representaciones visuales: no están conectadas a ninguna unidad real.
 * - Se pausa fuera de pantalla o con la pestaña oculta y libera la memoria de WebGL al destruirse.
 * - V8/V9: a partir de «02 · Conectividad» el vehículo protagonista es el tractocamión real del modelo entregado
 *   por MOTUM (tracto-conectividad.js). Se descarga una sola vez en segundo plano, entra con una transición al
 *   llegar al capítulo 2 y permanece en los capítulos 2 a 7 (cámaras, anclas y efectos adaptados a su geometría).
 *   Solo al volver al capítulo 1 regresa la composición de la portada.
 */
import * as THREE from 'three';
import { crearEstudio } from '../3d/estudio.js';
import { COMPOSICIONES, liberar } from '../3d/vehiculos.js';
import { crearTractoConectividad } from './tracto-conectividad.js';

const lerp = (a, b, t) => a + (b - a) * t;
const suave = (t) => t * t * (3 - 2 * t);
const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Poses de cámara por capítulo (composición larga: tractocamión con remolque, frente en x≈6.6)
// foco "cabina": encuadra la cabina; "conjunto": encuadra la unidad completa
const POSES = [
  { pos: [18.5, 2.1, 10.5], mira: [0.2, 2.0, 0], fov: 30, off: 0.28, foco: 'cabina' },     // 1 Movimiento
  { pos: [-4.5, 9.5, 47], mira: [-4.4, 2.3, 0], fov: 30, off: 0.19, foco: 'conjunto' },  // 2 Conectividad
  { pos: [-11, 9.5, 33], mira: [-2.6, 1.9, 0], fov: 32, off: 0.12, foco: 'conjunto' },  // 3 Seguridad patrimonial
  { pos: [16, 2.0, -12], mira: [0.6, 1.8, 0], fov: 30, off: 0.25, foco: 'cabina' },      // 4 Paro de motor
  { pos: [12.6, 3.0, 2.8], mira: [4.2, 2.45, 0.2], fov: 34, off: 0.16, foco: 'cabina' }, // 5 Seguridad vial
  { pos: [12.5, 2.9, 15.5], mira: [1.6, 1.5, 0], fov: 32, off: 0.15, foco: 'cabina' },   // 6 Eficiencia
  { pos: [10, 24, 26], mira: [-4, 0, 0], fov: 30, off: 0.28, foco: 'conjunto' },         // 7 Ecosistema
];
const FRENTE_BASE = 6.62, LARGO_BASE = 21.9;

function material(color, opacidad = 1) {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity: opacidad, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
}

export function crearEscenario({ escenario, contenedor, capa, composicion = 'dormitorio-caja-seca', reducido = false }) {
  const est = crearEstudio(contenedor, { fondo: null });
  const { escena, camara, renderer } = est;
  escena.fog.color.set('#0A2551');
  renderer.toneMappingExposure = 1.05;

  /* ---------------- Vehículo ---------------- */
  let vehiculo = null, info = { frente: FRENTE_BASE, cola: -15.3 }, poses = POSES;
  const raizVehiculo = new THREE.Group();
  escena.add(raizVehiculo);

  /* ---------------- V8 · Tractocamión real de «02 · Conectividad» ---------------- */
  // Defensa delantera en la misma posición que la composición base: la pose del capítulo 2 lo encuadra completo
  const tracto = crearTractoConectividad({ frente: FRENTE_BASE });
  raizVehiculo.add(tracto.grupo);
  // V9: poses de los capítulos 2–7 adaptadas al tractocamión real (defensa en x = 6.62, 22.5 m de largo, 4.39 m de
  // alto; cabina más alta y parabrisas en x ≈ 4.85). El capítulo 1 conserva la pose de la composición de la portada.
  const POSES_REALES = [
    null,
    { pos: [-4.5, 9.5, 47], mira: [-4.4, 2.3, 0], fov: 30, off: 0.19 },   // 2 Conectividad (pose V8, encuadre completo)
    { pos: [-11, 9.5, 33], mira: [-2.6, 2.0, 0], fov: 32, off: 0.12 },    // 3 Seguridad patrimonial
    { pos: [16, 2.3, -12], mira: [0.6, 2.0, 0], fov: 30, off: 0.25 },     // 4 Paro de motor
    { pos: [13.4, 3.4, 3.0], mira: [4.6, 2.75, 0.2], fov: 34, off: 0.16 }, // 5 Seguridad vial (parabrisas)
    { pos: [12.5, 3.1, 15.5], mira: [1.6, 1.7, 0], fov: 32, off: 0.15 },  // 6 Eficiencia
    { pos: [10, 24, 26], mira: [-4, 0, 0], fov: 30, off: 0.28 },          // 7 Ecosistema
  ].map((k) => k && { ...k, pos: new THREE.Vector3(...k.pos), mira: new THREE.Vector3(...k.mira) });
  const INFO_REAL = { frente: FRENTE_BASE, cola: FRENTE_BASE - 22.5 };
  // Entrega 1: el camión azul provisional (composición procedural) ya no se dibuja nunca. Solo se conserva como
  // referencia invisible para la pose de cámara del capítulo 1; el único vehículo visible es el tractocamión blanco.
  let presencia = 0;      // aparición del tractocamión blanco al terminar de cargarse (0 → 1)
  let poseReal = 0;       // las poses 2–7 pasan a las del tractocamión real cuando está listo
  let materialesVehiculo = [];
  function fundirVehiculo(a) {
    vehiculo.visible = a > 0.002;
    for (const x of materialesVehiculo) {
      if (a >= 0.998) { x.m.transparent = x.transparente; x.m.opacity = x.opacidad; x.m.depthWrite = x.escritura; }
      else { x.m.transparent = true; x.m.opacity = x.opacidad * a; x.m.depthWrite = x.escritura && a > 0.35; }
    }
  }
  // Entrega 1: sin camión azul, las anclas y medidas son siempre las del tractocamión blanco. Mientras se descarga
  // no hay anclas: las anotaciones esperan ocultas en lugar de señalar un vehículo que no se ve.
  const SIN_ANCLAS = {};
  const anclasActivas = () => (tracto.listo ? tracto.anclas : SIN_ANCLAS);
  // Medidas del vehículo visible (para efectos: geocerca, pulso, carriles y luz)
  const infoActiva = () => INFO_REAL;
  const centroActivo = new THREE.Vector3();
  let fuenteAnclas = null;
  function marcarAnclas() {
    const a = anclasActivas();
    if (fuenteAnclas === a) return;
    fuenteAnclas = a;
    // Las anotaciones sin ancla en la composición visible se ocultan (por ejemplo, sin remolque)
    capa.querySelectorAll('[data-ancla]').forEach((el) => el.classList.toggle('sin-ancla', !a[el.dataset.ancla]));
    capa.querySelectorAll('[data-linea="remolque"]').forEach((el) => el.classList.toggle('sin-ancla', !a.remolque));
  }

  function componer(clave) {
    if (!COMPOSICIONES[clave] || vehiculo?.userData.clave === clave) return;
    if (vehiculo) { fundirVehiculo(1); raizVehiculo.remove(vehiculo); liberar(vehiculo); }
    vehiculo = COMPOSICIONES[clave]();
    vehiculo.userData.clave = clave;
    raizVehiculo.add(vehiculo);
    materialesVehiculo = [];
    vehiculo.traverse((o) => {
      if (!o.isMesh) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
        if (!materialesVehiculo.some((x) => x.m === m)) materialesVehiculo.push({ m, transparente: m.transparent, opacidad: m.opacity, escritura: m.depthWrite });
      });
    });
    fundirVehiculo(0);
    const caja = new THREE.Box3().setFromObject(vehiculo);
    info = { frente: caja.max.x, cola: caja.min.x };
    const largo = info.frente - info.cola;
    const s = largo / LARGO_BASE;
    poses = POSES.map((k) => {
      const pos = new THREE.Vector3(...k.pos), mira = new THREE.Vector3(...k.mira);
      if (k.foco === 'cabina') {
        const dx = info.frente - FRENTE_BASE;
        pos.x += dx; mira.x += dx;
      } else {
        const m2 = mira.clone(); m2.x = info.frente - (FRENTE_BASE - mira.x) * s;
        pos.sub(mira).multiplyScalar(Math.max(0.55, s)).add(m2);
        mira.copy(m2);
      }
      return { ...k, pos, mira };
    });
    fuenteAnclas = null;
    marcarAnclas();
    centro.set((info.frente + info.cola) / 2, 0, 0);
    sucio = true;
  }

  /* ---------------- Efectos conceptuales ---------------- */
  const centro = new THREE.Vector3();
  const efectos = new THREE.Group();
  escena.add(efectos);
  // Geocerca: anillo y relleno sobre el piso
  const geocerca = new THREE.Group();
  const anilloGeo = new THREE.Mesh(new THREE.RingGeometry(13.6, 13.8, 128), material('#A6DBFF', 0.9));
  const rellenoGeo = new THREE.Mesh(new THREE.CircleGeometry(13.6, 96), material('#0056B8', 0.08));
  geocerca.add(anilloGeo, rellenoGeo);
  geocerca.rotation.x = -Math.PI / 2;
  geocerca.position.y = 0.03;
  geocerca.scale.set(1, 0.42, 1); // elipse alrededor de la unidad
  efectos.add(geocerca);
  // Pulso de alerta (ámbar, solo en el paro de motor)
  const pulsos = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 96), material('#F5A524', 0));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.04;
    efectos.add(m);
    return m;
  });
  // Señal de comando: haz vertical hacia la antena
  const haz = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.4, 40, 16, 1, true), material('#A6DBFF', 0));
  efectos.add(haz);
  // Carriles ADAS por delante de la unidad
  const carriles = new THREE.Group();
  [-1.75, 1.75].forEach((z) => {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(34, 0.12), material('#A6DBFF', 0.85));
    l.rotation.x = -Math.PI / 2; l.position.set(17, 0.04, z);
    carriles.add(l);
  });
  const zona = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.2), material('#0056B8', 0.16));
  zona.rotation.x = -Math.PI / 2; zona.position.set(7, 0.035, 0);
  carriles.add(zona);
  efectos.add(carriles);

  /* ---------------- Estado y cámara ---------------- */
  let destino = { t: 0, cap: 0, p: 0, entrada: 0, paso: -1 };
  let velocidad = reducido ? 0 : 1, sucio = true, reloj = 0;
  const VEL_MAX_UNIDAD = 22; // m/s: tope de desplazamiento de la unidad en la portada (≈ 80 km/h)
  let arrancoX = false, recorridoTotal = 0;
  const hacia = (a, b, f) => (reducido ? b : lerp(a, b, f));
  componer(composicion);
  const camPos = new THREE.Vector3(), camMira = new THREE.Vector3();
  let fovBase = 30, off = 0;

  // Un objeto por capítulo: pose() mezcla dos capítulos a la vez y no deben compartir memoria
  const mezclas = POSES.map(() => ({ pos: new THREE.Vector3(), mira: new THREE.Vector3(), fov: 30, off: 0 }));
  const poseDe = (k) => {
    if (k < 1 || poseReal <= 0) return poses[k];
    const p = poses[k], r = POSES_REALES[k];
    const m = mezclas[k];
    m.pos.lerpVectors(p.pos, r.pos, poseReal);
    m.mira.lerpVectors(p.mira, r.mira, poseReal);
    m.fov = lerp(p.fov, r.fov, poseReal);
    m.off = lerp(p.off, r.off, poseReal);
    return m;
  };
  function pose(t) {
    const i = Math.min(poses.length - 1, Math.floor(t));
    const j = Math.min(poses.length - 1, i + 1);
    const f = suave(limitar(t - i));
    const a = poseDe(i), b = poseDe(j);
    camPos.lerpVectors(a.pos, b.pos, f);
    camMira.lerpVectors(a.mira, b.mira, f);
    fovBase = lerp(a.fov, b.fov, f);
    off = lerp(a.off, b.off, f);
  }

  function encuadrar() {
    const r = contenedor.getBoundingClientRect();
    const W = Math.max(1, r.width), H = Math.max(1, r.height);
    const aspecto = W / H;
    // Mantiene la cobertura horizontal en pantallas verticales
    const tanH = Math.tan(THREE.MathUtils.degToRad(fovBase / 2)) * 1.6;
    let fov = THREE.MathUtils.radToDeg(2 * Math.atan(tanH / aspecto));
    fov = limitar(fov, fovBase * 0.82, 72);
    camara.fov = fov;
    camara.aspect = aspecto;
    const desplazar = aspecto < 1 ? 0 : off;
    camara.setViewOffset(W, H, -desplazar * W, 0, W, H);
    camara.updateProjectionMatrix();
    camara.position.copy(camPos);
    camara.lookAt(camMira);
  }

  /* ---------------- Proyección de anotaciones ---------------- */
  const anotaciones = [...capa.querySelectorAll('[data-ancla]')];
  const svg = capa.querySelector('[data-red]');
  const lineas = Object.fromEntries([...capa.querySelectorAll('[data-linea]')].map((p) => [p.dataset.linea, p]));
  const fijos = { plataforma: capa.querySelector('[data-nodo="plataforma"]'), centro: capa.querySelector('[data-nodo="centro"]') };
  const v = new THREE.Vector3();
  const pantalla = {};

  function proyectar(nombre, W, H) {
    const a = anclasActivas()[nombre];
    if (!a) return null;
    a.getWorldPosition(v);
    v.project(camara);
    if (v.z > 1) return null;
    return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H };
  }

  function actualizarCapa() {
    const W = capa.clientWidth, H = capa.clientHeight;
    const cache = {};
    for (const el of anotaciones) {
      const n = el.dataset.ancla;
      cache[n] ??= proyectar(n, W, H);
      const q = cache[n];
      if (!q) { el.style.opacity = '0'; continue; }
      el.style.removeProperty('opacity');
      el.style.transform = `translate3d(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px, 0)`;
    }
    // Red de conectividad (solo cuando el capítulo 2 está visible)
    if (destino.cap === 1 && svg) {
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const cr = capa.getBoundingClientRect();
      const centroDe = (el) => { const r = el.getBoundingClientRect(); return { x: r.left - cr.left + 8, y: r.top - cr.top + r.height / 2 }; };
      const u = cache.antena, plat = centroDe(fijos.plataforma), cen = centroDe(fijos.centro);
      const curva = (a, b, alto = 60) => (a && b ? `M${a.x} ${a.y} Q${(a.x + b.x) / 2} ${Math.min(a.y, b.y) - alto} ${b.x} ${b.y}` : '');
      lineas.motor?.setAttribute('d', curva(cache.motor, u, 40));
      lineas.remolque?.setAttribute('d', curva(cache.remolque, u, 50));
      lineas.operador?.setAttribute('d', curva(cache.cabina, u, 24));
      lineas.plataforma?.setAttribute('d', curva(u, plat, 90));
      lineas.centro?.setAttribute('d', curva(plat, cen, 20));
      pantalla.red = true;
    }
  }

  /* ---------------- Animación ---------------- */
  function paso(dt) {
    reloj += dt;
    const d = destino;
    // Entrada del vehículo en la portada (aparece con el scroll).
    // Entrega 2: la unidad se desplaza hacia su posición con inercia y velocidad máxima de vehículo (no salta con
    // un scroll rápido ni con la navegación directa), y ese desplazamiento real también hace girar las ruedas.
    const llegada = d.cap === 0 ? suave(limitar(0.3 + d.entrada * 0.7)) : 1;
    const xDestino = lerp(-16, 0, llegada);
    const xAntes = raizVehiculo.position.x;
    if (reducido || !arrancoX) { raizVehiculo.position.x = xDestino; arrancoX = true; }
    else {
      const falta = xDestino - xAntes;
      const tramo = Math.sign(falta) * Math.min(Math.abs(falta) * (1 - Math.exp(-dt * 4)), VEL_MAX_UNIDAD * dt);
      raizVehiculo.position.x = Math.abs(falta) < 0.001 ? xDestino : xAntes + tramo;
    }
    const desplazamiento = raizVehiculo.position.x - xAntes; // m que la unidad avanzó (+) o retrocedió (−) en este cuadro

    // Velocidad según el capítulo (el paro de motor detiene la unidad a partir del paso 5)
    let objetivo = 1;
    if (d.cap === 3) objetivo = d.paso >= 4 ? 0 : 1;
    else if (d.cap === 4 || d.cap === 5) objetivo = 0.55;
    else if (d.cap >= 6) objetivo = 0.3;
    if (reducido) objetivo = 0;
    velocidad = lerp(velocidad, objetivo, 1 - Math.exp(-dt * (objetivo < velocidad ? 1.6 : 2.4)));
    const avance = velocidad * 11 * dt; // m/s simulados para el movimiento visual
    est.avanzarCamino(avance / 24); // el asfalto (mosaico de 24 m) corre `avance` metros hacia −X

    // Tractocamión blanco: se descarga en cuanto arranca el escenario (Entrega 1: es el único vehículo del recorrido)
    if (tracto.estado === 'pendiente') tracto.cargar().then(() => { sucio = true; arrancar(); });
    const objetivoReal = tracto.listo ? 1 : 0;
    const k = reducido ? 1 : 1 - Math.exp(-dt * 5);
    presencia = Math.abs(objetivoReal - presencia) < 0.002 ? objetivoReal : lerp(presencia, objetivoReal, k);
    poseReal = tracto.listo ? (reducido ? 1 : lerp(poseReal, 1, 1 - Math.exp(-dt * 2.5))) : 0;
    if (presencia > 0 && presencia < 1) sucio = true; // sigue dibujando hasta terminar la transición
    tracto.fundir(presencia);
    fundirVehiculo(0);
    marcarAnclas();
    // Ruedas (Entrega 2): giran exactamente lo que la unidad recorre sobre el asfalto, avance del camino más su propio
    // desplazamiento, con el radio medido de cada llanta (extras del GLB). Sentido: frente hacia +X, giro sobre −Z.
    // Con movimiento reducido no giran. El ángulo se mantiene en [0, 2π) para no acumular error.
    const recorrido = reducido ? 0 : avance + desplazamiento;
    if (presencia > 0 && recorrido !== 0) tracto.ruedas.forEach((r) => {
      r.rotation.z = (r.rotation.z - recorrido / r.userData.radio) % (Math.PI * 2);
    });
    recorridoTotal += recorrido;

    // Efectos
    const conGeocerca = d.cap === 2 || (d.cap === 3 && d.paso >= 5);
    const alfaGeo = conGeocerca && destino.sostiene !== false ? 1 : 0;
    anilloGeo.material.opacity = hacia(anilloGeo.material.opacity, alfaGeo * (0.55 + (reducido ? 0.2 : 0.25 * Math.sin(reloj * 2.2))), 0.12);
    rellenoGeo.material.opacity = hacia(rellenoGeo.material.opacity, alfaGeo * 0.08, 0.12);
    const ia = infoActiva();
    centroActivo.set((ia.frente + ia.cola) / 2, 0, 0);
    geocerca.position.x = centroActivo.x + raizVehiculo.position.x;

    const alerta = d.cap === 3 && d.paso >= 0 && d.paso < 4;
    pulsos.forEach((m, k) => {
      const fase = reducido ? 0.4 + k * 0.2 : ((reloj * 0.45 + k / 3) % 1);
      const radio = 4 + fase * 12;
      m.scale.setScalar(radio);
      m.position.x = ia.frente - 3 + raizVehiculo.position.x;
      m.material.opacity = hacia(m.material.opacity, alerta ? (1 - fase) * 0.85 : 0, 0.15);
    });
    const antena = anclasActivas().antena;
    if (antena) {
      antena.getWorldPosition(v);
      haz.position.set(v.x, v.y + 20, v.z);
      const conHaz = d.cap === 3 && d.paso === 3;
      haz.material.opacity = hacia(haz.material.opacity, conHaz ? 0.35 + (reducido ? 0 : 0.15 * Math.sin(reloj * 9)) : 0, 0.15);
    }
    carriles.position.x = ia.frente - 6.6 + raizVehiculo.position.x;
    const conCarriles = d.cap === 4;
    carriles.children.forEach((m, k) => { m.material.opacity = hacia(m.material.opacity, conCarriles ? (k < 2 ? 0.75 : 0.16) : 0, 0.12); });

    // Cámara
    pose(d.t);
    encuadrar();
    // Leve parallax de respiración (desactivado con movimiento reducido)
    if (!reducido) camara.position.y += Math.sin(reloj * 0.4) * 0.05;

    // Luz principal siguiendo el centro de la unidad para sombras nítidas
    est.clave.target.position.set(centroActivo.x + raizVehiculo.position.x, 0, 0);
    est.clave.position.set(est.clave.target.position.x + 12, 18, 10);
  }

  /* ---------------- Bucle ---------------- */
  let raf = 0, ultimo = 0, visible = true, destruido = false, resolverListo;
  const listo = new Promise((r) => { resolverListo = r; });
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) arrancar(); }, { threshold: 0 });
  io.observe(escenario);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) arrancar(); });

  function cuadro(ahora) {
    raf = 0;
    if (destruido) return;
    const dt = Math.min(0.05, ultimo ? (ahora - ultimo) / 1000 : 0.016);
    ultimo = ahora;
    paso(dt);
    est.render();
    actualizarCapa();
    sucio = false;
    if (resolverListo) { resolverListo(); resolverListo = null; }
    // Con movimiento reducido solo se dibuja cuando cambia algo (scroll o tamaño)
    if (visible && !document.hidden && (!reducido || sucio)) raf = requestAnimationFrame(cuadro);
  }
  function arrancar() {
    if (!raf && !destruido) { ultimo = 0; raf = requestAnimationFrame(cuadro); }
  }
  const alRedimensionar = () => { est.redimensionar(); sucio = true; arrancar(); };
  addEventListener('resize', alRedimensionar);
  arrancar();

  return {
    listo,
    actualizar(estado) { destino = { ...estado }; sucio = true; arrancar(); },
    componer(clave) { componer(clave); arrancar(); },
    tiempo: () => reloj,
    // Diagnóstico (pruebas): estado del tractocamión de Conectividad y qué composición se ve
    conectividad: () => {
      const W = capa.clientWidth, H = capa.clientHeight;
      const enPantalla = (p) => { const q = p.clone().project(camara); return { x: (q.x * 0.5 + 0.5) * W, y: (-q.y * 0.5 + 0.5) * H }; };
      let caja = null;
      const anclasPx = {};
      if (tracto.listo) {
        const b = new THREE.Box3().setFromObject(tracto.grupo.children[0], true);
        const esquinas = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => enPantalla(new THREE.Vector3(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z)));
        caja = { x0: Math.min(...esquinas.map((e) => e.x)), x1: Math.max(...esquinas.map((e) => e.x)), y0: Math.min(...esquinas.map((e) => e.y)), y1: Math.max(...esquinas.map((e) => e.y)) };
        Object.entries(tracto.anclas).forEach(([n, o]) => { anclasPx[n] = enPantalla(o.getWorldPosition(new THREE.Vector3())); });
      }
      return {
        estado: tracto.estado, presencia, poseReal, procedural: vehiculo.visible, real: tracto.grupo.visible,
        anclas: Object.keys(tracto.anclas), ruedas: tracto.ruedas.length, giroRueda: tracto.ruedas[0]?.rotation.z ?? null,
        // Entrega 2: mecánica de ruedas para las pruebas (pivote en mundo, radio, giro y recorrido sobre el asfalto)
        mecanica: {
          x: raizVehiculo.position.x, recorrido: recorridoTotal, camino: est.suelo.material.map.offset.x,
          ruedas: tracto.ruedas.map((r) => {
            const p = r.getWorldPosition(new THREE.Vector3());
            const b = new THREE.Box3().setFromObject(r, true); const c = b.getCenter(new THREE.Vector3());
            return { nombre: r.name, radio: r.userData.radio, giro: r.rotation.z, pivote: [p.x, p.y, p.z], centro: [c.x, c.y, c.z], piso: b.min.y };
          }),
        },
        medidas: tracto.medidas, caja, anclasPx, memoria: { ...renderer.info.memory },
        // V9: los efectos siguen al vehículo visible (haz de comando sobre su antena, geocerca en su centro)
        efectos: (() => { const an = anclasActivas().antena?.getWorldPosition(new THREE.Vector3()); return { haz: [haz.position.x, haz.position.z], antena: an ? [an.x, an.z] : null, geocerca: geocerca.position.x, centro: centroActivo.x + raizVehiculo.position.x }; })(),
        velocidad,
      };
    },
    // Para capturas y pruebas: dibuja un cuadro sincrónico
    dibujar(dt = 0.016) { paso(dt); est.render(); actualizarCapa(); },
    destruir() {
      destruido = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      removeEventListener('resize', alRedimensionar);
      if (vehiculo) liberar(vehiculo);
      tracto.destruir();
      efectos.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
      est.destruir();
    },
  };
}
