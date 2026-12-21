/**
 * MOTUM V7 · Barras de voz de Ania para la experiencia de bienvenida.
 *
 * Representa el estado oficial «Hablando» del Manual de marca de Ania (p. 18, «Cinco estados de la presencia»):
 * siete barras verticales con extremos redondeados, simétricas, la central más alta, del blanco al azul lavanda.
 *
 * Aislado de la pestaña ANIA: este módulo no usa ni modifica <ania-presencia> (src/js/ania/presencia.js),
 * que sigue siendo el componente de ania.html.
 *
 * Sincronía con el audio: en «hablando» la altura de cada barra sale de las bandas de frecuencia reales del
 * analizador (presentacion.js). Sin señal (audio en pausa, terminado o sin analizador) las barras bajan a reposo:
 * no se simula que Ania habla. Con movimiento reducido no hay animación: cada estado tiene una pose fija.
 */
const PERFIL = [0.34, 0.55, 0.8, 1, 0.8, 0.55, 0.34]; // proporciones del manual (centro = 1)
const COLORES = ['#7489F2', '#A9B6FF', '#D9DFFF', '#FFFFFF', '#D9DFFF', '#A9B6FF', '#7489F2'];
const AMBAR = '#F5A524';
// Las bandas llegan de grave a agudo (90 Hz–4.8 kHz). La barra central recibe el rango principal de la voz
// (320–560 Hz) y las demás alternan bandas para conservar la silueta simétrica del manual.
const BANDA_DE_BARRA = [5, 1, 3, 2, 4, 0, 6];
const ANCHO = 10, HUECO = 7, ALTO = 100;
const W = PERFIL.length * ANCHO + (PERFIL.length - 1) * HUECO;
const reducido = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
// Señal «reciente»: tolera equipos lentos (pocos cuadros por segundo) sin dejar de bajar cuando el audio se calla
const VENTANA_SENAL = 450;

// Pose de cada estado: fracción del perfil oficial (0–1) y amplitud del movimiento de reposo
const POSE = {
  reposo: { base: 0.26, mov: 0.04 },
  atencion: { base: 0.34, mov: 0.05 },
  escuchando: { base: 0.3, mov: 0.16 },
  pensando: { base: 0.3, mov: 0.12 },
  hablando: { base: 0.2, mov: 0 },
  exito: { base: 0.62, mov: 0.02 },
  alerta: { base: 0.5, mov: 0.1 },
};

export function crearBarrasVoz({ clase = '' } = {}) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${ALTO}`);
  svg.setAttribute('class', `bv-barras ${clase}`.trim());
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const barras = PERFIL.map((_, i) => {
    const r = document.createElementNS(ns, 'rect');
    r.setAttribute('x', String(i * (ANCHO + HUECO)));
    r.setAttribute('width', String(ANCHO));
    r.setAttribute('rx', String(ANCHO / 2));
    r.setAttribute('fill', COLORES[i]);
    svg.appendChild(r);
    return r;
  });

  let estado = 'reposo';
  let bandas = new Array(7).fill(0);
  let nivel = 0;
  let ultimaSenal = 0; // ms del último nivel > 0 recibido
  const alturas = PERFIL.map((p) => p * POSE.reposo.base);
  let raf = 0, vivo = true;
  // La señal se considera reciente según el ritmo real de cuadros: en equipos lentos (cuadros > 450 ms)
  // la ventana se amplía a dos cuadros y medio, para no confundir un cuadro tardío con silencio.
  let ultimoCuadro = 0, intervalo = 16;
  const senalReciente = () => performance.now() - ultimaSenal < Math.max(VENTANA_SENAL, intervalo * 2.5);

  const pintar = () => {
    barras.forEach((r, i) => {
      const h = Math.max(ANCHO, alturas[i] * ALTO);
      r.setAttribute('height', h.toFixed(1));
      r.setAttribute('y', ((ALTO - h) / 2).toFixed(1));
    });
    svg.dataset.estado = estado;
    svg.dataset.nivel = nivelVisible().toFixed(3);
    svg.dataset.senal = estado === 'hablando' && senalReciente() ? '1' : '0'; // voz real presente
  };
  const objetivo = (i, t) => {
    const pose = POSE[estado] || POSE.reposo;
    if (estado === 'hablando') {
      // Señal real: bandas del analizador ponderadas por el perfil oficial; sin señal reciente, reposo
      const conSenal = senalReciente();
      const b = conSenal ? Math.max(bandas[i] || 0, nivel * 0.6) : 0;
      return PERFIL[i] * (pose.base + (1 - pose.base) * Math.min(1, b * 1.25));
    }
    let ola = 0;
    if (estado === 'escuchando' || estado === 'alerta') ola = Math.sin(t * 3.2 - i * 0.75); // ondas que se abren
    else if (estado === 'pensando') ola = Math.sin(t * 2.2 + i * 0.9); // pulso secuencial
    else ola = Math.sin(t * 0.9); // respira lento
    return PERFIL[i] * (pose.base + pose.mov * (0.5 + 0.5 * ola));
  };
  const cuadro = (ms) => {
    if (!vivo) return;
    const t = ms / 1000;
    if (ultimoCuadro) intervalo = intervalo * 0.8 + Math.min(1000, ms - ultimoCuadro) * 0.2;
    ultimoCuadro = ms;
    for (let i = 0; i < alturas.length; i++) {
      const o = objetivo(i, t);
      const k = o > alturas[i] ? 0.45 : 0.14; // sube rápido con la voz, baja con suavidad
      alturas[i] += (o - alturas[i]) * k;
    }
    pintar();
    raf = requestAnimationFrame(cuadro);
  };
  const poseFija = () => {
    const pose = POSE[estado] || POSE.reposo;
    const f = estado === 'hablando' ? 0.85 : pose.base; // pose oficial del manual mientras habla
    PERFIL.forEach((p, i) => { alturas[i] = p * f; });
    pintar();
  };
  const nivelVisible = () => {
    const pose = POSE[estado] || POSE.reposo;
    const m = alturas.reduce((a, h, i) => a + h / PERFIL[i], 0) / alturas.length;
    return Math.max(0, (m - pose.base) / (1 - pose.base));
  };
  const colorAlerta = (si) => barras.forEach((r, i) => r.setAttribute('fill', si ? AMBAR : COLORES[i]));

  if (reducido()) poseFija(); else raf = requestAnimationFrame(cuadro);

  return {
    elemento: svg,
    get estado() { return estado; },
    set estado(v) {
      estado = POSE[v] ? v : 'reposo';
      svg.dataset.estado = estado; // V8: el estado se refleja al instante, sin esperar al siguiente cuadro
      if (estado !== 'hablando') svg.dataset.senal = '0';
      colorAlerta(estado === 'alerta');
      if (estado !== 'hablando') { bandas = new Array(7).fill(0); nivel = 0; }
      if (reducido()) poseFija();
    },
    set nivel(v) { nivel = Math.max(0, Math.min(1, Number(v) || 0)); if (nivel > 0.01) ultimaSenal = performance.now(); },
    set bandas(v) {
      if (!Array.isArray(v)) return;
      bandas = PERFIL.map((_, i) => Math.max(0, Math.min(1, Number(v[BANDA_DE_BARRA[i]]) || 0)));
      if (bandas.some((b) => b > 0.02)) ultimaSenal = performance.now();
    },
    get nivelVisible() { return reducido() ? 0 : nivelVisible(); },
    destruir() { vivo = false; cancelAnimationFrame(raf); svg.remove(); },
  };
}
