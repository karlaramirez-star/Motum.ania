// Bienvenida: identifica si el visitante ya es cliente o es nuevo.
// - Nuevo     → lo lleva a Nosotros para conocer la historia (?bienvenida=1).
// - Existente → se queda en el inicio, con accesos rápidos (plataforma, Academy, soporte).
// Los datos se guardan solo en este navegador (localStorage, clave "motum-visitante").
// PENDIENTE: enviar el registro al CRM (en guardarPerfil) y enlazar el aviso de privacidad.
//
// V2 · Experiencia inmersiva: Ania se forma a partir de su logotipo (escena 3D, ver
// ./ania/escena-bienvenida.js) y el formulario aparece por pasos dentro de la escena.
// Sin WebGL o con movimiento reducido se usa la presencia 2D (<ania-presencia>) con los mismos estados.
import '../styles/bienvenida.css';
import { cargarPresentacion, montarReproductor, montarVozBienvenida } from './ania/presentacion.js';
import { LOGO, muestrearLogo, prng } from './ania/logo-geometria.js';

const KEY = 'motum-visitante';

export const ESTADOS = [
  'Aguascalientes', 'Baja California', 'Baja California Sur', 'Campeche', 'Chiapas', 'Chihuahua',
  'Ciudad de México', 'Coahuila', 'Colima', 'Durango', 'Estado de México', 'Guanajuato', 'Guerrero',
  'Hidalgo', 'Jalisco', 'Michoacán', 'Morelos', 'Nayarit', 'Nuevo León', 'Oaxaca', 'Puebla',
  'Querétaro', 'Quintana Roo', 'San Luis Potosí', 'Sinaloa', 'Sonora', 'Tabasco', 'Tamaulipas',
  'Tlaxcala', 'Veracruz', 'Yucatán', 'Zacatecas', 'Fuera de México'
];

// Industrias: las claves coinciden con productos.html?operacion= cuando existe la página
export const INDUSTRIAS = [
  { clave: 'autotransporte-federal', nombre: 'Autotransporte federal de carga' },
  { clave: 'reparto', nombre: 'Reparto y última milla' },
  { clave: 'refrigerado', nombre: 'Refrigerado y cadena de frío' },
  { clave: 'alto-valor', nombre: 'Carga de alto valor' },
  { clave: 'flota-mixta', nombre: 'Flota mixta o subcontratada' },
  { clave: 'pasajeros', nombre: 'Transporte de pasajeros' },
  { clave: 'construccion', nombre: 'Construcción' },
  { clave: 'utilitarios', nombre: 'Utilitarios y servicios' },
  { clave: 'otra', nombre: 'Otra industria' }
];
const nombreIndustria = (clave) => (INDUSTRIAS.find(i => i.clave === clave) || {}).nombre || '';
const PAGINAS_OPERACION = ['autotransporte-federal', 'reparto', 'refrigerado', 'alto-valor', 'flota-mixta'];

export function leerPerfil() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (p && p.industria === 'largo-recorrido') p.industria = 'autotransporte-federal'; // perfiles guardados antes
    if (p && (p.tipo === 'nuevo' || p.tipo === 'cliente') && p.industria && p.estado) return p;
  } catch { /* sin datos */ }
  return null;
}

function guardarPerfil(perfil) {
  try { localStorage.setItem(KEY, JSON.stringify(perfil)); } catch { /* sin almacenamiento */ }
  // Punto de integración con el CRM / analítica
  window.dispatchEvent(new CustomEvent('motum:visitante', { detail: perfil }));
}

/* ------------------------------------------------------------------ */
/* Presencia: escena 3D o alternativa 2D, con la misma interfaz         */
/* ------------------------------------------------------------------ */
const reducido = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function soportaWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
}

const TEXTO_ESTADO = {
  reposo: 'Reposo · atenta, sin interrumpir',
  atencion: 'Atención · lista para ayudarte',
  escuchando: 'Escuchando · registro tu respuesta',
  pensando: 'Pensando · preparo tu recorrido',
  hablando: 'Hablando · Ania se presenta',
  alerta: 'Alerta',
  exito: 'Listo · tu recorrido está preparado',
};

