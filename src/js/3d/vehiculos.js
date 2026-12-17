/**
 * Vehículos genéricos procedurales (Three.js) · MOTUM V4–V5
 * V5: detalle de tractocamión norteamericano de carga pesada (gálibos, parrilla con malla, faros con bisel,
 * extensores de cabina, líneas de aire, interior visible), rines perforados, costados de llanta y cinta reflejante.
 *
 * Tractocamiones con cabina dormitorio o corta, remolques de caja seca y refrigerada, y camión de reparto.
 * Son genéricos: sin emblemas, logotipos, placas identificables ni rasgos de un fabricante concreto.
 * Escala real en metros. Eje X hacia el frente de la unidad, Y hacia arriba y Z a lo ancho.
 *
 * Materiales PBR (MeshPhysicalMaterial): pintura metálica con barniz, cristal, cromo, aluminio y caucho.
 * Requieren un mapa de entorno en la escena (ver estudio.js) para sus reflejos.
 *
 * Cada vehículo devuelve un THREE.Group con:
 *   userData.anclas  → puntos de interés (antena, motor, cabina, quinta rueda, puertas…) para hotspots
 *   userData.ruedas  → grupos de rueda (para girarlos)
 *   userData.largo   → largo total aproximado
 *
 * Arquitectura preparada: si llegan modelos GLB definitivos con licencia, sustituyen a estas funciones
 * manteniendo los mismos nombres de anclas (ver public/modelos/LEEME.md).
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/* ------------------------------------------------------------------ */
/* Materiales                                                           */
/* ------------------------------------------------------------------ */
const cache = new Map();
function textura(clave, dibujar, w = 512, h = 512, repetir = [1, 1]) {
  if (cache.has(clave)) return cache.get(clave);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  dibujar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repetir);
  t.anisotropy = 4;
  cache.set(clave, t);
  return t;
}
// Banda de rodamiento (relieve)
const texBanda = () => textura('banda', (g, w, h) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#2a2a2a';
  for (let i = 0; i < 24; i++) {
    const x = (i / 24) * w;
    g.fillRect(x, 0, w / 60, h * 0.42);
    g.fillRect(x + w / 48, h * 0.58, w / 60, h * 0.42);
  }
  g.fillRect(0, h * 0.47, w, h * 0.06);
}, 512, 64, [6, 1]);
// Postes logísticos verticales de la caja (relieve)
const texPostes = () => textura('postes', (g, w, h) => {
  g.fillStyle = '#7a7a7a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) {
    const x = (i / 8) * w;
    const gr = g.createLinearGradient(x, 0, x + 18, 0);
    gr.addColorStop(0, '#7a7a7a'); gr.addColorStop(0.4, '#cfcfcf'); gr.addColorStop(0.7, '#3d3d3d'); gr.addColorStop(1, '#7a7a7a');
    g.fillStyle = gr; g.fillRect(x, 0, 18, h);
  }
}, 512, 64, [9, 1]);

// Escamas metálicas de la pintura (mapa normal de ruido fino)
const texEscamas = () => textura('escamas', (g, w, h) => {
  const img = g.createImageData(w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = 128 + (Math.random() - 0.5) * 70;
    img.data[i + 1] = 128 + (Math.random() - 0.5) * 70;
    img.data[i + 2] = 255;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}, 256, 256, [8, 8]);
// Costado de la llanta: anillos concéntricos sin marcas ni texto
const texCostado = () => textura('costado', (g, w, h) => {
  g.fillStyle = '#7d7d7d'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#6c6c6c' : '#8d8d8d'; g.fillRect(0, (i / 9) * h, w, h / 18); }
}, 64, 256, [1, 1]);
// Cinta reflejante roja y blanca (obligatoria en remolques)
const texReflejante = () => textura('reflejante', (g, w, h) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#F2F4F6' : '#C8102E'; g.fillRect((i / 8) * w, 0, w / 8, h); }
}, 256, 16, [10, 1]);
// Lámina con remaches para la caja seca
const texLamina = () => textura('lamina', (g, w, h) => {
  g.fillStyle = '#7f7f7f'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) {
    const x = (i / 8) * w;
    const gr = g.createLinearGradient(x, 0, x + 14, 0);
    gr.addColorStop(0, '#7f7f7f'); gr.addColorStop(0.45, '#c9c9c9'); gr.addColorStop(0.75, '#454545'); gr.addColorStop(1, '#7f7f7f');
    g.fillStyle = gr; g.fillRect(x, 0, 14, h);
    g.fillStyle = '#a8a8a8';
    for (let y = 6; y < h; y += 14) { g.beginPath(); g.arc(x + 28, y, 2.2, 0, Math.PI * 2); g.fill(); }
  }
}, 512, 128, [9, 1]);
// Malla de la parrilla (relieve hexagonal genérico)
const texMalla = () => textura('malla', (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#202020';
  for (let y = 0; y < h; y += 10) for (let x = (y / 10) % 2 ? 6 : 0; x < w; x += 12) { g.beginPath(); g.ellipse(x, y, 4.4, 3.4, 0, 0, Math.PI * 2); g.fill(); }
}, 128, 128, [5, 3]);

