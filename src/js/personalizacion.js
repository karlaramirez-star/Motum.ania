// Personalización global a partir del perfil de la bienvenida (localStorage "motum-visitante").
//
// Son prioridades de presentación, nunca restricciones: no se oculta ninguna página ni función.
// Cambia el orden de recomendaciones, escenas y casos, los textos de enfoque y los llamados a la acción.
//
// Marcado que entiende este módulo (en cualquier página):
//   data-p="industria|nombre|enfoque|titular"     → texto según la operación
//   data-p-href="industria"                        → enlace a industrias.html#<clave>
//   data-ordenar-temas                             → reordena sus hijos [data-temas="a b c"] por prioridad
//   data-temas="..." + [data-prioridad-marca]      → marca visible "Prioridad para tu operación"
//   data-segun-interes data-nuevo-texto / data-cliente-texto / data-nuevo-href / data-cliente-href
//   html[data-industria][data-eje][data-interes]   → ganchos de estilo
import { leerPerfil, nombreIndustria } from './bienvenida.js';

// Ejes: patrimonial (minimiza robos), eficiencia (maximiza ahorros), vial (minimiza accidentes)
export const OPERACIONES = {
  'autotransporte-federal': {
    corto: 'Autotransporte federal', eje: 'patrimonial',
    titular: 'Protección y control para cada tractocamión, remolque y operador.',
    enfoque: 'Seguridad patrimonial, telemática, diagnóstico, video y remolques.',
    temas: ['patrimonial', 'paro-motor', 'telematica', 'diagnostico', 'video', 'remolques'],
  },
  reparto: {
    corto: 'Reparto y última milla', eje: 'eficiencia',
    titular: 'Cada ruta, cada parada y cada entrega bajo control.',
    enfoque: 'Rutas, productividad, tiempos, geocercas y control de entregas.',
    temas: ['rutas', 'productividad', 'geocercas', 'entregas', 'eficiencia', 'apps'],
  },
  refrigerado: {
    corto: 'Refrigerado', eje: 'patrimonial',
    titular: 'La cadena de frío visible en cada kilómetro.',
    enfoque: 'Cadena de frío, sensores de temperatura y puertas, y remolques localizados.',
    temas: ['frio', 'sensores', 'remolques', 'patrimonial', 'telematica'],
  },
  'alto-valor': {
    corto: 'Carga de alto valor', eje: 'patrimonial',
    titular: 'Redundancia y reacción para la carga que no puede perderse.',
    enfoque: 'Seguridad satelital, equipo de respaldo, sensores y protocolos de reacción.',
    temas: ['satelital', 'redundancia', 'protocolos', 'paro-motor', 'sensores', 'patrimonial'],
  },
  'flota-mixta': {
    corto: 'Flota mixta', eje: 'eficiencia',
    titular: 'Todos tus proveedores GPS en una sola visibilidad.',
    enfoque: 'Integración de proveedores, MotumCloud y visibilidad unificada.',
    temas: ['cloud', 'integracion', 'api', 'visibilidad', 'eficiencia'],
  },
  construccion: {
    corto: 'Construcción', eje: 'eficiencia',
    titular: 'Cada activo localizado y cada unidad aprovechada.',
    enfoque: 'Seguimiento de activos, utilización de unidades y control operativo.',
    temas: ['activos', 'utilizacion', 'mantenimiento', 'telematica', 'eficiencia'],
  },
  pasajeros: {
    corto: 'Transporte de pasajeros', eje: 'vial',
    titular: 'Viajes seguros, operadores acompañados.',
    enfoque: 'Seguridad, localización y comportamiento de conducción.',
    temas: ['video', 'conduccion', 'vial', 'localizacion', 'patrimonial'],
  },
  utilitarios: {
    corto: 'Utilitarios y servicios', eje: 'eficiencia',
    titular: 'Unidades productivas y servicios a tiempo.',
    enfoque: 'Utilización, rutas, mantenimiento y conducción.',
    temas: ['utilizacion', 'rutas', 'mantenimiento', 'conduccion', 'eficiencia'],
  },
  otra: {
    corto: 'Tu operación', eje: '',
    titular: 'Tecnología que conecta vehículos, información y personas.',
    enfoque: 'Seguridad patrimonial, eficiencia operativa y seguridad vial.',
    temas: [],
  },
};