async function crearMotor({ escenaEl, ancla, marca, modo, onFase }) {
  if (!reducido() && soportaWebGL()) {
    try {
      const { crearEscenaBienvenida } = await import('./ania/escena-bienvenida.js');
      const m = crearEscenaBienvenida({ contenedor: escenaEl, ancla, marca, modo, onFase, urlLogo: 'marca/ania-logo-negativo.svg', nucleoVoz: true });
      return {
        tipo: '3d', saltar: m.saltar, destruir: m.destruir,
        set estado(v) { m.estado = v; }, get estado() { return m.estado; },
        set nivel(v) { m.nivel = v; }, set bandas(v) { m.bandas = v; }, set transicion(v) { m.transicion = v; },
        set espectro(v) { m.espectro = v; }, set progreso(v) { m.progreso = v; }, pulso: (a) => m.pulso(a),
        get nivelVisible() { return m.nivelVisible; },
      };
    } catch (e) {
      console.warn('[Ania] Escena 3D no disponible, se usa la presencia 2D.', e);
    }
  }
  // Alternativa: presencia 2D oficial (también respeta el movimiento reducido)
  const p = document.createElement('ania-presencia');
  p.setAttribute('tamano', '260');
  p.setAttribute('estado', 'reposo');
  p.setAttribute('nucleo-voz', ''); // al hablar, el núcleo permanece y late con la voz
  ancla.appendChild(p);
  const quitarMarca = marcaParticulas2D(ancla, marca);
  requestAnimationFrame(() => { onFase('presencia'); onFase('lista'); });
  return {
    tipo: '2d',
    set estado(v) { p.estado = v; },
    get estado() { return p.estado; },
    set nivel(v) { p.nivel = v; },
    set bandas(_) {},
    set espectro(_) {},
    set progreso(_) {},
    pulso() {},
    set transicion(v) { p.transicion = v; },
    get nivelVisible() { return p._nivelSuave || 0; },
    saltar() {},
    destruir() { p.remove(); quitarMarca(); },
  };
}

// Alternativa 2D: el mismo logotipo de partículas bajo la presencia (estático), inclinado con CSS
function marcaParticulas2D(ancla, marca) {
  const escenario = ancla.parentElement;
  const lienzo = document.createElement('canvas');
  lienzo.className = 'bv-marca-2d';
  lienzo.setAttribute('aria-hidden', 'true');
  escenario.appendChild(lienzo);
  const pts = muestrearLogo(2400, prng(20261215)).filter((q) => !q[2]); // sin el punto: la presencia es el punto
  const dibujar = () => {
    const re = escenario.getBoundingClientRect(), ra = ancla.getBoundingClientRect();
    const ancho = (marca?.getBoundingClientRect().width || ra.width);
    const e = ancho / LOGO.ancho, R = Math.min(ra.width, ra.height) * 0.17;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.ceil((LOGO.ancho + 8) * e), h = Math.ceil(104 * e);
    lienzo.width = w * dpr; lienzo.height = h * dpr;
    Object.assign(lienzo.style, {
      width: `${w}px`, height: `${h}px`,
      left: `${ra.left - re.left + ra.width / 2 - (LOGO.punto.x + 8) * e}px`,
      top: `${ra.top - re.top + ra.height / 2 + R * 1.6}px`,
    });
    const c = lienzo.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    const rnd = prng(3);
    for (const [x, y] of pts) {
      c.globalAlpha = 0.45 + rnd() * 0.45;
      c.fillStyle = rnd() < 0.6 ? '#EEF1FF' : '#BDBAF0';
      c.beginPath();
      c.arc((x + 4 + 4) * e, (y + 2) * e, Math.max(0.7, e * 0.9), 0, Math.PI * 2);
      c.fill();
    }
  };
  const ro = new ResizeObserver(dibujar);
  ro.observe(escenario);
  dibujar();
  return () => { ro.disconnect(); lienzo.remove(); };
}

/* ------------------------------------------------------------------ */
/* Diálogo                                                              */
/* ------------------------------------------------------------------ */
let dialog, lastFocus, motor = null, reproductor = null, paso = 1, pasoMax = 1, temporizador = 0, ultimoPuntero = 0;

