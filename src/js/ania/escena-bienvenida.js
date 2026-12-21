/**
 * Escena 3D de bienvenida de Ania (Three.js) · V4
 *
 * Narrativa (≈3.5 s, se puede saltar):
 *   1. Las partículas nacen en el centro, se expanden y giran en profundidad sobre la página.
 *   2. Convergen trazando el marco de la ventana de vidrio: así "construyen" el formulario.
 *   3. La presencia de Ania se materializa a un costado y las partículas que quedan pasan a
 *      orbitarla. No se forman letras: si se muestra el nombre, es el SVG oficial en el panel.
 *
 * Presencia: la del PR #4 (orbe, halos concéntricos, órbita, barras de voz, ámbar, éxito) con la
 * visualización de voz del PR #5 (espectro de 32 bandas, ondas por sílaba, anillo de avance).
 * Sigue el lenguaje y los estados de <ania-presencia> (src/js/ania/presencia.js, sin cambios).
 *
 * Uso:
 *   const escena = crearEscenaBienvenida({ contenedor, ancla, ventana, modo: 'completo' | 'breve', onFase });
 *   escena.estado = 'atencion'; escena.nivel = 0.4; escena.bandas = [...7]; escena.espectro = [...32];
 *   escena.progreso = { valor, visible }; escena.pulso(); escena.saltar(); escena.destruir();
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

function prng(semilla = 7) {
  let s = semilla >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

/* ----------------------------- Shaders ----------------------------- */
const VS_PARTICULAS = /* glsl */ `
attribute vec3 aDir; attribute vec4 aSemilla; attribute vec3 aColor; attribute float aPerim;
uniform float uT, uExpandir, uConverger, uCapa, uAngulo, uRadio, uNivel, uPx, uOpac, uTam, uAlerta;
uniform vec3 uCentro, uOrigen, uAmbar;
uniform vec4 uMarco; // ventana en coordenadas de mundo: x0, y0, x1, y1
varying vec3 vColor; varying float vAlpha;
vec3 rotY(vec3 v, float a){ float c = cos(a), s = sin(a); return vec3(c*v.x + s*v.z, v.y, -s*v.x + c*v.z); }
vec3 rotX(vec3 v, float a){ float c = cos(a), s = sin(a); return vec3(v.x, c*v.y - s*v.z, s*v.y + c*v.z); }
vec3 perimetro(float s){
  float w = uMarco.z - uMarco.x, h = uMarco.w - uMarco.y, P = 2.*(w + h), d = s*P;
  if (d < w) return vec3(uMarco.x + d, uMarco.w, 0.);
  d -= w; if (d < h) return vec3(uMarco.z, uMarco.w - d, 0.);
  d -= h; if (d < w) return vec3(uMarco.z - d, uMarco.y, 0.);
  d -= w; return vec3(uMarco.x, uMarco.y + d, 0.);
}
float suave(float x){ return x*x*(3. - 2.*x); }
void main(){
  // 1. Expansión con giro, en profundidad
  float rad = mix(0.1, 1.0, uExpandir) * (1.4 + aSemilla.w*4.6);
  float giro = uT*(0.18 + aSemilla.z*0.35) + uExpandir*2.4*(0.5 + aSemilla.x);
  vec3 d = rotY(rotX(aDir, 0.45 + aSemilla.y), giro);
  vec3 p = uOrigen + d*rad*vec3(1.6, 0.85, 0.7);
  // 2. Convergencia: trazan el marco de la ventana de vidrio
  float fc = suave(clamp((uConverger - aSemilla.x*0.35)/0.65, 0., 1.));
  vec3 marco = perimetro(fract(aPerim + uT*0.02)) + vec3(0., 0., (aSemilla.z - 0.5)*0.5);
  p = mix(p, marco, fc);
  // 3. Capa que orbita la presencia (solo una parte permanece; el resto se disuelve)
  float fk = suave(clamp((uCapa - aSemilla.y*0.35)/0.65, 0., 1.));
  vec3 dc = rotX(rotY(aDir, uAngulo*(0.35 + aSemilla.z*1.1)), 0.38);
  float rr = uRadio * (1.9 + aSemilla.w*1.9) * (1. + uNivel*0.42*aSemilla.x);
  vec3 capa = uCentro + dc*rr*vec3(1., 0.8, 1.);
  p = mix(p, capa, fk) + vec3(0., 0., 1.) * sin(fk*3.14159) * (0.8 + aSemilla.z*1.6);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  float fe = (1. - fc) * (1. - fk); // en expansión: más presentes
  gl_PointSize = uTam * (0.6 + aSemilla.y*0.9) * (1. + 0.35*fe + 0.35*fc*(1. - fk)) * uPx * (14. / -mv.z);
  float brillo = 0.7 + 0.3*sin(uT*(0.8 + aSemilla.w*1.8) + aSemilla.x*20.);
  float queda = mix(1., step(aSemilla.w, 0.5), fk);
  vAlpha = uOpac * (0.62 + 0.3*fe + 0.4*fc*(1. - fk)) * brillo * queda * (1. + uNivel*0.6*fk);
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
uniform float uEsc, uT, uNivel, uResp, uLatido, uExitoP, uOpac, uVozVis, uProg, uProgVis;
uniform float wR, wA, wE, wP, wH, wAl, wX, uVoz;
uniform float uEspectro[32];
uniform vec2 uOndas[5];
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
  // Voz (PR #5): espectro radial con la señal real, ondas por sílaba y avance de la presentación
  float aa = fwidth(r) * 1.2;
  float wV = wH * uVozVis;
  if (wV > 0.01) {
    float u = abs(atan(p.x, p.y)) / 3.14159 * 32.;
    float v = uEspectro[int(clamp(floor(u), 0., 31.))];
    float lado = abs(fract(u) - 0.5);
    float r0 = 2.2, largo = 0.04 + v*0.55;
    float m = (1. - smoothstep(0.15, 0.15 + fwidth(u)*1.5, lado)) * smoothstep(r0 - aa, r0 + aa, r) * (1. - smoothstep(r0 + largo - aa, r0 + largo + aa, r));
    sobre(acc, mix(vec3(160., 172., 250.)/255., vec3(0.92, 0.94, 1.), smoothstep(0.35, 0.95, v)), m * wV * (0.32 + 0.5*v));
  }
  for (int i = 0; i < 5; i++) {
    vec2 o = uOndas[i];
    if (o.x < 1.) sobre(acc, vec3(189., 186., 240.)/255., anillo(r, 2.15 + o.x*0.95, 0.03 + o.x*0.04) * pow(1. - o.x, 2.) * o.y * 0.85);
  }
  if (uProgVis > 0.01) {
    float ang = atan(p.x, p.y); if (ang < 0.) ang += 6.28318;
    float pista = anillo(r, 2.95, 0.018);
    sobre(acc, vec3(189., 186., 240.)/255., pista * 0.16 * uProgVis);
    sobre(acc, vec3(222., 228., 255.)/255., pista * step(ang, uProg*6.28318) * 0.85 * uProgVis);
    vec2 cab = vec2(sin(uProg*6.28318), cos(uProg*6.28318)) * 2.95;
    sobre(acc, vec3(1.), (1. - smoothstep(0.05, 0.05 + aa, length(p - cab))) * uProgVis);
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
export function crearEscenaBienvenida({ contenedor, ancla, ventana = null, modo = 'completo', onFase = () => {}, nucleoVoz = false, conPresencia = true } = {}) {
  const movil = () => contenedor.clientWidth < 760;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  const lienzo = renderer.domElement;
  lienzo.className = 'bv-lienzo';
  lienzo.setAttribute('aria-hidden', 'true');
  contenedor.appendChild(lienzo);

  const escena = new THREE.Scene();
  const DIST = 14;
  const camara = new THREE.PerspectiveCamera(35, 1, 0.1, 80);
  camara.position.set(0, 0, DIST);

  // ---- Partículas (sin letras) ----
  const nucleosCPU = navigator.hardwareConcurrency || 4;
  const N = Math.round((movil() ? 1400 : 2800) * (nucleosCPU <= 4 ? 0.7 : 1));
  const rnd = prng(20261215);
  const aDir = new Float32Array(N * 3), aSemilla = new Float32Array(N * 4), aColor = new Float32Array(N * 3), aPerim = new Float32Array(N);
  const hexRGB = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
  const PALETA = [[0.93, 0.95, 1], hexRGB('#A6DBFF'), hexRGB('#BDBAF0'), hexRGB('#5B85FF')];
  for (let i = 0; i < N; i++) {
    const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    aDir.set([s * Math.cos(th), u, s * Math.sin(th)], i * 3);
    aSemilla.set([rnd(), rnd(), rnd(), rnd()], i * 4);
    aPerim[i] = rnd();
    const r = rnd();
    aColor.set(PALETA[r < 0.45 ? 0 : r < 0.7 ? 1 : r < 0.88 ? 2 : 3], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  geo.setAttribute('aDir', new THREE.BufferAttribute(aDir, 3));
  geo.setAttribute('aSemilla', new THREE.BufferAttribute(aSemilla, 4));
  geo.setAttribute('aColor', new THREE.BufferAttribute(aColor, 3));
  geo.setAttribute('aPerim', new THREE.BufferAttribute(aPerim, 1));
  const uP = {
    uT: { value: 0 }, uExpandir: { value: 0 }, uConverger: { value: 0 }, uCapa: { value: 0 }, uAngulo: { value: 0 },
    uRadio: { value: 1 }, uNivel: { value: 0 }, uPx: { value: renderer.getPixelRatio() }, uOpac: { value: 0 }, uTam: { value: 2.4 },
    uAlerta: { value: 0 }, uCentro: { value: new THREE.Vector3() }, uOrigen: { value: new THREE.Vector3() },
    uAmbar: { value: new THREE.Color('#F5A524') }, uMarco: { value: new THREE.Vector4(-3, -2, 3, 2) },
  };
  const matP = new THREE.ShaderMaterial({ uniforms: uP, vertexShader: VS_PARTICULAS, fragmentShader: FS_PARTICULAS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const particulas = new THREE.Points(geo, matP);
  particulas.frustumCulled = false;
  particulas.renderOrder = 2;
  escena.add(particulas);

  // ---- Presencia: aura trasera, núcleo, órbita y capa delantera ----
  const presencia = new THREE.Group();
  escena.add(presencia);
  // V7: la bienvenida muestra las barras de voz oficiales (src/js/bienvenida/barras-voz.js) en lugar de la esfera;
  // las partículas se conservan. Este módulo solo lo usa la bienvenida (ania.html no lo importa).
  presencia.visible = conPresencia;
  const ESC_AURA = 3.3; // alcanza el anillo de avance (r = 2.95)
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
  uA.uVozVis = { value: 0 }; uA.uProg = { value: 0 }; uA.uProgVis = { value: 0 };
  uA.uEspectro = { value: new Array(32).fill(0) };
  uA.uOndas = { value: Array.from({ length: 5 }, () => new THREE.Vector2(1, 0)) };

  // ---- Medidas (pantalla ↔ mundo) ----
  const m = { W: 1, H: 1, u: 1, R: 1, centro: new THREE.Vector3() };
  const aMundo = (x, y) => new THREE.Vector3((x - m.W / 2) * m.u, -(y - m.H / 2) * m.u, 0);
  function medir() {
    const r = contenedor.getBoundingClientRect();
    m.W = Math.max(1, r.width); m.H = Math.max(1, r.height);
    renderer.setSize(m.W, m.H, false);
    camara.aspect = m.W / m.H;
    camara.updateProjectionMatrix();
    m.u = (2 * Math.tan(THREE.MathUtils.degToRad(camara.fov / 2)) * DIST) / m.H;
    uP.uTam.value = m.W < 760 ? 2.6 : 3.1;
  }
  medir();

  // ---- Estado ----
  const pesos = Object.fromEntries(ESTADOS.map((e) => [e, e === 'reposo' ? 1 : 0]));
  let estado = 'reposo', nivel = 0, nivelSuave = 0, nivelLento = 0, exitoInicio = 0, velTransicion = 7;
  let bandas = new Array(7).fill(0), espectro = new Array(32).fill(0);
  const espectroSuave = new Array(32).fill(0);
  let ultimaOnda = -1, vozVis = 0, progreso = 0, progresoVisible = 0, progVis = 0;
  const ondas = Array.from({ length: 5 }, () => ({ edad: 1, amp: 0 }));
  const emitirOnda = (amp) => { const o = ondas.reduce((a, b) => (b.edad > a.edad ? b : a)); o.edad = 0; o.amp = Math.min(1, amp); };
  const puntero = { x: 0, y: 0, tx: 0, ty: 0 };
  const alMover = (e) => { puntero.tx = (e.clientX / innerWidth) * 2 - 1; puntero.ty = (e.clientY / innerHeight) * 2 - 1; };
  addEventListener('pointermove', alMover, { passive: true });
  const ro = new ResizeObserver(() => medir());
  ro.observe(contenedor);

  // ---- Línea de tiempo ----
  const T = { expandir: [0.1, 1.5], converger: [1.3, 2.4], ventana: 1.75, presencia: [2.2, 3.0], capa: [2.3, 3.4], lista: 3.0, total: 3.6 };
  let tEscena = modo === 'breve' ? 10 : 0;
  let tRel = 0;
  const avisado = {};
  const avisar = (f) => { if (!avisado[f]) { avisado[f] = true; onFase(f); } };
  const tramo = (t, [a, b]) => clamp01((t - a) / (b - a));

  let raf = 0, ultimo = performance.now(), vivo = true, angulo = 0;
  const cols = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  function cuadro(ahora) {
    if (!vivo) return;
    raf = requestAnimationFrame(cuadro);
    const dt = Math.min(0.05, (ahora - ultimo) / 1000);
    ultimo = ahora;
    if (document.hidden) return;
    tRel += dt;
    tEscena += dt;
    const t = tRel, tl = tEscena;

    const expandir = easeOut(tramo(tl, T.expandir));
    const converger = tramo(tl, T.converger);
    const capa = tramo(tl, T.capa);
    const nace = easeOut(tramo(tl, T.presencia));
    const opacEscena = modo === 'breve' ? clamp01(tRel / 0.4) : clamp01(tl / 0.4);
    if (tl >= T.ventana || modo === 'breve') avisar('ventana');
    if (tl >= T.presencia[0] || modo === 'breve') avisar('presencia');
    if ((modo === 'breve' && tRel > 0.25) || (modo !== 'breve' && tl >= T.lista)) avisar('lista');

    const k = 1 - Math.exp(-dt * velTransicion);
    for (const e of ESTADOS) pesos[e] += ((e === estado ? 1 : 0) - pesos[e]) * k;
    nivelSuave += (nivel - nivelSuave) * (1 - Math.exp(-dt * (nivel > nivelSuave ? 18 : 3)));
    nivelLento += (nivelSuave - nivelLento) * (1 - Math.exp(-dt * 2.2));
    puntero.x += (puntero.tx - puntero.x) * (1 - Math.exp(-dt * 3));
    puntero.y += (puntero.ty - puntero.y) * (1 - Math.exp(-dt * 3));
    const resp = Math.sin((t / 4.8) * Math.PI * 2);
    const pl = (t % 1.15) / 1.15;
    const latido = Math.exp(-Math.pow((pl - 0.08) / 0.05, 2)) + Math.exp(-Math.pow((pl - 0.28) / 0.06, 2)) * 0.6;

    // Presencia: se materializa en su ancla (se sigue en cada cuadro: en móvil la ventana se desplaza)
    const rc = contenedor.getBoundingClientRect(), ra = ancla.getBoundingClientRect();
    m.centro.copy(aMundo(ra.left - rc.left + ra.width / 2, ra.top - rc.top + ra.height / 2));
    m.R = Math.min(ra.width, ra.height) * 0.17 * m.u;
    presencia.position.copy(m.centro);
    const R = m.R * (0.25 + 0.75 * nace);
    presencia.scale.setScalar(R);
    uP.uCentro.value.copy(m.centro);
    uP.uRadio.value = m.R;
    // Origen de la expansión y marco de la ventana
    const rv = (ventana || contenedor).getBoundingClientRect();
    const a0 = aMundo(rv.left - rc.left, rv.bottom - rc.top), a1 = aMundo(rv.right - rc.left, rv.top - rc.top);
    uP.uMarco.value.set(a0.x, a0.y, a1.x, a1.y);
    uP.uOrigen.value.set((a0.x + a1.x) / 2, (a0.y + a1.y) / 2, 0);

    // Cámara: paralaje leve (la presencia se mantiene alineada con su control de voz)
    camara.position.x = puntero.x * 0.12;
    camara.position.y = -puntero.y * 0.08;
    camara.lookAt(0, 0, 0);
    aura.quaternion.copy(camara.quaternion);
    frente.quaternion.copy(camara.quaternion);

    // Partículas
    angulo += dt * (0.22 + pesos.pensando * 0.55 + nivelSuave * 0.4);
    uP.uT.value = t;
    uP.uExpandir.value = expandir; uP.uConverger.value = converger; uP.uCapa.value = capa; uP.uAngulo.value = angulo;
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
    const presente = nace * opacEscena;
    uN.uOpac.value = presente;
    const pulsoVoz = nivelSuave > 0.02 ? nivelSuave : 0.35 + 0.25 * Math.sin(t * 6.1) * Math.sin(t * 2.3 + 1);
    const escalaNucleo = (nucleoVoz ? 1 - pesos.hablando * (0.28 - pulsoVoz * 0.3) : 1 - pesos.hablando * 0.92) * (1 + resp * 0.02 * (pesos.reposo + pesos.atencion)) * (1 + latido * 0.05 * pesos.alerta) * (1 + nivelSuave * 0.06 * pesos.escuchando);
    nucleo.scale.setScalar(Math.max(0.001, escalaNucleo));
    nucleo.visible = escalaNucleo > 0.02 && presente > 0.001;

    // Aura + voz
    uA.uT.value = t; uA.uNivel.value = nivelSuave; uA.uResp.value = resp; uA.uLatido.value = latido; uA.uOpac.value = presente;
    const pe = estado === 'exito' ? clamp01((performance.now() - exitoInicio) / 750) : 1;
    uA.uExitoP.value = pe; uF.uExitoP.value = pe;
    [['wR', 'reposo'], ['wA', 'atencion'], ['wE', 'escuchando'], ['wP', 'pensando'], ['wH', 'hablando'], ['wAl', 'alerta'], ['wX', 'exito']].forEach(([u, e]) => { uA[u].value = pesos[e]; });
    uF.wH.value = pesos.hablando; uF.wX.value = pesos.exito; uF.uOpac.value = presente;
    if (pesos.hablando > 0.5 && nivelSuave - nivelLento > 0.09 && t - ultimaOnda > 0.32) { emitirOnda(0.35 + nivelSuave * 0.9); ultimaOnda = t; }
    ondas.forEach((o, i) => { if (o.edad < 1) o.edad = Math.min(1, o.edad + dt / 1.7); uA.uOndas.value[i].set(o.edad, o.amp); });
    for (let i = 0; i < 32; i++) {
      const obj = espectro[i] || 0;
      espectroSuave[i] += (obj - espectroSuave[i]) * (1 - Math.exp(-dt * (obj > espectroSuave[i] ? 22 : 4)));
      uA.uEspectro.value[i] = espectroSuave[i];
    }
    vozVis += ((nivel > 0.015 ? 1 : 0) - vozVis) * (1 - Math.exp(-dt * (nivel > 0.015 ? 6 : 1.4)));
    progVis += (progresoVisible - progVis) * (1 - Math.exp(-dt * 3));
    uA.uVozVis.value = vozVis; uA.uProg.value = progreso; uA.uProgVis.value = progVis;

    // Barras de voz: bandas reales del audio si existen; si no, patrón suave
    for (let i = 0; i < 7; i++) {
      const ruido = 0.55 + 0.45 * Math.abs(Math.sin(t * (5.2 + i * 0.9) + i * 1.7) * Math.cos(t * 2.3 + i));
      const amp = nivelSuave > 0.02 ? 0.35 + (bandas[i] ?? nivelSuave) * 1.1 * (0.7 + 0.3 * ruido) : ruido;
      uF.uAlto.value[i] = (nucleoVoz ? 1.5 : 2.0) * BARRAS_BASE[i] * Math.min(1.25, amp);
    }

    // Órbita (pensando)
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

  return {
    get estado() { return estado; },
    set estado(v) {
      if (!ESTADOS.includes(v) || v === estado) return;
      estado = v;
      if (v === 'exito') exitoInicio = performance.now();
    },
    get nivel() { return nivel; },
    set nivel(v) { nivel = Math.max(0, Math.min(1, Number(v) || 0)); },
    set bandas(v) { bandas = Array.from(v || []); },
    set espectro(v) { espectro = Array.from(v || []); },
    set progreso(v) { progreso = clamp01(Number(v?.valor ?? v) || 0); progresoVisible = v?.visible === false ? 0 : 1; },
    pulso(amp = 0.55) { emitirOnda(amp); },
    get nivelVisible() { return nivelSuave; },
    get tiempo() { return tEscena; },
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
    },
  };
}
