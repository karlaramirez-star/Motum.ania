// En pantallas angostas, dejar visible la pestaña activa del menú de soporte (tomado de main.js)
(() => {
  const areaActiva = document.querySelector('.sp-nav a.active');
  if (!areaActiva) return;
  const lista = areaActiva.closest('.sp-nav__list');
  lista.scrollLeft = areaActiva.offsetLeft - (lista.clientWidth - areaActiva.offsetWidth) / 2;
})();