const PREGUNTAS = ['¿En qué podemos ayudarte hoy?', '¿A qué industria pertenece tu operación?', '¿Desde qué estado nos visitas?'];
const sinAcentos = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function construir() {
  dialog = document.createElement('div');
  dialog.className = 'bv-capa';
  dialog.dataset.fase = 'inicio';
  dialog.innerHTML = `
    <div class="bv-fondo" aria-hidden="true"></div>
    <div class="bv-escena" aria-hidden="true"></div>
    <div class="bv-dialogo" role="dialog" aria-modal="true" aria-labelledby="welcome-title" aria-describedby="welcome-desc" tabindex="-1">
      <div class="bv-superior">
        <button type="button" class="bv-boton-texto bv-saltar" data-bv-saltar>Saltar introducción</button>
        <!-- Obligatoria la primera vez: "Cerrar" solo aparece al actualizar datos ya guardados -->
        <button type="button" class="bv-boton-texto bv-cerrar" data-welcome-close hidden>Cerrar<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>
      </div>
      <div class="bv-escenario">
        <div class="bv-ancla" aria-hidden="true"></div>
        <div class="bv-marca" aria-hidden="true"></div>
        <p class="bv-estado" aria-hidden="true"><span class="bv-estado__punto"></span><span data-bv-estado-texto>${TEXTO_ESTADO.reposo}</span></p>
        <div class="bv-voz-raiz"></div>
      </div>
      <section class="bv-panel" aria-labelledby="welcome-title">
        <div class="bv-panel__cuerpo">
        <header class="bv-cabecera">
          <p class="bv-firma"><img src="marca/ania-logo-negativo.svg" alt="" width="86" height="34" /><span>by <strong>MOTUM</strong></span></p>
          <h2 id="welcome-title" class="bv-titulo">Hola, soy Ania.</h2>
          <p id="welcome-desc" class="bv-desc">El Agente Neuronal de Inteligencia Artificial de Motum. Cuéntame de tu operación y te muestro lo que más te sirve.</p>
        </header>
        <div class="bv-av-raiz"></div>
        <form class="bv-form" novalidate>
          <ol class="bv-ruta" aria-label="Pasos de tu bienvenida">
            ${['Interés', 'Industria', 'Estado'].map((e, i) => `<li><button type="button" class="bv-ruta__paso" data-ir="${i + 1}"><span class="bv-ruta__num" aria-hidden="true">0${i + 1}</span><span class="bv-ruta__etq">${e}</span><span class="bv-ruta__resp" data-resp="${i + 1}"></span></button></li>`).join('')}
          </ol>
          <p class="visually-hidden" aria-live="polite" data-bv-anuncio></p>
          <div class="bv-pasos">

          <fieldset class="bv-paso" data-paso="1">
            <legend class="bv-pregunta">${PREGUNTAS[0]}</legend>
            <div class="bv-decisiones">
              <label class="bv-decision">
                <input type="radio" name="tipo" value="nuevo" required />
                <span class="bv-decision__punto" aria-hidden="true"></span>
                <span class="bv-decision__texto"><strong>Quiero conocer Motum</strong><small>Descubrir nuestras soluciones y tecnología.</small></span>
                <svg class="bv-decision__flecha" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </label>
              <label class="bv-decision">
                <input type="radio" name="tipo" value="cliente" />
                <span class="bv-decision__punto" aria-hidden="true"></span>
                <span class="bv-decision__texto"><strong>Ya soy cliente Motum</strong><small>Acceder a mi plataforma, herramientas y servicios.</small></span>
                <svg class="bv-decision__flecha" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </label>
            </div>
          </fieldset>

          <fieldset class="bv-paso" data-paso="2" hidden>
            <legend class="bv-pregunta">${PREGUNTAS[1]}</legend>
            <div class="bv-chips">
              ${INDUSTRIAS.map(i => `<label class="bv-chip"><input type="radio" name="industria" value="${i.clave}" /><span>${i.nombre}</span></label>`).join('')}
            </div>
          </fieldset>

          <fieldset class="bv-paso" data-paso="3" hidden>
            <legend class="bv-pregunta">${PREGUNTAS[2]}</legend>
            <label class="bv-buscar">
              <span class="visually-hidden">Buscar estado</span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m16 16 4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
              <input type="search" data-bv-buscar placeholder="Escribe tu estado" autocomplete="off" enterkeyhint="done" />
            </label>
            <div class="bv-estados">
              ${ESTADOS.map(e => `<label class="bv-op-estado${e === 'Fuera de México' ? ' bv-op-estado--fuera' : ''}" data-buscar="${sinAcentos(e)}"><input type="radio" name="estado" value="${e}" /><span>${e}</span></label>`).join('')}
            </div>
            <p class="bv-vacio" hidden>No encuentro ese estado. Si nos visitas desde otro país, elige “Fuera de México”.</p>
          </fieldset>

          </div>
          <div class="bv-pie">
          <p class="bv-error" role="alert" hidden></p>
          <div class="bv-acciones">
            <button type="button" class="bv-boton-texto bv-atras" data-bv-atras hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>Atrás</button>
            <button type="submit" class="bv-siguiente"><span data-bv-accion>Continuar</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          </div>
          <!-- PENDIENTE: enlazar el aviso de privacidad -->
          </div>
          <p class="bv-legal">Usamos estos datos solo para personalizar tu visita.</p>
        </form>
        <div class="bv-resultado" role="status" hidden>
          <p class="bv-resultado__titulo"></p>
          <p class="bv-resultado__texto"></p>
        </div>
        </div>
      </section>
    </div>`;
  document.body.appendChild(dialog);

  const form = dialog.querySelector('form');
  const error = dialog.querySelector('.bv-error');
  const buscar = dialog.querySelector('[data-bv-buscar]');

  form.addEventListener('pointerdown', () => { ultimoPuntero = performance.now(); });
  form.addEventListener('input', (e) => {
    error.hidden = true;
    if (e.target === buscar) filtrarEstados(buscar.value);
  });
  form.addEventListener('change', (e) => {
    error.hidden = true;
    if (e.target.type !== 'radio') return;
    reaccionar('escuchando', 900);
    motor?.pulso?.(0.5); // Ania acusa recibo con una onda
    const opcion = e.target.closest('label');
    opcion?.classList.remove('is-ping');
    void opcion?.offsetWidth;
    opcion?.classList.add('is-ping');
    actualizarAccion();
    actualizarRuta();
    // Con el puntero, los pasos 1 y 2 avanzan solos; con teclado se confirma con "Continuar"
    const conPuntero = performance.now() - ultimoPuntero < 600;
    if (conPuntero && (e.target.name === 'tipo' || e.target.name === 'industria')) {
      clearTimeout(temporizador);
      temporizador = setTimeout(() => irPaso(paso + 1), 420);
    }
  });
  form.addEventListener('focusin', (e) => { if (e.target.matches('input')) reaccionar('atencion'); });
  dialog.querySelector('.bv-panel').addEventListener('pointerover', (e) => {
    if (e.target.closest('.bv-decision, .bv-chip, .bv-op-estado') && motor?.estado === 'reposo') reaccionar('atencion');
  });
  buscar.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const visibles = [...dialog.querySelectorAll('.bv-op-estado:not([hidden]):not(.bv-op-estado--fuera) input')];
    if (visibles.length === 1) { visibles[0].checked = true; visibles[0].dispatchEvent(new Event('change', { bubbles: true })); visibles[0].focus(); }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (paso < 3) { irPaso(paso + 1); return; }
    const data = new FormData(form);
    const perfil = {
      tipo: data.get('tipo'),
      industria: String(data.get('industria') || ''),
      estado: String(data.get('estado') || ''),
      fecha: new Date().toISOString()
    };
    const falta = !perfil.tipo ? 'Elige si ya eres cliente o quieres conocer Motum.'
      : !nombreIndustria(perfil.industria) ? 'Selecciona tu industria.'
      : !ESTADOS.includes(perfil.estado) ? 'Selecciona tu estado.' : '';
    if (falta) {
      const destino = !perfil.tipo ? 1 : !nombreIndustria(perfil.industria) ? 2 : 3;
      if (destino !== paso) irPaso(destino, { validar: false });
      mostrarError(falta);
      return;
    }
    finalizar(perfil);
  });

  dialog.querySelector('[data-bv-atras]').addEventListener('click', () => irPaso(paso - 1, { validar: false }));
  dialog.querySelector('.bv-ruta').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ir]');
    if (b && !b.disabled) irPaso(Number(b.dataset.ir), { validar: false });
  });
  dialog.querySelector('[data-bv-saltar]').addEventListener('click', () => motor?.saltar());
  dialog.querySelector('[data-welcome-close]').addEventListener('click', () => { if (leerPerfil()) cerrar(); });
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (e.target === buscar && buscar.value) { buscar.value = ''; filtrarEstados(''); return; }
      if (dialog.dataset.fase !== 'lista') { motor?.saltar(); return; }
      if (leerPerfil()) cerrar();
      return;
    }
    if (e.key !== 'Tab') return;
    const f = Array.from(dialog.querySelectorAll('button, input, select, a[href], summary'))
      .filter(el => !el.disabled && el.getClientRects().length && !el.closest('[hidden]') && getComputedStyle(el).visibility !== 'hidden')
      .filter(el => el.type !== 'radio' || el.checked || !dialog.querySelector(`input[name="${el.name}"]:checked`));
    if (!f.length) return;
    if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === dialog.querySelector('.bv-dialogo'))) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  });
}

