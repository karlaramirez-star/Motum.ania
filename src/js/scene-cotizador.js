/**
 * Configurador Interactivo 3D MOTUM — controlador de la interfaz.
 *
 * La escena 3D (Three.js) se carga de forma diferida cuando el escenario se acerca a la
 * pantalla, para no bloquear el resto de la página. La selección de soluciones se conserva
 * en la URL (?productos=) y en sessionStorage, y viaja a la solicitud de cotización.
 */
import { PRODUCTOS, DISPOSITIVOS, MODOS, productoPorId } from './configurador/catalogo.js';

const CLAVE_SESION = 'motum-configuracion-3d';
const $ = (sel) => document.querySelector(sel);

let visor = null;
let cargando = false;
let modo = 'exterior';
let fichaActual = null; // { producto, dispositivo }

/* ------------------------------------------------------------------ */
/* Selección                                                          */
/* ------------------------------------------------------------------ */

const tarjetas = () => [...document.querySelectorAll('.product-toggle-card')];
const seleccion = () => tarjetas().filter((c) => c.classList.contains('selected')).map((c) => c.dataset.prod);

function marcarTarjeta(card, activo) {
  card.classList.toggle('selected', activo);
  card.setAttribute('aria-checked', String(activo));
  const input = card.querySelector('input[type="checkbox"]');
  if (input) input.checked = activo;
}

function aplicarSeleccion(ids) {
  const set = new Set(ids);
  tarjetas().forEach((c) => marcarTarjeta(c, set.has(c.dataset.prod)));
}

function seleccionInicial() {
  const params = new URLSearchParams(window.location.search);
  const desdeUrl = params.get('productos');
  if (desdeUrl !== null) return desdeUrl.split(',').filter((id) => productoPorId(id));
  try {
    const guardado = JSON.parse(sessionStorage.getItem(CLAVE_SESION) || 'null');
    if (Array.isArray(guardado)) return guardado.filter((id) => productoPorId(id));
  } catch { /* almacenamiento no disponible */ }
  return null; // conservar la selección por defecto del HTML
}

function guardarSeleccion(ids) {
  try { sessionStorage.setItem(CLAVE_SESION, JSON.stringify(ids)); } catch { /* sin almacenamiento */ }
  const url = new URL(window.location.href);
  url.searchParams.set('productos', ids.join(','));
  url.searchParams.delete('producto');
  history.replaceState(null, '', url);
}

window.toggleProduct = function (card) {
  const activo = !card.classList.contains('selected');
  marcarTarjeta(card, activo);
  actualizar(card.dataset.prod);
  if (activo && escenarioVisible()) abrirFicha(card.dataset.prod);
  else if (fichaActual?.producto === card.dataset.prod) actualizarBotonFicha();
};

// Configuración incluida en la última solicitud enviada (null mientras no haya una solicitud vigente)
let configEnviada = null;

function actualizar(cambiado) {
  const ids = seleccion();
  let sec = 0, road = 0, save = 0;
  tarjetas().forEach((card) => {
    if (!card.classList.contains('selected')) return;
    sec += parseInt(card.dataset.sec || 0, 10);
    road += parseInt(card.dataset.road || 0, 10);
    save += parseInt(card.dataset.save || 0, 10);
  });
  sec = Math.min(100, sec); road = Math.min(100, road); save = Math.min(100, save);
  [['sec', sec], ['road', road], ['save', save]].forEach(([k, v]) => {
    $(`#val-${k}`).textContent = `${v}%`;
    $(`#bar-${k}`).style.width = `${v}%`;
  });

  const productos = ids.map(productoPorId);
  const chips = $('#truck-3d-layers');
  chips.innerHTML = productos.length
    ? productos.map((p) => `<span class="cfg-chip" style="--c:${p.color}">${p.corto}</span>`).join('')
    : '<span class="cfg-chip cfg-chip--vacio">Sin soluciones seleccionadas</span>';
  $('#cfg-count').textContent = `${ids.length} ${ids.length === 1 ? 'seleccionada' : 'seleccionadas'}`;

  const nombres = productos.map((p) => p.nombre);
  $('#sales-summary-box').innerHTML = productos.length
    ? `<strong>Configuración preseleccionada (${sec}% blindaje, indicador ilustrativo):</strong><ul>${nombres.map((n) => `<li>${n}</li>`).join('')}</ul>`
    : '<strong>Configuración preseleccionada:</strong> Ninguna solución seleccionada. Puedes regresar al configurador o describir tu necesidad al equipo Comercial.';
  $('#cfg-form-config').value = ids.join(',');
  // Si la configuración cambia después de enviar una solicitud, el formulario vuelve a estar disponible con los
  // mismos datos capturados y se retira la confirmación anterior (ya no corresponde a la configuración actual).
  if (configEnviada !== null && ids.join(',') !== configEnviada) reabrirSolicitud();

  guardarSeleccion(ids);
  actualizarLeyenda();
  visor?.setActivos(ids, { cambiado });
}

