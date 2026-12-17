/**
 * Portada V5 · fondo de video institucional y titulares cinéticos
 *
 * Video: se declara en public/videos/portada.json ({ "src": "videos/portada.mp4" }). Con "src" vacío,
 * o si el archivo no carga, se queda el respaldo estático. El video nunca bloquea el encabezado ni la
 * bienvenida: se pide cuando el navegador está libre, silenciado, en bucle y en línea.
 *
 * Titulares: la identidad "MOTUM · La evolución de TECNOMOTUM" permanece; los dos mensajes alternan
 * uno a la vez con máscaras por línea. Se pueden pausar (WCAG 2.2.2) y con movimiento reducido solo
 * cambian de opacidad.
 *
 * Voz: mientras suena "Bienvenido a MOTUM", la identidad muestra que Ania está hablando. El audio se usa
 * como presentación institucional: los titulares no se atribuyen a la voz mientras no exista una
 * transcripción confirmada de la grabación.
 */
const BASE = import.meta.env?.BASE_URL || './';
const reducido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const INTERVALO = 6500;

/* ---------------- Video de fondo ---------------- */
async function iniciarVideo() {
  const video = document.querySelector('[data-video-portada]');
  if (!video || navigator.connection?.saveData) return;
  let cfg;
  try {
    const r = await fetch(`${BASE}videos/portada.json`, { cache: 'no-cache' });
    if (!r.ok) return;
    cfg = await r.json();
  } catch { return; }
  const src = typeof cfg?.src === 'string' ? cfg.src.trim() : '';
  if (!src || !/\.(mp4|webm)(\?.*)?$/i.test(src)) return; // sin video declarado: respaldo estático
  const url = /^(https?:)?\/\//.test(src) ? src : BASE + src.replace(/^\.?\//, '');
  if (cfg.poster) video.poster = BASE + String(cfg.poster).replace(/^\.?\//, '');
  video.muted = true;
  video.defaultMuted = true;
  video.setAttribute('muted', '');
  video.preload = 'metadata';
  video.addEventListener('error', () => { video.hidden = true; video.removeAttribute('src'); }, { once: true });
  video.addEventListener('loadeddata', () => {
    video.hidden = false;
    requestAnimationFrame(() => video.classList.add('is-lista'));
    if (reducido()) video.pause(); // movimiento reducido: primer cuadro fijo
  }, { once: true });
  video.src = url;
  if (!reducido()) video.play().catch(() => { /* el navegador lo impide: se queda el respaldo */ });
  // Fuera de pantalla o con la pestaña oculta, el video se detiene
  const io = new IntersectionObserver(([e]) => {
    if (reducido()) return;
    if (e.isIntersecting && !document.hidden) video.play().catch(() => {}); else video.pause();
  });
  io.observe(video);
  document.addEventListener('visibilitychange', () => { if (document.hidden) video.pause(); });
}

/* ---------------- Titulares cinéticos ---------------- */
function partirEnPalabras(el) {
  const palabras = el.textContent.trim().split(/\s+/);
  el.textContent = '';
  palabras.forEach((p, i) => {
    const caja = document.createElement('span');
    caja.className = 'h-palabra';
    const dentro = document.createElement('span');
    dentro.textContent = p;
    dentro.style.setProperty('--k', i);
    caja.appendChild(dentro);
    el.appendChild(caja);
    if (i < palabras.length - 1) el.appendChild(document.createTextNode(' '));
  });
}

function iniciarMensajes() {
  const raiz = document.querySelector('[data-mensajes]');
  if (!raiz) return;
  const mensajes = [...raiz.querySelectorAll('.h-mensaje')];
  const pistas = [...document.querySelectorAll('.h-mensajes__pistas i')];
  const boton = document.querySelector('[data-mensajes-pausa]');
  mensajes.forEach(partirEnPalabras);
  raiz.classList.add('is-cinetico');
  let actual = 0, t = 0, pausado = false;

  const mostrar = (n) => {
    const anterior = mensajes[actual];
    actual = (n + mensajes.length) % mensajes.length;
    mensajes.forEach((m, i) => {
      m.classList.toggle('is-activo', i === actual);
      m.classList.toggle('is-saliendo', m === anterior && i !== actual);
    });
    pistas.forEach((p, i) => p.classList.toggle('is-activo', i === actual));
    setTimeout(() => anterior.classList.remove('is-saliendo'), 900);
  };
  const programar = () => {
    clearTimeout(t);
    if (pausado || document.hidden) return;
    t = setTimeout(() => { mostrar(actual + 1); programar(); }, reducido() ? INTERVALO * 1.4 : INTERVALO);
  };
  boton?.addEventListener('click', () => {
    pausado = !pausado;
    boton.setAttribute('aria-pressed', String(pausado));
    boton.setAttribute('aria-label', pausado ? 'Reanudar el cambio de mensajes' : 'Pausar el cambio de mensajes');
    programar();
  });
  document.addEventListener('visibilitychange', programar);
  // La rotación empieza cuando la bienvenida ya no cubre la portada
  const arrancar = () => { if (!document.body.classList.contains('welcome-locked')) programar(); else setTimeout(arrancar, 600); };
  arrancar();
}

/* ---------------- Voz de Ania en la narrativa ---------------- */
function iniciarIndicadorVoz() {
  const ind = document.querySelector('[data-voz-indicador]');
  if (!ind) return;
  addEventListener('motum:voz-entrada', (e) => {
    const hablando = ['reproduciendo', 'cargando'].includes(e.detail?.estado);
    ind.hidden = !hablando;
  });
}

iniciarMensajes();
iniciarIndicadorVoz();
const despues = (f) => (window.requestIdleCallback || ((g) => setTimeout(g, 400)))(f, { timeout: 2500 });
if (document.readyState === 'complete') despues(iniciarVideo); else addEventListener('load', () => despues(iniciarVideo), { once: true });