function mostrarError(texto) {
  const error = dialog.querySelector('.bv-error');
  error.textContent = texto;
  error.hidden = false;
  const campo = dialog.querySelector(`.bv-paso[data-paso="${paso}"] input:checked, .bv-paso[data-paso="${paso}"] input`);
  campo?.focus();
}

function filtrarEstados(q) {
  const t = sinAcentos(q.trim());
  let n = 0;
  dialog.querySelectorAll('.bv-op-estado').forEach((op) => {
    const ok = !t || op.dataset.buscar.includes(t) || op.classList.contains('bv-op-estado--fuera');
    op.hidden = !ok;
    if (ok && !op.classList.contains('bv-op-estado--fuera')) n++;
  });
  dialog.querySelector('.bv-vacio').hidden = n > 0 || !t;
}

function actualizarAccion() {
  const tipo = dialog.querySelector('[name="tipo"]:checked')?.value;
  const accion = dialog.querySelector('[data-bv-accion]');
  accion.textContent = paso < 3 ? 'Continuar' : tipo === 'nuevo' ? 'Conocer Motum' : 'Entrar';
  const nombre = ['tipo', 'industria', 'estado'][paso - 1];
  dialog.querySelector('.bv-siguiente').classList.toggle('is-inactivo', !dialog.querySelector(`[name="${nombre}"]:checked`));
}

