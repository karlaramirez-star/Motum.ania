(() => {
// Páginas de soporte: cada bloque entra con suavidad al bajar por la página.
// Sin JavaScript, o si la persona pidió menos movimiento, todo se ve desde el inicio.
const bloques = document.querySelectorAll('[data-csm-reveal]');
const menosMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if ('IntersectionObserver' in window && !menosMovimiento) {
  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.remove('csm-oculto');
      observador.unobserve(e.target);
    });
  }, { threshold: 0.15 });

  bloques.forEach((b) => {
    if (b.getBoundingClientRect().top < window.innerHeight) return; // ya está a la vista
    b.classList.add('csm-oculto');
    observador.observe(b);
  });
}
})();
