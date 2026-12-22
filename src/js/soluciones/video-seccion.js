/**
 * Soluciones · video de «C · Minimiza accidentes» (Entrega 1)
 *
 * El original de Drive (CAMARAS.mp4, 89 MB) no se usa como fuente: Drive rechaza las peticiones de otro sitio.
 * Se sirven copias web locales (H.264, sin audio, inicio rápido): 1080p en escritorio y 720p en pantallas chicas.
 * El archivo solo se pide cuando la sección se acerca a la pantalla; se reproduce silenciado y en bucle mientras
 * está a la vista y se detiene fuera de ella o con la pestaña oculta. Con movimiento reducido o ahorro de datos no
 * se reproduce solo: queda el fotograma con controles para que la persona decida.
 */
const reducido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

document.querySelectorAll('video[data-video-seccion]').forEach((video) => {
  const fuente = () => (innerWidth < 900 && video.dataset.srcMovil) || video.dataset.src;
  const manual = reducido() || navigator.connection?.saveData;
  const figura = video.closest('figure');
  const estado = (e) => { if (figura) figura.dataset.videoEstado = e; };
  video.muted = true;
  video.defaultMuted = true;
  video.addEventListener('playing', () => estado('reproduciendo'));
  video.addEventListener('error', () => estado('error'));

  if (manual) {
    video.controls = true;
    video.preload = 'none';
    video.src = fuente();
    estado('manual');
    return;
  }

  let cargado = false, visible = false;
  const io = new IntersectionObserver(([e]) => {
    if (!cargado && e.isIntersecting) {
      cargado = true;
      video.preload = 'auto';
      video.src = fuente();
      estado('cargando');
    }
    visible = e.isIntersecting && e.intersectionRatio >= 0.3;
    if (visible && !document.hidden) video.play().catch(() => estado('bloqueado'));
    else video.pause();
  }, { rootMargin: '200px 0px', threshold: [0, 0.3, 0.6] });
  io.observe(video);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) video.pause();
    else if (visible) video.play().catch(() => {});
  });
});