// Ruta de pasos: paso actual, respuestas ya dadas y regreso a pasos contestados
const RESPUESTA = {
  1: () => ({ nuevo: 'Conocer Motum', cliente: 'Cliente Motum' })[dialog.querySelector('[name="tipo"]:checked')?.value] || '',
  2: () => nombreIndustria(dialog.querySelector('[name="industria"]:checked')?.value || ''),
  3: () => dialog.querySelector('[name="estado"]:checked')?.value || '',
};
function actualizarRuta() {
  dialog.querySelectorAll('.bv-ruta__paso').forEach((b) => {
    const n = Number(b.dataset.ir);
    const resp = RESPUESTA[n]();
    b.querySelector('.bv-ruta__resp').textContent = n !== paso ? resp : '';
    b.disabled = n > pasoMax;
    b.classList.toggle('is-hecho', n !== paso && !!resp);
    if (n === paso) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    const etq = b.querySelector('.bv-ruta__etq').textContent;
    b.setAttribute('aria-label', `Paso ${n}: ${etq}${resp ? ` — ${resp}` : ''}${n === paso ? ' (actual)' : n <= pasoMax ? '. Ir a este paso' : ''}`);
  });
}

function irPaso(n, { validar = true, enfocar = true } = {}) {
  clearTimeout(temporizador);
  n = Math.max(1, Math.min(3, n));
  if (validar && n > paso) {
    const nombre = paso === 1 ? 'tipo' : 'industria';
    if (!dialog.querySelector(`[name="${nombre}"]:checked`)) {
      mostrarError(paso === 1 ? 'Elige si ya eres cliente o quieres conocer Motum.' : 'Selecciona tu industria.');
      return;
    }
  }
  const anterior = paso;
  paso = n;
  dialog.querySelector('.bv-error').hidden = true;
  dialog.querySelectorAll('.bv-paso').forEach((f) => {
    const activo = Number(f.dataset.paso) === n;
    f.hidden = !activo;
    f.classList.toggle('is-entrando-atras', activo && n < anterior);
  });
  dialog.querySelector('.bv-form').dataset.paso = String(n);
  pasoMax = Math.max(pasoMax, n);
  actualizarRuta();
  dialog.querySelector('[data-bv-atras]').hidden = n === 1;
  dialog.querySelector('[data-bv-anuncio]').textContent = `Paso ${n} de 3. ${PREGUNTAS[n - 1]}`;
  actualizarAccion();
  if (n === 3) {
    const sel = dialog.querySelector('[name="estado"]:checked');
    sel?.closest('label').scrollIntoView({ block: 'nearest' });
  }
  if (enfocar) {
    const objetivo = n === 3 && !dialog.querySelector('[name="estado"]:checked')
      ? dialog.querySelector('[data-bv-buscar]')
      : dialog.querySelector(`.bv-paso[data-paso="${n}"] input:checked`) || dialog.querySelector(`.bv-paso[data-paso="${n}"] input`);
    objetivo?.focus({ preventScroll: true });
  }
  if (n !== anterior) reaccionar('atencion');
}

let temporizadorEstado = 0;
function reaccionar(estado, duracion = 0) {
  if (!motor || dialog.dataset.fase === 'resultado' || reproduciendo()) return;
  clearTimeout(temporizadorEstado);
  fijarEstado(estado);
  if (duracion) temporizadorEstado = setTimeout(() => fijarEstado('atencion'), duracion);
}
function fijarEstado(estado) {
  if (!motor) return;
  motor.estado = estado;
  const t = dialog.querySelector('[data-bv-estado-texto]');
  if (t) t.textContent = TEXTO_ESTADO[estado] || '';
  dialog.dataset.estado = estado;
}
const reproduciendo = () => dialog?.dataset.av === 'reproduciendo' || dialog?.dataset.av === 'cargando';