export const operacionDe = (perfil) => (perfil && OPERACIONES[perfil.industria]) || null;

function puntaje(temasItem, temas) {
  let p = 0;
  temasItem.forEach((t) => { const i = temas.indexOf(t); if (i >= 0) p += temas.length - i; });
  return p;
}

export function aplicarPersonalizacion(perfil = leerPerfil()) {
  const raiz = document.documentElement;
  const op = operacionDe(perfil);
  if (op) {
    raiz.dataset.industria = perfil.industria;
    raiz.dataset.eje = op.eje || 'general';
    raiz.dataset.interes = perfil.tipo;
  } else {
    delete raiz.dataset.industria; delete raiz.dataset.eje; delete raiz.dataset.interes;
  }

  // Botón del encabezado
  document.querySelectorAll('[data-operacion-actual]').forEach((el) => {
    el.textContent = op ? op.corto : '';
    el.hidden = !op;
  });
  document.querySelectorAll('.btn-operacion').forEach((b) => {
    b.title = op ? `Cambiar mi operación (actual: ${op.corto})` : 'Cambiar mi operación';
    b.setAttribute('aria-label', b.title);
  });

  // Textos
  const valores = op ? { industria: op.corto, nombre: nombreIndustria(perfil.industria), enfoque: op.enfoque, titular: op.titular } : null;
  document.querySelectorAll('[data-p]').forEach((el) => {
    if (!el.dataset.pOriginal) el.dataset.pOriginal = el.textContent;
    el.textContent = valores?.[el.dataset.p] ?? el.dataset.pOriginal;
  });
  document.querySelectorAll('[data-p-href="industria"]').forEach((a) => {
    a.href = op ? `industrias.html#${perfil.industria}` : 'industrias.html';
  });
  document.querySelectorAll('[data-p-si-perfil]').forEach((el) => { el.hidden = !op; });
  document.querySelectorAll('[data-p-sin-perfil]').forEach((el) => { el.hidden = Boolean(op); });

  // Orden por prioridad (estable; sin perfil vuelve al orden original)
  document.querySelectorAll('[data-ordenar-temas]').forEach((cont) => {
    const hijos = [...cont.children];
    hijos.forEach((h, i) => { if (!h.dataset.ordenOriginal) h.dataset.ordenOriginal = String(i); });
    const temas = op ? op.temas : [];
    const ordenados = [...hijos].sort((a, b) => {
      const pa = puntaje((a.dataset.temas || '').split(/\s+/), temas);
      const pb = puntaje((b.dataset.temas || '').split(/\s+/), temas);
      return pb - pa || Number(a.dataset.ordenOriginal) - Number(b.dataset.ordenOriginal);
    });
    ordenados.forEach((h) => cont.appendChild(h));
    hijos.forEach((h) => {
      const top = op && puntaje((h.dataset.temas || '').split(/\s+/), temas) > 0 && ordenados.indexOf(h) < Number(cont.dataset.ordenarTemas || 1);
      h.classList.toggle('es-prioridad', Boolean(top));
      h.querySelectorAll('[data-prioridad-marca]').forEach((m) => { m.hidden = !top; });
    });
  });

  // Llamados a la acción según el interés (conocer Motum o ya ser cliente)
  document.querySelectorAll('[data-segun-interes]').forEach((el) => {
    const t = perfil?.tipo === 'cliente' ? 'cliente' : 'nuevo';
    if (!el.dataset.textoOriginal) el.dataset.textoOriginal = el.textContent.trim();
    const destino = el.querySelector('[data-texto]') || el;
    const texto = el.dataset[`${t}Texto`];
    if (texto) destino.textContent = texto;
    const href = el.dataset[`${t}Href`];
    if (href && el.tagName === 'A') {
      el.href = href;
      const externo = /^https?:/.test(href);
      if (externo) { el.target = '_blank'; el.rel = 'noopener noreferrer'; } else { el.removeAttribute('target'); }
    }
  });

  window.dispatchEvent(new CustomEvent('motum:personalizado', { detail: { perfil, operacion: op } }));
}

export function initPersonalizacion() {
  aplicarPersonalizacion();
  window.addEventListener('motum:visitante', (e) => aplicarPersonalizacion(e.detail));
}
