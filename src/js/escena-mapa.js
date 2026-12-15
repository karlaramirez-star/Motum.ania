/**
 * escena-mapa.js — Mapa animado de flotas MOTUM (canvas 2D, módulo ES).
 *
 * Se inicia solo sobre cada elemento [data-escena-mapa].
 * En una SPA: const mapa = crearEscenaMapa(el);  ...  mapa.destroy();
 *
 * Las unidades en movimiento son una representación visual: no son posiciones GPS reales.
 */

/* ───────────── 1. Configuración ───────────── */

const COLOR = {
  escenarioFondo: '#F3F5FA',
  tierra: '#F8FAFC',
  borde: 'rgba(0, 91, 187, 0.20)',
  sombra: 'rgba(0, 47, 95, 0.07)',
  ruta: '#2B7DE9',
  rutaSuave: 'rgba(43, 125, 233, 0.36)',
  rutaAtenuada: 'rgba(43, 125, 233, 0.36)',
  rutaOscura: '#002F5F',
  puntoTierra: 'rgba(0, 91, 187, 0.10)',
  puntoFondo: 'rgba(0, 47, 95, 0.05)',
  nucleoLuz: '#FFFFFF',
  unidad: '#005BBB',
};

const FULLES = 'fulles';
const PIPAS = 'pipas';
const REPARTO = 'reparto';
const UTIL = 'utilitarios';

const ORDEN_UNIDADES = [FULLES, PIPAS, REPARTO, UTIL];

const AJUSTES = {
  zoomMin: 1,
  zoomMax: 5,
  pasoZoom: 1.35,
  margen: 16,
  separacionLuces: 950,
  velocidad: 50,
  estela: 65,
};

const MENSAJES_FILTRO = {
  todas: 'Representación visual · Todas las flotas',
  fulles: 'Representación visual · Fulles',
  pipas: 'Representación visual · Pipas',
  reparto: 'Representación visual · Reparto',
  utilitarios: 'Representación visual · Utilitarios',
};

