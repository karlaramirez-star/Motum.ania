/**
 * MOTUM V4 · Comportamientos compartidos de páginas institucionales (no se usa en ania.html)
 *  - [data-v4-pestanas]: pestañas accesibles (flechas, Inicio, Fin) que responden a anclas (#motumcam…)
 *  - .v4-indice: marca la sección visible y la industria del perfil
 *  - [data-industria-bloque]: señala la operación del visitante ("Tu operación"), sin ocultar nada
 */
import { leerPerfil } from '../bienvenida.js';

const reducido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function initPestanas() {
  document.querySelectorAll('[data-v4-pestanas]').forEach((raiz) => {
    const tabs = [...raiz.querySelectorAll('[role="tab"]')];
    const panelDe = (t) => document.getElementById(t.getAttribute('aria-controls'));
    const elegir = (t, { foco = false } = {}) => {
      tabs.forEach((x) => {
        const on = x === t;
        x.setAttribute('aria-selected', String(on));
        x.tabIndex = on ? 0 : -1;
        const p = panelDe(x);
        if (p) p.hidden = !on;
      });
      if (foco) t.focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => {
        elegir(t);
        history.replaceState(null, '', `#${t.getAttribute('aria-controls')}`);
      });
      t.addEventListener('keydown', (e) => {
        const mapa = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }; // V6: también en vertical
        if (!(e.key in mapa)) return;
        e.preventDefault();
        elegir(tabs[(mapa[e.key] + tabs.length) % tabs.length], { foco: true });
      });
    });
    const desdeAncla = (desplazar) => {
      const t = tabs.find((x) => `#${x.getAttribute('aria-controls')}` === location.hash);
      if (!t) return;
      elegir(t);
      if (desplazar) (raiz.closest('section') || raiz).scrollIntoView({ behavior: reducido() ? 'auto' : 'smooth', block: 'start' });
    };
    desdeAncla(true);
    addEventListener('hashchange', () => desdeAncla(true));
  });
}

function initIndice() {
  const enlaces = [...document.querySelectorAll('.v4-indice a[href^="#"]')];
  if (!enlaces.length) return;
  const perfil = leerPerfil();
  enlaces.forEach((a) => a.classList.toggle('es-actual', Boolean(perfil) && a.getAttribute('href') === `#${perfil.industria}`));
  const secciones = enlaces.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  const io = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      enlaces.forEach((a) => a.classList.toggle('is-activo', a.getAttribute('href') === `#${e.target.id}`));
    });
  }, { rootMargin: '-40% 0px -55% 0px' });
  secciones.forEach((s) => io.observe(s));
}

function marcarIndustria(perfil = leerPerfil()) {
  document.querySelectorAll('[data-industria-bloque]').forEach((b) => {
    const actual = perfil?.industria === b.dataset.industriaBloque;
    b.classList.toggle('es-actual', actual);
    b.querySelectorAll('[data-tu-operacion]').forEach((m) => { m.hidden = !actual; });
  });
}

initPestanas();
initIndice();
marcarIndustria();
addEventListener('motum:personalizado', (e) => { marcarIndustria(e.detail?.perfil); initIndice(); });