export function materiales(color = '#E9EDF2') {
  return {
    pintura: new THREE.MeshPhysicalMaterial({ color, metalness: 0.6, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.2, normalMap: texEscamas(), normalScale: new THREE.Vector2(0.04, 0.04) }),
    pinturaOscura: new THREE.MeshPhysicalMaterial({ color: '#2A3442', metalness: 0.4, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    cristal: new THREE.MeshPhysicalMaterial({ color: '#0B1522', metalness: 0.1, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6, transparent: true, opacity: 0.92 }),
    cromo: new THREE.MeshPhysicalMaterial({ color: '#E6EAEE', metalness: 1, roughness: 0.12, envMapIntensity: 1.3 }),
    aluminio: new THREE.MeshPhysicalMaterial({ color: '#C9D0D8', metalness: 0.85, roughness: 0.26, envMapIntensity: 1.1 }),
    plastico: new THREE.MeshStandardMaterial({ color: '#1B1F26', metalness: 0.1, roughness: 0.62 }),
    chasis: new THREE.MeshStandardMaterial({ color: '#15181D', metalness: 0.35, roughness: 0.55 }),
    caucho: new THREE.MeshStandardMaterial({ color: '#16171A', metalness: 0, roughness: 0.88, bumpMap: texBanda(), bumpScale: 0.6 }),
    costado: new THREE.MeshStandardMaterial({ color: '#1A1B1E', metalness: 0, roughness: 0.82, bumpMap: texCostado(), bumpScale: 0.35 }),
    malla: new THREE.MeshStandardMaterial({ color: '#2A2F36', metalness: 0.75, roughness: 0.35, bumpMap: texMalla(), bumpScale: 1.2 }),
    reflejante: new THREE.MeshStandardMaterial({ map: (() => { const t = texReflejante(); t.colorSpace = THREE.SRGBColorSpace; return t; })(), roughness: 0.35, metalness: 0, emissive: '#200000', emissiveIntensity: 0.25 }),
    interior: new THREE.MeshStandardMaterial({ color: '#2B2F36', metalness: 0.1, roughness: 0.8 }),
    lineaRoja: new THREE.MeshStandardMaterial({ color: '#B3121E', roughness: 0.5 }),
    lineaAzul: new THREE.MeshStandardMaterial({ color: '#1E4FB3', roughness: 0.5 }),
    faro: new THREE.MeshStandardMaterial({ color: '#F4F8FF', emissive: '#DDE8FF', emissiveIntensity: 1.6, metalness: 0.2, roughness: 0.15 }),
    calavera: new THREE.MeshStandardMaterial({ color: '#7A0A0A', emissive: '#FF2A1A', emissiveIntensity: 0.9, roughness: 0.3 }),
    ambar: new THREE.MeshStandardMaterial({ color: '#7A4A06', emissive: '#F5A524', emissiveIntensity: 0.8, roughness: 0.3 }),
  };
}

/* ------------------------------------------------------------------ */
/* Utilidades de geometría                                              */
/* ------------------------------------------------------------------ */
function extruirPerfil(puntos, profundidad, { bisel = 0.06, arco = null } = {}) {
  const s = new THREE.Shape();
  puntos.forEach(([x, y, tipo, cx, cy], i) => {
    if (i === 0) s.moveTo(x, y);
    else if (tipo === 'q') s.quadraticCurveTo(cx, cy, x, y);
    else s.lineTo(x, y);
  });
  if (arco) s.absarc(...arco);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: profundidad, bevelEnabled: bisel > 0, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 4, curveSegments: 28 });
  g.translate(0, 0, -profundidad / 2);
  g.computeVertexNormals();
  return g;
}
function caja(w, h, d, mat, x, y, z, r = 0.04, seg = 3) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), mat);
  m.position.set(x, y, z);
  return m;
}
function cilindro(r, largo, mat, x, y, z, eje = 'z', seg = 32) {
  const g = new THREE.CylinderGeometry(r, r, largo, seg);
  if (eje === 'z') g.rotateX(Math.PI / 2); else if (eje === 'x') g.rotateZ(Math.PI / 2);
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z);
  return m;
}
const sombras = (obj) => obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
function ancla(grupo, nombre, x, y, z) {
  const o = new THREE.Object3D();
  o.position.set(x, y, z);
  o.name = nombre;
  grupo.add(o);
  grupo.userData.anclas[nombre] = o;
}