/* ───────────── 2. Corredores [longitud, latitud] ───────────── */
export const RUTAS = [
  { id: 'pacifico', tipos: [FULLES, PIPAS, REPARTO], puntos: [
    [-110.95, 31.22], [-111.05, 30.54], [-110.93, 29.12], [-110.70, 28.10], [-109.90, 27.52],
    [-109.40, 27.05], [-108.70, 25.98], [-108.05, 25.48], [-107.35, 24.80], [-106.75, 24.00],
    [-106.20, 23.40], [-105.45, 22.55], [-104.90, 21.52], [-103.95, 20.95], [-103.35, 20.67]] },

  { id: 'sonora-sierra', tipos: [FULLES, PIPAS, UTIL], puntos: [
    [-110.95, 31.22], [-109.65, 30.35], [-109.25, 29.05], [-108.95, 27.85], [-108.35, 26.75],
    [-107.35, 24.80]] },

  { id: 'frontera-noroeste', tipos: [FULLES, REPARTO, UTIL], puntos: [
    [-116.85, 32.42], [-116.20, 32.50], [-115.45, 32.52], [-114.80, 32.30], [-113.60, 31.95],
    [-112.75, 31.70], [-112.15, 30.80], [-111.05, 30.54]] },

  { id: 'peninsula-bc', tipos: [FULLES, PIPAS, REPARTO, UTIL], puntos: [
    [-116.85, 32.42], [-116.50, 31.85], [-116.00, 30.95], [-115.65, 30.30], [-115.00, 29.65],
    [-114.20, 28.75], [-113.65, 28.00], [-112.90, 27.30], [-112.15, 26.55], [-111.65, 25.60],
    [-111.35, 24.80], [-110.55, 24.10], [-109.92, 22.89]] },

  { id: 'panamericana', tipos: [FULLES, PIPAS, REPARTO], puntos: [
    [-106.45, 31.55], [-106.35, 30.20], [-106.08, 28.65], [-105.47, 28.18], [-104.92, 27.13],
    [-104.20, 26.30], [-103.45, 25.55], [-103.65, 24.85], [-102.90, 23.20], [-102.55, 22.75],
    [-102.28, 21.88], [-101.68, 21.12], [-101.20, 20.65], [-100.39, 20.59], [-99.75, 20.10],
    [-99.15, 19.48]] },

  { id: 'chihuahua-pacifico', tipos: [FULLES, PIPAS, REPARTO, UTIL], puntos: [
    [-106.08, 28.65], [-107.15, 28.25], [-108.15, 27.45], [-108.85, 26.35], [-108.05, 25.48]] },

  { id: 'durango-altiplano', tipos: [PIPAS, REPARTO, UTIL], puntos: [
    [-104.66, 24.03], [-103.85, 23.65], [-102.58, 22.77], [-101.68, 21.12]] },

  { id: 'coahuila', tipos: [FULLES, PIPAS, REPARTO, UTIL], puntos: [
    [-100.65, 28.60], [-101.42, 26.90], [-101.00, 25.42], [-102.20, 25.50], [-103.45, 25.55]] },

  { id: 'noreste', tipos: [FULLES, PIPAS, REPARTO], puntos: [
    [-99.62, 27.38], [-100.00, 26.55], [-100.31, 25.68], [-101.00, 25.42], [-100.85, 24.50],
    [-100.65, 23.65], [-100.90, 22.15], [-100.70, 21.40], [-100.39, 20.59]] },

  { id: 'laguna-mazatlan', tipos: [FULLES, PIPAS, REPARTO, UTIL], puntos: [
    [-100.31, 25.68], [-101.00, 25.42], [-102.20, 25.50], [-103.45, 25.55], [-104.15, 24.75],
    [-104.66, 24.03], [-105.60, 23.70], [-106.20, 23.40]] },

  { id: 'golfo', tipos: [FULLES, PIPAS, REPARTO, UTIL], puntos: [
    [-100.31, 25.68], [-99.60, 24.85], [-99.15, 23.73], [-98.55, 22.85], [-98.05, 22.30],
    [-97.90, 21.55], [-97.65, 20.90], [-97.60, 20.50], [-98.20, 20.15], [-98.75, 20.08],
    [-99.15, 19.48]] },

  { id: 'manzanillo-bajio', tipos: [FULLES, PIPAS, REPARTO, UTIL], puntos: [
    [-104.22, 19.14], [-103.72, 19.25], [-103.47, 19.72], [-103.35, 20.67], [-102.60, 20.90],
    [-101.93, 21.35], [-101.68, 21.12]] },

  { id: 'lazaro-cardenas', tipos: [FULLES, PIPAS, REPARTO, UTIL], puntos: [
    [-102.18, 18.08], [-102.05, 18.75], [-102.05, 19.42], [-101.19, 19.70], [-100.35, 19.55],
    [-99.65, 19.30], [-99.15, 19.42]] },

  { id: 'veracruz', tipos: [FULLES, PIPAS, REPARTO, UTIL], puntos: [
    [-99.13, 19.43], [-98.55, 19.28], [-98.20, 19.05], [-97.55, 19.00], [-97.10, 18.85],
    [-96.65, 19.00], [-96.28, 19.12]] },

  { id: 'metro-centro', tipos: [FULLES, PIPAS, REPARTO, UTIL], puntos: [
    [-101.68, 21.12], [-100.39, 20.59], [-99.65, 19.30], [-99.13, 19.43], [-98.75, 20.08],
    [-100.39, 20.59]] },

  { id: 'sureste', tipos: [FULLES, PIPAS, REPARTO, UTIL], puntos: [
    [-97.10, 18.85], [-96.40, 18.60], [-95.60, 18.10], [-94.90, 17.85], [-93.90, 17.85],
    [-92.95, 17.95], [-91.80, 17.95], [-90.80, 18.60], [-90.40, 19.75], [-89.62, 20.90],
    [-88.80, 20.80], [-88.20, 20.68], [-87.50, 20.85], [-87.00, 21.10]] },

  { id: 'peninsula-sur', tipos: [FULLES, PIPAS, REPARTO, UTIL], puntos: [
    [-90.40, 19.75], [-89.55, 19.55], [-88.35, 19.65], [-87.45, 20.20], [-87.00, 21.10]] },

  { id: 'oaxaca-chiapas', tipos: [FULLES, PIPAS, REPARTO, UTIL], puntos: [
    [-98.20, 19.05], [-97.40, 18.45], [-96.95, 17.70], [-96.72, 17.08], [-96.00, 16.65],
    [-95.24, 16.40], [-94.50, 16.50], [-93.90, 16.30], [-93.40, 15.85], [-92.75, 15.30],
    [-92.30, 14.95]] },

  { id: 'acapulco', tipos: [FULLES, PIPAS, REPARTO, UTIL], puntos: [
    [-99.15, 19.42], [-99.23, 18.92], [-99.45, 18.30], [-99.50, 17.55], [-99.80, 17.02]] },
];

