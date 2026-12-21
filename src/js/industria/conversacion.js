/**
 * MOTUM V7 · «Dime qué industria eres»: conversación guiada con Ania.
 *
 * Cualquier [data-ania-industria] abre el chat de Ania (el widget flotante del sitio, ania-widget.js, que se
 * usa tal cual a través de su API pública: open, addMessage, setState) y empieza un recorrido de tres pasos:
 *   1) industria  →  2) reto principal de la operación  →  3) recomendación y siguiente acción.
 *
 * Es un flujo guiado y determinista, NO un modelo de lenguaje: el sitio no tiene un backend de IA configurado.
 * Las respuestas salen del contenido publicado en industrias.html (retos y cómo lo resuelve MOTUM) y de los kits
 * del configurador (configurador/kits.js + catalogo.js). Si el visitante escribe en lugar de elegir, se
 * reconocen palabras clave de cada industria; lo que no se reconoce se responde con honestidad y con opciones.
 * Dependencia documentada en docs/v7/README.md: para conversación abierta hace falta un servicio de IA
 * con su propio backend (las claves nunca van en el frontend).
 *
 * No toca la pestaña de Ania (ania.html, ania-pagina.js, ania.css, presencia.js).
 */
import { productoPorId } from '../configurador/catalogo.js';
import { KIT_POR_OPERACION } from '../configurador/kits.js';
import '../../styles/ania-industria.css';

const BASE = './';
const APERTURA = '¡Claro! Cuéntame, ¿en qué tipo de operación trabajas? Quiero conocer tu industria para mostrarte cómo MOTUM puede ayudarte.';