/* ------------------------------------------------------------------ */
/* Ruedas                                                               */
/* ------------------------------------------------------------------ */
const geoCache = {};
function geoLlanta(R = 0.52, ancho = 0.3, rin = 0.29) {
  const k = `llanta${R}${ancho}`;
  if (geoCache[k]) return geoCache[k];
  const a = ancho / 2, h = R - rin;
  // Perfil de la llanta (radio, eje) con hombros redondeados
  const p = [
    [rin, -a * 0.86], [rin + h * 0.15, -a], [R - h * 0.18, -a * 0.98], [R - h * 0.04, -a * 0.86], [R, -a * 0.6],
    [R, a * 0.6], [R - h * 0.04, a * 0.86], [R - h * 0.18, a * 0.98], [rin + h * 0.15, a], [rin, a * 0.86],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(p, 56);
  g.rotateX(Math.PI / 2);
  geoCache[k] = g;
  return g;
}
function geoRin(rin = 0.29, ancho = 0.3) {
  const k = `rin${rin}`;
  if (geoCache[k]) return geoCache[k];
  const a = ancho / 2;
  const p = [
    [0.0, a * 0.2], [0.1, a * 0.22], [0.14, a * 0.55], [rin * 0.78, a * 0.6], [rin * 0.92, a * 0.74], [rin, a * 0.88], [rin, -a * 0.8], [0.0, -a * 0.7],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(p, 48);
  g.rotateX(-Math.PI / 2);
  geoCache[k] = g;
  return g;
}
function rueda(mat, { R = 0.52, ancho = 0.3, doble = false, lado = 1 } = {}) {
  const g = new THREE.Group();
  const llantas = doble ? [-(ancho / 2 + 0.015), ancho / 2 + 0.015] : [0];
  llantas.forEach((dz) => {
    const llanta = new THREE.Mesh(geoLlanta(R, ancho), mat.caucho);
    llanta.position.z = dz;
    g.add(llanta);
    // Costados con anillos de relieve (sin marca ni texto)
    [-1, 1].forEach((c) => {
      const anillo = new THREE.Mesh(new THREE.RingGeometry(0.3, R - 0.035, 48, 1), mat.costado);
      anillo.position.z = dz + c * (ancho / 2 - 0.004);
      if (c < 0) anillo.rotation.y = Math.PI;
      g.add(anillo);
    });
  });
  // Rin visible por el lado exterior
  const rin = new THREE.Mesh(geoRin(0.29, ancho), mat.aluminio);
  rin.position.z = llantas[llantas.length - 1] * (lado > 0 ? 1 : -1);
  if (lado < 0) rin.rotation.y = Math.PI;
  g.add(rin);
  // Perforaciones de ventilación del rin (10, como en los rines de aluminio de carga)
  for (let i = 0; i < 10; i++) {
    const a = (i / 10 + 0.05) * Math.PI * 2;
    const hueco = cilindro(0.032, 0.02, mat.chasis, Math.cos(a) * 0.22, Math.sin(a) * 0.22, rin.position.z + 0.075 * lado, 'z', 14);
    g.add(hueco);
  }
  // Maza cromada con tapa cónica y tuercas con capuchón
  const maza = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.12, 28).rotateX(Math.PI / 2 * lado), mat.cromo);
  maza.position.z = rin.position.z + 0.13 * lado;
  g.add(maza);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const tuerca = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 8).rotateX(Math.PI / 2 * lado), mat.cromo);
    tuerca.position.set(Math.cos(a) * 0.15, Math.sin(a) * 0.15, rin.position.z + 0.1 * lado);
    g.add(tuerca);
  }
  g.userData.radio = R;
  return g;
}
function eje(grupo, mat, x, { z = 1.0, doble = false, R = 0.52 } = {}) {
  [1, -1].forEach((lado) => {
    const r = rueda(mat, { R, doble, lado });
    r.position.set(x, R, z * lado);
    grupo.add(r);
    grupo.userData.ruedas.push(r);
  });
  grupo.add(cilindro(0.07, z * 2, mat.chasis, x, R, 0, 'z', 16));
}