function finalizar(perfil) {
  clearTimeout(temporizadorEstado);
  reproductor?.pausar();
  dialog.dataset.fase = 'resultado';
  const rapido = reducido();
  fijarEstado('pensando');
  const res = dialog.querySelector('.bv-resultado');
  const titulo = res.querySelector('.bv-resultado__titulo');
  const texto = res.querySelector('.bv-resultado__texto');
  dialog.querySelector('.bv-form').hidden = true;
  res.hidden = false;
  titulo.textContent = 'Un momento…';
  texto.textContent = 'Preparo tu recorrido.';
  dialog.querySelector('.bv-dialogo').focus({ preventScroll: true });
  guardarPerfil(perfil);
  setTimeout(() => {
    fijarEstado('exito');
    titulo.textContent = perfil.tipo === 'nuevo' ? 'Listo. Te llevo a conocer Motum.' : 'Listo. Tus accesos están en el inicio.';
    texto.textContent = perfil.tipo === 'nuevo'
      ? `Después te muestro las soluciones para ${nombreIndustria(perfil.industria).toLowerCase()}.`
      : 'Plataforma, Academy y soporte, a un clic.';
    setTimeout(() => {
      if (perfil.tipo === 'nuevo') {
        window.location.href = 'nosotros.html?bienvenida=1';
      } else {
        document.querySelector('.client-bar')?.remove();
        cerrar(() => mostrarBarraCliente(perfil, true));
      }
    }, rapido ? 700 : 1500);
  }, rapido ? 350 : 1100);
}

export async function abrirBienvenida() {
  if (!dialog) construir();
  if (dialog.classList.contains('is-open')) return;
  const p = leerPerfil();
  const form = dialog.querySelector('form');
  form.reset();
  form.hidden = false;
  dialog.querySelector('.bv-resultado').hidden = true;
  dialog.querySelector('[data-bv-buscar]').value = '';
  filtrarEstados('');
  if (p) {
    const tipo = form.querySelector(`[name="tipo"][value="${p.tipo}"]`); if (tipo) tipo.checked = true;
    const ind = form.querySelector(`[name="industria"][value="${p.industria}"]`); if (ind) ind.checked = true;
    const est = [...form.querySelectorAll('[name="estado"]')].find((r) => r.value === p.estado); if (est) est.checked = true;
  }
  dialog.querySelector('[data-welcome-close]').hidden = !p;
  dialog.dataset.fase = 'inicio';
  dialog.dataset.modo = p ? 'breve' : 'completo';
  delete dialog.dataset.av;
  paso = 1;
  pasoMax = p ? 3 : 1;
  irPaso(1, { validar: false, enfocar: false });
  lastFocus = document.activeElement;
  dialog.classList.add('is-open');
  dialog.classList.remove('is-saliendo');
  dialog.style.removeProperty('--bv-cx');
  dialog.style.removeProperty('--bv-cy');
  requestAnimationFrame(() => document.documentElement.classList.remove('bv-pendiente'));
  document.body.classList.add('welcome-locked');
  dialog.querySelector('.bv-dialogo').focus({ preventScroll: true });

  // La presentación se consulta en paralelo: el control de voz aparece desde el primer momento
  const presentacion = cargarPresentacion();

  // Presencia (la escena 3D se descarga solo ahora)
  const alFase = (f) => {
    if (!dialog.classList.contains('is-open')) return;
    if (f === 'lista' && dialog.dataset.fase === 'lista') return;
    dialog.dataset.fase = f;
    if (f === 'lista') {
      if (!reproduciendo()) fijarEstado('atencion');
      // El resplandor del fondo acompaña a la presencia hasta su lugar
      const a = dialog.querySelector('.bv-ancla').getBoundingClientRect();
      dialog.style.setProperty('--bv-cx', `${((a.left + a.width / 2) / innerWidth) * 100}%`);
      dialog.style.setProperty('--bv-cy', `${((a.top + a.height / 2) / innerHeight) * 100}%`);
      document.documentElement.classList.remove('bv-pendiente');
      const foco = document.activeElement;
      if (!foco || foco === document.body || foco.classList.contains('bv-dialogo') || foco.matches('[data-bv-saltar]')) {
        (dialog.querySelector('[name="tipo"]:checked') || dialog.querySelector('[name="tipo"]')).focus({ preventScroll: true });
      }
    }
  };
  presentacion.then((cfg) => montarPresentacion(cfg));
  motor = await crearMotor({
    escenaEl: dialog.querySelector('.bv-escena'),
    ancla: dialog.querySelector('.bv-ancla'),
    marca: dialog.querySelector('.bv-marca'),
    modo: p ? 'breve' : 'completo',
    onFase: alFase,
  });
  if (!dialog.classList.contains('is-open')) { motor.destruir(); motor = null; return; }
  dialog.dataset.motor = motor.tipo;
  // Diagnóstico (pruebas): tipo de motor y nivel de voz que está mostrando la presencia
  window.__aniaBienvenida = { motor: motor.tipo, nivel: () => motor?.nivelVisible ?? 0, estado: () => motor?.estado };
  if (reproduciendo()) fijarEstado('hablando'); // el visitante pudo pulsar antes de que la escena terminara de cargar
}

