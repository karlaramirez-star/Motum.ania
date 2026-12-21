/**
 * MOTUM V7 · «Configura tu solución» dentro de Soluciones.
 *
 * Primer paso del cotizador integrado en la página, sin duplicar su lógica:
 *  - Usa el mismo catálogo del configurador (src/js/configurador/catalogo.js): nombres, función y riesgos.
 *  - Guarda la selección con la misma clave de sesión del cotizador ('motum-configuracion-3d'), así el
 *    configurador 3D (cotizador.html) abre con estos equipos ya elegidos, también vía ?productos=…
 *  - No hay formulario, cálculo ni 3D aquí: la solicitud comercial y el visor siguen en cotizador.html.
 * Con el perfil del visitante (motum-visitante) se preseleccionan los equipos del kit de su operación.
 */
import { PRODUCTOS, productoPorId } from '../configurador/catalogo.js';
import { KIT_POR_OPERACION, NOMBRE_OPERACION } from '../configurador/kits.js';
import '../../styles/configura.css';

const CLAVE = 'motum-configuracion-3d';
const KIT = KIT_POR_OPERACION;
const NOMBRE_OP = NOMBRE_OPERACION;

function perfil() {
  try { return JSON.parse(localStorage.getItem('motum-visitante') || 'null'); } catch { return null; }
}
function seleccionInicial() {
  try {
    const g = JSON.parse(sessionStorage.getItem(CLAVE) || 'null');
    if (Array.isArray(g) && g.length) return { ids: g.filter((id) => productoPorId(id)), origen: 'sesion' };
  } catch { /* sin almacenamiento */ }
  const op = perfil()?.industria;
  if (op && KIT[op]?.length) return { ids: KIT[op], origen: 'perfil', op };
  return { ids: ['track'], origen: 'base' }; // misma selección por defecto del cotizador
}

function montar(raiz) {
  const lista = raiz.querySelector('[data-cfg-lista]');
  const riesgos = raiz.querySelector('[data-cfg-riesgos]');
  const resumen = raiz.querySelector('[data-cfg-resumen]');
  const continuar = raiz.querySelector('[data-cfg-continuar]');
  const solicitar = raiz.querySelector('[data-cfg-solicitar]');
  const nota = raiz.querySelector('[data-cfg-nota]');
  const inicial = seleccionInicial();
  const elegidos = new Set(inicial.ids);
  if (inicial.origen === 'perfil') {
    nota.textContent = `Preseleccionamos los equipos para ${NOMBRE_OP[inicial.op] || 'tu operación'}. Ajusta lo que necesites.`;
    nota.hidden = false;
  }

  lista.innerHTML = PRODUCTOS.map((p) => `
    <li><button type="button" class="cfg7-equipo" data-cfg-id="${p.id}" aria-pressed="false" style="--cfg-color:${p.color}">
      <span class="cfg7-equipo__marca" aria-hidden="true"></span>
      <span class="cfg7-equipo__texto"><span class="cfg7-equipo__nombre">${p.corto}</span><span class="cfg7-equipo__tipo">${p.etiquetaProteccion}</span>
      <span class="cfg7-equipo__resumen">${p.funcion}</span></span>
    </button></li>`).join('');

  const pintar = () => {
    const ids = PRODUCTOS.map((p) => p.id).filter((id) => elegidos.has(id));
    lista.querySelectorAll('[data-cfg-id]').forEach((b) => b.setAttribute('aria-pressed', String(elegidos.has(b.dataset.cfgId))));
    const unicos = [...new Set(ids.flatMap((id) => productoPorId(id).riesgos))];
    riesgos.innerHTML = unicos.map((r) => `<li>${r}</li>`).join('') || '<li class="cfg7-vacio">Elige al menos un equipo para ver qué riesgos atiende.</li>';
    resumen.textContent = ids.length ? `${ids.length} ${ids.length === 1 ? 'equipo elegido' : 'equipos elegidos'}: ${ids.map((id) => productoPorId(id).corto).join(', ')}.` : 'Aún no eliges equipos.';
    const q = ids.length ? `?productos=${ids.join(',')}` : '';
    continuar.href = `cotizador.html${q}`;
    solicitar.href = `cotizador.html${q}#solicitar`;
    [continuar, solicitar].forEach((a) => {
      a.classList.toggle('is-inactivo', !ids.length);
      if (ids.length) a.removeAttribute('aria-disabled'); else a.setAttribute('aria-disabled', 'true');
    });
    try { if (ids.length) sessionStorage.setItem(CLAVE, JSON.stringify(ids)); } catch { /* sin almacenamiento */ }
    raiz.dataset.seleccion = ids.join(',');
  };
  lista.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cfg-id]');
    if (!b) return;
    const id = b.dataset.cfgId;
    if (elegidos.has(id)) elegidos.delete(id); else elegidos.add(id);
    nota.hidden = true;
    pintar();
  });
  [continuar, solicitar].forEach((a) => a.addEventListener('click', (e) => { if (a.getAttribute('aria-disabled') === 'true') e.preventDefault(); }));
  pintar();
}

document.querySelectorAll('[data-configura]').forEach(montar);