/* ------------------------------------------------------------------ */
/* Tractocamión                                                         */
/* ------------------------------------------------------------------ */
export function tractocamion({ cabina = 'dormitorio', color = '#173B6E', mat = materiales(color) } = {}) {
  const t = new THREE.Group();
  t.name = `tractocamion-${cabina}`;
  t.userData = { anclas: {}, ruedas: [], largo: cabina === 'dormitorio' ? 8.4 : 6.6 };
  const dormitorio = cabina === 'dormitorio';
  const atras = dormitorio ? 1.24 : 2.85;      // parte trasera de la cabina
  const techo = dormitorio ? 4.0 : 3.12;       // altura máxima (con deflector en dormitorio)
  const W = 2.42;                              // ancho de cabina
  const xQuinta = dormitorio ? -0.5 : 0.75;    // quinta rueda (el perno rey del remolque se apoya aquí)
  t.userData.xQuinta = xQuinta;

  // Carrocería en dos piezas con biseles amplios: cofre (más angosto) y cabina con dormitorio
  const cofre = new THREE.Mesh(extruirPerfil([
    [6.3, 0.78], [6.36, 1.5], [6.3, 1.78], [5.92, 1.98, 'q', 6.26, 1.96], [4.5, 2.17], [4.42, 2.17], [4.42, 0.75],
  ], 2.0, { bisel: 0.14, arco: [5.0, 0.52, 0.66, Math.PI - 0.356, 0.356, true] }), mat.pintura);
  t.add(cofre);
  const perfil = [[4.5, 0.98], [4.5, 2.16], [4.32, 2.24, 'q', 4.42, 2.22], [3.62, 3.0], [3.42, 3.08, 'q', 3.55, 3.07], [3.0, 3.1]];
  if (dormitorio) {
    perfil.push([2.42, 3.9, 'q', 2.62, 3.14], [2.1, 4.02, 'q', 2.3, 4.02], [1.32, 4.02], [1.24, 3.92, 'q', 1.25, 4.02], [atras, 0.98]);
  } else {
    perfil.push([2.92, 3.1], [atras, 3.02, 'q', atras, 3.1], [atras, 0.98]);
  }
  const cuerpo = new THREE.Mesh(extruirPerfil(perfil, W - 0.2, { bisel: 0.1 }), mat.pintura);
  t.add(cuerpo);
  // Salpicaderas: molduras oscuras sobre el arco de la rueda delantera
  [1, -1].forEach((lado) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.055, 10, 40, Math.PI * 0.78), mat.plastico);
    m.position.set(5.0, 0.52, (1.0 + 0.16) * lado);
    m.rotation.z = Math.PI * 0.11;
    t.add(m);
  });

  // Faldones laterales (aerodinámica) entre ejes, en color de carrocería
  if (dormitorio) {
    [1, -1].forEach((lado) => t.add(caja(atras > 2 ? 0.1 : 2.95, 0.58, 0.06, mat.pintura, 2.8, 0.66, (W / 2 - 0.02) * lado, 0.03)));
  }

  // Parabrisas (dos hojas) y ventanas
  const vidrio = (puntos, z, ancho = 0.02) => {
    const m = new THREE.Mesh(extruirPerfil(puntos, ancho, { bisel: 0.01 }), mat.cristal);
    m.position.z = z;
    return m;
  };
  [1, -1].forEach((lado) => {
    t.add(vidrio([[4.22, 2.32], [3.66, 2.96], [3.08, 2.98], [3.06, 2.32]], (W / 2 + 0.0) * lado));          // puerta
    if (dormitorio) t.add(vidrio([[2.75, 2.6], [2.75, 2.95], [2.3, 2.95], [2.3, 2.6]], (W / 2 + 0.005) * lado)); // dormitorio
    // Línea de puerta (junta)
    t.add(caja(0.012, 1.85, 0.012, mat.plastico, 2.98, 2.07, (W / 2 + 0.02) * lado, 0.004, 1));
    t.add(caja(0.16, 0.035, 0.03, mat.cromo, 3.2, 2.12, (W / 2 + 0.03) * lado, 0.012));                    // manija
    // Espejos
    t.add(cilindro(0.018, 0.55, mat.cromo, 4.18, 2.55, (W / 2 + 0.22) * lado, 'z', 10));
    t.add(caja(0.08, 0.42, 0.2, mat.plastico, 4.16, 2.45, (W / 2 + 0.48) * lado, 0.04));
    // Escalones
    t.add(caja(0.42, 0.05, 0.18, mat.aluminio, 3.5, 0.62, (W / 2 - 0.05) * lado, 0.02));
    t.add(caja(0.42, 0.05, 0.18, mat.aluminio, 3.5, 0.95, (W / 2 - 0.05) * lado, 0.02));
  });
  const parabrisas = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.03, W - 0.3, 2, 0.012), mat.cristal);
  parabrisas.position.set(4.06, 2.7, 0);
  parabrisas.rotation.z = Math.atan2(3.0 - 2.24, 3.62 - 4.32) + Math.PI; // sigue la inclinación del parabrisas
  t.add(parabrisas);
  const poste = caja(1.0, 0.035, 0.04, mat.plastico, 4.08, 2.72, 0, 0.01, 1); // poste central
  poste.rotation.z = parabrisas.rotation.z;
  t.add(poste);

  // Frente: parrilla genérica, faros, defensa
  const parrilla = new THREE.Group();
  parrilla.add(caja(0.06, 0.78, 1.2, mat.cromo, 0, 0, 0, 0.03));
  for (let i = 0; i < 7; i++) parrilla.add(caja(0.08, 0.035, 1.08, mat.plastico, 0.012, -0.3 + i * 0.1, 0, 0.01, 1));
  parrilla.position.set(6.52, 1.36, 0);
  t.add(parrilla);
  [1, -1].forEach((lado) => {
    const faro = caja(0.08, 0.16, 0.42, mat.faro, 6.47, 1.22, 0.86 * lado, 0.05);
    t.add(faro);
    t.add(caja(0.06, 0.05, 0.12, mat.ambar, 6.46, 1.06, 1.0 * lado, 0.02));
  });
  t.add(caja(0.3, 0.4, W + 0.08, mat.aluminio, 6.62, 0.78, 0, 0.1));   // defensa
  t.add(caja(0.12, 0.12, 0.9, mat.plastico, 6.74, 0.62, 0, 0.04));   // toma inferior

  // Chasis, tanques, escapes y quinta rueda
  const finChasis = xQuinta - 1.45;
  [1, -1].forEach((lado) => t.add(caja(atras + 0.3 - finChasis, 0.26, 0.1, mat.chasis, (atras + 0.3 + finChasis) / 2, 0.98, 0.46 * lado, 0.02)));
  [1, -1].forEach((lado) => {
    t.add(cilindro(0.31, 1.3, mat.aluminio, dormitorio ? 2.1 : 2.05, 0.72, (W / 2 - 0.26) * lado, 'x', 36));
    t.add(cilindro(0.075, techo - 0.5, mat.cromo, atras - 0.12, 0.9 + (techo - 0.5) / 2, (W / 2 - 0.12) * lado, 'y', 20));
    t.add(caja(0.02, 0.62, 0.62, mat.plastico, finChasis + 0.2, 0.62, 0.98 * lado, 0.01)); // loderas
    t.add(caja(0.05, 0.12, 0.2, mat.calavera, finChasis + 0.16, 1.05, 1.0 * lado, 0.02));
  });
  const quinta = caja(1.05, 0.12, 1.05, mat.chasis, xQuinta, 1.18, 0, 0.05);
  t.add(quinta);
  // Antena GPS (genérica) en el techo
  t.add(caja(0.18, 0.05, 0.12, mat.plastico, 3.2, 3.14, 0, 0.02));

  // Ejes: direccional y tándem de tracción (llantas duales)
  eje(t, mat, 5.0, { z: 1.0 });
  eje(t, mat, xQuinta + 0.6, { z: 0.86, doble: true });
  eje(t, mat, xQuinta - 0.7, { z: 0.86, doble: true });

  detallarTracto(t, mat, { dormitorio, W, atras, techo, xQuinta, finChasis });

  // Puntos de interés
  ancla(t, 'antena', 3.2, 3.2, 0);
  ancla(t, 'motor', 5.6, 1.7, 0);
  ancla(t, 'cabina', 3.6, 2.4, 0.4);
  ancla(t, 'tablero', 3.9, 2.0, 0.6);
  ancla(t, 'quintaRueda', xQuinta, 1.3, 0);
  ancla(t, 'tanque', 2.1, 0.75, W / 2);
  ancla(t, 'equipo', 3.3, 1.6, -0.3);
  ancla(t, 'frente', 6.6, 1.3, 0);
  ancla(t, 'parabrisas', 4.0, 2.6, 0);
  sombras(t);
  return t;
}

