/**
 * Inicio V4 · recorrido inmersivo por scroll (sin scroll-jacking)
 *
 * El scroll es nativo. Este módulo solo LEE la posición para:
 *  - saber qué capítulo está activo y cuánto ha avanzado (t continuo de 0 a 7),
 *  - mover la cámara del escenario 3D (cargado de forma diferida y solo con WebGL),
 *  - marcar la navegación de escenas, la barra de progreso y los pasos del paro de motor.
 * Sin WebGL o sin JavaScript el contenido se lee completo: el escenario muestra un póster.
 */
import { leerPerfil } from '../bienvenida.js';
import { operacionDe } from '../personalizacion.js';

const reducido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// Fracción de cada capítulo en la que la cámara se sostiene antes de pasar al siguiente
const RETENCION = [0.72, 0.6, 0.62, 0.84, 0.62, 0.62, 1];

const PUNTOS = {
  satelital: 'Rastreo satelital: localiza la unidad aun sin señal celular, cuando cuenta con ese equipo.',
  puertas: 'Sensores de puertas: avisan cuando se abren las puertas de la caja.',
  quinta: 'Quinta rueda: detecta el enganche y desenganche del remolque.',
  inhibidores: 'Detección de inhibidores: identifica intentos de bloquear la señal del equipo (jammer).',
  panico: 'Botón de pánico: el operador pide ayuda al centro de monitoreo sin necesidad de llamar.',
  desconexion: 'Desconexión de equipos: alerta cuando el equipo pierde energía o se manipula.',
  geocercas: 'Geocercas: zonas autorizadas, zonas de riesgo y puntos de interés con alertas de entrada, salida y permanencia.',
  ruta: 'Alertas de ruta: fuera de ruta, fuera de territorio o sin cobertura por más tiempo del esperado.',
  paro: 'Paros de motor: alternativas de detención por reglas o por protocolo, según la unidad y el equipo instalado.',
};

const ECOSISTEMA = {
  telematics: { t: 'Motum Telematics', d: 'Los equipos en la unidad: MotumTrack, MotumCore, MotumCam, remolque y satelital.', h: 'productos.html', e: 'Ver productos' },
  cloud: { t: 'MotumCloud', d: 'Reúne a tus proveedores de GPS y sus reglas en una sola plataforma, sin instalar equipo adicional.', h: 'productos.html#motumcloud', e: 'Conoce MotumCloud' },
  enlace: { t: 'Enlace Freightliner', d: 'Telemática, diagnóstico y rastreo para tractocamiones Freightliner, en alianza con Daimler Truck México.', h: 'productos.html#enlace-freightliner', e: 'Conoce Enlace Freightliner' },
  api: { t: 'API e integración ERP', d: 'Nos integramos a tu sistema ERP: más de 50 variables de tu flota disponibles para tus sistemas empresariales.', h: 'soluciones.html#web-services', e: 'Ver integraciones' },
  apps: { t: 'Apps', d: 'Motum Driver, Monitor, Supervisor y Manager: cada persona con la información que necesita.', h: 'soluciones.html#apps', e: 'Ver apps' },
  analitica: { t: 'Analítica', d: 'Reportes de consumo, aprovechamiento, eventos y Score del operador para decidir con datos.', h: 'soluciones.html#eficiencia-operativa', e: 'Ver eficiencia operativa' },
  ania: { t: 'Ania', d: 'El Agente Neuronal de Inteligencia Artificial de MOTUM convierte eventos en recomendaciones a tiempo.', h: 'ania.html', e: 'Conoce a Ania' },
  consultoria: { t: 'Consultoría', d: 'Acompañamiento para diseñar protocolos de seguridad y sacar provecho de la plataforma.', h: 'soluciones.html#seguridad-patrimonial', e: 'Ver seguridad patrimonial' },
};

// Composición del escenario según la industria (prioridad visual, no restricción)
export function composicionPara(perfil) {
  switch (perfil?.industria) {
    case 'reparto':
    case 'utilitarios': return 'reparto';
    case 'refrigerado': return 'dormitorio-refrigerado';
    case 'construccion': return 'corta-caja-seca';
    default: return 'dormitorio-caja-seca';
  }
}

