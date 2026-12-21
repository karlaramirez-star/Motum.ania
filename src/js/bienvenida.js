// Bienvenida de MOTUM, presentada por Ania (V5).
// - Formulario obligatorio (flujo original del PR #4: tres pasos, "Paso N de 3"), sin botón para cerrar,
//   sin cierre al pulsar fuera y sin Escape. Se entra a MOTUM solo con el botón final "Entrar a MOTUM".
// - Se muestra en cada recarga, en cada llegada desde fuera del sitio y en cada sesión nueva, en todas
//   las páginas institucionales salvo ania.html. No interrumpe la navegación interna de una misma visita.
// - Con perfil guardado, las respuestas se precargan y se vuelve a pedir la confirmación. El perfil
//   (localStorage, clave "motum-visitante") nunca se borra: se actualiza conservando su fecha original.
// - Voz: Formulario_ANIA acompaña la aparición del formulario (intento automático; si el navegador lo
//   bloquea, control visible). Bienvenido a MOTUM suena al pulsar "Entrar a MOTUM". Nunca se superponen.
// PENDIENTE: enviar el registro al CRM (en guardarPerfil) y enlazar el aviso de privacidad.
//
// Escena: ./ania/escena-bienvenida.js (partículas → ventana de vidrio) sin la esfera de la presencia.
// V7: mientras Ania habla se muestran las barras de voz oficiales del manual (./bienvenida/barras-voz.js),
// también sin WebGL o con movimiento reducido. La pestaña ANIA conserva su propio componente <ania-presencia>.
import '../styles/bienvenida.css';
import { montarVozBienvenida } from './ania/presentacion.js';
import { crearBarrasVoz } from './bienvenida/barras-voz.js';

// Grabaciones oficiales de la bienvenida V5 (archivos originales, sin procesar)
const BASE_URL = import.meta.env?.BASE_URL || './';
export const VOZ_FORMULARIO = { tipo: 'audio', src: `${BASE_URL}audio/formulario-ania.wav`, duracion: 5.7 };
export const VOZ_ENTRADA = { tipo: 'audio', src: `${BASE_URL}audio/bienvenido-a-motum.wav`, duracion: 11.9 };

const KEY = 'motum-visitante';
const VISTA = 'motum-bienvenida-vista'; // sessionStorage: ya se mostró en esta visita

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
export const nombreIndustria = (clave) => (INDUSTRIAS.find(i => i.clave === clave) || {}).nombre || '';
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
  hablando: 'Hablando · Ania te da la bienvenida',
  alerta: 'Alerta',
  exito: 'Listo · tu recorrido está preparado',
};