// Detalles que distinguen un tractocamión norteamericano de carga pesada (genérico, sin marcas)
function detallarTracto(t, mat, { dormitorio, W, atras, techo, xQuinta, finChasis }) {
  // Luces de gálibo ámbar sobre el techo de la cabina y en las salpicaderas
  for (let i = 0; i < 5; i++) t.add(caja(0.07, 0.045, 0.12, mat.ambar, 3.36, 3.13, -0.56 + i * 0.28, 0.02));
  [1, -1].forEach((lado) => t.add(caja(0.1, 0.05, 0.03, mat.ambar, 5.62, 1.2, 1.06 * lado, 0.012)));
  // Visera sobre el parabrisas
  t.add(caja(0.34, 0.05, W - 0.28, mat.pinturaOscura, 3.48, 3.11, 0, 0.02));
  // Parrilla: marco cromado y malla de relieve
  t.add(caja(0.05, 0.86, 1.3, mat.cromo, 6.5, 1.36, 0, 0.05));
  t.add(caja(0.06, 0.74, 1.14, mat.malla, 6.515, 1.36, 0, 0.02, 1));
  // Faros con bisel cromado, tira LED y faros de niebla en la defensa
  [1, -1].forEach((lado) => {
    t.add(caja(0.07, 0.22, 0.5, mat.cromo, 6.445, 1.22, 0.86 * lado, 0.07));
    t.add(caja(0.09, 0.025, 0.44, mat.faro, 6.49, 1.33, 0.86 * lado, 0.01, 1));
    const niebla = cilindro(0.06, 0.04, mat.faro, 6.78, 0.8, 0.82 * lado, 'x', 20);
    t.add(niebla);
    t.add(cilindro(0.072, 0.03, mat.cromo, 6.765, 0.8, 0.82 * lado, 'x', 20));
  });
  // Limpiaparabrisas
  [0.45, -0.45].forEach((z) => {
    const l = caja(0.6, 0.015, 0.02, mat.plastico, 4.18, 2.42, z, 0.006, 1);
    l.rotation.z = 2.3;
    t.add(l);
  });
  // Espejos de cofre convexos
  [1, -1].forEach((lado) => {
    t.add(cilindro(0.012, 0.32, mat.plastico, 5.9, 2.08, (1.0 + 0.16) * lado, 'z', 8));
    t.add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 18, 12), mat.cromo).translateX(5.9).translateY(2.12).translateZ((1.0 + 0.32) * lado));
  });
  // Agarraderas cromadas junto a la puerta
  [1, -1].forEach((lado) => {
    t.add(cilindro(0.016, 0.9, mat.cromo, 4.32, 1.75, (W / 2 + 0.05) * lado, 'y', 10));
    t.add(cilindro(0.016, 0.7, mat.cromo, 2.98 - 0.08, 1.55, (W / 2 + 0.05) * lado, 'y', 10));
  });
  // Extensores de cabina (cierran el hueco hacia el remolque)
  if (dormitorio) [1, -1].forEach((lado) => {
    const ext = caja(0.42, 2.7, 0.04, mat.pintura, atras - 0.2, 2.55, (W / 2 - 0.04) * lado, 0.02);
    ext.rotation.y = 0.18 * lado;
    t.add(ext);
  });
  // Abrazaderas cromadas de los tanques y caja de baterías con escalón
  [1, -1].forEach((lado) => {
    const xt = dormitorio ? 2.1 : 2.05;
    [-0.42, 0.42].forEach((dx) => {
      const aro = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.018, 8, 40), mat.cromo);
      aro.rotation.y = Math.PI / 2;
      aro.position.set(xt + dx, 0.72, (W / 2 - 0.26) * lado);
      t.add(aro);
    });
    t.add(caja(0.55, 0.42, 0.5, mat.chasis, atras + 0.15, 0.7, (W / 2 - 0.3) * lado, 0.04));
    t.add(caja(0.56, 0.035, 0.5, mat.aluminio, atras + 0.15, 0.93, (W / 2 - 0.3) * lado, 0.01));
    // Escudo térmico perforado en los escapes
    const escudo = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.9, 24, 1, true, 0, Math.PI * 1.2), mat.cromo);
    escudo.position.set(atras - 0.12, techo - 1.1, (W / 2 - 0.12) * lado);
    escudo.rotation.y = lado > 0 ? -0.6 : Math.PI - 0.6;
    t.add(escudo);
    // Contrapeso cromado al pie de las loderas
    t.add(caja(0.03, 0.06, 0.62, mat.cromo, finChasis + 0.2, 0.32, 0.98 * lado, 0.01));
  });
  // Plataforma de servicio y tanques de aire detrás de la cabina
  t.add(caja(Math.max(0.6, atras - xQuinta - 0.9), 0.05, 1.0, mat.aluminio, (atras + xQuinta + 0.5) / 2, 1.14, 0, 0.01));
  [-0.3, 0.3].forEach((z) => t.add(cilindro(0.11, 0.8, mat.chasis, xQuinta + 0.9, 0.82, z, 'z', 18)));
  // Líneas de aire (roja y azul) en espiral hacia el remolque
  [[mat.lineaRoja, 0.16], [mat.lineaAzul, -0.16]].forEach(([m, z]) => {
    const puntos = [];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      puntos.push(new THREE.Vector3(atras - 0.08 - u * (atras - xQuinta - 0.2), 2.4 - u * 0.9 + Math.sin(u * Math.PI * 6) * 0.1, z + Math.cos(u * Math.PI * 6) * 0.1));
    }
    t.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos), 80, 0.016, 6), m));
  });
  // Interior visible a través del cristal: tablero, volante y asiento
  t.add(caja(0.45, 0.22, W - 0.5, mat.interior, 4.05, 2.15, 0, 0.04));
  const volante = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 8, 32), mat.interior);
  volante.position.set(3.82, 2.28, 0.55);
  volante.rotation.y = Math.PI / 2;
  volante.rotation.x = -0.45;
  t.add(volante);
  t.add(caja(0.5, 0.6, 0.55, mat.interior, 3.35, 1.85, 0.55, 0.08));
  t.add(caja(0.5, 0.6, 0.55, mat.interior, 3.35, 1.85, -0.55, 0.08));
}

