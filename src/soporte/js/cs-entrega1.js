/**
 * Customer Success · ajustes de la Entrega 1
 *
 * 4.1 La imagen bajo «El éxito del cliente es también nuestro resultado.» sube con el desplazamiento y se
 *     sobrepone al bloque de texto, solo en el espacio libre a la derecha de las líneas: un recorte calculado
 *     con la caja real del texto evita que cubra cualquier letra. Si la pantalla no deja espacio libre junto al
 *     texto (móvil y tablet vertical), la imagen solo sube dentro del hueco entre texto e imagen.
 * 4.2 Indicadores del recuadro azul (< 48 h, 92%, 100%, 99%): contador progresivo al entrar a la vista y un
 *     movimiento sutil de entrada. El valor final es siempre el texto original de la página.
 *
 * Con movimiento reducido no hay animación: la imagen queda en su posición final y las cifras se muestran tal cual.
 */
const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- 4.1 Imagen que sube junto al texto ---------------- */
function imagenSobrepuesta() {
  const hero = document.querySelector('.motum-support-page--cs .csm-hero');
  const texto = hero?.querySelector('.csm-hero__text');
  if (!hero || !texto) return;
  const MARGEN = 28; // separación mínima entre la imagen y cualquier letra (px)
  let medidas = null, ultimo = -1, pendiente = false;

  function medir() {
    hero.style.setProperty('--cs-subida', '0px');
    const despl = scrollY;
    const t = texto.getBoundingClientRect();
    let derecha = t.left;
    texto.querySelectorAll('h1, p').forEach((el) => {
      const r = document.createRange();
      r.selectNodeContents(el);
      for (const q of r.getClientRects()) derecha = Math.max(derecha, q.right);
    });
    const estilo = getComputedStyle(hero, '::after');
    const alto = parseFloat(estilo.height) || 0;
    const ancho = parseFloat(estilo.width) || 0;
    const hueco = parseFloat(getComputedStyle(hero).rowGap) || 0;
    const izquierda = hero.getBoundingClientRect().left + parseFloat(getComputedStyle(hero).paddingLeft || 0);
    const arribaImagen = t.bottom + despl + hueco; // posición natural (sin subir), en coordenadas de página
    const hx = Math.ceil(derecha + MARGEN - izquierda);
    // Con espacio libre suficiente a la derecha del texto, sube hasta un 45 % de su alto (sin pasar de la parte
    // alta del bloque de texto); si no, solo ocupa el hueco que ya existe bajo el texto.
    const conEspacio = ancho - hx >= Math.max(280, ancho * 0.3);
    const max = conEspacio
      ? Math.min(alto * 0.45, arribaImagen - (t.top + despl) - 120)
      : Math.max(0, hueco - MARGEN / 2);
    medidas = { arribaImagen, textoAbajo: t.bottom + despl, hx: conEspacio ? hx : 0, max: Math.max(0, Math.round(max)), alto };
    hero.style.setProperty('--cs-max', `${medidas.max}px`);
    hero.style.setProperty('--cs-hx', `${medidas.hx}px`);
    ultimo = -1;
    pintar();
  }

  function pintar() {
    pendiente = false;
    if (!medidas) return;
    const { arribaImagen, textoAbajo, hx, max, alto } = medidas;
    // Progreso: 0 cuando la imagen empieza a asomar, 1 cuando su borde inferior natural llega al fondo de la ventana
    const p = reducido ? 1 : Math.min(1, Math.max(0, (scrollY + innerHeight - arribaImagen) / Math.max(1, alto)));
    const subida = Math.round(max * (p * p * (3 - 2 * p)));
    if (subida === ultimo) return;
    ultimo = subida;
    // Alto del recorte (desde el borde superior de la imagen ya desplazada) que deja libre el bloque de texto
    const hy = Math.max(0, Math.ceil(textoAbajo + MARGEN - (arribaImagen - subida)));
    hero.style.setProperty('--cs-subida', `${subida}px`);
    hero.style.setProperty('--cs-hy', `${hx ? hy : 0}px`);
  }

  const pedir = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } };
  hero.classList.add('cs-sube');
  medir();
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', () => requestAnimationFrame(medir));
  document.fonts?.ready.then(medir);
  addEventListener('load', medir, { once: true });
}

/* ---------------- 4.2 Contadores del recuadro azul ---------------- */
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

imagenSobrepuesta();
contadores();
