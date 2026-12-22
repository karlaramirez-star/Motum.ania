/**
 * Portada V5 · fondo de video institucional y titulares cinéticos
 *
 * Video: se declara en public/videos/portada.json: "src" (archivo local) o "remoto" (Google Drive, V6).
 * Sin fuente válida, o si no se confirma la reproducción, se queda el respaldo estático. El video nunca bloquea el encabezado ni la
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
// V6: la fuente puede ser remota (Google Drive) sin descargar el archivo al repositorio.
// Solo se muestra si el navegador confirma reproducción real (evento "playing"); si la fuente responde con
// error, con una página en lugar del video o tarda demasiado, se aborta y queda la fotografía de respaldo.
// V9: video institucional VPB-ESP.mp4 (Drive 1wOrUNmyYq7bPuPiQ_DQSku3wLF4_iKe4). Drive rechaza las peticiones de
// otro sitio, así que se sirven copias web del original ("src" 1080p y "srcMovil" 720p). También en móviles
// compatibles; con ahorro de datos, conexión lenta (2G/3G) o movimiento reducido queda la fotografía de respaldo.
const ESPERA_MAX = 12000;
const esMovil = () => innerWidth < 900;
function fuenteDe(cfg) {
  const movil = typeof cfg?.srcMovil === 'string' && esMovil() ? cfg.srcMovil.trim() : '';
  const local = movil || (typeof cfg?.src === 'string' ? cfg.src.trim() : '');
  if (local && /\.(mp4|webm)(\?.*)?$/i.test(local)) return { url: /^(https?:)?\/\//.test(local) ? local : BASE + local.replace(/^\.?\//, ''), origen: 'local' };
  const r = cfg?.remoto;
  if (r && typeof r.url === 'string' && /^https:\/\//.test(r.url) && /^video\/(mp4|webm)$/.test(r.tipo || '')) return { url: r.url, origen: 'remoto' };
  return null;
}
async function iniciarVideo() {
  const video = document.querySelector('[data-video-portada]');
  const portada = video?.closest('.h-portada');
  const estado = (e) => { if (portada) portada.dataset.videoEstado = e; };
  if (!video) return;
  const conexion = navigator.connection;
  if (conexion?.saveData || /(^|-)(2g|3g)$/.test(conexion?.effectiveType || '') || reducido()) { estado('respaldo'); return; }
  let cfg;
  try {
    const r = await fetch(`${BASE}videos/portada.json`, { cache: 'no-cache' });
    if (!r.ok) { estado('respaldo'); return; }
    cfg = await r.json();
  } catch { estado('respaldo'); return; }
  const fuente = fuenteDe(cfg);
  if (!fuente) { estado('respaldo'); return; } // sin video declarado: respaldo estático
  estado(`${fuente.origen}-cargando`);
  video.muted = true;
  video.defaultMuted = true;
  video.setAttribute('muted', '');
  video.preload = 'auto';
  let listo = false;
  const abortar = (motivo) => {
    if (listo) return;
    video.pause(); video.removeAttribute('src'); video.load(); video.hidden = true;
    estado(`${fuente.origen}-${motivo}`);
  };
  const reloj = setTimeout(() => abortar('sin-respuesta'), ESPERA_MAX);
  video.addEventListener('error', () => { clearTimeout(reloj); abortar('error'); }, { once: true });
  video.addEventListener('playing', () => {
    if (listo) return;
    listo = true; clearTimeout(reloj);
    video.hidden = false;
    requestAnimationFrame(() => video.classList.add('is-lista'));
    estado(`${fuente.origen}-reproduciendo`);
  }, { once: true });
  video.src = fuente.url;
  if (portada) portada.dataset.videoFuente = fuente.url.split('/').pop();
  // NotAllowedError: el navegador impide la reproducción; cualquier otro motivo (p. ej. Drive devuelve una página) es un error
  video.play().catch((e) => abortar(e && e.name === 'NotAllowedError' ? 'bloqueado' : 'error'));
  // Fuera de pantalla o con la pestaña oculta, el video se detiene
  let enPantalla = true;
  // Se considera fuera de la portada cuando queda menos del 15 % a la vista (p. ej. una franja bajo el encabezado)
  const io = new IntersectionObserver(([e]) => {
    enPantalla = e.isIntersecting && e.intersectionRatio >= 0.15;
    if (!listo) return;
    if (enPantalla && !document.hidden) video.play().catch(() => {}); else video.pause();
  }, { threshold: [0, 0.15, 0.3] });
  io.observe(video);
  // Pestaña oculta: se detiene; al volver, se reanuda solo si la portada sigue a la vista
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) video.pause();
    else if (listo && enPantalla) video.play().catch(() => {});
  });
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
  let hablando = false;
  // Entrega 1: si el usuario desactiva la voz (silencio o volumen en 0), el indicador no aparece.
  // Solo se lee el estado visible del reproductor; el motor de voz de Ania no se toca.
  const vozDesactivada = () => {
    const dock = document.querySelector('.bv-dock');
    if (!dock) return false;
    const sonido = dock.querySelector('.bv-voz__sonido');
    const rango = dock.querySelector('[data-voz-volumen]');
    return sonido?.getAttribute('aria-pressed') === 'true' || (rango ? Number(rango.value) === 0 : false);
  };
  const pintar = () => { ind.hidden = !hablando || vozDesactivada(); };
  addEventListener('motum:voz-entrada', (e) => {
    hablando = ['reproduciendo', 'cargando'].includes(e.detail?.estado);
    pintar();
  });
  document.addEventListener('input', (e) => { if (e.target.closest?.('.bv-dock')) pintar(); });
  new MutationObserver(pintar).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
}

iniciarMensajes();
iniciarIndicadorVoz();
const despues = (f) => (window.requestIdleCallback || ((g) => setTimeout(g, 400)))(f, { timeout: 2500 });
if (document.readyState === 'complete') despues(iniciarVideo); else addEventListener('load', () => despues(iniciarVideo), { once: true });
