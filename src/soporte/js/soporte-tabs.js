(() => {
// Pestañas de las páginas de soporte (Customer Experience y Centro de Inteligencia).
// Sin JavaScript no hay pestañas y los bloques se leen uno tras otro.
// data-cs-ir="id-de-pestaña" en un enlace abre esa pestaña y baja hasta ella.
const menosMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

document.querySelectorAll('[data-cs-tabs]').forEach((caja) => {
  const lista = caja.querySelector('[role="tablist"]');
  const tabs = Array.from(lista.querySelectorAll('[role="tab"]'));

  const elegir = (tab, enfocar) => {
    tabs.forEach((t) => {
      const activa = t === tab;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      t.setAttribute('aria-selected', String(activa));
      t.tabIndex = activa ? 0 : -1;
      panel.hidden = !activa;
    });
    // En pantallas angostas la lista se desliza: dejar a la vista la pestaña activa
    lista.scrollLeft = tab.offsetLeft - (lista.clientWidth - tab.offsetWidth) / 2;
    if (enfocar) tab.focus({ preventScroll: true });
  };

  tabs.forEach((t, i) => {
    const panel = document.getElementById(t.getAttribute('aria-controls'));
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', t.id);
    t.addEventListener('click', () => elegir(t));
    t.addEventListener('keydown', (e) => {
      const paso = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!paso) return;
      e.preventDefault();
      elegir(tabs[(i + paso + tabs.length) % tabs.length], true);
    });
  });

  document.querySelectorAll('[data-cs-ir]').forEach((enlace) => {
    const tab = tabs.find((t) => t.id === enlace.dataset.csIr);
    if (!tab) return;
    enlace.addEventListener('click', (e) => {
      e.preventDefault();
      elegir(tab, true);
      lista.scrollIntoView({ behavior: menosMovimiento ? 'auto' : 'smooth', block: 'start' });
    });
  });

  lista.hidden = false;
  elegir(tabs[0]);
});
})();