/* ───────────── 3. Geometría ───────────── */

const RAD = Math.PI / 180;

const proyectar = ([lon, lat]) => [lon, -Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2)) / RAD];

const distanciaKm = ([a, b], [c, d]) =>
  Math.hypot((c - a) * 111.32 * Math.cos(((b + d) / 2) * RAD), (d - b) * 110.57);

export function suavizar(puntos, pasos = 16) {
  const n = puntos.length;
  const extremo = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1]];
  const p = [extremo(puntos[0], puntos[1]), ...puntos, extremo(puntos[n - 1], puntos[n - 2])];
  const salida = [puntos[0]];
  const mezcla = (a, b, ta, tb, t) => [
    a[0] + ((b[0] - a[0]) * (t - ta)) / (tb - ta),
    a[1] + ((b[1] - a[1]) * (t - ta)) / (tb - ta),
  ];

  for (let i = 1; i < p.length - 2; i++) {
    const [p0, p1, p2, p3] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
    const nudo = (a, b) => Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])) || 1e-4;
    const t1 = nudo(p0, p1);
    const t2 = t1 + nudo(p1, p2);
    const t3 = t2 + nudo(p2, p3);

    for (let s = 1; s <= pasos; s++) {
      const t = t1 + ((t2 - t1) * s) / pasos;
      const a1 = mezcla(p0, p1, 0, t1, t);
      const a2 = mezcla(p1, p2, t1, t2, t);
      const a3 = mezcla(p2, p3, t2, t3, t);
      const b1 = mezcla(a1, a2, 0, t2, t);
      const b2 = mezcla(a2, a3, t1, t3, t);
      salida.push(mezcla(b1, b2, t1, t2, t));
    }
  }
  return salida;
}

function prepararRuta(ruta) {
  const geo = suavizar(ruta.puntos);
  const km = [0];
  for (let i = 1; i < geo.length; i++) km.push(km[i - 1] + distanciaKm(geo[i - 1], geo[i]));
  return { ...ruta, xy: geo.map(proyectar), km, largo: km[km.length - 1] };
}

function puntoEn({ xy, km }, d) {
  let a = 0;
  let b = km.length - 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (km[m] <= d) a = m; else b = m;
  }
  const t = Math.max(0, Math.min(1, (d - km[a]) / (km[b] - km[a] || 1)));
  return [xy[a][0] + (xy[b][0] - xy[a][0]) * t, xy[a][1] + (xy[b][1] - xy[a][1]) * t];
}

function anguloEn({ xy, km }, d, sentido = 1) {
  const delta = 6;
  const d1 = Math.max(0, Math.min(km[km.length - 1], d - delta * 0.5));
  const d2 = Math.max(0, Math.min(km[km.length - 1], d + delta * 0.5));
  const p1 = puntoEn({ xy, km }, sentido === -1 ? km[km.length - 1] - d1 : d1);
  const p2 = puntoEn({ xy, km }, sentido === -1 ? km[km.length - 1] - d2 : d2);
  return Math.atan2(p2[1] - p1[1], p2[0] - p1[0]);
}

