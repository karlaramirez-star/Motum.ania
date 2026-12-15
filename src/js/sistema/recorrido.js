/**
 * Recorrido de un riesgo: problema → inteligencia → experiencia → resultado que se busca.
 * Contenido basado en los textos vigentes del sitio (inicio, productos y configurador).
 * Los resultados son objetivos operativos, no métricas: no se prometen porcentajes.
 *
 * Uso: <div data-recorrido data-destino="productos|soluciones"></div>
 */
import '../ania/presencia.js';

const RIESGOS = [
  {
    id: 'robo',
    nombre: 'Robo de unidad y carga',
    icono: 'shield-check',
    problema: 'Robos en ruta, a veces con inhibidores de señal para que la unidad deje de reportar.',
    inteligencia: 'Comunicación celular + satélite que sigue reportando aun con inhibidores, equipo de respaldo oculto y Ania priorizando el evento.',
    experiencia: 'El centro de reacción ve primero lo urgente y aplica protocolos de paro de motor seguro.',
    frase: 'Detén la unidad en cuanto sea seguro.',
    resultado: 'Reaccionar a tiempo y no perder el control de la unidad ni de la carga.',
    equipos: [['Motum Híbrido', 'hibrido'], ['Motum BackUp', 'backup'], ['Motum Track', 'track']],
  },
  {
    id: 'vial',
    nombre: 'Accidentes y fatiga',
    icono: 'eye',
    problema: 'Fatiga, distracción y riesgo de colisión que ponen en peligro al operador y a la carga.',
    inteligencia: 'Cámara dual de carretera y cabina con IA que detecta fatiga, distracción y riesgo de colisión frontal.',
    experiencia: 'Ania avisa al operador en el momento, con una frase corta y clara.',
    frase: 'Riesgo de colisión adelante. Reduce la velocidad.',
    resultado: 'Prevenir el siniestro, no solo registrarlo, y contar con evidencia en video.',
    equipos: [['MaxCam Plus', 'maxcam']],
  },
  {
    id: 'eficiencia',
    nombre: 'Combustible y ralentí',
    icono: 'fuel',
    problema: 'Consumo de combustible y horas de ralentí que no se miden con precisión.',
    inteligencia: 'Lectura directa de la computadora del motor (J1939 / OBD-II): consumo real, ralentí, RPM, odómetro y códigos de falla.',
    experiencia: 'Dirección ve los indicadores en Motum Manager y Ania explica qué cambió y por qué.',
    frase: 'Hay ralentí prolongado en patio. Te muestro las unidades.',
    resultado: 'Decidir sobre consumo y mantenimiento con datos reales de cada unidad.',
    equipos: [['Motum Telematics', 'telematics']],
  },
  {
    id: 'remolques',
    nombre: 'Remolques y cadena de frío',
    icono: 'container',
    problema: 'Cajas secas y refrigeradas que se pierden de vista, incluso desenganchadas.',
    inteligencia: 'Rastreo autónomo de remolques, sensores de puertas y de quinta rueda, y alertas de temperatura.',
    experiencia: 'Tu equipo recibe la alerta cuando una puerta se abre o la temperatura se sale del rango.',
    frase: 'Se abrió una puerta del remolque fuera de la geocerca.',
    resultado: 'Cada remolque localizado y su carga cuidada durante todo el trayecto.',
    equipos: [['Motum BackUp + Remolque', 'backup']],
  },
];

const PASOS = [
  { clave: 'problema', titulo: 'El problema', estado: 'alerta' },
  { clave: 'inteligencia', titulo: 'La inteligencia que interviene', estado: 'pensando' },
  { clave: 'experiencia', titulo: 'La experiencia', estado: 'hablando' },
  { clave: 'resultado', titulo: 'El resultado que buscamos', estado: 'exito' },
];

export function montarRecorrido(raiz) {
  if (!raiz || raiz.dataset.montado) return;
  raiz.dataset.montado = '1';
  const uid = `rc-${Math.random().toString(36).slice(2, 7)}`;
  raiz.classList.add('rc');
  raiz.setAttribute('data-marca', 'ania');
  raiz.innerHTML = `
    <div class="rc__tabs" role="tablist" aria-label="Riesgos de la operación">
      ${RIESGOS.map((r, i) => `<button role="tab" id="${uid}-t${i}" aria-controls="${uid}-p" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}"><i data-lucide="${r.icono}" aria-hidden="true"></i>${r.nombre}</button>`).join('')}
    </div>
    <div class="rc__panel" id="${uid}-p" role="tabpanel" aria-labelledby="${uid}-t0" aria-live="polite">
      <ol class="rc__pasos">
        ${PASOS.map((p) => `
          <li class="rc__paso" data-paso="${p.clave}">
            <ania-presencia tamano="64" estado="${p.estado}" aria-hidden="true"></ania-presencia>
            <span class="rc__titulo">${p.titulo}</span>
            <p data-texto></p>
            ${p.clave === 'experiencia' ? '<blockquote class="rc__frase"><span>Ania</span><q data-frase></q></blockquote>' : ''}
          </li>`).join('')}
      </ol>
      <div class="rc__pie"><span>Equipos que lo hacen posible:</span><span class="rc__equipos" data-equipos></span><span class="rc__nota">Frases de Ania: ejemplos ilustrativos.</span></div>
    </div>`;
  window.refreshIcons?.();
  const tabs = [...raiz.querySelectorAll('[role="tab"]')];
  const panel = raiz.querySelector('[role="tabpanel"]');

  const mostrar = (i, foco = false) => {
    const r = RIESGOS[i];
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    if (foco) tabs[i].focus();
    panel.setAttribute('aria-labelledby', tabs[i].id);
    panel.classList.remove('is-cambio');
    void panel.offsetWidth;
    panel.classList.add('is-cambio');
    PASOS.forEach((p) => {
      const li = panel.querySelector(`[data-paso="${p.clave}"]`);
      li.querySelector('[data-texto]').textContent = r[p.clave];
      const q = li.querySelector('[data-frase]');
      if (q) q.textContent = r.frase;
    });
    panel.querySelector('[data-equipos]').innerHTML = r.equipos
      .map(([nombre, clave]) => `<a class="s-badge" href="cotizador.html?producto=${clave}" title="Ver ${nombre} en el configurador 3D">${nombre}</a>`)
      .join('');
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => mostrar(i));
    t.addEventListener('keydown', (e) => {
      const mov = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (mov) { e.preventDefault(); mostrar((i + mov + tabs.length) % tabs.length, true); }
    });
  });
  mostrar(0);
}

export function initRecorridos() {
  document.querySelectorAll('[data-recorrido]').forEach(montarRecorrido);
}