// Contenido de industrias.html (retos de la operación y cómo lo resuelve MOTUM), sin cifras nuevas.
export const INDUSTRIAS_GUIA = [
  {
    id: 'autotransporte-federal', nombre: 'Autotransporte federal',
    claves: ['federal', 'tractocamion', 'tracto', 'carretera', 'full', 'quinta rueda', 'carga general', 'autotransporte', 'flete', 'transportista'],
    retos: ['Consumo de diésel y ralentí que no cuadran', 'Fallas de motor que te detienen en ruta', 'Fatiga y distracción en jornadas largas', 'No saber dónde quedó cada caja de un full'],
    solucion: ['Seguridad patrimonial: sensores, alertas, protocolos y alternativas de paro de motor.', 'Telemática y diagnóstico: consumo, RPM, ralentí y códigos de falla desde la computadora del motor.', 'Video con IA: MotumCam dentro y fuera de la cabina.', 'Remolques: localización de la caja, puertas y enganche.'],
  },
  {
    id: 'reparto', nombre: 'Reparto y última milla',
    claves: ['reparto', 'ultima milla', 'paqueteria', 'entregas', 'distribucion', 'mensajeria', 'logistica urbana'],
    retos: ['Confirmar que se visitó a cada cliente', 'Desvíos y paradas no autorizadas', 'Tiempos muertos en carga y descarga', 'Golpes y manejo brusco en ciudad'],
    solucion: ['Rutas y geocercas: puntos de interés, tiempos de permanencia y alertas fuera de ruta.', 'Productividad: aprovechamiento de cada unidad y tiempos de operación.', 'Entregas: Motum Driver y Motum Monitor para el operador y el equipo de tráfico.', 'Conducción: hábitos de manejo y video cuando la operación lo necesita.'],
  },
  {
    id: 'refrigerado', nombre: 'Refrigerado',
    claves: ['refrigerado', 'refrigerada', 'frio', 'cadena de frio', 'temperatura', 'congelado', 'perecedero', 'thermo', 'termo'],
    retos: ['Cambios de temperatura en el trayecto', 'Puertas abiertas fuera de lugar', 'Cajas desenganchadas sin aviso', 'Demostrar a tu cliente que la carga viajó bien'],
    solucion: ['Remolque frío: localización de la caja y lectura de temperatura.', 'Sensores: temperatura y apertura de puertas.', 'Alertas: desconexión del equipo y enganche o desenganche.', 'Seguridad patrimonial para la unidad y la carga.'],
  },
  {
    id: 'alto-valor', nombre: 'Carga de alto valor',
    claves: ['alto valor', 'valor', 'valores', 'robo', 'custodia', 'electronica', 'farmaceutic', 'jammer', 'inhibidor'],
    retos: ['Inhibidores de señal (jammers)', 'Tramos sin cobertura celular', 'Sabotaje del equipo principal', 'Reaccionar a tiempo ante un intento de robo'],
    solucion: ['Satelital: localización aun sin señal celular.', 'Equipo de respaldo (señuelo) como segunda línea de rastreo.', 'Sensores y detección de inhibidores para reaccionar a tiempo.', 'Protocolos y consultoría para definir cómo y cuándo actuar.'],
  },
  {
    id: 'flota-mixta', nombre: 'Flota mixta',
    claves: ['mixta', 'subcontrat', 'permisionario', 'terceros', 'varios proveedores', 'otros gps', 'varias plataformas'],
    retos: ['Varias plataformas para ver una sola flota', 'Unidades subcontratadas sin rastreo', 'Activos que cambian de unidad', 'Información que se pierde entre sistemas'],
    solucion: ['MotumCloud reúne la información de distintos proveedores de GPS y sus reglas.', 'Sin equipo adicional para comenzar a ver la flota completa.', 'API con más de 50 variables para integrar con tus sistemas.', 'Permisionarios: visibilidad de las unidades de terceros que mueven tu carga.'],
  },
  {
    id: 'construccion', nombre: 'Construcción',
    claves: ['construccion', 'obra', 'maquinaria', 'constructora', 'volteo', 'revolvedora', 'mineria'],
    retos: ['Maquinaria y equipos que cambian de obra', 'Robo de activos en obra o en patio', 'Uso de unidades fuera de horario', 'Mantenimiento que se pasa de fecha'],
    solucion: ['Activos: localización de unidades y equipos.', 'Utilización: cuánto trabaja realmente cada unidad.', 'Mantenimiento con datos de motor y códigos de falla.', 'Control operativo con geocercas en obras y patios.'],
  },
  {
    id: 'pasajeros', nombre: 'Transporte de pasajeros',
    claves: ['pasajeros', 'autobus', 'camion de personal', 'personal', 'turismo', 'escolar', 'urbano', 'van'],
    retos: ['Fatiga y distracción al volante', 'Uso del celular mientras maneja', 'Exceso de velocidad', 'Evidencia ante reclamos y aseguradoras'],
    solucion: ['Seguridad vial: MotumCam con asistencias de manejo y detección de distracciones.', 'Localización en tiempo real de cada unidad.', 'Conducción: hábitos de manejo y Score del operador.', 'Botón de pánico y protocolos con el centro de monitoreo.'],
  },
  {
    id: 'utilitarios', nombre: 'Utilitarios y servicios',
    claves: ['utilitario', 'servicio', 'servicios', 'tecnicos', 'vendedores', 'flotilla', 'pickup', 'camioneta'],
    retos: ['Uso del vehículo fuera de horario o de zona', 'Recorridos innecesarios que gastan gasolina', 'Mantenimiento olvidado', 'Manejo riesgoso del conductor'],
    solucion: ['Utilización de cada unidad.', 'Rutas y visitas a clientes con geocercas.', 'Mantenimiento programado con datos reales.', 'Conducción segura con alertas y video.'],
  },
];

const normalizar = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
const porId = (id) => INDUSTRIAS_GUIA.find((i) => i.id === id);

/** Industria reconocida en un texto libre, o null. Prioriza la coincidencia más larga (p. ej. «alto valor»). */
export function reconocerIndustria(texto) {
  const t = ` ${normalizar(texto)} `;
  let mejor = null;
  INDUSTRIAS_GUIA.forEach((ind) => {
    [normalizar(ind.nombre), ...ind.claves].forEach((c) => {
      if (t.includes(c) && (!mejor || c.length > mejor.largo)) mejor = { ind, largo: c.length };
    });
  });
  return mejor ? mejor.ind : null;
}

let paso = null; // null | 'industria' | 'reto' | 'cierre'
let actual = null;

function widget() { return window.__aniaWidget || null; }
function lista() { return widget()?.element?.querySelector('.ania-msgs') || null; }
function desplazar() { const l = lista(); if (l) l.scrollTop = l.scrollHeight; }