function leerAnillos(geojson) {
  const anillos = [];
  for (const { geometry: g } of geojson.features ?? []) {
    if (!g) continue;
    const poligonos = g.type === 'Polygon' ? [g.coordinates]
      : g.type === 'MultiPolygon' ? g.coordinates : [];
    for (const poligono of poligonos) {
      if (!poligono || !poligono.length) continue;
      const exterior = poligono[0];
      if (Array.isArray(exterior) && exterior.length >= 3) {
        anillos.push(exterior.map(proyectar));
      }
    }
  }
  return anillos;
}

function limites(anillos) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const anillo of anillos) {
    for (const [x, y] of anillo) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  return { x0, y0, x1, y1 };
}

function crearPatronClaro(ctxDestino, colorPunto, paso = 8, radio = 1.0) {
  const mosaico = document.createElement('canvas');
  mosaico.width = paso;
  mosaico.height = paso;
  const c = mosaico.getContext('2d');
  if (!c) return null;

  c.clearRect(0, 0, paso, paso);
  c.fillStyle = colorPunto;
  c.beginPath();
  c.arc(paso / 2, paso / 2, radio, 0, Math.PI * 2);
  c.fill();

  return ctxDestino.createPattern(mosaico, 'repeat');
}

function forzarAnchoCompleto(raiz, escenario, lienzo) {
  raiz.style.width = '100%';
  raiz.style.maxWidth = '100%';

  const contenedor = raiz.querySelector('.motum-flotas__contenedor');
  if (contenedor) {
    contenedor.style.width = '100%';
    contenedor.style.maxWidth = '100%';
  }

  if (escenario) {
    escenario.style.width = '100%';
    escenario.style.maxWidth = '100%';
  }

  if (lienzo) {
    lienzo.style.display = 'block';
    lienzo.style.width = '100%';
    lienzo.style.maxWidth = '100%';
  }
}

/* ───────────── 4. Escena ───────────── */

