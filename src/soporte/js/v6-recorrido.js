/**
 * MOTUM V6 · Centro de Inteligencia: recorrido de servicios con el scroll.
 * Cada servicio activo muestra su capa en el visor fijo (cim-servicio-1…5). No es parte del ZIP original.
 * Con movimiento reducido las capas cambian sin transición; sin IntersectionObserver queda la primera capa.
 */
document.querySelectorAll('[data-cim6-recorrido]').forEach((raiz) => {
  const pasos = [...raiz.querySelectorAll('[data-cim6-paso]')];
  const capas = [...raiz.querySelectorAll('[data-cim6-capa]')];
  if (!pasos.length || !('IntersectionObserver' in window)) return;
  const activar = (n) => {
    pasos.forEach((p) => p.classList.toggle('is-activo', p.dataset.cim6Paso === n));
    capas.forEach((c) => c.classList.toggle('is-activo', c.dataset.cim6Capa === n));
  };
  const io = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => { if (e.isIntersecting) activar(e.target.dataset.cim6Paso); });
  }, { rootMargin: '-45% 0px -45% 0px' });
  pasos.forEach((p) => io.observe(p));
});