function soportaWebGL() {
  try {
    const c = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
}

/* ---------------------------------------------------------------- */
function initRecorrido() {
  const recorrido = document.querySelector('[data-h-recorrido]');
  if (!recorrido) return null;
  const escenario = recorrido.querySelector('[data-h-escenario]');
  const capitulos = [...recorrido.querySelectorAll('[data-cap]')];
  const enlaces = [...recorrido.querySelectorAll('[data-ir]')];
  const barra = recorrido.querySelector('[data-barra]');
  const pasos = [...recorrido.querySelectorAll('[data-pasos] li')];
  recorrido.classList.add('con-pasos');

  let offsets = [], vh = innerHeight, pendiente = false, motor = null;
  const estado = { t: 0, cap: 0, p: 0, entrada: 0, paso: -1, sostiene: true };

  const medir = () => {
    vh = innerHeight;
    offsets = capitulos.map((c) => c.getBoundingClientRect().top + scrollY);
    offsets.push(offsets[offsets.length - 1] + capitulos[capitulos.length - 1].offsetHeight);
    calcular();
  };

  function calcular() {
    pendiente = false;
    const y = scrollY + vh * 0.5;
    let i = 0;
    while (i < capitulos.length - 1 && y >= offsets[i + 1]) i++;
    const p = limitar((y - offsets[i]) / (offsets[i + 1] - offsets[i]));
    const r = RETENCION[i];
    const mezcla = i < capitulos.length - 1 ? limitar((p - r) / (1 - r)) : 0;
    estado.cap = i;
    estado.p = p;
    estado.t = i + mezcla;
    estado.sostiene = mezcla < 0.12;
    estado.entrada = limitar(scrollY / (vh * 0.8));
    // Paro de motor: seis pasos repartidos en el capítulo 4
    estado.paso = i === 3 ? limitar(Math.floor(((p - 0.04) / 0.76) * 6), 0, 5) : (i > 3 ? 5 : -1);

    escenario.dataset.capitulo = String(i);
    escenario.classList.toggle('sostiene', estado.sostiene);
    enlaces.forEach((a, k) => {
      const activo = k === i;
      a.classList.toggle('is-activo', activo);
      if (activo) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
    });
    if (barra) {
      const total = limitar((scrollY + vh * 0.5 - offsets[0]) / (offsets[offsets.length - 1] - offsets[0]));
      barra.style.transform = `scaleY(${total})`;
    }
    pasos.forEach((li, k) => {
      li.classList.toggle('is-hecho', k < estado.paso);
      const actual = k === Math.max(0, estado.paso);
      if (actual) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      const boton = li.querySelector('.h-paso');
      if (boton) { if (actual) boton.setAttribute('aria-current', 'step'); else boton.removeAttribute('aria-current'); }
    });
    const unidad = escenario.querySelector('[data-estado-unidad]');
    if (unidad) {
      const textos = ['Evento detectado', 'Validando con protocolo', 'Alternativa definida', 'Comando enviado', 'Unidad detenida', 'Unidad localizada'];
      unidad.textContent = estado.paso >= 0 ? textos[estado.paso] : 'En ruta';
      unidad.parentElement.classList.toggle('is-alerta', estado.paso >= 0 && estado.paso < 4);
    }
    motor?.actualizar(estado);
  }

  const alDesplazar = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(calcular); } };
  addEventListener('scroll', alDesplazar, { passive: true });
  addEventListener('resize', () => requestAnimationFrame(medir));
  // Las fuentes y las imágenes pueden cambiar alturas después de la primera medición
  document.fonts?.ready.then(medir);
  addEventListener('load', medir);
  new ResizeObserver(() => requestAnimationFrame(medir)).observe(recorrido);
  medir();

  // Entrega 2 · 04 · Selección directa de los seis pasos (clic, teclado y toque). El desplazamiento sigue siendo la
  // única fuente del paso activo: elegir un número lleva la página al punto del capítulo donde ese paso está activo,
  // así que selección y scroll nunca se separan y no se bloquea el desplazamiento natural.
  const CAP_PASOS = 3;
  let pedido = null, quieto = 0;
  const destinoPaso = (k) => {
    const p = 0.04 + ((k + 0.5) / pasos.length) * 0.76; // centro del tramo de ese paso (inverso de estado.paso)
    return Math.max(0, Math.round(offsets[CAP_PASOS] + p * (offsets[CAP_PASOS + 1] - offsets[CAP_PASOS]) - vh * 0.5));
  };
  const irAPaso = (k) => {
    medir();
    pedido = { k, intentos: 0 };
    scrollTo({ top: destinoPaso(k), behavior: reducido() ? 'auto' : 'smooth' });
  };
  // Al expandirse el paso activo y compactarse el encabezado, el capítulo cambia unos píxeles de alto durante el
  // desplazamiento. Cuando la página se detiene, si el paso alcanzado no es el elegido, se vuelve a medir y se ajusta.
  // Si el visitante desplaza por su cuenta (rueda, toque o teclado), la selección se da por terminada.
  const soltar = () => { pedido = null; };
  addEventListener('wheel', soltar, { passive: true });
  addEventListener('touchmove', soltar, { passive: true });
  addEventListener('keydown', (e) => { if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key) && !e.target.closest?.('.h-paso')) soltar(); });
  addEventListener('scroll', () => {
    if (!pedido) return;
    clearTimeout(quieto);
    quieto = setTimeout(() => {
      if (!pedido) return;
      if (estado.paso === pedido.k || pedido.intentos >= 2) { pedido = null; return; }
      pedido.intentos++;
      medir();
      scrollTo({ top: destinoPaso(pedido.k), behavior: 'auto' });
    }, 160);
  }, { passive: true });
  pasos.forEach((li, k) => {
    const titulo = li.querySelector('b');
    if (!titulo) return;
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'h-paso';
    boton.dataset.paso = String(k);
    boton.setAttribute('aria-label', `Paso ${k + 1} de ${pasos.length}: ${titulo.textContent}`);
    li.insertBefore(boton, titulo);
    boton.appendChild(titulo);
    li.classList.add('es-seleccionable');
    // El número (li::before) y el título responden al clic o toque; Enter y Espacio llegan por el botón
    li.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      irAPaso(k);
      if (e.target !== boton && !boton.contains(e.target)) boton.focus({ preventScroll: true });
    });
  });

  // Navegación de escenas: salto con anclas nativas (suave solo si no hay movimiento reducido)
  enlaces.forEach((a) => a.addEventListener('click', (e) => {
    const destino = document.querySelector(a.getAttribute('href'));
    if (!destino) return;
    e.preventDefault();
    const k = Number(a.dataset.ir);
    const top = k === 0 ? 0 : offsets[k] - vh * 0.5 + 2;
    scrollTo({ top: Math.max(0, top), behavior: reducido() ? 'auto' : 'smooth' });
    history.replaceState(null, '', a.getAttribute('href'));
  }));

  return {
    estado,
    conectar(m) { motor = m; m.actualizar(estado); },
  };
}