export function crearEscenaMapa(raiz) {
  const lienzo = raiz.querySelector('[data-mapa-lienzo]');
  const escenario = lienzo.parentElement;
  const estado = raiz.querySelector('[data-mapa-estado]');
  const nivel = raiz.querySelector('[data-zoom="reset"]');
  const filtros = [...raiz.querySelectorAll('[data-filtro]')];
  const ctx = lienzo.getContext('2d');
  const fondo = document.createElement('canvas');
  const ctxFondo = fondo.getContext('2d');
  const patronTierra = ctxFondo ? crearPatronClaro(ctxFondo, COLOR.puntoTierra, 8, 1.05) : null;
  const patronFondo = ctxFondo ? crearPatronClaro(ctxFondo, COLOR.puntoFondo, 16, 0.9) : null;

  const control = new AbortController();
  const { signal } = control;
  const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)');

  const rutas = RUTAS.map(prepararRuta);
  let anillos = [];
  let caja = null;
  let filtro = 'todas';
  let ancho = 0, alto = 0, dpr = 1;
  const vista = { zoom: 1, x: 0, y: 0 };
  let base = { escala: 1, x: 0, y: 0 };
  let sucio = true;
  let visible = true;
  let cuadro = 0;
  let tiempo = 0;
  let anterior = 0;

  forzarAnchoCompleto(raiz, escenario, lienzo);

  const aPantalla = ([x, y]) => [
    (x * base.escala + base.x) * vista.zoom + vista.x,
    (y * base.escala + base.y) * vista.zoom + vista.y,
  ];

  function ajustarTamano() {
    forzarAnchoCompleto(raiz, escenario, lienzo);
    const r = escenario.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const fx = ancho ? r.width / ancho : 1;
    const fy = alto ? r.height / alto : 1;
    vista.x *= fx;
    vista.y *= fy;
    ancho = r.width;
    alto = r.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [lienzo, fondo]) {
      c.width = Math.round(ancho * dpr);
      c.height = Math.round(alto * dpr);
    }
    if (caja) {
      const m = Math.min(AJUSTES.margen, ancho * 0.025);
      const arriba = 56;
      const w = caja.x1 - caja.x0;
      const h = caja.y1 - caja.y0;
      const escala = Math.min((ancho - m * 2) / w, (alto - arriba - m) / h);
      base = {
        escala,
        x: (ancho - w * escala) / 2 - caja.x0 * escala,
        y: arriba + (alto - arriba - m - h * escala) / 2 - caja.y0 * escala,
      };
    }
    limitar();
    invalidar();
  }

  function limitar() {
    vista.x = Math.min(0, Math.max(ancho * (1 - vista.zoom), vista.x));
    vista.y = Math.min(0, Math.max(alto * (1 - vista.zoom), vista.y));
  }

  function acercar(zoom, cx = ancho / 2, cy = alto / 2) {
    const nuevo = Math.min(AJUSTES.zoomMax, Math.max(AJUSTES.zoomMin, zoom));
    const f = nuevo / vista.zoom;
    vista.x = cx - (cx - vista.x) * f;
    vista.y = cy - (cy - vista.y) * f;
    vista.zoom = nuevo;
    limitar();
    invalidar();
  }

  function reiniciarVista() {
    Object.assign(vista, { zoom: 1, x: 0, y: 0 });
    invalidar();
  }

  function invalidar() {
    sucio = true;
    if (nivel) nivel.textContent = `${Math.round(vista.zoom * 100)}%`;
    escenario.classList.toggle('con-zoom', vista.zoom > 1.001);
    pedirCuadro();
  }

  function trazar(c, puntos) {
    puntos.forEach((p, i) => {
      const [x, y] = aPantalla(p);
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    });
  }

  const activa = (ruta) => filtro === 'todas' || ruta.tipos.includes(filtro);

  function dibujarFondo() {
    const c = ctxFondo;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, ancho, alto);
    c.lineJoin = c.lineCap = 'round';

    c.fillStyle = COLOR.escenarioFondo;
    c.fillRect(0, 0, ancho, alto);

    if (patronFondo) {
      c.fillStyle = patronFondo;
      c.fillRect(0, 0, ancho, alto);
    }

    const pais = new Path2D();
    for (const anillo of anillos) {
      trazar(pais, anillo);
      pais.closePath();
    }

    c.save();
    c.shadowColor = COLOR.sombra;
    c.shadowBlur = 22 * dpr;
    c.shadowOffsetY = 6 * dpr;
    c.fillStyle = COLOR.tierra;
    c.fill(pais);
    c.restore();

    if (patronTierra) {
      c.save();
      c.clip(pais);
      c.fillStyle = patronTierra;
      c.fillRect(0, 0, ancho, alto);
      c.restore();
    }

    c.strokeStyle = COLOR.tierra;
    c.lineWidth = 1.0;
    c.stroke(pais);

    for (const ruta of rutas) {
      c.beginPath();
      trazar(c, ruta.xy);
      c.strokeStyle = COLOR.rutaSuave;
      c.lineWidth = 1.15;
      c.stroke();
    }
  }

  function circulo(x, y, r, color, alfa = 1) {
    ctx.globalAlpha = alfa;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function iconoUnidad(x, y, angulo, tipo, alfa = 1) {
    ctx.save();
    ctx.globalAlpha = alfa;
    ctx.translate(x, y);
    ctx.rotate(angulo);
    ctx.scale(0.76, 0.76);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.fillStyle = COLOR.unidad;
    ctx.strokeStyle = COLOR.nucleoLuz;

    if (tipo === FULLES) {
      ctx.lineWidth = 1.25;
      ctx.fillRect(-11, -3.4, 6.2, 6.8);
      ctx.strokeRect(-11, -3.4, 6.2, 6.8);

      ctx.fillRect(-3.6, -3.4, 6.2, 6.8);
      ctx.strokeRect(-3.6, -3.4, 6.2, 6.8);

      ctx.fillRect(3.8, -3.0, 5.6, 6.0);
      ctx.strokeRect(3.8, -3.0, 5.6, 6.0);
    } else if (tipo === PIPAS) {
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.roundRect(-9.5, -3.8, 12.5, 7.6, 3.8);
      ctx.fill();
      ctx.stroke();

      ctx.fillRect(3.8, -2.8, 5.2, 5.6);
      ctx.strokeRect(3.8, -2.8, 5.2, 5.6);
    } else if (tipo === REPARTO) {
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.roundRect(-7.5, -4.0, 15.0, 8.0, 2.2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(2.8, -3.6);
      ctx.lineTo(2.8, 3.6);
      ctx.stroke();
    } else {
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(8.0, 0);
      ctx.lineTo(-5.5, -4.4);
      ctx.lineTo(-3.2, 0);
      ctx.lineTo(-5.5, 4.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  function dibujarLuzEnDistancia(ruta, d, sentido, tipo) {
    const { estela } = AJUSTES;
    const alfa = Math.min(1, d / 50, (ruta.largo - d) / 50);
    const recorrer = (dist) => (sentido === -1 ? ruta.largo - dist : dist);

    const dCabeza = recorrer(d);
    const colaDist = Math.max(0, d - estela);
    const tramos = 8;
    let [px, py] = aPantalla(puntoEn(ruta, recorrer(colaDist)));

    ctx.strokeStyle = COLOR.unidad;
    for (let k = 1; k <= tramos; k++) {
      const distPaso = colaDist + ((d - colaDist) * k) / tramos;
      const [x, y] = aPantalla(puntoEn(ruta, recorrer(distPaso)));
      ctx.globalAlpha = alfa * (k / tramos) * 0.72;
      ctx.lineWidth = 1.0 + (1.6 * k) / tramos;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(x, y);
      ctx.stroke();
      [px, py] = [x, y];
    }

    const [cx, cy] = aPantalla(puntoEn(ruta, dCabeza));
    const angulo = anguloEn(ruta, d, sentido);
    circulo(cx, cy, 8.5, COLOR.unidad, alfa * 0.12);
    iconoUnidad(cx, cy, angulo, tipo, alfa);
  }

  function dibujarLuces() {
    const { velocidad, separacionLuces } = AJUSTES;

    if (filtro === 'todas') {
      const pasoTodas = separacionLuces * 1.35;
      rutas.forEach((ruta, r) => {
        const tiposDisponibles = ruta.tipos && ruta.tipos.length ? ruta.tipos : ORDEN_UNIDADES;
        const total = Math.max(1, Math.round(ruta.largo / pasoTodas));

        tiposDisponibles.forEach((tipo, tIdx) => {
          for (let n = 0; n < total; n++) {
            const offset =
              ((tIdx * ruta.largo) / tiposDisponibles.length +
                (n * ruta.largo) / total +
                r * 149 +
                tIdx * 83) %
              ruta.largo;

            const dIda = (tiempo * velocidad + offset) % ruta.largo;
            dibujarLuzEnDistancia(ruta, dIda, 1, tipo);

            const velRetorno = velocidad * 0.88;
            const dRetorno =
              (tiempo * velRetorno + offset + ruta.largo * 0.5) % ruta.largo;
            dibujarLuzEnDistancia(ruta, dRetorno, -1, tipo);
          }
        });
      });
      return;
    }

    const pasoFiltro = separacionLuces * 0.95;
    rutas.forEach((ruta, r) => {
      if (!activa(ruta)) return;
      const total = Math.max(1, Math.round(ruta.largo / pasoFiltro));

      for (let n = 0; n < total; n++) {
        const dIda = (tiempo * velocidad + (n * ruta.largo) / total + r * 149) % ruta.largo;
        dibujarLuzEnDistancia(ruta, dIda, 1, filtro);

        const velRetorno = velocidad * 0.88;
        const dRetorno =
          (tiempo * velRetorno + ((n + 0.5) * ruta.largo) / total + r * 211) % ruta.largo;
        dibujarLuzEnDistancia(ruta, dRetorno, -1, filtro);
      }
    });
  }

  function dibujar() {
    if (!caja || !ancho) return;
    if (sucio) {
      dibujarFondo();
      sucio = false;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    ctx.drawImage(fondo, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    dibujarLuces();
    ctx.globalAlpha = 1;
  }

  function pedirCuadro() {
    if (!cuadro && !signal.aborted) cuadro = requestAnimationFrame(animar);
  }

  function animar(ahora) {
    cuadro = 0;
    const animando = visible && !sinMovimiento.matches;
    if (animando && anterior) tiempo += Math.min(0.05, (ahora - anterior) / 1000);
    anterior = animando ? ahora : 0;
    dibujar();
    if (animando) pedirCuadro();
  }

  filtros.forEach((boton) => boton.addEventListener('click', () => {
    filtro = boton.dataset.filtro;
    filtros.forEach((b) => b.setAttribute('aria-pressed', String(b === boton)));
    if (estado && MENSAJES_FILTRO[filtro]) {
      estado.textContent = MENSAJES_FILTRO[filtro];
    }
    invalidar();
  }, { signal }));

  raiz.querySelectorAll('[data-zoom]').forEach((boton) => boton.addEventListener('click', () => {
    const accion = boton.dataset.zoom;
    if (accion === 'in') acercar(vista.zoom * AJUSTES.pasoZoom);
    else if (accion === 'out') acercar(vista.zoom / AJUSTES.pasoZoom);
    else reiniciarVista();
  }, { signal }));

  const punteros = new Map();
  const local = (e) => {
    const r = lienzo.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };

  lienzo.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    lienzo.setPointerCapture(e.pointerId);
    punteros.set(e.pointerId, local(e));
    lienzo.classList.add('arrastrando');
  }, { signal });

  lienzo.addEventListener('pointermove', (e) => {
    if (!punteros.has(e.pointerId)) return;
    const antes = [...punteros.values()];
    const previo = punteros.get(e.pointerId);
    const actual = local(e);
    punteros.set(e.pointerId, actual);

    if (punteros.size === 1) {
      vista.x += actual[0] - previo[0];
      vista.y += actual[1] - previo[1];
      limitar();
      invalidar();
    } else if (punteros.size === 2) {
      const [a, b] = antes;
      const [c, d] = [...punteros.values()];
      const f = Math.hypot(c[0] - d[0], c[1] - d[1]) / (Math.hypot(a[0] - b[0], a[1] - b[1]) || 1);
      vista.x += (c[0] + d[0] - a[0] - b[0]) / 2;
      vista.y += (c[1] + d[1] - a[1] - b[1]) / 2;
      acercar(vista.zoom * f, (c[0] + d[0]) / 2, (c[1] + d[1]) / 2);
    }
  }, { signal });

  const soltar = (e) => {
    punteros.delete(e.pointerId);
    if (!punteros.size) lienzo.classList.remove('arrastrando');
  };
  lienzo.addEventListener('pointerup', soltar, { signal });
  lienzo.addEventListener('pointercancel', soltar, { signal });

  lienzo.addEventListener('wheel', (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    acercar(vista.zoom * Math.exp(-e.deltaY * 0.004), ...local(e));
  }, { signal, passive: false });

  sinMovimiento.addEventListener('change', pedirCuadro, { signal });

  const observadorTamano = new ResizeObserver(ajustarTamano);
  observadorTamano.observe(escenario);

  const observadorVisible = new IntersectionObserver(([entrada]) => {
    visible = entrada.isIntersecting;
    if (visible) pedirCuadro();
  });
  observadorVisible.observe(escenario);

  async function cargar() {
    try {
      const respuesta = await fetch(raiz.dataset.geojson || '/data/mapa_mexico.geojson', { signal });
      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
      anillos = leerAnillos(await respuesta.json());
      if (!anillos.length) throw new Error('El GeoJSON no contiene polígonos');
      caja = limites(anillos);
      ancho = alto = 0;
      ajustarTamano();
      raiz.classList.add('listo');
    } catch (error) {
      if (signal.aborted) return;
      console.error('[escena-mapa]', error);
      if (estado) estado.textContent = 'No se pudo cargar el mapa';
      raiz.classList.add('con-error');
    }
  }

  cargar();

  return {
    destroy() {
      control.abort();
      cancelAnimationFrame(cuadro);
      observadorTamano.disconnect();
      observadorVisible.disconnect();
    },
  };
}

if (typeof document !== 'undefined') {
  document.querySelectorAll('[data-escena-mapa]').forEach(crearEscenaMapa);
}