function hablar(texto) {
  const w = widget();
  if (!w) return;
  w.addMessage(texto, 'bot');
  try { w.setState('speaking', true); } catch { /* estado opcional */ }
  clearTimeout(hablar.t);
  hablar.t = setTimeout(() => { try { w.setState('idle', true); } catch { /* */ } }, 1400);
}

function cerrarOpcionesPrevias() {
  lista()?.querySelectorAll('.aiq-opciones:not([data-cerrado])').forEach((g) => {
    g.dataset.cerrado = '';
    g.querySelectorAll('button').forEach((b) => { b.disabled = true; });
  });
}

function opciones(etiqueta, items, alElegir) {
  const l = lista();
  if (!l) return;
  cerrarOpcionesPrevias();
  const g = document.createElement('div');
  g.className = 'aiq-opciones';
  g.setAttribute('role', 'group');
  g.setAttribute('aria-label', etiqueta);
  items.forEach((it) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'aiq-opcion';
    b.textContent = it.texto;
    if (it.valor) b.dataset.valor = it.valor;
    b.addEventListener('click', () => {
      if (b.disabled) return;
      b.setAttribute('aria-pressed', 'true');
      widget()?.addMessage(it.texto, 'user');
      alElegir(it);
    });
    g.appendChild(b);
  });
  l.appendChild(g);
  desplazar();
  return g;
}

function preguntarIndustria() {
  paso = 'industria';
  actual = null;
  opciones('Elige tu industria', [
    ...INDUSTRIAS_GUIA.map((i) => ({ texto: i.nombre, valor: i.id })),
    { texto: 'Otra operación', valor: 'otra' },
  ], (it) => elegirIndustria(it.valor));
  // La primera opción recibe el foco para seguir con teclado.
  const primera = lista()?.querySelector('.aiq-opciones:last-child .aiq-opcion');
  setTimeout(() => primera?.focus({ preventScroll: true }), 80);
}

function elegirIndustria(id) {
  if (id === 'otra') {
    paso = 'cierre';
    hablar('Todavía no tengo un recorrido guiado para esa operación. Puedes ver todas las industrias o contarle tu caso a un asesor de MOTUM.');
    acciones([
      { texto: 'Ver todas las industrias', href: `${BASE}industrias.html` },
      { texto: 'Hablar con un asesor', href: `${BASE}cotizador.html#solicitar` },
      { texto: 'Elegir otra industria', reiniciar: true },
    ]);
    return;
  }
  const ind = porId(id);
  if (!ind) return;
  actual = ind;
  paso = 'reto';
  hablar(`Entendido: ${ind.nombre}. En operaciones como la tuya, estos retos son los más comunes. ¿Cuál te preocupa más?`);
  opciones(`Retos de ${ind.nombre}`, [
    ...ind.retos.map((r, n) => ({ texto: r, valor: String(n) })),
    { texto: 'Varios de estos', valor: 'varios' },
  ], (it) => recomendar(it.valor));
}

function recomendar(valor) {
  const ind = actual;
  if (!ind) return;
  paso = 'cierre';
  const reto = valor === 'varios' ? null : ind.retos[Number(valor)];
  hablar(reto
    ? `«${reto}» es justo lo que MOTUM atiende en ${ind.nombre}. Esto es lo que te propongo:`
    : `Te muestro cómo MOTUM cubre esos retos en ${ind.nombre}:`);
  tarjeta(ind);
  const kit = KIT_POR_OPERACION[ind.id] || [];
  acciones([
    { texto: 'Ver la solución para mi industria', href: `${BASE}industrias.html#${ind.id}`, principal: true },
    { texto: 'Equipos para mi operación', href: `${BASE}productos.html?operacion=${ind.id}` },
    kit.length
      ? { texto: 'Configurar y cotizar', href: `${BASE}cotizador.html?productos=${kit.join(',')}` }
      : { texto: 'Conocer MotumCloud', href: `${BASE}productos.html#motumcloud` },
    { texto: 'Solicitar una demostración', href: `${BASE}cotizador.html#solicitar` },
    { texto: 'Elegir otra industria', reiniciar: true },
  ]);
}

