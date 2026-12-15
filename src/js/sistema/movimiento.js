/**
 * Sistema de movimiento MOTUM × Ania.
 * - [data-revelar]: aparición progresiva al entrar en pantalla.
 * - [data-escalonar]: asigna --i a sus hijos [data-revelar] para escalonarlos.
 * - [data-contar]: conteo numérico (solo cifras reales o marcadas como demostrativas).
 * - .s-btn: ripple en el punto del clic.
 * Todo respeta prefers-reduced-motion.
 */
const reducido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initRevelar(raiz = document) {
  raiz.querySelectorAll('[data-escalonar]').forEach((grupo) => {
    [...grupo.querySelectorAll(':scope > [data-revelar], :scope > * > [data-revelar]')].forEach((el, i) => {
      if (!el.style.getPropertyValue('--i')) el.style.setProperty('--i', String(i));
    });
  });
  const els = raiz.querySelectorAll('[data-revelar]:not(.is-visible)');
  if (reducido() || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-visible');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  els.forEach((el) => io.observe(el));
}

export function initConteo(raiz = document) {
  const els = raiz.querySelectorAll('[data-contar]');
  if (!els.length) return;
  const animar = (el) => {
    const plantilla = el.dataset.contar || el.textContent.trim();
    const m = plantilla.match(/(\d[\d,]*(?:\.\d+)?)/);
    el.setAttribute('aria-label', plantilla);
    if (!m || reducido()) { el.textContent = plantilla; return; }
    const crudo = m[1];
    const final = parseFloat(crudo.replace(/,/g, ''));
    const dec = crudo.includes('.') ? crudo.split('.')[1].length : 0;
    const coma = crudo.includes(',');
    const t0 = performance.now();
    const dur = 1300;
    const paso = (ahora) => {
      const p = Math.min(1, (ahora - t0) / dur);
      const v = final * (1 - Math.pow(1 - p, 3));
      const txt = dec ? v.toFixed(dec) : (coma ? Math.round(v).toLocaleString('en-US') : String(Math.round(v)));
      el.textContent = p < 1 ? plantilla.replace(crudo, txt) : plantilla;
      if (p < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  };
  const io = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => { if (e.isIntersecting) { animar(e.target); io.unobserve(e.target); } });
  }, { threshold: 0.5 });
  els.forEach((el) => io.observe(el));
}

export function initRipple() {
  document.addEventListener('pointerdown', (ev) => {
    const btn = ev.target.closest('.s-btn');
    if (!btn || reducido()) return;
    const r = btn.getBoundingClientRect();
    const d = Math.max(r.width, r.height);
    const s = document.createElement('span');
    s.className = 's-ripple';
    s.style.width = s.style.height = `${d}px`;
    s.style.left = `${ev.clientX - r.left - d / 2}px`;
    s.style.top = `${ev.clientY - r.top - d / 2}px`;
    btn.appendChild(s);
    s.addEventListener('animationend', () => s.remove(), { once: true });
  });
}

export function initMovimiento() {
  document.documentElement.classList.remove('sin-js');
  initRevelar();
  initConteo();
  initRipple();
}