let temporizadorReposo = 0;
// Presentación oficial: audio → control de voz junto a la presencia; video → reproductor en el panel
function montarPresentacion(cfg) {
  if (!cfg || !dialog.classList.contains('is-open') || reproductor) return;
  const alEstado = (e) => {
    dialog.dataset.av = e;
    if (dialog.dataset.fase === 'resultado') return;
    clearTimeout(temporizadorReposo);
    if (e === 'reproduciendo' || e === 'cargando') {
      if (motor) motor.transicion = 7;
      fijarEstado('hablando');
    } else if (e === 'fin') {
      // Al terminar, vuelve a reposo poco a poco
      if (motor) motor.transicion = 1.6;
      fijarEstado('reposo');
      temporizadorReposo = setTimeout(() => { if (motor) motor.transicion = 7; }, 3000);
    } else {
      // Pausa: transición suave a atención
      if (motor) motor.transicion = 2.4;
      fijarEstado('atencion');
      temporizadorReposo = setTimeout(() => { if (motor) motor.transicion = 7; }, 2600);
    }
  };
  const cb = {
    onNivel: (n) => { if (motor) motor.nivel = n; },
    onBandas: (b) => { if (motor) motor.bandas = b; },
    onEspectro: (e) => { if (motor) motor.espectro = e; },
    onProgreso: (v) => { if (motor) motor.progreso = v; },
    onEstado: alEstado,
    onAnalisis: (ok) => { dialog.dataset.analisis = ok ? 'si' : 'no'; },
  };
  if (cfg.tipo === 'audio') {
    reproductor = montarVozBienvenida(dialog.querySelector('.bv-voz-raiz'), cfg, cb);
    dialog.classList.add('tiene-voz');
  } else {
    reproductor = montarReproductor(dialog.querySelector('.bv-av-raiz'), cfg, cb);
    dialog.classList.add('tiene-av');
  }
}

function cerrar(despues) {
  if (!dialog) return;
  clearTimeout(temporizador);
  clearTimeout(temporizadorEstado);
  clearTimeout(temporizadorReposo);
  reproductor?.destruir();
  reproductor = null;
  dialog.classList.remove('tiene-av', 'tiene-voz');
  delete dialog.dataset.av;
  const fin = () => {
    dialog.classList.remove('is-open', 'is-saliendo');
    motor?.destruir();
    motor = null;
    window.__aniaBienvenida = { motor: null };
    document.body.classList.remove('welcome-locked');
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus();
    despues?.();
  };
  if (reducido()) { fin(); return; }
  dialog.classList.add('is-saliendo');
  setTimeout(fin, 480);
}

// Barra para clientes existentes en el inicio: accesos directos
function mostrarBarraCliente(p, recienRegistrado = false) {
  const portada = document.querySelector('.in-portada');
  const heroAnterior = !portada && document.querySelector('.hp-hero'); // compatibilidad con la portada anterior
  if ((!portada && !heroAnterior) || document.querySelector('.client-bar')) return;
  const bar = document.createElement('div');
  bar.className = 'client-bar' + (recienRegistrado ? ' is-nueva' : '');
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Accesos para clientes');
  bar.innerHTML = `
    <div class="client-bar__inner">
      <p class="client-bar__hi"><ania-presencia tamano="34" estado="${recienRegistrado ? 'exito' : 'reposo'}" aria-hidden="true"></ania-presencia><span><strong>${recienRegistrado ? 'Gracias por ser cliente Motum' : 'Hola de nuevo'}</strong><span class="client-bar__co"></span></span></p>
      <nav class="client-bar__links" aria-label="Accesos rápidos">
        <a href="https://telematics.tecnomotum.com/" target="_blank" rel="noopener noreferrer"><i data-lucide="log-in"></i>Plataforma Motum<span class="visually-hidden"> (se abre en otra pestaña)</span></a>
        <a href="https://academy.tecnomotum.com/" target="_blank" rel="noopener noreferrer"><i data-lucide="graduation-cap"></i>Motum Academy<span class="visually-hidden"> (se abre en otra pestaña)</span></a>
        <a href="soporte.html"><i data-lucide="headset"></i>Centro de soporte</a>
        <button type="button" data-welcome-open class="client-bar__edit"><i data-lucide="sliders-horizontal"></i>Cambiar mis datos</button>
      </nav>
    </div>`;
  bar.querySelector('.client-bar__co').textContent = ` · ${nombreIndustria(p.industria)}`;
  if (portada) {
    bar.classList.add('client-bar--portada', 's-wrap');
    const grid = portada.querySelector('.in-portada__grid');
    grid ? grid.insertAdjacentElement('beforebegin', bar) : portada.prepend(bar);
  } else {
    heroAnterior.insertAdjacentElement('beforebegin', bar);
  }
  if (window.refreshIcons) window.refreshIcons();
  if (recienRegistrado) setTimeout(() => bar.querySelector('ania-presencia')?.setAttribute('estado', 'reposo'), 2400);
}