/* ---------------------------------------------------------------- */
function initPuntos() {
  const grupo = document.querySelector('[data-puntos]');
  const detalle = document.querySelector('[data-detalle]');
  if (!grupo || !detalle) return;
  const seleccionar = (clave) => {
    grupo.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.punto === clave)));
    document.querySelectorAll('.h-punto').forEach((p) => p.classList.toggle('is-activo', p.dataset.punto === clave));
    detalle.textContent = PUNTOS[clave] || '';
  };
  grupo.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-punto]');
    if (b) seleccionar(b.dataset.punto);
  });
  document.querySelectorAll('.h-punto').forEach((p) => p.addEventListener('click', () => seleccionar(p.dataset.punto)));
}

/* ---------------------------------------------------------------- */
function initEcosistema() {
  const eco = document.querySelector('[data-eco]');
  if (!eco) return;
  const svg = eco.querySelector('.h-eco__lineas');
  const nodos = [...eco.querySelectorAll('[data-eco-nodo]:not(.h-eco__nodo--centro)')];
  const NS = 'http://www.w3.org/2000/svg';
  const R = 225, C = 300;
  svg.innerHTML = '';
  [R, R * 0.62].forEach((r) => {
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', C); c.setAttribute('cy', C); c.setAttribute('r', r);
    svg.appendChild(c);
  });
  nodos.forEach((n, i) => {
    const a = -Math.PI / 2 + (i / nodos.length) * Math.PI * 2;
    const x = C + Math.cos(a) * R, y = C + Math.sin(a) * R;
    n.style.left = `${(x / 600) * 100}%`;
    n.style.top = `${(y / 600) * 100}%`;
    const path = document.createElementNS(NS, 'path');
    const mx = C + Math.cos(a + 0.35) * R * 0.45, my = C + Math.sin(a + 0.35) * R * 0.45;
    path.setAttribute('d', `M${C} ${C} Q${mx} ${my} ${x} ${y}`);
    path.dataset.nodo = n.dataset.ecoNodo;
    svg.appendChild(path);
  });
  const titulo = document.querySelector('[data-eco-titulo]');
  const texto = document.querySelector('[data-eco-texto]');
  const enlace = document.querySelector('[data-eco-enlace]');
  eco.addEventListener('click', (e) => {
    const b = e.target.closest('[data-eco-nodo]');
    if (!b) return;
    const k = b.dataset.ecoNodo;
    const d = ECOSISTEMA[k];
    eco.querySelectorAll('[data-eco-nodo]').forEach((n) => {
      const on = n === b;
      n.classList.toggle('is-activo', on);
      n.setAttribute('aria-pressed', String(on));
    });
    svg.querySelectorAll('path').forEach((p) => p.classList.toggle('is-activa', p.dataset.nodo === k));
    titulo.textContent = d.t;
    texto.textContent = d.d;
    enlace.href = d.h;
    enlace.firstChild.textContent = `${d.e} `;
  });
}

