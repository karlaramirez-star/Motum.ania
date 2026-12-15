/**
 * Escena 3D de bienvenida de Ania (Three.js).
 *
 * Narrativa (≈4 s, se puede saltar):
 *   1. Partículas en profundidad sobre Medianoche.
 *   2. Convergen y dibujan el logotipo de Ania, muestreado de la geometría exacta del SVG
 *      oficial (anillos, astas y punto). Encima aparece el archivo oficial, para que el logotipo
 *      se vea exacto, nunca re-dibujado.
 *   3. El punto de la "i" se desprende y crece hasta volverse la presencia; las letras se
 *      disuelven en una capa de partículas que orbita a su alrededor.
 *   4. Aviso "lista": el formulario aparece integrado en la escena.
 *
 * La presencia 3D sigue el mismo lenguaje que <ania-presencia> (src/js/ania/presencia.js):
 * mismos estados, colores de núcleo, halo, ondas, órbita, barras de voz, ámbar y anillo de éxito.
 *
 * Uso:
 *   const escena = crearEscenaBienvenida({ contenedor, ancla, modo: 'completo' | 'breve', onFase });
 *   escena.estado = 'atencion'; escena.nivel = 0.4; escena.bandas = [..7 valores 0–1..];
 *   escena.saltar(); escena.destruir();
 */
import * as THREE from 'three';

const ESTADOS = ['reposo', 'atencion', 'escuchando', 'pensando', 'hablando', 'alerta', 'exito'];
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)].map((v) => v / 255);
// Núcleo por estado: [centro, medio, borde]. Idénticos a la presencia 2D.
const NUCLEO = {
  reposo: ['#FFFFFF', '#B4C5FF', '#2252E8'],
  atencion: ['#FFFFFF', '#C6D4FF', '#3D68F2'],
  escuchando: ['#F4FBFF', '#93CFFF', '#3C86F5'],
  pensando: ['#FCFAFF', '#CDBDFF', '#7559E0'],
  hablando: ['#FFFFFF', '#B4C5FF', '#2252E8'],
  alerta: ['#FFF7E8', '#FFC45E', '#E38B00'],
  exito: ['#FFFFFF', '#B4C5FF', '#2252E8'],
};
const NUCLEO_RGB = Object.fromEntries(Object.entries(NUCLEO).map(([k, v]) => [k, v.map(hex)]));
// Núcleo de voz (bienvenida): al hablar el núcleo se queda, en azules profundos, y las barras viven encima
const NUCLEO_VOZ = ['#C6D4FF', '#5B85FF', '#2D3A9E'].map(hex);
const BARRAS_COL = ['#6F8BFF', '#A9BAFF', '#E2E8FF', '#FFFFFF', '#E2E8FF', '#A9BAFF', '#6F8BFF'].map((h) => new THREE.Color(...hex(h)));
const BARRAS_BASE = [0.36, 0.56, 0.8, 1, 0.8, 0.56, 0.36];

// Geometría del logotipo oficial (public/marca/ania-logo-negativo.svg, viewBox -4 -50 392 154)
const LOGO = { ancho: 392, cx: 192, cy: 27, trazo: 18, punto: { x: 253, y: -30, r: 14 } };
const TRAZOS = [
  { tipo: 'anillo', cx: 50, cy: 50, r: 41 },
  { tipo: 'linea', x: 91, y0: 50, y1: 100 },
  { tipo: 'linea', x: 131, y0: 0, y1: 100 },
  { tipo: 'arco', cx: 172, cy: 50, r: 41 }, // mitad superior de la "n"
  { tipo: 'linea', x: 213, y0: 50, y1: 100 },
  { tipo: 'linea', x: 253, y0: 0, y1: 100 },
  { tipo: 'anillo', cx: 334, cy: 50, r: 41 },
  { tipo: 'linea', x: 375, y0: 50, y1: 100 },
];
const areaTrazo = (t) => (t.tipo === 'anillo' ? 2 * Math.PI * t.r : t.tipo === 'arco' ? Math.PI * t.r : t.y1 - t.y0) * LOGO.trazo;