// Franja de bienvenida en Nosotros para visitantes nuevos
function mostrarBienvenidaNosotros(p) {
  const main = document.querySelector('main');
  if (!main || document.querySelector('.welcome-strip')) return;
  const strip = document.createElement('section');
  strip.className = 'welcome-strip';
  strip.setAttribute('aria-label', 'Bienvenida');
  strip.innerHTML = `
    <ania-presencia tamano="46" estado="exito" aria-hidden="true"></ania-presencia>
    <div class="welcome-strip__text">
      <p class="welcome-strip__hi">Gracias por visitarnos<span class="welcome-strip__from"></span>.</p>
      <p class="welcome-strip__sub">Soy Ania. Antes de mostrarte nuestras soluciones, aquí te cuento quiénes somos y cómo trabajamos.</p>
    </div>
    <a class="welcome-strip__cta" href="index.html">Ir al inicio <i data-lucide="arrow-right"></i></a>`;
  // Si su industria tiene página de operación, el botón lleva a sus soluciones
  if (PAGINAS_OPERACION.includes(p.industria)) {
    const cta = strip.querySelector('.welcome-strip__cta');
    cta.href = `productos.html?operacion=${p.industria}`;
    cta.firstChild.textContent = `Ver soluciones para ${nombreIndustria(p.industria).toLowerCase()} `;
  }
  if (p.estado && p.estado !== 'Fuera de México') strip.querySelector('.welcome-strip__from').textContent = ` desde ${p.estado}`;
  strip.insertAdjacentHTML('beforeend', '<span class="welcome-strip__timer" aria-hidden="true"></span>');
  main.insertAdjacentElement('afterbegin', strip);
  if (window.refreshIcons) window.refreshIcons();
  setTimeout(() => strip.querySelector('ania-presencia')?.setAttribute('estado', 'reposo'), 2200);

  // Al recargar ya no se muestra: quitamos ?bienvenida=1 de la dirección
  try { history.replaceState(null, '', location.pathname + location.hash); } catch { /* */ }

  // Desaparece sola a los 10 s; se pausa mientras el cursor o el foco están sobre ella
  const DURACION = 10000;
  let restante = DURACION, inicio = Date.now(), t;
  const ocultar = () => {
    strip.classList.add('is-leaving');
    strip.addEventListener('transitionend', () => strip.remove(), { once: true });
    setTimeout(() => strip.remove(), 800);
  };
  const correr = () => { inicio = Date.now(); strip.classList.remove('is-paused'); t = setTimeout(ocultar, restante); };
  const pausar = () => { clearTimeout(t); restante -= Date.now() - inicio; strip.classList.add('is-paused'); };
  strip.style.setProperty('--strip-duracion', DURACION + 'ms');
  strip.addEventListener('mouseenter', pausar);
  strip.addEventListener('mouseleave', correr);
  strip.addEventListener('focusin', pausar);
  strip.addEventListener('focusout', (e) => { if (!strip.contains(e.relatedTarget)) correr(); });
  correr();
}

export function initBienvenida() {
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-welcome-open]')) { e.preventDefault(); abrirBienvenida(); }
  });
  const perfil = leerPerfil();
  // La portada nueva usa .pg-inicio; se conserva .home-pro por compatibilidad con la anterior
  const esInicio = document.body.classList.contains('pg-inicio') || document.body.classList.contains('home-pro');
  const esNosotros = /nosotros\.html$/.test(location.pathname);

  if (esInicio) {
    if (!perfil) abrirBienvenida();
    else if (perfil && perfil.tipo === 'cliente') mostrarBarraCliente(perfil);
  }
  if (esNosotros && perfil && perfil.tipo === 'nuevo' && new URLSearchParams(location.search).has('bienvenida')) {
    mostrarBienvenidaNosotros(perfil);
  }
}
