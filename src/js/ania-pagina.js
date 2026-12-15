/**
 * Página Ania
 * 1. Origen: el punto de la "i" del logotipo oficial se convierte en la presencia (scroll).
 * 2. Explorador de los cinco estados (pestañas accesibles, avance automático).
 * 3. Comparador "Así sí / Así no" (Manual de marca, p. 20).
 * 4. Ruta de la señal a la acción (trazo que se dibuja).
 * 5. Demostración conversacional.
 */
import { montarDemo } from './ania/demo.js';

const reducido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const tramo = (p, a, b) => clamp((p - a) / (b - a));
const suave = (t) => t * t * (3 - 2 * t);

function origen() {
  const seccion = document.querySelector('.an-origen');
  if (!seccion) return;
  const escena = seccion.querySelector('.an-origen__escena');
  const svg = seccion.querySelector('.an-logo');
  const presencia = seccion.querySelector('.an-origen__presencia');
  if (!svg || !presencia) return;

  if (reducido()) { seccion.classList.add('an-origen--estatico'); return; }

  let medidas = null;
  const medir = () => {
    const e = escena.getBoundingClientRect();
    const r = svg.getBoundingClientRect();
    const sx = r.width / 392, sy = r.height / 154;
    const S = presencia.offsetWidth || 360;
    medidas = {
      S,
      inicio: { x: r.left - e.left + (253 + 4) * sx, y: r.top - e.top + (-30 + 50) * sy },
      escalaInicial: (28 * sx) / (S * 0.34),
      fin: { x: e.width / 2, y: e.height * (e.width < 760 ? 0.34 : 0.38) },
    };
  };

  let pendiente = false;
  const actualizar = () => {
    pendiente = false;
    if (!medidas) medir();
    const r = seccion.getBoundingClientRect();
    const total = seccion.offsetHeight - window.innerHeight;
    const p = clamp(-r.top / Math.max(1, total));
    const viaje = suave(tramo(p, 0.06, 0.55));
    const { S, inicio, fin, escalaInicial } = medidas;
    const x = inicio.x + (fin.x - inicio.x) * viaje;
    const y = inicio.y + (fin.y - inicio.y) * viaje;
    const s = escalaInicial + (1 - escalaInicial) * viaje;
    presencia.style.transform = `translate3d(${x - S / 2}px, ${y - S / 2}px, 0) scale(${s})`;
    seccion.style.setProperty('--p-letras', String(1 - suave(tramo(p, 0.04, 0.32))));
    seccion.style.setProperty('--p-noche', String(suave(tramo(p, 0.15, 0.55))));
    seccion.style.setProperty('--p-punto', p > 0.035 ? '0' : '1');
    seccion.style.setProperty('--p-presencia', p > 0.035 ? '1' : '0');
    seccion.style.setProperty('--p-texto', String(suave(tramo(p, 0.55, 0.8))));
    seccion.style.setProperty('--p-guia', String(1 - tramo(p, 0, 0.08)));
  };
  const pedir = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(actualizar); } };
  window.addEventListener('scroll', pedir, { passive: true });
  window.addEventListener('resize', () => { medidas = null; pedir(); });
  if (document.fonts?.ready) document.fonts.ready.then(() => { medidas = null; pedir(); });
  actualizar();
}

const ESTADOS = {
  reposo: { que: 'Atenta, sin interrumpir', como: 'Respira lento', frase: null },
  escuchando: { que: 'Capta la voz del operador', como: 'Ondas que se abren', frase: { quien: 'Operador', texto: 'Oye, Ania.' } },
  pensando: { que: 'Procesa el contexto', como: 'Puntos en órbita', frase: null },
  hablando: { que: 'Responde y recomienda', como: 'Barras de voz', frase: { quien: 'Ania', texto: 'Hay tráfico adelante. ¿Cambio la ruta?' } },
  alerta: { que: 'Riesgo que pide acción', como: 'Ámbar que late', frase: { quien: 'Ania', texto: 'Riesgo de colisión adelante. Reduce la velocidad.' } },
};