function tarjeta(ind) {
  const l = lista();
  if (!l) return;
  const kit = (KIT_POR_OPERACION[ind.id] || []).map(productoPorId).filter(Boolean);
  const t = document.createElement('div');
  t.className = 'aiq-tarjeta';
  t.innerHTML = `
    <p class="aiq-tarjeta__titulo"></p>
    <ul class="aiq-tarjeta__lista"></ul>
    <p class="aiq-tarjeta__equipos"></p>`;
  t.querySelector('.aiq-tarjeta__titulo').textContent = `Cómo lo resuelve MOTUM · ${ind.nombre}`;
  const ul = t.querySelector('.aiq-tarjeta__lista');
  ind.solucion.forEach((s) => { const li = document.createElement('li'); li.textContent = s; ul.appendChild(li); });
  t.querySelector('.aiq-tarjeta__equipos').textContent = kit.length
    ? `Equipos sugeridos: ${kit.map((p) => p.nombre).join(', ')}.`
    : 'Para empezar no necesitas equipo adicional: MotumCloud integra los GPS que ya tienes.';
  l.appendChild(t);
  desplazar();
}

function acciones(items) {
  const l = lista();
  if (!l) return;
  cerrarOpcionesPrevias();
  const g = document.createElement('div');
  g.className = 'aiq-opciones aiq-opciones--acciones';
  g.setAttribute('role', 'group');
  g.setAttribute('aria-label', 'Siguiente paso');
  items.forEach((it) => {
    let el;
    if (it.href) {
      el = document.createElement('a');
      el.href = it.href;
    } else {
      el = document.createElement('button');
      el.type = 'button';
      el.addEventListener('click', () => {
        if (el.disabled) return;
        widget()?.addMessage(it.texto, 'user');
        hablar('Claro. ¿En qué tipo de operación trabajas?');
        preguntarIndustria();
      });
    }
    el.className = `aiq-opcion${it.principal ? ' aiq-opcion--principal' : ''}${it.reiniciar ? ' aiq-opcion--suave' : ''}`;
    el.textContent = it.texto;
    g.appendChild(el);
  });
  l.appendChild(g);
  desplazar();
}

/** Abre el chat de Ania e inicia el recorrido. Devuelve false si el widget no está montado. */
export function iniciarConversacionIndustria() {
  const w = widget();
  if (!w) return false;
  // En móvil, el menú lateral se cierra antes de abrir el chat.
  const cajon = document.getElementById('nav-drawer');
  if (cajon?.classList.contains('open')) document.getElementById('mobile-menu-btn')?.click();
  w.open();
  hablar(APERTURA);
  preguntarIndustria();
  return true;
}

/**
 * Texto escrito por el visitante durante el recorrido. Devuelve una cadena (vacía si ya respondió aquí)
 * o undefined cuando la conversación guiada no está activa y debe responder el flujo habitual de Ania.
 */
export function responderIndustria(texto) {
  if (paso === 'industria') {
    const ind = reconocerIndustria(texto);
    if (ind) { elegirIndustria(ind.id); return ''; }
    hablar('No identifiqué tu industria con esa respuesta. Elige la más parecida a tu operación:');
    preguntarIndustria();
    return '';
  }
  if (paso === 'reto' && actual) {
    const t = normalizar(texto);
    const n = actual.retos.findIndex((r) => normalizar(r).split(' ').filter((p) => p.length > 4).some((p) => t.includes(p)));
    recomendar(n >= 0 ? String(n) : 'varios');
    return '';
  }
  if (paso === 'cierre') {
    const ind = reconocerIndustria(texto);
    if (ind) { elegirIndustria(ind.id); return ''; }
    paso = null; // fuera del recorrido: responde el flujo habitual de Ania
  }
  return undefined;
}

export function initConversacionIndustria() {
  document.addEventListener('click', (e) => {
    const disparador = e.target.closest('[data-ania-industria]');
    if (!disparador) return;
    e.preventDefault();
    // Sin chat disponible, la página de industrias es el respaldo.
    if (!iniciarConversacionIndustria()) window.location.href = `${BASE}industrias.html`;
  });
}