/* ---------------------------------------------------------------- */
function aplicarPerfil(perfil) {
  const op = operacionDe(perfil);
  const eje = op?.eje || '';
  document.querySelectorAll('[data-prioridad-eje]').forEach((el) => { el.hidden = !eje || el.dataset.prioridadEje !== eje; });
  document.querySelectorAll('[data-eje-escena]').forEach((a) => a.classList.toggle('es-prioridad', Boolean(eje) && a.dataset.ejeEscena === eje));
  document.querySelectorAll('[data-industria-enlace]').forEach((a) => {
    const actual = perfil?.industria === a.dataset.industriaEnlace;
    a.classList.toggle('es-actual', actual);
    if (actual) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  });
}

/* ---------------------------------------------------------------- */
function cargarEscenario(recorrido) {
  const escenario = document.querySelector('[data-h-escenario]');
  if (!escenario || !soportaWebGL() || navigator.connection?.saveData) return;
  let iniciado = false;
  const iniciar = async () => {
    if (iniciado) return;
    iniciado = true;
    try {
      const { crearEscenario } = await import('./escenario-3d.js');
      const motor = crearEscenario({
        escenario,
        contenedor: escenario.querySelector('[data-lienzo]'),
        capa: escenario.querySelector('[data-capa]'),
        composicion: composicionPara(leerPerfil()),
        reducido: reducido(),
      });
      recorrido.conectar(motor);
      motor.listo.then(() => escenario.classList.add('con-3d'));
      window.addEventListener('motum:personalizado', (e) => motor.componer(composicionPara(e.detail?.perfil)));
      window.__motumEscenario = motor;
    } catch (err) {
      console.warn('[Motum] El escenario 3D no está disponible; se muestra la imagen fija.', err);
    }
  };
  // Se carga cuando el navegador está libre (la bienvenida tiene prioridad al entrar)
  const io = new IntersectionObserver((e) => {
    if (e.some((x) => x.isIntersecting)) {
      io.disconnect();
      (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(iniciar, { timeout: 1500 });
    }
  }, { rootMargin: '200px' });
  io.observe(escenario);
}

/* ---------------------------------------------------------------- */
const recorrido = initRecorrido();
initPuntos();
initEcosistema();
aplicarPerfil(leerPerfil());
window.addEventListener('motum:personalizado', (e) => aplicarPerfil(e.detail?.perfil));
if (recorrido) cargarEscenario(recorrido);