function muestrearLogo(n, rnd) {
  const pts = [];
  const areas = TRAZOS.map(areaTrazo);
  const areaPunto = Math.PI * LOGO.punto.r ** 2;
  const total = areas.reduce((a, b) => a + b, 0) + areaPunto;
  const nPunto = Math.max(40, Math.round((n * areaPunto) / total) * 2); // el punto, más denso: es la presencia
  for (let i = 0; i < nPunto; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * LOGO.punto.r;
    pts.push([LOGO.punto.x + Math.cos(a) * r, LOGO.punto.y + Math.sin(a) * r, 1]);
  }
  const resto = n - nPunto;
  const sumaTrazos = areas.reduce((a, b) => a + b, 0);
  TRAZOS.forEach((t, k) => {
    const m = Math.round((resto * areas[k]) / sumaTrazos);
    for (let i = 0; i < m; i++) {
      const o = (rnd() - 0.5) * LOGO.trazo;
      if (t.tipo === 'linea') pts.push([t.x + o, t.y0 + rnd() * (t.y1 - t.y0), 0]);
      else {
        const a = t.tipo === 'anillo' ? rnd() * Math.PI * 2 : Math.PI + rnd() * Math.PI; // y hacia abajo: π..2π = mitad superior
        pts.push([t.cx + Math.cos(a) * (t.r + o), t.cy + Math.sin(a) * (t.r + o), 0]);
      }
    }
  });
  return pts.slice(0, n);
}