// Detalles del remolque: cinta reflejante, luces de identificación, bisagras y manivela del patín
function detallarRemolque(r, mat, { L, H, W, piso, xFrente, xAtras }) {
  [1, -1].forEach((lado) => {
    const cinta = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.4, 0.05), mat.reflejante);
    cinta.position.set(xFrente - L / 2, piso + 0.2, (W / 2 + 0.035) * lado);
    if (lado < 0) cinta.rotation.y = Math.PI;
    r.add(cinta);
    // Bisagras de las puertas traseras
    for (let i = 0; i < 4; i++) r.add(caja(0.05, 0.08, 0.1, mat.cromo, xAtras - 0.04, piso + 0.35 + i * (H - 0.7) / 3, (W / 2 - 0.06) * lado, 0.01));
  });
  // Cinta en la parte trasera y en la defensa
  const trasera = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.25, 0.05), mat.reflejante);
  trasera.position.set(xAtras - 0.035, piso + 0.12, 0);
  trasera.rotation.y = -Math.PI / 2;
  r.add(trasera);
  const defensa = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.4, 0.06), mat.reflejante);
  defensa.position.set(xAtras + 0.185, 0.62, 0);
  defensa.rotation.y = -Math.PI / 2;
  r.add(defensa);
  // Tres luces rojas de identificación arriba al centro
  [-0.25, 0, 0.25].forEach((z) => r.add(caja(0.03, 0.05, 0.1, mat.calavera, xAtras - 0.03, piso + H - 0.12, z, 0.01)));
  // Manivela del patín de apoyo
  r.add(cilindro(0.02, 0.5, mat.chasis, xFrente - 2.2, 0.9, 1.1, 'z', 8));
  r.add(caja(0.05, 0.22, 0.05, mat.chasis, xFrente - 2.2, 0.82, 1.36, 0.01));
}

