/* Customer Experience · Contadores del recuadro azul. */
const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function contadores() {
  const caja = document.querySelector('.cs-figures');
  if (!caja) return;
  const cifras = [...caja.querySelectorAll('dd')].map((dd) => {
    const final = dd.textContent;
    const m = final.match(/^(\D*?)(\d+)(\D*)$/);
    return m ? { dd, final, antes: m[1], valor: Number(m[2]), despues: m[3] } : null;
  }).filter(Boolean);
  if (!cifras.length || reducido || !('IntersectionObserver' in window)) return;

  // El valor final queda disponible para lectores de pantalla durante toda la animación
  cifras.forEach((c) => {
    c.dd.textContent = '';
    const oculto = document.createElement('span');
    oculto.className = 'visually-hidden';
    oculto.textContent = c.final;
    c.num = document.createElement('span');
    c.num.setAttribute('aria-hidden', 'true');
    c.num.textContent = `${c.antes}0${c.despues}`;
    c.dd.append(oculto, c.num);
  });
  caja.classList.add('cs-cuenta');

  const DURACION = 1600;
  const correr = () => {
    caja.classList.add('is-contando');
    const inicio = performance.now();
    const cuadro = (ahora) => {
      let vivo = false;
      cifras.forEach((c, i) => {
        const t = Math.min(1, Math.max(0, (ahora - inicio - i * 140) / DURACION));
        const e = 1 - Math.pow(1 - t, 3);
        c.num.textContent = t >= 1 ? c.final : `${c.antes}${Math.round(c.valor * e)}${c.despues}`;
        if (t < 1) vivo = true;
      });
      if (vivo) requestAnimationFrame(cuadro);
      else caja.classList.add('is-listo');
    };
    requestAnimationFrame(cuadro);
  };
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    correr();
  }, { threshold: 0.45 });
  io.observe(caja);
}

contadores();
