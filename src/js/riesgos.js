// Bloque "Un equipo para cada riesgo": lista de riesgos y foto que cambia (pestañas accesibles).
export function initRiesgos() {
  document.querySelectorAll('[data-risks]').forEach((root) => {
    const tabs = Array.from(root.querySelectorAll('[role="tab"]'));
    const panels = tabs.map((t) => root.querySelector('#' + t.getAttribute('aria-controls')));
    const hover = window.matchMedia('(hover: hover) and (min-width: 901px)');

    const activar = (i, foco = false) => {
      tabs.forEach((t, j) => {
        const on = i === j;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        panels[j].classList.toggle('is-active', on);
        panels[j].hidden = !on;
      });
      if (foco) tabs[i].focus();
    };

    tabs.forEach((t, i) => {
      t.addEventListener('click', () => activar(i));
      t.addEventListener('mouseenter', () => { if (hover.matches) activar(i); });
      t.addEventListener('keydown', (e) => {
        const k = e.key;
        let n = null;
        if (k === 'ArrowDown' || k === 'ArrowRight') n = (i + 1) % tabs.length;
        if (k === 'ArrowUp' || k === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
        if (k === 'Home') n = 0;
        if (k === 'End') n = tabs.length - 1;
        if (n !== null) { e.preventDefault(); activar(n, true); }
      });
    });
  });
}
