// Parallax suave al hacer scroll.
// data-parallax="0.2"      → velocidad (positiva: se queda atrás; negativa: avanza)
// data-parallax-max="40"   → desplazamiento máximo en px
// data-parallax-scale="1.1"→ escala base (para que no se vean bordes al moverse)
// data-parallax-var        → en lugar de mover el elemento, publica --parallax-y (para pseudo-elementos)
export function initParallax() {
  const els = Array.from(document.querySelectorAll('[data-parallax]'));
  if (!els.length) return;
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  let ticking = false;

  const update = () => {
    ticking = false;
    const vh = window.innerHeight || 800;
    els.forEach((el) => {
      const ref = el.dataset.parallaxRef ? el.closest(el.dataset.parallaxRef) || el : (el.parentElement || el);
      const r = ref.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const speed = parseFloat(el.dataset.parallax) || 0;
      const max = parseFloat(el.dataset.parallaxMax || '48');
      const offset = r.top + r.height / 2 - vh / 2;
      const y = mq.matches ? 0 : Math.max(-max, Math.min(max, -offset * speed));
      if (el.hasAttribute('data-parallax-var')) {
        el.style.setProperty('--parallax-y', `${y.toFixed(1)}px`);
      } else {
        const s = el.dataset.parallaxScale ? ` scale(${el.dataset.parallaxScale})` : '';
        el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)${s}`;
      }
    });
  };
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request, { passive: true });
  mq.addEventListener?.('change', update);
  update();
}