async function crearMotor({ escenaEl, ancla, ventana, modo, onFase }) {
  if (!reducido() && soportaWebGL()) {
    try {
      const { crearEscenaBienvenida } = await import('./ania/escena-bienvenida.js');
      const m = crearEscenaBienvenida({ contenedor: escenaEl, ancla, ventana, modo, onFase, nucleoVoz: true, conPresencia: false });
      const barras = crearBarrasVoz({ clase: 'bv-barras--escena' });
      ancla.appendChild(barras.elemento);
      return {
        tipo: '3d', saltar: m.saltar, destruir: () => { barras.destruir(); m.destruir(); },
        set estado(v) { m.estado = v; barras.estado = v; }, get estado() { return m.estado; },
        set nivel(v) { m.nivel = v; barras.nivel = v; }, set bandas(v) { m.bandas = v; barras.bandas = v; }, set transicion(v) { m.transicion = v; },
        set espectro(v) { m.espectro = v; }, set progreso(v) { m.progreso = v; }, pulso: (a) => m.pulso(a),
        get nivelVisible() { return barras.nivelVisible; }, get tiempo() { return m.tiempo; },
      };
    } catch (e) {
      console.warn('[Ania] Escena 3D no disponible, se usa la presencia 2D.', e);
    }
  }
  // Alternativa sin WebGL o con movimiento reducido: las mismas barras de voz oficiales, sin partículas
  const barras = crearBarrasVoz({ clase: 'bv-barras--escena' });
  ancla.appendChild(barras.elemento);
  requestAnimationFrame(() => { onFase('ventana'); onFase('presencia'); onFase('lista'); });
  return {
    tipo: '2d',
    set estado(v) { barras.estado = v; },
    get estado() { return barras.estado; },
    set nivel(v) { barras.nivel = v; },
    set bandas(v) { barras.bandas = v; },
    set espectro(_) {},
    set progreso(_) {},
    pulso() {},
    set transicion(_) {},
    get nivelVisible() { return barras.nivelVisible; },
    saltar() {},
    destruir() { barras.destruir(); },
  };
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
    <div class="bv-dialogo bv-ventana" role="dialog" aria-modal="true" aria-labelledby="welcome-title" aria-describedby="welcome-desc" tabindex="-1">
      <div class="bv-escenario">
        <div class="bv-ancla" aria-hidden="true"></div>
        <p class="bv-estado" aria-hidden="true"><span class="bv-estado__punto"></span><span data-bv-estado-texto>${TEXTO_ESTADO.reposo}</span></p>
        <div class="bv-voz-raiz"></div>
      </div>
      <section class="bv-panel" aria-labelledby="welcome-title">
        <div class="bv-panel__cuerpo">
        <header class="bv-cabecera">
          <p class="bv-firma" aria-label="MOTUM y Ania"><img class="bv-firma__motum" src="imagenes/Logo-motum.svg" alt="" width="84" height="38" /><span class="bv-firma__linea" aria-hidden="true"></span><img class="bv-firma__ania" src="marca/ania-logo-negativo.svg" alt="" width="62" height="24" /></p>
          <h2 id="welcome-title" class="bv-titulo">Hola, soy Ania.</h2>
          <p id="welcome-desc" class="bv-desc">Te doy la bienvenida a MOTUM. Cuéntame de tu operación y preparo tu recorrido por el sitio.</p>
        </header>
        <form class="bv-form" novalidate>
          <div class="bv-progreso" aria-hidden="true">
            <span class="bv-progreso__txt">Paso <b data-bv-num>1</b> de 3</span>
            <span class="bv-progreso__pistas"><i></i><i></i><i></i></span>
          </div>
          <p class="visually-hidden" aria-live="polite" data-bv-anuncio></p>
          <div class="bv-pasos">

          <fieldset class="bv-paso" data-paso="1">
            <legend class="bv-pregunta">${PREGUNTAS[0]}</legend>
            <div class="bv-decisiones">
              <label class="bv-decision">
                <input type="radio" name="tipo" value="nuevo" required />
                <span class="bv-decision__punto" aria-hidden="true"></span>
                <span class="bv-decision__texto"><strong>Quiero conocer MOTUM</strong><small>Descubrir nuestras soluciones y tecnología.</small></span>
                <svg class="bv-decision__flecha" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </label>
              <label class="bv-decision">
                <input type="radio" name="tipo" value="cliente" />
                <span class="bv-decision__punto" aria-hidden="true"></span>
                <span class="bv-decision__texto"><strong>Ya soy cliente MOTUM</strong><small>Acceder a mi plataforma, herramientas y servicios.</small></span>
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
    </div>
    <div class="bv-escena" aria-hidden="true"></div>
    <button type="button" class="bv-boton-texto bv-saltar" data-bv-saltar>Ir al formulario</button>`;
  document.body.appendChild(dialog);
  vigilarDesborde(dialog.querySelector('.bv-pasos'));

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
    const datos = {
      tipo: data.get('tipo'),
      industria: String(data.get('industria') || ''),
      estado: String(data.get('estado') || ''),
    };
    const falta = !datos.tipo ? 'Elige si ya eres cliente o quieres conocer MOTUM.'
      : !nombreIndustria(datos.industria) ? 'Selecciona tu industria.'
      : !ESTADOS.includes(datos.estado) ? 'Selecciona tu estado.' : '';
    if (falta) {
      const destino = !datos.tipo ? 1 : !nombreIndustria(datos.industria) ? 2 : 3;
      if (destino !== paso) irPaso(destino, { validar: false });
      mostrarError(falta);
      return;
    }
    // El clic en "Entrar a MOTUM" es la interacción explícita que inicia la segunda voz.
    // Se detiene primero la voz del formulario para que nunca suenen las dos.
    reproductor?.detener();
    if (dialog.dataset.origen === 'auto') iniciarVozEntrada();
    // El perfil se actualiza sin perder lo guardado: conserva su fecha original y registra la confirmación
    const anterior = leerPerfil() || {};
    const ahora = new Date().toISOString();
    finalizar({ ...anterior, ...datos, fecha: anterior.fecha || ahora, confirmado: ahora });
  });

  dialog.querySelector('[data-bv-atras]').addEventListener('click', () => irPaso(paso - 1, { validar: false }));
  dialog.querySelector('[data-bv-saltar]').addEventListener('click', () => motor?.saltar());
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      // La bienvenida es obligatoria: Escape no la cierra. Solo limpia la búsqueda o acelera la entrada.
      e.preventDefault();
      if (e.target === buscar && buscar.value) { buscar.value = ''; filtrarEstados(''); return; }
      if (dialog.dataset.fase !== 'lista') motor?.saltar();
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
  const accion = dialog.querySelector('[data-bv-accion]');
  accion.textContent = paso < 3 ? 'Continuar' : 'Entrar a MOTUM';
  const nombre = ['tipo', 'industria', 'estado'][paso - 1];
  dialog.querySelector('.bv-form .bv-siguiente').classList.toggle('is-inactivo', !dialog.querySelector(`[name="${nombre}"]:checked`));
}

function irPaso(n, { validar = true, enfocar = true } = {}) {
  clearTimeout(temporizador);
  n = Math.max(1, Math.min(3, n));
  if (validar && n > paso) {
    const nombre = paso === 1 ? 'tipo' : 'industria';
    if (!dialog.querySelector(`[name="${nombre}"]:checked`)) {
      mostrarError(paso === 1 ? 'Elige si ya eres cliente o quieres conocer MOTUM.' : 'Selecciona tu industria.');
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
  const zona = dialog.querySelector('.bv-pasos');
  if (zona) zona.scrollTop = 0; // cada paso empieza arriba: pregunta y buscador a la vista
  pasoMax = Math.max(pasoMax, n);
  dialog.querySelector('[data-bv-num]').textContent = String(n);
  dialog.querySelector('[data-bv-atras]').hidden = n === 1;
  dialog.querySelector('[data-bv-anuncio]').textContent = `Paso ${n} de 3. ${PREGUNTAS[n - 1]}`;
  actualizarAccion();
  if (n === 3 || n === 2) {
    const sel = dialog.querySelector(`[name="${n === 3 ? 'estado' : 'industria'}"]:checked`);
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
// V8: en la bienvenida, la presencia de Ania solo muestra dos estados: «hablando» mientras una grabación
// suena de verdad y «reposo» en cualquier otro momento (formulario sin audio, carga, pausa, bloqueo, fin o error).
// Atención, escucha, pensando o éxito no se muestran aquí para no sugerir que Ania habla cuando está en silencio.
const estadoVisible = (estado) => (estado === 'hablando' ? 'hablando' : 'reposo');
function fijarEstado(estado) {
  if (!motor) return;
  const visible = estadoVisible(estado);
  motor.estado = visible;
  const t = dialog.querySelector('[data-bv-estado-texto]');
  if (t) t.textContent = TEXTO_ESTADO[visible] || '';
  dialog.dataset.estado = visible;
}
const reproduciendo = () => dialog?.dataset.av === 'reproduciendo' || dialog?.dataset.av === 'cargando';

function finalizar(perfil) {
  clearTimeout(temporizadorEstado);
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
  const industria = nombreIndustria(perfil.industria);
  setTimeout(() => {
    fijarEstado('exito');
    titulo.textContent = perfil.tipo === 'cliente' ? 'Listo. Tus accesos están a un clic.' : 'Listo. Tu recorrido está preparado.';
    texto.textContent = perfil.tipo === 'cliente'
      ? 'Plataforma, Academy y soporte en el inicio; el contenido se ordena para tu operación.'
      : `Verás primero lo que más pesa en ${industria.toLowerCase()}. Puedes cambiarlo cuando quieras.`;
    setTimeout(() => cerrar(() => {
      if (perfil.tipo === 'cliente') mostrarBarraCliente(perfil, true);
      else document.querySelector('.client-bar')?.remove();
    }), rapido ? 500 : 900);
  }, rapido ? 250 : 600);
}

/* ------------------------------------------------------------------ */
/* Voz de entrada: "Bienvenido a MOTUM"                                  */
/* Las barras de voz de Ania acompañan el audio mientras se revela el sitio. */
/* ------------------------------------------------------------------ */
let vozEntrada = null;
function iniciarVozEntrada() {
  document.querySelector('.bv-dock')?.remove();
  vozEntrada?.destruir();
  const dock = document.createElement('div');
  dock.className = 'bv-dock';
  dock.setAttribute('role', 'region');
  dock.setAttribute('aria-label', 'Ania te da la bienvenida a MOTUM');
  dock.innerHTML = `
    <div class="bv-dock__barras"></div>
    <div class="bv-dock__voz"></div>
    <button type="button" class="bv-dock__cerrar" aria-label="Ocultar el reproductor de la bienvenida">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
    </button>`;
  document.body.appendChild(dock);
  // V7: barras de voz oficiales en lugar de la esfera; solo «hablan» mientras el audio suena de verdad
  const barras = crearBarrasVoz({ clase: 'bv-barras--dock' });
  barras.estado = 'reposo';
  dock.querySelector('.bv-dock__barras').appendChild(barras.elemento);
  let ocultar = 0;
  const quitar = () => {
    clearTimeout(ocultar);
    dock.classList.add('is-saliendo');
    setTimeout(() => { vozEntrada?.destruir(); vozEntrada = null; barras.destruir(); dock.remove(); }, reducido() ? 0 : 420);
  };
  vozEntrada = montarVozBienvenida(dock.querySelector('.bv-dock__voz'), VOZ_ENTRADA, {
    textos: { nombre: 'la bienvenida de Ania', listo: 'Bienvenido a MOTUM', sub: 'Mensaje de Ania', hablando: 'Bienvenido a MOTUM', fin: 'Bienvenido a MOTUM' },
    onNivel: (n) => { barras.nivel = n; },
    onBandas: (b) => { barras.bandas = b; },
    onEstado: (e) => {
      clearTimeout(ocultar);
      dock.dataset.estado = e;
      // V8: hablando solo mientras la grabación suena; cargando, pausa, bloqueo, fin o error → reposo
      barras.estado = e === 'reproduciendo' ? 'hablando' : 'reposo';
      if (e === 'fin') ocultar = setTimeout(quitar, 5000);
      window.dispatchEvent(new CustomEvent('motum:voz-entrada', { detail: { estado: e } }));
    },
  });
  dock.querySelector('.bv-dock__cerrar').addEventListener('click', quitar);
  vozEntrada.reproducir(); // dentro del clic en "Entrar a MOTUM"
  window.__motumVozEntrada = vozEntrada;
  window.__motumBarrasEntrada = barras;
}

export async function abrirBienvenida({ origen = 'manual' } = {}) {
  if (!dialog) construir();
  if (dialog.classList.contains('is-open')) return;
  const p = leerPerfil();
  const form = dialog.querySelector('form');
  form.reset();
  form.hidden = false;
  dialog.querySelector('.bv-resultado').hidden = true;
  dialog.querySelector('[data-bv-buscar]').value = '';
  filtrarEstados('');
  // Precarga de respuestas guardadas: se confirman de nuevo antes de entrar
  if (p) {
    const tipo = form.querySelector(`[name="tipo"][value="${p.tipo}"]`); if (tipo) tipo.checked = true;
    const ind = form.querySelector(`[name="industria"][value="${p.industria}"]`); if (ind) ind.checked = true;
    const est = [...form.querySelectorAll('[name="estado"]')].find((r) => r.value === p.estado); if (est) est.checked = true;
  }
  dialog.dataset.fase = 'inicio';
  const modo = origen === 'auto' ? 'completo' : 'breve';
  dialog.dataset.modo = modo;
  dialog.dataset.origen = origen;
  delete dialog.dataset.av;
  paso = 1;
  pasoMax = p ? 3 : 1;
  irPaso(p && origen !== 'auto' ? 2 : 1, { validar: false, enfocar: false });
  if (origen === 'auto') { try { sessionStorage.setItem(VISTA, '1'); } catch { /* */ } }
  lastFocus = document.activeElement;
  dialog.classList.add('is-open');
  dialog.classList.remove('is-saliendo');
  document.body.classList.add('welcome-locked');
  // El contenido de la página queda inerte hasta entrar: no se puede usar ni enfocar
  [...document.body.children].forEach((el) => { if (el !== dialog && !el.inert) { el.inert = true; el.dataset.bvInerte = '1'; } });
  dialog.querySelector('.bv-dialogo').focus({ preventScroll: true });

  // Presencia (la escena 3D se descarga solo ahora)
  const alFase = (f) => {
    if (!dialog.classList.contains('is-open')) return;
    if (f === 'lista' && dialog.dataset.fase === 'lista') return;
    dialog.dataset.fase = f;
    if (f === 'lista') {
      if (!reproduciendo()) fijarEstado('atencion');
      const foco = document.activeElement;
      if (!foco || foco === document.body || foco.classList.contains('bv-dialogo') || foco.matches('[data-bv-saltar]')) {
        const destino = dialog.querySelector(`.bv-paso[data-paso="${paso}"] input:checked`) || dialog.querySelector(`.bv-paso[data-paso="${paso}"] input`);
        destino?.focus({ preventScroll: true });
      }
    }
  };
  montarPresentacion(VOZ_FORMULARIO, { auto: origen === 'auto' });
  motor = await crearMotor({
    escenaEl: dialog.querySelector('.bv-escena'),
    ancla: dialog.querySelector('.bv-ancla'),
    ventana: dialog.querySelector('.bv-ventana'),
    modo,
    onFase: alFase,
  });
  if (!dialog.classList.contains('is-open')) { motor.destruir(); motor = null; return; }
  dialog.dataset.motor = motor.tipo;
  // Diagnóstico (pruebas): tipo de motor y nivel de voz que está mostrando la presencia
  window.__aniaBienvenida = { motor: motor.tipo, nivel: () => motor?.nivelVisible ?? 0, estado: () => motor?.estado, tiempo: () => motor?.tiempo ?? 99 };
  if (dialog.dataset.av === 'reproduciendo') fijarEstado('hablando'); // el audio pudo empezar antes de que la escena terminara de cargar
}

let temporizadorReposo = 0;
// Presentación oficial: audio → control de voz junto a la presencia; video → reproductor en el panel
function montarPresentacion(cfg, { auto = false } = {}) {
  if (!cfg || !dialog.classList.contains('is-open') || reproductor) return;
  const alEstado = (e) => {
    dialog.dataset.av = e;
    if (dialog.dataset.fase === 'resultado') return;
    clearTimeout(temporizadorReposo);
    if (e === 'reproduciendo') {
      // V8: «hablando» solo durante la reproducción efectiva; la carga del audio se muestra en reposo
      if (motor) motor.transicion = 7;
      fijarEstado('hablando');
    } else if (e === 'cargando' || e === 'bloqueado' || e === 'listo') {
      fijarEstado('reposo');
    } else if (e === 'fin') {
      // Al terminar, vuelve a reposo poco a poco
      if (motor) motor.transicion = 1.6;
      fijarEstado('reposo');
      temporizadorReposo = setTimeout(() => { if (motor) motor.transicion = 7; }, 3000);
    } else {
      // Pausa o error: vuelve a reposo de inmediato
      if (motor) motor.transicion = 2.4;
      fijarEstado('reposo');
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
  reproductor = montarVozBienvenida(dialog.querySelector('.bv-voz-raiz'), cfg, {
    ...cb,
    textos: { nombre: 'la voz de Ania', listo: 'Escucha a Ania', sub: 'Su saludo', hablando: 'Ania te está hablando' },
  });
  dialog.classList.add('tiene-voz');
  window.__motumVozFormulario = reproductor;
  // La voz acompaña la aparición del formulario: se intenta al abrir y no se reinicia mientras siga abierto
  if (auto) reproductor.intentarAuto();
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
    document.querySelectorAll('[data-bv-inerte]').forEach((el) => { el.inert = false; delete el.dataset.bvInerte; });
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus();
    despues?.();
  };
  if (reducido()) { fin(); return; }
  dialog.classList.add('is-saliendo');
  setTimeout(fin, 480);
}

// Móvil: el paso actual es la única zona con desplazamiento; un desvanecido inferior indica que hay más
function vigilarDesborde(zona) {
  if (!zona) return;
  const revisar = () => {
    const mas = zona.scrollHeight - zona.clientHeight - zona.scrollTop > 6;
    zona.classList.toggle('tiene-mas', mas);
  };
  zona.addEventListener('scroll', revisar, { passive: true });
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(revisar);
    ro.observe(zona);
    zona.querySelectorAll('.bv-paso').forEach((p) => ro.observe(p));
  }
  new MutationObserver(revisar).observe(zona, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
  requestAnimationFrame(revisar);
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
      <p class="client-bar__hi"><ania-presencia tamano="34" estado="${recienRegistrado ? 'exito' : 'reposo'}" aria-hidden="true"></ania-presencia><span><strong>${recienRegistrado ? 'Gracias por ser cliente MOTUM' : 'Hola de nuevo'}</strong><span class="client-bar__co"></span></span></p>
      <nav class="client-bar__links" aria-label="Accesos rápidos">
        <a href="https://telematics.tecnomotum.com/" target="_blank" rel="noopener noreferrer"><i data-lucide="log-in"></i>Plataforma MOTUM<span class="visually-hidden"> (se abre en otra pestaña)</span></a>
        <a href="https://academy.tecnomotum.com/" target="_blank" rel="noopener noreferrer"><i data-lucide="graduation-cap"></i>Motum Academy<span class="visually-hidden"> (se abre en otra pestaña)</span></a>
        <a href="soporte.html"><i data-lucide="headset"></i>Centro de soporte</a>
        <button type="button" data-welcome-open class="client-bar__edit"><i data-lucide="sliders-horizontal"></i>Cambiar mi operación</button>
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

// ¿Toca mostrar la bienvenida? Nueva visita (sesión) o recarga del inicio. No al navegar dentro del sitio.
// Cuándo se abre sola en el inicio:
//  - entrada nueva (sesión nueva de la pestaña),
//  - recarga del inicio,
//  - llegada desde fuera del sitio (otro dominio, otro proyecto del mismo dominio o dirección escrita).
// No se abre al navegar entre páginas de Motum dentro de la misma visita.
function vieneDeFuera() {
  const ref = document.referrer;
  if (!ref) return true;
  try {
    const r = new URL(ref);
    const base = location.pathname.replace(/[^/]*$/, ''); // carpeta del sitio (p. ej. /Motum.ania/)
    return r.origin !== location.origin || !r.pathname.startsWith(base);
  } catch { return true; }
}
function debeMostrar() {
  let vista = false;
  try { vista = sessionStorage.getItem(VISTA) === '1'; } catch { /* sin almacenamiento: se muestra */ }
  const tipo = performance.getEntriesByType?.('navigation')?.[0]?.type;
  if (!vista || tipo === 'reload') return true;
  // Atrás/adelante entre páginas del sitio no cuenta como llegada nueva
  return tipo === 'navigate' && vieneDeFuera();
}

export function initBienvenida() {
  document.addEventListener('click', (e) => {
    const abrir = e.target.closest('[data-welcome-open]');
    // V8: «Cambiar mi industria» (menú Industrias) abre la misma bienvenida en el paso de industria
    if (abrir) { e.preventDefault(); abrirBienvenida({ origen: abrir.dataset.welcomeOpen === 'industria' ? 'industria' : 'manual' }); }
  });
  const perfil = leerPerfil();
  // La portada nueva usa .pg-inicio; se conserva .home-pro por compatibilidad con la anterior
  const esInicio = document.body.classList.contains('pg-inicio') || document.body.classList.contains('home-pro');
  const esNosotros = /nosotros\.html$/.test(location.pathname);

  const esAnia = document.body.classList.contains('pg-ania') || /(^|\/)ania\.html$/.test(location.pathname);
  if (esInicio && perfil && perfil.tipo === 'cliente') mostrarBarraCliente(perfil);
  // Política de entrada recurrente en todas las páginas institucionales; ania.html queda excluida
  if (!esAnia && debeMostrar()) abrirBienvenida({ origen: 'auto' });
  if (esNosotros && perfil && perfil.tipo === 'nuevo' && new URLSearchParams(location.search).has('bienvenida')) {
    mostrarBienvenidaNosotros(perfil);
  }
}