/* ------------------------------------------------------------------ */
/* Pestañas y envío a Comercial                                       */
/* ------------------------------------------------------------------ */

// Entrega 2: el recorrido comercial empieza con la solicitud de propuesta (etapa 1) y sigue con la configuración 3D
// (etapa 2). Las pestañas se identifican por data-tab, no por su posición. Los datos del formulario viven en la misma
// página, así que ir y volver entre etapas no los borra; la configuración elegida se suma al resumen de la solicitud.
const pestana = (nombre) => document.querySelector(`.sub-tab[data-tab="${nombre}"]`);
const subirAlInicio = () => window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

window.switchSolutionTab = function (tabName, btn) {
  // Para pasar a la configuración se piden antes los datos de la empresa (mismas validaciones del formulario)
  const form = $('#cfg-form');
  if (tabName === 'cotizador' && form && !form.hidden && !form.checkValidity()) {
    form.reportValidity();
    return false;
  }
  btn = btn || pestana(tabName);
  document.querySelectorAll('.sub-tab').forEach((t) => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
  if (btn) { btn.classList.add('active'); btn.setAttribute('aria-selected', 'true'); }
  const cotEl = $('#sol-tab-cotizador');
  const comEl = $('#sol-tab-comercial');
  if (cotEl) cotEl.style.display = tabName === 'cotizador' ? '' : 'none';
  if (comEl) comEl.style.display = tabName === 'comercial' ? 'block' : 'none';
  return true;
};

function reabrirSolicitud() {
  configEnviada = null;
  const form = $('#cfg-form');
  const conf = $('#cfg-form-confirmacion');
  if (conf) {
    conf.hidden = true;
    conf.querySelector('ania-presencia')?.setAttribute('estado', 'reposo');
  }
  if (form) form.hidden = false; // sin form.reset(): nombre, correo y unidades se conservan
}

window.continuarAConfigurar = function () {
  if (window.switchSolutionTab('cotizador')) subirAlInicio();
};

window.sendConfigToSales = function () {
  window.switchSolutionTab('comercial');
  subirAlInicio();
};

/* ------------------------------------------------------------------ */
/* Ficha de dispositivo                                               */
/* ------------------------------------------------------------------ */

function escenarioVisible() {
  const r = $('#configurador-3d-viewport').getBoundingClientRect();
  const visible = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
  return visible > r.height * 0.5;
}

const esMovil = () => window.matchMedia('(max-width: 600px)').matches;

function abrirFicha(productoId, dispositivoId) {
  const p = productoPorId(productoId);
  if (!p) return;
  const idDisp = dispositivoId || p.dispositivos.find((d) => DISPOSITIVOS[d]?.principal) || p.dispositivos[0];
  const d = DISPOSITIVOS[idDisp];
  fichaActual = { producto: p.id, dispositivo: idDisp };
  const ficha = $('#cfg-ficha');
  ficha.style.setProperty('--c', p.color);
  $('#cfg-ficha-tag').textContent = p.corto;
  $('#cfg-ficha-titulo').textContent = d.nombre;
  const otros = p.dispositivos.filter((x) => x !== idDisp).map((x) => DISPOSITIVOS[x].nombre);
  $('#cfg-ficha-sub').textContent = otros.length ? `Incluye también: ${otros.join(', ')}.` : p.nombre;
  $('#cfg-ficha-funcion').textContent = p.funcion;
  $('#cfg-ficha-riesgos').innerHTML = p.riesgos.map((r) => `<li>${r}</li>`).join('');
  $('#cfg-ficha-ubicacion').textContent = d.ubicacion;
  actualizarBotonFicha();
  if ($('#cfg-compare-btn').getAttribute('aria-pressed') === 'true') setComparar(false);
  ficha.hidden = false;
  if (!esMovil()) visor?.setDesplazamiento(Math.round(ficha.offsetWidth / 2));
  document.querySelectorAll('.cfg-hotspot').forEach((h) => h.classList.toggle('is-seleccionado', h.dataset.dispositivo === idDisp));
}

function actualizarBotonFicha() {
  if (!fichaActual) return;
  const activo = seleccion().includes(fichaActual.producto);
  const btn = $('#cfg-ficha-toggle');
  btn.textContent = activo ? 'Quitar de mi configuración' : 'Agregar a mi configuración';
  $('#cfg-ficha-ver').disabled = !activo || !visor?.listo;
}

function cerrarFicha() {
  $('#cfg-ficha').hidden = true;
  visor?.setDesplazamiento(0);
  fichaActual = null;
  document.querySelectorAll('.cfg-hotspot').forEach((h) => h.classList.remove('is-seleccionado'));
}

/* ------------------------------------------------------------------ */
/* Modos, vistas, leyenda y comparación                               */
/* ------------------------------------------------------------------ */

function setModo(nuevo, { desdeVisor = false } = {}) {
  modo = nuevo;
  document.querySelectorAll('#cfg-modos button').forEach((b) => {
    const on = b.dataset.modo === nuevo;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-checked', String(on));
  });
  const stage = $('#configurador-3d-viewport');
  stage.dataset.modo = nuevo;
  stage.classList.remove('is-transicion');
  void stage.offsetWidth; // reinicia la animación de transición
  stage.classList.add('is-transicion');
  $('#cfg-modo-ayuda').textContent = MODOS[nuevo].ayuda;
  $('#cfg-legend').hidden = nuevo !== 'proteccion';
  if (nuevo !== 'exterior') setComparar(false);
  actualizarLeyenda();
  if (!desdeVisor) visor?.setModo(nuevo);
}

function actualizarLeyenda() {
  const lista = $('#cfg-legend-list');
  const productos = seleccion().map(productoPorId);
  lista.innerHTML = productos.length
    ? productos.map((p) => `<li style="--c:${p.color}"><span></span>${p.etiquetaProteccion}</li>`).join('')
    : '<li class="is-vacio">Selecciona soluciones para ver sus capas.</li>';
}

function setComparar(activo) {
  const btn = $('#cfg-compare-btn');
  btn.setAttribute('aria-pressed', String(activo));
  btn.classList.toggle('is-active', activo);
  $('#cfg-compare').hidden = !activo;
  if (activo && modo !== 'exterior') setModo('exterior');
  if (activo && !$('#cfg-ficha').hidden) cerrarFicha();
  visor?.setComparar(activo);
  if (activo) moverDivision(0.5);
}

function moverDivision(f) {
  const v = Math.min(0.95, Math.max(0.05, f));
  const div = $('#cfg-compare-divider');
  div.style.left = `${v * 100}%`;
  div.setAttribute('aria-valuenow', String(Math.round(v * 100)));
  visor?.setDivision(v);
}

function prepararComparacion() {
  const div = $('#cfg-compare-divider');
  const stage = $('#configurador-3d-viewport');
  let arrastrando = false;
  const mover = (e) => {
    if (!arrastrando) return;
    const r = stage.getBoundingClientRect();
    moverDivision((e.clientX - r.left) / r.width);
    e.preventDefault();
  };
  div.addEventListener('pointerdown', (e) => { arrastrando = true; div.setPointerCapture(e.pointerId); e.stopPropagation(); });
  div.addEventListener('pointermove', mover);
  div.addEventListener('pointerup', () => { arrastrando = false; });
  div.addEventListener('keydown', (e) => {
    const actual = parseInt(div.getAttribute('aria-valuenow'), 10) / 100;
    if (e.key === 'ArrowLeft') { moverDivision(actual - 0.05); e.preventDefault(); }
    if (e.key === 'ArrowRight') { moverDivision(actual + 0.05); e.preventDefault(); }
  });
  $('#cfg-compare-btn').addEventListener('click', () => setComparar($('#cfg-compare-btn').getAttribute('aria-pressed') !== 'true'));
}

/* ------------------------------------------------------------------ */
/* Puntos interactivos                                                */
/* ------------------------------------------------------------------ */

function crearHotspots() {
  const capa = $('#cfg-hotspots');
  const mapa = new Map();
  Object.entries(DISPOSITIVOS).forEach(([id, d]) => {
    const p = productoPorId(d.producto);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cfg-hotspot';
    b.dataset.dispositivo = id;
    b.style.setProperty('--c', p.color);
    b.setAttribute('aria-label', `${d.nombre} (${p.corto})${d.interior ? ', interior' : ''}`);
    b.innerHTML = `<span class="cfg-hotspot-dot"></span><span class="cfg-hotspot-label">${d.nombre}${d.interior ? ' <em>interior</em>' : ''}</span>`;
    b.hidden = true;
    b.addEventListener('click', (e) => { e.stopPropagation(); abrirFicha(d.producto, id); });
    capa.appendChild(b);
    mapa.set(id, b);
  });
  return mapa;
}

/* ------------------------------------------------------------------ */
/* Carga diferida del visor                                           */
/* ------------------------------------------------------------------ */

async function iniciarVisor(hotspots) {
  if (visor || cargando) return;
  cargando = true;
  const stage = $('#configurador-3d-viewport');
  const loader = $('#cfg-loader');
  const error = $('#cfg-error');
  loader.hidden = false;
  error.hidden = true;
  stage.classList.add('is-cargando');
  const progreso = (f) => {
    const pct = Math.round(Math.max(0, Math.min(1, f)) * 100);
    $('#cfg-loader-pct').textContent = `${pct}%`;
    $('#cfg-loader-bar').style.width = `${pct}%`;
  };
  try {
    const { Visor3D } = await import('./configurador/visor-3d.js');
    progreso(0.05);
    const instancia = new Visor3D(stage, {
      urlManifiesto: new URL('modelos/modelo.json', document.baseURI).href,
      onProgreso: (f) => progreso(0.05 + f * 0.9),
      onListo: ({ provisional }) => {
        $('#cfg-badge-provisional').hidden = !provisional;
      },
      onVista: (nombre) => {
        document.querySelectorAll('.cfg-views button[data-vista]').forEach((b) => b.classList.toggle('is-active', b.dataset.vista === nombre || (nombre === 'inicio' && b.dataset.vista === 'tres-cuartos')));
      },
      onSugerirModo: (m) => setModo(m),
      onModoForzado: (m) => setModo(m, { desdeVisor: true }),
    });
    visor = instancia;
    if (new URLSearchParams(window.location.search).has('debug3d')) window.__visorMotum = instancia;
    await instancia.iniciar();
    instancia.setElementosHotspot(hotspots);
    instancia.setActivos(seleccion());
    if (modo !== 'exterior') instancia.setModo(modo);
    progreso(1);
    if (!$('#cfg-ficha').hidden && !esMovil()) instancia.setDesplazamiento(Math.round($('#cfg-ficha').offsetWidth / 2));
    loader.hidden = true;
    stage.classList.remove('is-cargando');
    stage.classList.add('is-listo');
    actualizarBotonFicha();
  } catch (err) {
    console.error('[Configurador 3D]', err);
    visor?.destruir();
    visor = null;
    loader.hidden = true;
    stage.classList.remove('is-cargando');
    const msg = err?.tipo === 'webgl'
      ? 'Tu navegador o dispositivo no tiene WebGL disponible. Puedes continuar con la selección de soluciones y la solicitud de cotización.'
      : 'Revisa tu conexión e inténtalo de nuevo. Puedes continuar con la selección de soluciones y la solicitud de cotización.';
    $('#cfg-error-msg').textContent = msg;
    $('#cfg-error-retry').hidden = err?.tipo === 'webgl';
    error.hidden = false;
  } finally {
    cargando = false;
  }
}

/* ------------------------------------------------------------------ */
/* Arranque                                                           */
/* ------------------------------------------------------------------ */

function iniciar() {
  const inicial = seleccionInicial();
  if (inicial) aplicarSeleccion(inicial);

  // Compatibilidad con enlaces existentes: cotizador.html?producto=telematics
  const params = new URLSearchParams(window.location.search);
  const destacado = params.get('producto');
  const tarjetaDestacada = destacado && document.querySelector(`.product-toggle-card[data-prod="${destacado}"]`);
  if (tarjetaDestacada) {
    marcarTarjeta(tarjetaDestacada, true);
    tarjetaDestacada.classList.add('is-destacada');
  }
  actualizar();
  if (tarjetaDestacada) abrirFicha(destacado);

  tarjetas().forEach((card) => {
    card.addEventListener('keydown', (e) => {
      if (e.target !== card) return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); window.toggleProduct(card); }
    });
  });
  document.querySelectorAll('.cfg-more').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!escenarioVisible()) {
      const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
      $('#configurador-3d-viewport').scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'center' });
    }
    abrirFicha(b.dataset.ficha);
  }));

  document.querySelectorAll('#cfg-modos button').forEach((b) => b.addEventListener('click', () => setModo(b.dataset.modo)));
  document.querySelectorAll('.cfg-views button[data-vista]').forEach((b) => b.addEventListener('click', () => visor?.setVista(b.dataset.vista)));
  $('#cfg-ficha-close').addEventListener('click', cerrarFicha);
  $('#cfg-ficha-ver').addEventListener('click', () => fichaActual && visor?.enfocar(fichaActual.dispositivo));
  $('#cfg-ficha-toggle').addEventListener('click', () => {
    if (!fichaActual) return;
    const card = document.querySelector(`.product-toggle-card[data-prod="${fichaActual.producto}"]`);
    if (card) window.toggleProduct(card);
    actualizarBotonFicha();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#cfg-ficha').hidden) cerrarFicha(); });
  prepararComparacion();

  const stage = $('#configurador-3d-viewport');
  stage.addEventListener('pointerdown', () => stage.classList.add('is-explorado'), { once: true });

  $('#cfg-form').addEventListener('submit', (e) => {
    e.preventDefault();
    // PENDIENTE: conectar el formulario al CRM. Hasta entonces se conserva el comportamiento previo
    // (confirmación en pantalla), ahora con la presencia de Ania en estado de confirmación.
    const form = e.currentTarget;
    const conf = $('#cfg-form-confirmacion');
    configEnviada = $('#cfg-form-config').value;
    if (conf) {
      form.hidden = true;
      conf.hidden = false;
      conf.querySelector('ania-presencia')?.setAttribute('estado', 'exito');
      conf.focus();
    } else {
      alert('Solicitud enviada al equipo Comercial de Motum.');
    }
  });

  // Acceso directo a la solicitud comercial: cotizador.html#solicitar
  if (window.location.hash === '#solicitar') window.switchSolutionTab('comercial');

  const hotspots = crearHotspots();
  $('#cfg-error-retry').addEventListener('click', () => iniciarVisor(hotspots));

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entradas) => {
      if (entradas.some((e) => e.isIntersecting)) { io.disconnect(); iniciarVisor(hotspots); }
    }, { rootMargin: '300px 0px' });
    io.observe(stage);
  } else {
    iniciarVisor(hotspots);
  }

  window.addEventListener('pagehide', () => { visor?.destruir(); visor = null; });
  window.addEventListener('pageshow', (e) => { if (e.persisted && !visor) iniciarVisor(hotspots); });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
else iniciar();