// Generador pseudoaleatorio estable (la escena se ve igual en cada visita)
function prng(semilla = 7) {
  let s = semilla >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp01 = (x) => Math.min(1, Math.max(0, x));

/* ----------------------------- Shaders ----------------------------- */
const VS_PARTICULAS = /* glsl */ `
attribute vec3 aDisp; attribute vec3 aLogo; attribute vec3 aDir; attribute vec4 aSemilla; attribute vec3 aColor; attribute float aPunto;
uniform float uT, uFormar, uAbsorber, uAngulo, uRadio, uNivel, uPx, uOpac, uTamLogo, uTamCapa, uAlerta;
uniform vec3 uCentro, uAmbar;
varying vec3 vColor; varying float vAlpha;
vec3 rotY(vec3 v, float a){ float c = cos(a), s = sin(a); return vec3(c*v.x + s*v.z, v.y, -s*v.x + c*v.z); }
vec3 rotX(vec3 v, float a){ float c = cos(a), s = sin(a); return vec3(v.x, c*v.y - s*v.z, s*v.y + c*v.z); }
void main(){
  float f1 = clamp((uFormar - aSemilla.x*0.4)/0.6, 0., 1.); f1 = f1*f1*(3. - 2.*f1);
  float f2 = clamp((uAbsorber - aSemilla.y*0.35)/0.65, 0., 1.); f2 = f2*f2*(3. - 2.*f2);
  vec3 deriva = vec3(sin(uT*0.31 + aSemilla.z*6.283), cos(uT*0.23 + aSemilla.w*6.283), sin(uT*0.17 + aSemilla.x*9.0)) * 0.22;
  vec3 p = mix(aDisp + deriva, aLogo, f1);
  vec3 d = rotX(rotY(aDir, uAngulo*(0.35 + aSemilla.z*1.1)), 0.38);
  float rr = uRadio * (1.9 + aSemilla.w*1.7) * (1. + uNivel*0.38*aSemilla.x);
  vec3 capa = uCentro + d*rr*vec3(1., 0.8, 1.) + deriva*0.15*uRadio;
  vec3 objetivo = mix(capa, uCentro + aDir*uRadio*0.45, aPunto);
  p = mix(p, objetivo, f2) + vec3(0., 0., 1.) * sin(f2*3.14159) * (1.2 + aSemilla.z*2.2) * (1. - aPunto);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  float tam = mix(uTamLogo, uTamCapa*(0.55 + aSemilla.y*0.95), f2) * mix(0.7 + aSemilla.z*0.9, 1., f1);
  gl_PointSize = tam * uPx * (14. / -mv.z);
  float brillo = 0.72 + 0.28*sin(uT*(0.8 + aSemilla.w*1.8) + aSemilla.x*20.);
  vAlpha = uOpac * mix(0.55, 0.95, f1*(1. - f2)) * mix(1., brillo, 1. - f1*(1. - f2)) * (1. - aPunto*f2) * mix(1., 1.25, f2) * (1. + uNivel*0.6*f2);
  vColor = mix(aColor, uAmbar, uAlerta * step(0.72, aSemilla.z));
}`;
const FS_PARTICULAS = /* glsl */ `
varying vec3 vColor; varying float vAlpha;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.12, d) * vAlpha;
  gl_FragColor = vec4(vColor * a, a);
}`;

const VS_NUCLEO = /* glsl */ `
uniform float uT, uDesplaz;
varying vec3 vN; varying vec3 vP;
void main(){
  vec3 q = position;
  float d = (sin(q.x*3.1 + uT*0.9) + sin(q.y*2.7 + uT*1.13 + 1.3) + sin(q.z*3.7 + uT*0.77 + 2.1)) / 3.;
  vec3 pos = position * (1. + d*uDesplaz);
  vec4 mv = modelViewMatrix * vec4(pos, 1.);
  vN = normalize(normalMatrix * normal);
  vP = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;
const FS_NUCLEO = /* glsl */ `
uniform vec3 uC0, uC1, uC2, uLuz, uBorde; uniform float uOpac;
varying vec3 vN; varying vec3 vP;
void main(){
  vec3 N = normalize(vN), V = normalize(-vP), L = normalize(uLuz);
  // Mismo degradado radial que la presencia 2D (centro → medio → borde), con el centro de luz
  // desplazado hacia la luz: así gana volumen sin dejar de ser la presencia de Ania.
  float t = max(dot(N, normalize(V + L*0.45)), 0.);
  vec3 c = mix(uC2, uC1, smoothstep(0.38, 0.86, t));
  c = mix(c, uC0, smoothstep(0.86, 0.985, t));
  c += pow(max(dot(N, normalize(L + V)), 0.), 60.) * 0.22;
  float fr = pow(1. - max(dot(N, V), 0.), 2.2);
  c = mix(c, uC2 * 0.75, fr * 0.35) + uBorde * fr * 0.45;
  gl_FragColor = vec4(c * uOpac, uOpac);
}`;

const VS_PLANO = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
// Capa trasera: halo, ondas, alerta y anillo de éxito. Coordenadas en unidades del radio del núcleo.
const FS_AURA = /* glsl */ `
uniform float uEsc, uT, uNivel, uResp, uLatido, uExitoP, uOpac;
uniform float wR, wA, wE, wP, wH, wAl, wX, uVoz;
varying vec2 vUv;
void sobre(inout vec4 acc, vec3 c, float a){ acc.rgb = c*a + acc.rgb*(1. - a); acc.a = a + acc.a*(1. - a); }
float anillo(float r, float rad, float w){ return 1. - smoothstep(w*0.5, w*0.5 + 0.03, abs(r - rad)); }
float disco(float r, float rad){ return 1. - smoothstep(rad - 0.05, rad + 0.05, r); }
void main(){
  vec2 p = (vUv - 0.5) * 2. * uEsc; float r = length(p);
  vec4 acc = vec4(0.);
  float wHalo = wR + wA + wX + wH*mix(0.35, 1.0, uVoz);
  // Brillo atmosférico (iluminación de la escena)
  sobre(acc, vec3(0.20, 0.36, 0.95), exp(-max(r - 1., 0.)*1.25) * 0.28 * (wHalo + wE*0.6 + wP*0.6) * (1. + uNivel*0.8));
  if (wHalo > 0.01) {
    float s = 1. + uResp*0.035 + wA*0.05 + uNivel*0.22*wH*uVoz;
    sobre(acc, vec3(45., 58., 158.)/255., disco(r, 2.12*s) * 0.28 * wHalo);
    sobre(acc, vec3(34., 82., 232.)/255., disco(r, 1.6*(1. + uResp*0.025 + uNivel*0.16*wH*uVoz)) * (0.42 + wA*0.12 + uNivel*0.2) * wHalo);
  }
  if (wE > 0.01) for (int i = 0; i < 3; i++) {
    float f = fract(uT*(0.38 + uNivel*0.5) + float(i)/3.);
    sobre(acc, vec3(150., 175., 255.)/255., anillo(r, 1.28 + f*1.45 + uNivel*0.25, 0.05) * (1. - f) * 0.75 * wE);
  }
  if (wAl > 0.01) {
    sobre(acc, vec3(245., 165., 36.)/255., disco(r, 2.2) * 0.18 * uLatido * wAl);
    sobre(acc, vec3(120., 96., 70.)/255., anillo(r, 1.95*(1. + uLatido*0.04), 0.045) * 0.8 * wAl);
    sobre(acc, vec3(245., 165., 36.)/255., anillo(r, 1.42*(1. + uLatido*0.06), 0.08) * wAl);
  }
  if (wX > 0.01) {
    float ang = atan(p.x, p.y); if (ang < 0.) ang += 6.28318;
    float e = 1. - pow(1. - uExitoP, 3.);
    sobre(acc, vec3(160., 185., 255.)/255., anillo(r, 1.95, 0.075) * step(ang, e*6.28318) * wX);
  }
  gl_FragColor = acc * uOpac;
}`;
// Capa delantera: barras de voz (hablando) y confirmación (éxito).
const FS_FRENTE = /* glsl */ `
uniform float uEsc, uExitoP, uOpac, wH, wX; uniform float uAlto[7]; uniform vec3 uColBarra[7];
varying vec2 vUv;
void sobre(inout vec4 acc, vec3 c, float a){ acc.rgb = c*a + acc.rgb*(1. - a); acc.a = a + acc.a*(1. - a); }
float segmento(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0., 1.); return length(pa - ba*h); }
float rect(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main(){
  vec2 p = (vUv - 0.5) * 2. * uEsc; vec4 acc = vec4(0.);
  float aa = fwidth(p.x) * 1.2;
  if (wH > 0.01) for (int i = 0; i < 7; i++) {
    float h = max(0.2, uAlto[i]);
    float d = rect(p - vec2((float(i) - 3.)*0.33, 0.), vec2(0.1, h*0.5), 0.1);
    sobre(acc, uColBarra[i], (1. - smoothstep(-aa, aa, d)) * wH);
  }
  if (wX > 0.01) {
    float pc = clamp((uExitoP - 0.35)/0.5, 0., 1.);
    if (pc > 0.) {
      vec2 a = vec2(-0.38, -0.02), b = vec2(-0.08, -0.30), c = vec2(0.42, 0.28);
      float l1 = min(1., pc*2.);
      float d = segmento(p, a, a + (b - a)*l1);
      if (pc > 0.5) d = min(d, segmento(p, b, b + (c - b)*(pc - 0.5)*2.));
      sobre(acc, vec3(34., 82., 232.)/255., (1. - smoothstep(0.065 - aa, 0.065 + aa, d)) * wX);
    }
  }
  gl_FragColor = acc * uOpac;
}`;

/* ----------------------------- Escena ----------------------------- */
export function crearEscenaBienvenida({ contenedor, ancla, modo = 'completo', onFase = () => {}, urlLogo, nucleoVoz = false } = {}) {
  const movil = () => contenedor.clientWidth < 760;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  const lienzo = renderer.domElement;
  lienzo.className = 'bv-lienzo';
  lienzo.setAttribute('aria-hidden', 'true');
  contenedor.appendChild(lienzo);

  // Logotipo oficial (archivo), sincronizado con las partículas
  const logo = document.createElement('img');
  logo.className = 'bv-logo-escena';
  logo.alt = '';
  logo.setAttribute('aria-hidden', 'true');
  logo.decoding = 'async';
  logo.src = urlLogo;
  contenedor.appendChild(logo);

  const escena = new THREE.Scene();
  const DIST = 14;
  const camara = new THREE.PerspectiveCamera(35, 1, 0.1, 80);
  camara.position.set(0, 0, DIST);

  // ---- Partículas ----
  const nucleosCPU = navigator.hardwareConcurrency || 4;
  const N = Math.round((movil() ? 1300 : 2600) * (nucleosCPU <= 4 ? 0.75 : 1));
  const rnd = prng(20261215);
  const logoPts = muestrearLogo(N, rnd);
  const aDisp = new Float32Array(N * 3), aLogo = new Float32Array(N * 3), aDir = new Float32Array(N * 3);
  const aSemilla = new Float32Array(N * 4), aColor = new Float32Array(N * 3), aPunto = new Float32Array(N);
  const LAV = hex('#BDBAF0'), AZ = hex('#5B85FF'), BL = [0.93, 0.95, 1];
  for (let i = 0; i < N; i++) {
    const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    aDir.set([s * Math.cos(th), u, s * Math.sin(th)], i * 3);
    aSemilla.set([rnd(), rnd(), rnd(), rnd()], i * 4);
    const esPunto = logoPts[i][2];
    aPunto[i] = esPunto;
    const c = esPunto ? AZ : rnd() < 0.55 ? BL : rnd() < 0.6 ? LAV : AZ;
    aColor.set(c, i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  geo.setAttribute('aDisp', new THREE.BufferAttribute(aDisp, 3));
  geo.setAttribute('aLogo', new THREE.BufferAttribute(aLogo, 3));
  geo.setAttribute('aDir', new THREE.BufferAttribute(aDir, 3));
  geo.setAttribute('aSemilla', new THREE.BufferAttribute(aSemilla, 4));
  geo.setAttribute('aColor', new THREE.BufferAttribute(aColor, 3));
  geo.setAttribute('aPunto', new THREE.BufferAttribute(aPunto, 1));
  const uP = {
    uT: { value: 0 }, uFormar: { value: 0 }, uAbsorber: { value: 0 }, uAngulo: { value: 0 }, uRadio: { value: 1 },
    uNivel: { value: 0 }, uPx: { value: renderer.getPixelRatio() }, uOpac: { value: 0 }, uTamLogo: { value: 2.6 },
    uTamCapa: { value: 2.8 }, uAlerta: { value: 0 }, uCentro: { value: new THREE.Vector3() }, uAmbar: { value: new THREE.Color('#F5A524') },
  };
  const matP = new THREE.ShaderMaterial({ uniforms: uP, vertexShader: VS_PARTICULAS, fragmentShader: FS_PARTICULAS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const particulas = new THREE.Points(geo, matP);
  particulas.frustumCulled = false;
  particulas.renderOrder = 2;
  escena.add(particulas);

  // ---- Presencia: aura trasera, núcleo, órbita y capa delantera ----
  const presencia = new THREE.Group();
  escena.add(presencia);
  const ESC_AURA = 3.3;
  const uniformesPeso = () => Object.fromEntries(['wR', 'wA', 'wE', 'wP', 'wH', 'wAl', 'wX'].map((k) => [k, { value: 0 }]));
  const uA = { uVoz: { value: nucleoVoz ? 1 : 0 }, uEsc: { value: ESC_AURA }, uT: { value: 0 }, uNivel: { value: 0 }, uResp: { value: 0 }, uLatido: { value: 0 }, uExitoP: { value: 0 }, uOpac: { value: 0 }, ...uniformesPeso() };
  const plano = new THREE.PlaneGeometry(2 * ESC_AURA, 2 * ESC_AURA);
  const matAura = new THREE.ShaderMaterial({ uniforms: uA, vertexShader: VS_PLANO, fragmentShader: FS_AURA, transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true });
  const aura = new THREE.Mesh(plano, matAura);
  aura.renderOrder = 0;
  presencia.add(aura);

  const uN = { uT: { value: 0 }, uDesplaz: { value: 0.03 }, uC0: { value: new THREE.Vector3() }, uC1: { value: new THREE.Vector3() }, uC2: { value: new THREE.Vector3() }, uLuz: { value: new THREE.Vector3(-0.35, 0.45, 1) }, uBorde: { value: new THREE.Vector3(...hex('#BDBAF0')) }, uOpac: { value: 0 } };
  const geoNucleo = new THREE.SphereGeometry(1, movil() ? 64 : 96, movil() ? 48 : 64);
  const matNucleo = new THREE.ShaderMaterial({ uniforms: uN, vertexShader: VS_NUCLEO, fragmentShader: FS_NUCLEO, transparent: true, premultipliedAlpha: true });
  const nucleo = new THREE.Mesh(geoNucleo, matNucleo);
  nucleo.renderOrder = 1;
  presencia.add(nucleo);

  // Órbita (pensando): inclinada, los puntos pasan por delante y por detrás del núcleo
  const orbita = new THREE.Group();
  orbita.rotation.set(1.12, 0, -0.32);
  const circ = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 129 }, (_, i) => { const a = (i / 128) * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * 1.75, Math.sin(a) * 1.75, 0); }));
  const matLinea = new THREE.LineDashedMaterial({ color: 0xa0a0f0, dashSize: 0.04, gapSize: 0.1, transparent: true, opacity: 0, depthWrite: false });
  const linea = new THREE.Line(circ, matLinea);
  linea.computeLineDistances();
  orbita.add(linea);
  const geoBola = new THREE.SphereGeometry(1, 20, 14);
  const bolas = [
    { f: 0, r: 0.16, c: '#FFFFFF' },
    { f: 0.36, r: 0.1, c: '#96AAFF' },
    { f: 0.62, r: 0.12, c: '#BDBAF0' },
  ].map((b) => {
    const m = new THREE.Mesh(geoBola, new THREE.MeshBasicMaterial({ color: b.c, transparent: true, opacity: 0 }));
    m.scale.setScalar(b.r);
    m.renderOrder = 3;
    orbita.add(m);
    return { ...b, m };
  });
  presencia.add(orbita);

  const uF = { uEsc: { value: ESC_AURA }, uExitoP: { value: 0 }, uOpac: { value: 0 }, wH: { value: 0 }, wX: { value: 0 }, uAlto: { value: new Array(7).fill(0) }, uColBarra: { value: BARRAS_COL } };
  const matFrente = new THREE.ShaderMaterial({ uniforms: uF, vertexShader: VS_PLANO, fragmentShader: FS_FRENTE, transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true });
  const frente = new THREE.Mesh(plano, matFrente);
  frente.renderOrder = 4;
  frente.position.z = 1.05;
  presencia.add(frente);

  // ---- Medidas (pantalla ↔ mundo) ----
  const m = { W: 1, H: 1, u: 1, R: 1, centro: new THREE.Vector3(), logoPx: 1, logoCentro: { x: 0, y: 0 }, escLogo: 1 };
  const aMundo = (x, y) => new THREE.Vector3((x - m.W / 2) * m.u, -(y - m.H / 2) * m.u, 0);
  function medir() {
    const r = contenedor.getBoundingClientRect();
    m.W = Math.max(1, r.width); m.H = Math.max(1, r.height);
    renderer.setSize(m.W, m.H, false);
    camara.aspect = m.W / m.H;
    camara.updateProjectionMatrix();
    m.u = (2 * Math.tan(THREE.MathUtils.degToRad(camara.fov / 2)) * DIST) / m.H;
    const a = ancla.getBoundingClientRect();
    const S = Math.min(a.width, a.height);
    m.R = S * 0.17 * m.u;
    m.centro.copy(aMundo(a.left - r.left + a.width / 2, a.top - r.top + a.height / 2));
    // Logotipo: centrado, ligeramente arriba
    m.logoPx = Math.min(m.W * (m.W < 760 ? 0.72 : 0.42), 560);
    m.logoCentro = { x: m.W / 2, y: m.H * 0.44 };
    m.escLogo = (m.logoPx / LOGO.ancho) * m.u;
    const c0 = aMundo(m.logoCentro.x, m.logoCentro.y);
    for (let i = 0; i < N; i++) {
      const [sx, sy] = logoPts[i];
      aLogo.set([c0.x + (sx - LOGO.cx) * m.escLogo, c0.y - (sy - LOGO.cy) * m.escLogo, 0], i * 3);
    }
    const anchoMundo = m.W * m.u, altoMundo = m.H * m.u;
    const r2 = prng(99);
    for (let i = 0; i < N; i++) aDisp.set([(r2() - 0.5) * anchoMundo * 1.25, (r2() - 0.5) * altoMundo * 1.25, -12 + r2() * 14.5], i * 3);
    geo.attributes.aLogo.needsUpdate = true;
    geo.attributes.aDisp.needsUpdate = true;
    Object.assign(logo.style, { width: `${m.logoPx}px`, left: `${m.logoCentro.x - m.logoPx / 2}px`, top: `${m.logoCentro.y - (m.logoPx * 154) / 392 / 2}px` });
    uP.uRadio.value = m.R;
    uP.uTamLogo.value = m.W < 760 ? 2.2 : 2.6;
  }
  medir();

  // ---- Estado ----
  const pesos = Object.fromEntries(ESTADOS.map((e) => [e, e === 'reposo' ? 1 : 0]));
  let estado = 'reposo', nivel = 0, nivelSuave = 0, exitoInicio = 0, velTransicion = 7;
  let bandas = new Array(7).fill(0);
  const puntero = { x: 0, y: 0, tx: 0, ty: 0 };
  const alMover = (e) => { puntero.tx = (e.clientX / innerWidth) * 2 - 1; puntero.ty = (e.clientY / innerHeight) * 2 - 1; };
  addEventListener('pointermove', alMover, { passive: true });
  const ro = new ResizeObserver(() => medir());
  ro.observe(contenedor);

  // ---- Línea de tiempo ----
  const T = modo === 'breve' ? { logo: 0, absorber: 0, viaje: 0, lista: 0.35, total: 0.6 } : { logo: 0.25, absorber: 2.55, viaje: 2.6, lista: 3.55, total: 4.3 };
  let tEscena = modo === 'breve' ? 10 : 0; // en modo breve la presencia ya está formada
  let tRel = 0, avisado = { logo: false, presencia: false, lista: false };
  const avisar = (f) => { if (!avisado[f]) { avisado[f] = true; onFase(f); } };

  let raf = 0, ultimo = performance.now(), vivo = true, angulo = 0;
  const cols = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const inicioPunto = new THREE.Vector3();
  function cuadro(ahora) {
    if (!vivo) return;
    raf = requestAnimationFrame(cuadro);
    const dt = Math.min(0.05, (ahora - ultimo) / 1000);
    ultimo = ahora;
    if (document.hidden) return;
    tRel += dt;
    tEscena += dt;
    const t = tRel;

    // Fases
    const tl = modo === 'breve' ? 10 : tEscena;
    const formar = clamp01((tl - T.logo) / 1.7);
    const absorber = clamp01((tl - T.absorber) / 1.25);
    const viaje = easeInOut(clamp01((tl - T.viaje) / 1.0));
    const opacEscena = modo === 'breve' ? clamp01(tRel / 0.5) : clamp01(tl / 0.5);
    if (formar > 0.05) avisar('logo');
    if (tl >= T.viaje) avisar('presencia');
    if (tRel >= T.lista && (modo === 'breve' || tl >= T.lista)) avisar('lista');
    const logoVis = modo === 'breve' ? 0 : clamp01((tl - 1.55) / 0.45) * (1 - clamp01((tl - T.absorber) / 0.35));
    logo.style.opacity = logoVis.toFixed(3);

    // Mezcla de estados (mismas constantes que la presencia 2D)
    const k = 1 - Math.exp(-dt * velTransicion);
    for (const e of ESTADOS) pesos[e] += ((e === estado ? 1 : 0) - pesos[e]) * k;
    nivelSuave += (nivel - nivelSuave) * (1 - Math.exp(-dt * 14));
    puntero.x += (puntero.tx - puntero.x) * (1 - Math.exp(-dt * 3));
    puntero.y += (puntero.ty - puntero.y) * (1 - Math.exp(-dt * 3));
    const resp = Math.sin((t / 4.8) * Math.PI * 2);
    const pl = (t % 1.15) / 1.15;
    const latido = Math.exp(-Math.pow((pl - 0.08) / 0.05, 2)) + Math.exp(-Math.pow((pl - 0.28) / 0.06, 2)) * 0.6;

    // Posición y tamaño de la presencia: del punto de la "i" al ancla (se sigue en cada cuadro:
    // en móvil el panel se desplaza y el ancla con él)
    const rc = contenedor.getBoundingClientRect(), ra = ancla.getBoundingClientRect();
    m.centro.copy(aMundo(ra.left - rc.left + ra.width / 2, ra.top - rc.top + ra.height / 2));
    m.R = Math.min(ra.width, ra.height) * 0.17 * m.u;
    const c0 = aMundo(m.logoCentro.x, m.logoCentro.y);
    inicioPunto.set(c0.x + (LOGO.punto.x - LOGO.cx) * m.escLogo, c0.y - (LOGO.punto.y - LOGO.cy) * m.escLogo, 0);
    presencia.position.lerpVectors(inicioPunto, m.centro, viaje);
    const R = THREE.MathUtils.lerp(LOGO.punto.r * m.escLogo, m.R, viaje);
    presencia.scale.setScalar(R);
    uP.uCentro.value.copy(presencia.position);
    uP.uRadio.value = R;

    // Cámara: leve paralaje con el puntero (profundidad)
    camara.position.x = puntero.x * 0.35;
    camara.position.y = -puntero.y * 0.25;
    camara.lookAt(0, 0, 0);
    aura.quaternion.copy(camara.quaternion);
    frente.quaternion.copy(camara.quaternion);

    // Partículas
    angulo += dt * (0.22 + pesos.pensando * 0.55 + nivelSuave * 0.4);
    uP.uT.value = t; uP.uFormar.value = formar; uP.uAbsorber.value = absorber; uP.uAngulo.value = angulo;
    uP.uNivel.value = nivelSuave; uP.uOpac.value = opacEscena; uP.uAlerta.value = pesos.alerta;

    // Núcleo
    cols.forEach((c) => c.set(0, 0, 0));
    let suma = 0;
    for (const e of ESTADOS) {
      if (pesos[e] < 0.001) continue;
      suma += pesos[e];
      (nucleoVoz && e === 'hablando' ? NUCLEO_VOZ : NUCLEO_RGB[e]).forEach((rgb, i) => cols[i].add(new THREE.Vector3(...rgb).multiplyScalar(pesos[e])));
    }
    cols.forEach((c) => c.divideScalar(suma || 1));
    uN.uC0.value.copy(cols[0]); uN.uC1.value.copy(cols[1]); uN.uC2.value.copy(cols[2]);
    uN.uT.value = t;
    uN.uDesplaz.value = 0.025 + nivelSuave * (0.06 + pesos.hablando * 0.05) + pesos.pensando * 0.02;
    uN.uLuz.value.set(-0.35 + puntero.x * 0.6, 0.45 - puntero.y * 0.5, 1);
    const presente = clamp01(viaje * 1.4 + (modo === 'breve' ? 1 : 0)) * opacEscena;
    // En el viaje el punto conserva el color del logotipo (#5B85FF) y se ilumina al llegar
    uN.uOpac.value = modo === 'breve' ? opacEscena : clamp01((tl - (T.absorber - 0.1)) / 0.25) * opacEscena;
    // Hablando: en la bienvenida el núcleo late con la intensidad real de la voz (sin análisis: pulso suave)
    const pulsoVoz = nivelSuave > 0.02 ? nivelSuave : 0.35 + 0.25 * Math.sin(t * 6.1) * Math.sin(t * 2.3 + 1);
    const escalaNucleo = (nucleoVoz ? 1 - pesos.hablando * (0.28 - pulsoVoz * 0.3) : 1 - pesos.hablando * 0.92) * (1 + resp * 0.02 * (pesos.reposo + pesos.atencion)) * (1 + latido * 0.05 * pesos.alerta) * (1 + nivelSuave * 0.06 * pesos.escuchando);
    nucleo.scale.setScalar(Math.max(0.001, escalaNucleo));
    nucleo.visible = escalaNucleo > 0.02;

    // Aura
    uA.uT.value = t; uA.uNivel.value = nivelSuave; uA.uResp.value = resp; uA.uLatido.value = latido; uA.uOpac.value = presente;
    const pe = estado === 'exito' ? clamp01((performance.now() - exitoInicio) / 750) : 1;
    uA.uExitoP.value = pe; uF.uExitoP.value = pe;
    [['wR', 'reposo'], ['wA', 'atencion'], ['wE', 'escuchando'], ['wP', 'pensando'], ['wH', 'hablando'], ['wAl', 'alerta'], ['wX', 'exito']].forEach(([u, e]) => { uA[u].value = pesos[e]; });
    uF.wH.value = pesos.hablando; uF.wX.value = pesos.exito; uF.uOpac.value = presente;

    // Barras de voz: bandas reales del audio si existen; si no, patrón suave
    for (let i = 0; i < 7; i++) {
      const ruido = 0.55 + 0.45 * Math.abs(Math.sin(t * (5.2 + i * 0.9) + i * 1.7) * Math.cos(t * 2.3 + i));
      const amp = nivelSuave > 0.02 ? 0.35 + (bandas[i] ?? nivelSuave) * 1.1 * (0.7 + 0.3 * ruido) : ruido;
      uF.uAlto.value[i] = (nucleoVoz ? 1.5 : 2.0) * BARRAS_BASE[i] * Math.min(1.25, amp);
    }

    // Órbita
    matLinea.opacity = 0.55 * pesos.pensando * presente;
    linea.visible = bolas[0].m.visible = bolas[1].m.visible = bolas[2].m.visible = pesos.pensando > 0.01;
    bolas.forEach((b) => {
      const a = -Math.PI / 2 + (t * 0.9 + b.f) * Math.PI * 2;
      b.m.position.set(Math.cos(a) * 1.75, Math.sin(a) * 1.75, 0);
      b.m.material.opacity = pesos.pensando * presente;
    });

    renderer.render(escena, camara);
  }
  raf = requestAnimationFrame(cuadro);

  const api = {
    get estado() { return estado; },
    set estado(v) {
      if (!ESTADOS.includes(v) || v === estado) return;
      estado = v;
      if (v === 'exito') exitoInicio = performance.now();
    },
    get nivel() { return nivel; },
    set nivel(v) { nivel = Math.max(0, Math.min(1, Number(v) || 0)); },
    set bandas(v) { bandas = Array.from(v || []); },
    get nivelVisible() { return nivelSuave; },
    set transicion(v) { velTransicion = Math.max(0.5, Number(v) || 7); },
    saltar() { if (modo !== 'breve') { tEscena = Math.max(tEscena, T.total); tRel = Math.max(tRel, T.lista); } },
    medir,
    lienzo,
    destruir() {
      vivo = false;
      cancelAnimationFrame(raf);
      removeEventListener('pointermove', alMover);
      ro.disconnect();
      geo.dispose(); matP.dispose(); plano.dispose(); matAura.dispose(); matFrente.dispose();
      geoNucleo.dispose(); matNucleo.dispose(); circ.dispose(); matLinea.dispose(); geoBola.dispose();
      bolas.forEach((b) => b.m.material.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      lienzo.remove();
      logo.remove();
    },
  };
  return api;
}
