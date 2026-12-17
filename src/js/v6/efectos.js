/**
 * MOTUM V6 · Movimiento editorial ligero (no se usa en ania.html)
 *  - [data-v6-revelar] / [data-v6-subir]: revelado al entrar en pantalla (una sola vez).
 *  - [data-v6-parallax]: la imagen interna se desplaza en vertical según el scroll, sin deformarse.
 *  - [data-v6-acordeon-img]: acordeón de imágenes; con ratón se abre al pasar y con teclado o toque al enfocar.
 * Con prefers-reduced-motion no se anima nada y todo el contenido queda visible.
 */
const reducido = window.matchMedia('(prefers-reduced-motion: reduce)');

function revelar() {
  const elementos = [...document.querySelectorAll('[data-v6-revelar], [data-v6-subir]')];
  if (!elementos.length) return;
  if (reducido.matches || !('IntersectionObserver' in window)) { elementos.forEach((e) => e.classList.add('is-visible')); return; }
  document.documentElement.classList.add('v6-movimiento');
  // Un elemento recortado con clip-path no "intersecta" para el observador: se observa su contenedor.
  const objetivo = new Map();
  const io = new IntersectionObserver((entradas) => {
    entradas.forEach((en) => {
      if (!en.isIntersecting) return;
      (objetivo.get(en.target) || []).forEach((el) => el.classList.add('is-visible'));
      io.unobserve(en.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  elementos.forEach((el) => {
    const vigilado = el.hasAttribute('data-v6-revelar') ? el.parentElement : el;
    objetivo.set(vigilado, [...(objetivo.get(vigilado) || []), el]);
    io.observe(vigilado);
  });
}

function parallax() {
  const marcos = [...document.querySelectorAll('[data-v6-parallax]')];
  if (!marcos.length || reducido.matches) return;
  const visibles = new Set();
  const io = new IntersectionObserver((entradas) => entradas.forEach((en) => (en.isIntersecting ? visibles.add(en.target) : visibles.delete(en.target))), { rootMargin: '10% 0px' });
  marcos.forEach((m) => io.observe(m));
  let pendiente = false;
  const pintar = () => {
    pendiente = false;
    const alto = innerHeight;
    visibles.forEach((m) => {
      const r = m.getBoundingClientRect();
      const avance = (r.top + r.height / 2 - alto / 2) / (alto / 2 + r.height / 2); // -1 … 1
      const amplitud = (parseFloat(m.dataset.v6Parallax) || 0.05) * r.height;
      m.style.setProperty('--v6-desplazamiento', `${(-avance * amplitud).toFixed(1)}px`);
    });
  };
  addEventListener('scroll', () => { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } }, { passive: true });
  addEventListener('resize', pintar);
  pintar();
}

function acordeonImagenes() {
  document.querySelectorAll('[data-v6-acordeon-img]').forEach((raiz) => {
    const items = [...raiz.querySelectorAll('[data-v6-item]')];
    const activar = (item) => items.forEach((i) => i.classList.toggle('is-activo', i === item));
    items.forEach((item) => {
      item.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') activar(item); });
      item.addEventListener('focusin', () => activar(item));
    });
    if (!items.some((i) => i.classList.contains('is-activo')) && items[0]) activar(items[0]);
  });
}

function iniciar() { revelar(); parallax(); acordeonImagenes(); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