function estados() {
  const raiz = document.querySelector('[data-estados]');
  if (!raiz) return;
  const tabs = [...raiz.querySelectorAll('[role="tab"]')];
  const presencia = raiz.querySelector('[data-estados-presencia]');
  const panel = raiz.querySelector('[role="tabpanel"]');
  const que = panel.querySelector('[data-campo="que"]');
  const como = panel.querySelector('[data-campo="como"]');
  const frase = panel.querySelector('[data-campo="frase"]');
  const barra = raiz.querySelector('.an-estados__progreso span');
  let indice = 0, temporizador = 0, manual = false, visible = false;

  const mostrar = (i, foco = false) => {
    indice = (i + tabs.length) % tabs.length;
    const tab = tabs[indice];
    const clave = tab.dataset.estado;
    const d = ESTADOS[clave];
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    if (foco) tab.focus();
    panel.setAttribute('aria-labelledby', tab.id);
    presencia.estado = clave;
    raiz.dataset.estado = clave;
    que.textContent = d.que;
    como.textContent = d.como;
    if (d.frase) {
      frase.hidden = false;
      frase.innerHTML = `<span>${d.frase.quien}</span>${d.frase.texto}`;
      frase.classList.toggle('is-operador', d.frase.quien !== 'Ania');
    } else frase.hidden = true;
    if (barra && !reducido() && !manual) {
      barra.style.transition = 'none';
      barra.style.transform = 'scaleX(0)';
      requestAnimationFrame(() => requestAnimationFrame(() => {
        barra.style.transition = 'transform 4.6s linear';
        barra.style.transform = 'scaleX(1)';
      }));
    }
  };
  const programar = () => {
    clearTimeout(temporizador);
    if (manual || reducido() || !visible) return;
    temporizador = setTimeout(() => { mostrar(indice + 1); programar(); }, 4600);
  };
  const detenerAuto = () => {
    manual = true;
    clearTimeout(temporizador);
    if (barra) { barra.style.transition = 'none'; barra.style.transform = 'scaleX(0)'; }
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => { detenerAuto(); mostrar(i); });
    t.addEventListener('keydown', (e) => {
      const mov = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (mov) { e.preventDefault(); detenerAuto(); mostrar(indice + mov, true); }
      if (e.key === 'Home') { e.preventDefault(); detenerAuto(); mostrar(0, true); }
      if (e.key === 'End') { e.preventDefault(); detenerAuto(); mostrar(tabs.length - 1, true); }
    });
  });
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) { mostrar(indice); programar(); } else clearTimeout(temporizador);
  }, { threshold: 0.4 }).observe(raiz);
  mostrar(0);
}

const SITUACIONES = [
  ['“Hay tráfico denso adelante. Te propongo una ruta alterna.”', '“Se ha identificado una condición de congestión vehicular en el trayecto programado.”'],
  ['“Riesgo de colisión adelante. Reduce la velocidad.”', '“¡¡PELIGRO!! ¡FRENA YA!”'],
  ['“Todavía no tengo ese dato. Te aviso en cuanto lo tenga.”', '“Error: información no disponible.”'],
  ['“Listo, ruta actualizada.”', '“La operación se ha completado de manera satisfactoria.”'],
];

function comparador() {
  const raiz = document.querySelector('[data-comparador]');
  if (!raiz) return;
  const tabs = [...raiz.querySelectorAll('[role="tab"]')];
  const si = raiz.querySelector('[data-si]');
  const no = raiz.querySelector('[data-no]');
  const cuerpo = raiz.querySelector('.an-comparador__cuerpo');
  const mostrar = (i, foco) => {
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    if (foco) tabs[i].focus();
    cuerpo.classList.remove('is-cambio');
    void cuerpo.offsetWidth;
    cuerpo.classList.add('is-cambio');
    si.textContent = SITUACIONES[i][0];
    no.textContent = SITUACIONES[i][1];
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => mostrar(i));
    t.addEventListener('keydown', (e) => {
      const mov = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (mov) { e.preventDefault(); mostrar((i + mov + tabs.length) % tabs.length, true); }
    });
  });
}

function ruta() {
  const raiz = document.querySelector('[data-ruta]');
  if (!raiz) return;
  if (reducido()) { raiz.classList.add('is-dibujado'); return; }
  new IntersectionObserver(([e], io) => {
    if (e.isIntersecting) { raiz.classList.add('is-dibujado'); io.disconnect(); }
  }, { threshold: 0.35 }).observe(raiz);
}

function demostracion() {
  const raiz = document.querySelector('[data-ania-demo]');
  if (!raiz) return;
  montarDemo(raiz);
  const vacio = raiz.querySelector('.demo__vacio');
  raiz.addEventListener('click', (e) => { if (e.target.closest('[data-escenario],[data-demo-mic]')) vacio?.remove(); }, { capture: true });
  const etiquetas = [...raiz.querySelectorAll('.demo__estados [data-e]')];
  raiz.querySelector('ania-presencia')?.addEventListener('estadocambio', (e) => {
    etiquetas.forEach((s) => s.classList.toggle('is-on', s.dataset.e === e.detail.estado));
  });
}

const iniciar = () => { origen(); estados(); comparador(); ruta(); demostracion(); };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
else iniciar();
