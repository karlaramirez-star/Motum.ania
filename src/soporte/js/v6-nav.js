/**
 * MOTUM V6 · Navegación entre las cuatro áreas de soporte en móvil.
 * En pantallas angostas la barra horizontal se convierte en un selector: un botón muestra el área actual
 * y despliega la lista completa (sin cortes ni scroll horizontal). En escritorio no cambia nada.
 */
document.querySelectorAll('.motum-support-page .sp-nav').forEach((nav) => {
  const lista = nav.querySelector('.sp-nav__list');
  if (!lista || nav.querySelector('.sp-nav__actual')) return;
  const activo = lista.querySelector('a.active, a[aria-current="page"]');
  lista.id = lista.id || 'sp-nav-lista';
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'sp-nav__actual';
  boton.setAttribute('aria-expanded', 'false');
  boton.setAttribute('aria-controls', lista.id);
  boton.innerHTML = `<span class="sp-nav__seccion">Soporte</span><span class="sp-nav__area">${activo ? activo.textContent.trim() : 'Áreas de soporte'}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  boton.setAttribute('aria-label', `Áreas de soporte. Estás en ${activo ? activo.textContent.trim() : 'soporte'}`);
  nav.insertBefore(boton, lista);
  const abrir = (si) => { boton.setAttribute('aria-expanded', String(si)); nav.classList.toggle('is-abierta', si); };
  boton.addEventListener('click', () => abrir(boton.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('is-abierta')) { abrir(false); boton.focus(); } });
  document.addEventListener('click', (e) => { if (!nav.contains(e.target)) abrir(false); });
  matchMedia('(min-width: 901px)').addEventListener('change', (m) => { if (m.matches) abrir(false); });
});
