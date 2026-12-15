/**
 * Inicio · Ania by Motum
 * 1. Campo de eventos: puntos que fluyen hacia la presencia (datos → decisión).
 * 2. Atención: la presencia reconoce la cercanía del puntero.
 * 3. Escenas "Dónde actúa": la presencia fija cambia de estado según la escena visible.
 * 4. Demostración "Habla con Ania".
 */
import { montarDemo } from './ania/demo.js';

const reducido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function campoDeEventos() {
  const seccion = document.querySelector('.in-portada');
  const canvas = seccion?.querySelector('.in-campo');
  const presencia = seccion?.querySelector('ania-presencia');
  if (!canvas || !presencia) return;
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, destino = { x: 0, y: 0 }, visible = true, raf = 0, ultimo = 0;
  const N = window.matchMedia('(max-width: 760px)').matches ? 38 : 72;
  const puntos = [];

  const medir = () => {
    const r = seccion.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const p = presencia.getBoundingClientRect();
    destino = { x: p.left - r.left + p.width / 2, y: p.top - r.top + p.height / 2 };
  };

  const nuevo = (p = {}) => {
    const ang = Math.random() * Math.PI * 2;
    const dist = Math.max(W, H) * (0.55 + Math.random() * 0.5);
    p.x = destino.x + Math.cos(ang) * dist;
    p.y = destino.y + Math.sin(ang) * dist;
    p.v = 18 + Math.random() * 34;
    p.r = 0.8 + Math.random() * 1.6;
    p.a = 0;
    p.curva = (Math.random() - 0.5) * 0.9;
    return p;
  };

  const dibujar = (dt) => {
    ctx.clearRect(0, 0, W, H);
    for (const p of puntos) {
      const dx = destino.x - p.x, dy = destino.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      if (dt) {
        const ux = dx / d, uy = dy / d;
        p.x += (ux - uy * p.curva) * p.v * dt;
        p.y += (uy + ux * p.curva) * p.v * dt;
        p.a = Math.min(1, p.a + dt * 0.6);
      }
      const cerca = Math.min(1, Math.max(0, (d - 90) / 260));
      const alfa = p.a * cerca * 0.55;
      if (d < 92) { nuevo(p); continue; }
      ctx.fillStyle = `rgba(166, 190, 255, ${alfa})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
  };

  const loop = (t) => {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min(0.05, (t - ultimo) / 1000);
    ultimo = t;
    dibujar(dt);
    raf = requestAnimationFrame(loop);
  };
  const arrancar = () => {
    if (raf || reducido()) return;
    ultimo = performance.now();
    raf = requestAnimationFrame(loop);
  };

  medir();
  for (let i = 0; i < N; i++) {
    const p = nuevo();
    const f = Math.random();
    p.x = destino.x + (p.x - destino.x) * f;
    p.y = destino.y + (p.y - destino.y) * f;
    p.a = 1;
    puntos.push(p);
  }
  dibujar(0);
  new ResizeObserver(() => { medir(); if (reducido()) dibujar(0); }).observe(seccion);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) arrancar(); }).observe(seccion);
  document.addEventListener('visibilitychange', arrancar);
  arrancar();
}

function atencionPortada() {
  const presencia = document.querySelector('.in-portada ania-presencia');
  const texto = document.querySelector('.in-portada [data-estado-texto]');
  if (!presencia || !texto) return;
  let cerca = false;
  window.addEventListener('pointermove', (ev) => {
    const r = presencia.getBoundingClientRect();
    const d = Math.hypot(ev.clientX - (r.left + r.width / 2), ev.clientY - (r.top + r.height / 2));
    const ahora = d < Math.max(r.width * 1.3, 260);
    if (ahora === cerca) return;
    cerca = ahora;
    texto.textContent = cerca ? 'Atención · detecta tu interacción' : 'Reposo · atenta, sin interrumpir';
  }, { passive: true });
}

function escenasContexto() {
  const presencia = document.querySelector('[data-ctx-presencia]');
  const etiqueta = document.querySelector('[data-ctx-etiqueta]');
  const escenas = [...document.querySelectorAll('.in-escena')];
  if (!presencia || !escenas.length) return;
  const activar = (el) => {
    escenas.forEach((e) => e.classList.toggle('is-activa', e === el));
    presencia.estado = el.dataset.ctx;
    if (etiqueta) etiqueta.textContent = el.dataset.etiqueta;
  };
  const io = new IntersectionObserver((entradas) => {
    const visibles = entradas.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
    if (visibles[0]) activar(visibles[0].target);
  }, { rootMargin: '-40% 0px -40% 0px', threshold: [0, 0.25, 0.5, 1] });
  escenas.forEach((e) => {
    io.observe(e);
    e.addEventListener('mouseenter', () => activar(e));
  });
}

function demostracion() {
  const raiz = document.querySelector('[data-ania-demo]');
  if (!raiz) return;
  const demo = montarDemo(raiz);
  const vacio = raiz.querySelector('.demo__vacio');
  raiz.addEventListener('click', (e) => { if (e.target.closest('[data-escenario],[data-demo-mic]')) vacio?.remove(); }, { capture: true });
  const etiquetas = [...raiz.querySelectorAll('.demo__estados [data-e]')];
  raiz.querySelector('ania-presencia')?.addEventListener('estadocambio', (e) => {
    etiquetas.forEach((s) => s.classList.toggle('is-on', s.dataset.e === e.detail.estado));
  });
  return demo;
}

const iniciar = () => {
  campoDeEventos();
  atencionPortada();
  escenasContexto();
  demostracion();
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
else iniciar();