/* ------------------------------------------------------------------ */
/* Remolques                                                            */
/* ------------------------------------------------------------------ */
export function remolque({ tipo = 'caja-seca', mat = materiales('#E9EDF2') } = {}) {
  const r = new THREE.Group();
  r.name = `remolque-${tipo}`;
  r.userData = { anclas: {}, ruedas: [], largo: 16.15 };
  const L = 16.15, H = 2.85, W = 2.6, piso = 1.28;
  const frio = tipo === 'refrigerado';
  const panel = frio
    ? new THREE.MeshPhysicalMaterial({ color: '#F4F6F8', metalness: 0.25, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.15, bumpMap: texPostes(), bumpScale: 0.25 })
    : new THREE.MeshPhysicalMaterial({ color: '#D3D8DE', metalness: 0.7, roughness: 0.3, clearcoat: 0.3, bumpMap: texLamina(), bumpScale: 0.5 });
  const xFrente = 0.9; // el perno rey queda 0.9 m detrás del frente
  const caja0 = caja(L, H, W, panel, xFrente - L / 2, piso + H / 2, 0, 0.07, 4);
  r.add(caja0);
  // Rieles superior e inferior
  [1, -1].forEach((lado) => {
    r.add(caja(L, 0.12, 0.05, mat.aluminio, xFrente - L / 2, piso + 0.06, (W / 2 + 0.01) * lado, 0.02));
    r.add(caja(L, 0.08, 0.04, mat.aluminio, xFrente - L / 2, piso + H - 0.04, (W / 2 + 0.01) * lado, 0.02));
    // Faldones aerodinámicos
    r.add(caja(6.2, 0.7, 0.04, mat.pinturaOscura, xFrente - 7.2, 0.86, (W / 2 - 0.12) * lado, 0.02));
    // Luces de gálibo
    for (let i = 0; i < 4; i++) r.add(caja(0.08, 0.05, 0.03, mat.ambar, xFrente - 1 - i * 4.4, piso + 0.18, (W / 2 + 0.03) * lado, 0.01));
  });
  // Puertas traseras: dos hojas, barras de cierre y calaveras
  const xAtras = xFrente - L;
  r.add(caja(0.04, H - 0.1, 0.02, mat.plastico, xAtras - 0.01, piso + H / 2, 0, 0.005, 1));
  [-0.65, -0.25, 0.25, 0.65].forEach((z) => r.add(cilindro(0.022, H - 0.25, mat.cromo, xAtras - 0.04, piso + H / 2, z, 'y', 10)));
  [1, -1].forEach((lado) => r.add(caja(0.04, 0.14, 0.3, mat.calavera, xAtras - 0.03, piso + 0.25, 1.05 * lado, 0.02)));
  r.add(caja(0.12, 0.12, W - 0.3, mat.chasis, xAtras + 0.25, 0.62, 0, 0.03)); // defensa trasera
  // Patín de apoyo
  [1, -1].forEach((lado) => r.add(caja(0.12, 0.95, 0.12, mat.chasis, xFrente - 2.2, 0.75, 0.85 * lado, 0.02)));
  // Unidad de refrigeración al frente
  if (frio) {
    const unidad = caja(0.46, 1.9, 2.1, new THREE.MeshPhysicalMaterial({ color: '#E8ECF0', metalness: 0.3, roughness: 0.4, clearcoat: 0.5 }), xFrente + 0.24, piso + 1.55, 0, 0.12);
    r.add(unidad);
    for (let i = 0; i < 9; i++) r.add(caja(0.02, 0.03, 1.7, mat.plastico, xFrente + 0.48, piso + 0.85 + i * 0.16, 0, 0.008, 1));
  }
  detallarRemolque(r, mat, { L, H, W, piso, xFrente, xAtras });
  // Ejes tándem
  eje(r, mat, xAtras + 2.6, { z: 0.86, doble: true });
  eje(r, mat, xAtras + 1.35, { z: 0.86, doble: true });
  // Puntos de interés
  ancla(r, 'puertas', xAtras - 0.05, piso + 1.6, 0);
  ancla(r, 'remolque', xFrente - L / 2, piso + H + 0.1, 0);
  ancla(r, 'sensorTemperatura', xFrente - 1.2, piso + 2.2, W / 2);
  ancla(r, 'enganche', xFrente - 0.2, piso - 0.05, 0);
  sombras(r);
  return r;
}

/* ------------------------------------------------------------------ */
/* Camión de reparto (cabina sobre motor y caja)                         */
/* ------------------------------------------------------------------ */
export function reparto({ color = '#E9EDF2', mat = materiales(color) } = {}) {
  const t = new THREE.Group();
  t.name = 'reparto';
  t.userData = { anclas: {}, ruedas: [], largo: 8.6 };
  const W = 2.3;
  // Cabina sobre motor: perfil con parabrisas inclinado
  const perfil = [[3.6, 0.7], [3.72, 1.3], [3.72, 1.9], [3.5, 2.8, 'q', 3.7, 2.7], [3.25, 2.92, 'q', 3.42, 2.9], [1.95, 2.92], [1.9, 2.85, 'q', 1.9, 2.92], [1.9, 0.9], [2.4, 0.9], [2.45, 0.7]];
  t.add(new THREE.Mesh(extruirPerfil(perfil, W - 0.1, { arco: [3.0, 0.48, 0.58, Math.PI - 0.38, 0.38, true] }), mat.pintura));
  const vid = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.92, W - 0.2, 2, 0.012), mat.cristal);
  vid.position.set(3.66, 2.36, 0); vid.rotation.z = 0.24;
  // Parrilla genérica y defensa del camión de reparto
  const parrillaR = new THREE.Group();
  parrillaR.add(caja(0.05, 0.42, 1.3, mat.plastico, 0, 0, 0, 0.03));
  for (let i = 0; i < 5; i++) parrillaR.add(caja(0.06, 0.03, 1.2, mat.cromo, 0.01, -0.16 + i * 0.08, 0, 0.01, 1));
  parrillaR.position.set(3.74, 1.42, 0);
  t.add(parrillaR);
  t.add(vid);
  [1, -1].forEach((lado) => {
    const v = new THREE.Mesh(extruirPerfil([[3.4, 1.95], [3.25, 2.72], [2.35, 2.72], [2.35, 1.95]], 0.02, { bisel: 0.01 }), mat.cristal);
    v.position.z = (W / 2 + 0.005) * lado;
    t.add(v);
    t.add(caja(0.08, 0.36, 0.16, mat.plastico, 3.5, 2.3, (W / 2 + 0.28) * lado, 0.04));
    t.add(caja(0.06, 0.14, 0.3, mat.faro, 3.74, 1.1, 0.82 * lado, 0.04));
  });
  t.add(caja(0.22, 0.32, W + 0.04, mat.plastico, 3.78, 0.68, 0, 0.08));
  [1, -1].forEach((lado) => t.add(caja(0.07, 0.2, 0.36, mat.cromo, 3.72, 1.1, 0.82 * lado, 0.05)));
  for (let i = 0; i < 3; i++) t.add(caja(0.06, 0.04, 0.1, mat.ambar, 3.28, 2.94, -0.25 + i * 0.25, 0.015));
  t.add(caja(0.4, 0.42, W - 0.6, mat.interior, 3.15, 1.95, 0, 0.05));
  // Caja seca
  const panel = new THREE.MeshPhysicalMaterial({ color: '#E6EAEE', metalness: 0.5, roughness: 0.32, clearcoat: 0.4, bumpMap: texPostes(), bumpScale: 0.4 });
  t.add(caja(5.9, 2.45, 2.42, panel, -1.25, 1.05 + 1.22, 0, 0.06, 4));
  t.add(caja(5.9, 0.1, 0.04, mat.aluminio, -1.25, 1.08, 1.23, 0.02));
  t.add(caja(5.9, 0.1, 0.04, mat.aluminio, -1.25, 1.08, -1.23, 0.02));
  t.add(caja(0.1, 0.2, 2.3, mat.chasis, -4.25, 0.72, 0, 0.03));
  [1, -1].forEach((lado) => {
    const cinta = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.05), mat.reflejante);
    cinta.position.set(-1.25, 1.2, (2.42 / 2 + 0.03) * lado);
    if (lado < 0) cinta.rotation.y = Math.PI;
    t.add(cinta);
  });
  [1, -1].forEach((lado) => t.add(caja(0.04, 0.14, 0.24, mat.calavera, -4.22, 1.1, 1.0 * lado, 0.02)));
  [1, -1].forEach((lado) => t.add(caja(6.8, 0.22, 0.09, mat.chasis, -0.6, 0.82, 0.42 * lado, 0.02)));
  eje(t, mat, 3.0, { z: 0.95, R: 0.48 });
  eje(t, mat, -2.6, { z: 0.82, doble: true, R: 0.48 });
  ancla(t, 'antena', 2.6, 2.98, 0);
  ancla(t, 'motor', 3.2, 1.2, 0);
  ancla(t, 'cabina', 2.8, 2.2, 0.3);
  ancla(t, 'tablero', 3.3, 1.9, 0.5);
  ancla(t, 'puertas', -4.25, 2.2, 0);
  ancla(t, 'equipo', 2.4, 1.5, -0.3);
  ancla(t, 'frente', 3.8, 1.2, 0);
  ancla(t, 'parabrisas', 3.6, 2.3, 0);
  sombras(t);
  return t;
}

/* ------------------------------------------------------------------ */
/* Composiciones                                                        */
/* ------------------------------------------------------------------ */
// Une tractocamión y remolque en el perno rey. Devuelve el grupo con las anclas de ambos.
export function tractoConRemolque({ cabina = 'dormitorio', remolque: tipo = 'caja-seca', color = '#173B6E' } = {}) {
  const mat = materiales(color);
  const g = new THREE.Group();
  const t = tractocamion({ cabina, color, mat });
  const r = remolque({ tipo, mat });
  r.position.x = t.userData.xQuinta; // perno rey sobre la quinta rueda
  g.add(t, r);
  g.userData = { anclas: { ...t.userData.anclas, ...r.userData.anclas }, ruedas: [...t.userData.ruedas, ...r.userData.ruedas], largo: 22.5, partes: { tracto: t, remolque: r } };
  g.name = `${t.name}+${r.name}`;
  return g;
}

export const COMPOSICIONES = {
  'dormitorio-caja-seca': () => tractoConRemolque({ cabina: 'dormitorio', remolque: 'caja-seca' }),
  'dormitorio-refrigerado': () => tractoConRemolque({ cabina: 'dormitorio', remolque: 'refrigerado', color: '#E7EBF0' }),
  'corta-caja-seca': () => tractoConRemolque({ cabina: 'corta', remolque: 'caja-seca', color: '#3A4352' }),
  'tracto-dormitorio': () => { const t = tractocamion({ cabina: 'dormitorio' }); t.userData.partes = { tracto: t }; return t; },
  'tracto-corta': () => { const t = tractocamion({ cabina: 'corta', color: '#3A4352' }); t.userData.partes = { tracto: t }; return t; },
  reparto: () => { const t = reparto({ color: '#E7EBF0' }); t.userData.partes = { tracto: t }; return t; },
};

// Liberación de memoria de un vehículo
export function liberar(obj) {
  obj.traverse((o) => {
    if (o.isMesh) {
      o.geometry?.dispose?.();
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m?.dispose?.());
    }
  });
}
