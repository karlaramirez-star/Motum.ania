/**
 * Presentación audiovisual de Ania (bienvenida).
 *
 * El recurso se declara en public/ania/presentacion.json. No hace falta recompilar el sitio:
 *   { "video": "ania/presentacion.mp4", "poster": "ania/presentacion.jpg", "subtitulos": "ania/presentacion.vtt" }
 *   { "audio": "ania/presentacion.mp3", "transcripcion": "Hola, soy Ania…" }
 *
 * - Sin archivo declarado, o si el archivo no responde, el módulo no aparece. Nunca se simula una voz.
 * - El archivo se descarga solo cuando el visitante pulsa reproducir (preload="none"). Nunca hay
 *   reproducción automática con sonido.
 * - Mientras suena, entrega nivel y bandas de frecuencia para que la presencia reaccione.
 *
 * Este módulo no usa credenciales. La síntesis en vivo (ElevenLabs) sigue en src/js/ania/voz.js,
 * detrás del proxy de servicios/ania-voz/.
 */

const BASE = import.meta.env?.BASE_URL || './';
const resolver = (ruta) => (/^(https?:)?\/\//.test(ruta) || ruta.startsWith('/') ? ruta : BASE + ruta.replace(/^\.\//, ''));
const EXT_AUDIO = /\.(mp3|wav|m4a|aac|ogg)(\?.*)?$/i;
const EXT_VIDEO = /\.(mp4|webm|mov)(\?.*)?$/i;

/** Lee la configuración y comprueba que el archivo exista. Devuelve null si no hay presentación. */
export async function cargarPresentacion() {
  let cfg;
  try {
    const r = await fetch(resolver('ania/presentacion.json'), { cache: 'no-cache' });
    if (!r.ok) return null;
    cfg = await r.json();
  } catch {
    return null;
  }
  const video = typeof cfg.video === 'string' && EXT_VIDEO.test(cfg.video.trim()) ? cfg.video.trim() : '';
  const audio = typeof cfg.audio === 'string' && EXT_AUDIO.test(cfg.audio.trim()) ? cfg.audio.trim() : '';
  const tipo = video ? 'video' : audio ? 'audio' : '';
  if (!tipo) return null;
  const src = resolver(video || audio);
  try {
    // Solo encabezados: confirma que el archivo está publicado sin descargarlo
    const h = await fetch(src, { method: 'HEAD', cache: 'no-cache' });
    const tipoMime = (h.headers.get('content-type') || '').toLowerCase();
    // Algunos servidores responden 200 con una página HTML para rutas inexistentes
    if (!h.ok || tipoMime.startsWith('text/')) { console.info('[Ania] Presentación declarada pero no disponible:', src); return null; }
  } catch {
    return null;
  }
  return {
    tipo,
    src,
    poster: typeof cfg.poster === 'string' && cfg.poster.trim() ? resolver(cfg.poster.trim()) : '',
    subtitulos: typeof cfg.subtitulos === 'string' && cfg.subtitulos.trim() ? resolver(cfg.subtitulos.trim()) : '',
    transcripcion: typeof cfg.transcripcion === 'string' ? cfg.transcripcion.trim() : '',
    titulo: typeof cfg.titulo === 'string' && cfg.titulo.trim() ? cfg.titulo.trim() : 'Ania se presenta',
  };
}

const mmss = (s) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');
const ICONO = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>',
  pausa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>',
  sonido: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
  silencio: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 6 6M22 9l-6 6"/></svg>',
};

/**
 * Monta el reproductor dentro de `raiz`.
 * @param {HTMLElement} raiz
 * @param {Awaited<ReturnType<typeof cargarPresentacion>>} cfg
 * @param {{ onNivel?:(n:number)=>void, onBandas?:(b:number[])=>void, onEstado?:(e:'cargando'|'reproduciendo'|'pausa'|'fin'|'error')=>void }} cb
 */
export function montarReproductor(raiz, cfg, { onNivel, onBandas, onEstado } = {}) {
  const esVideo = cfg.tipo === 'video';
  raiz.innerHTML = `
    <div class="bv-av ${esVideo ? 'bv-av--video' : 'bv-av--audio'}" data-estado="listo">
      ${esVideo ? `<div class="bv-av__marco"><video class="bv-av__video" playsinline preload="none"></video>
        <button type="button" class="bv-av__grande" data-av-play aria-label="Reproducir la presentación de Ania">${ICONO.play}</button></div>` : ''}
      <div class="bv-av__barra">
        <button type="button" class="bv-av__play" data-av-play>${ICONO.play}</button>
        <div class="bv-av__centro">
          <span class="bv-av__titulo"><span data-av-titulo></span><span class="bv-av__ondas" aria-hidden="true"><i></i><i></i><i></i><i></i></span></span>
          <input class="bv-av__pos" type="range" min="0" max="1000" value="0" step="1" aria-label="Posición de la presentación" disabled />
        </div>
        <span class="bv-av__tiempo" aria-hidden="true">0:00</span>
        <button type="button" class="bv-av__sonido" aria-label="Silenciar" aria-pressed="false">${ICONO.sonido}</button>
        <input class="bv-av__vol" type="range" min="0" max="1" step="0.05" value="1" aria-label="Volumen" />
      </div>
      <p class="bv-av__aviso" role="status" hidden></p>
      ${cfg.transcripcion ? `<details class="bv-av__texto"><summary>Ver lo que dice Ania</summary><p></p></details>` : ''}
    </div>`;
  const caja = raiz.querySelector('.bv-av');
  const botones = raiz.querySelectorAll('[data-av-play]');
  const pos = raiz.querySelector('.bv-av__pos');
  const tiempo = raiz.querySelector('.bv-av__tiempo');
  const btnSonido = raiz.querySelector('.bv-av__sonido');
  const vol = raiz.querySelector('.bv-av__vol');
  const aviso = raiz.querySelector('.bv-av__aviso');
  if (cfg.transcripcion) raiz.querySelector('.bv-av__texto p').textContent = cfg.transcripcion;
  raiz.querySelector('[data-av-titulo]').textContent = cfg.titulo;
  if (esVideo && cfg.poster) raiz.querySelector('video').poster = cfg.poster;

  let medio = esVideo ? raiz.querySelector('video') : null;
  let ctx = null, analizador = null, raf = 0, preparado = false;
  const datosT = new Uint8Array(512), datosF = new Uint8Array(256);

  const estado = (e) => { caja.dataset.estado = e; onEstado?.(e); };
  const pintarBoton = (reproduciendo) => botones.forEach((b) => {
    b.innerHTML = reproduciendo ? ICONO.pausa : ICONO.play;
    b.setAttribute('aria-label', `${reproduciendo ? 'Pausar' : 'Reproducir'}: ${cfg.titulo}`);
  });

  function preparar() {
    if (preparado) return;
    preparado = true;
    if (!medio) medio = new Audio();
    medio.preload = 'none';
    medio.src = cfg.src; // la descarga empieza aquí, tras la acción del visitante
    if (esVideo && cfg.subtitulos) {
      const pista = document.createElement('track');
      Object.assign(pista, { kind: 'captions', srclang: 'es', label: 'Español', src: cfg.subtitulos, default: true });
      medio.appendChild(pista);
    }
    medio.addEventListener('timeupdate', () => {
      if (medio.duration) pos.value = String(Math.round((medio.currentTime / medio.duration) * 1000));
      tiempo.textContent = `${mmss(medio.currentTime)} / ${mmss(medio.duration)}`;
    });
    medio.addEventListener('loadedmetadata', () => { pos.disabled = false; tiempo.textContent = `0:00 / ${mmss(medio.duration)}`; });
    medio.addEventListener('playing', () => { estado('reproduciendo'); pintarBoton(true); medir(); });
    medio.addEventListener('waiting', () => estado('cargando'));
    medio.addEventListener('pause', () => { if (!medio.ended) estado('pausa'); pintarBoton(false); detenerMedicion(); });
    medio.addEventListener('ended', () => { estado('fin'); pintarBoton(false); detenerMedicion(); });
    medio.addEventListener('error', fallo);
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const fuente = ctx.createMediaElementSource(medio);
      analizador = ctx.createAnalyser();
      analizador.fftSize = 512;
      analizador.smoothingTimeConstant = 0.72;
      fuente.connect(analizador);
      analizador.connect(ctx.destination);
    } catch {
      analizador = null; // sin Web Audio: se reproduce igual, la presencia usa su patrón
    }
  }

  function fallo() {
    detenerMedicion();
    estado('error');
    pintarBoton(false);
    botones.forEach((b) => { b.disabled = true; });
    aviso.hidden = false;
    aviso.textContent = 'No pude cargar la presentación en este momento. Puedes continuar con tu bienvenida.';
  }

  function medir() {
    cancelAnimationFrame(raf);
    if (!analizador) { onNivel?.(0.45); return; }
    const paso = () => {
      analizador.getByteTimeDomainData(datosT);
      let suma = 0;
      for (const v of datosT) suma += ((v - 128) / 128) ** 2;
      onNivel?.(Math.min(1, Math.sqrt(suma / datosT.length) * 4));
      analizador.getByteFrequencyData(datosF);
      // 7 bandas en el rango de la voz (≈90 Hz – 5 kHz con fftSize 512)
      const cortes = [1, 3, 5, 8, 12, 18, 30, 58];
      const b = [];
      for (let i = 0; i < 7; i++) {
        let s = 0;
        for (let j = cortes[i]; j < cortes[i + 1]; j++) s += datosF[j];
        b.push(Math.min(1, s / (cortes[i + 1] - cortes[i]) / 200));
      }
      onBandas?.(b);
      raf = requestAnimationFrame(paso);
    };
    paso();
  }
  function detenerMedicion() { cancelAnimationFrame(raf); onNivel?.(0); onBandas?.(new Array(7).fill(0)); }

  async function alternar() {
    preparar();
    if (ctx?.state === 'suspended') await ctx.resume().catch(() => {});
    if (medio.paused || medio.ended) {
      estado('cargando');
      medio.play().catch((e) => { if (e?.name !== 'AbortError') fallo(); });
    } else medio.pause();
  }
  pintarBoton(false);
  botones.forEach((b) => b.addEventListener('click', alternar));
  if (medio) medio.addEventListener('click', alternar);
  pos.addEventListener('input', () => { if (medio?.duration) medio.currentTime = (Number(pos.value) / 1000) * medio.duration; });
  btnSonido.addEventListener('click', () => {
    const silencio = !(medio?.muted ?? false);
    if (medio) medio.muted = silencio;
    btnSonido.innerHTML = silencio ? ICONO.silencio : ICONO.sonido;
    btnSonido.setAttribute('aria-pressed', String(silencio));
    btnSonido.setAttribute('aria-label', silencio ? 'Activar sonido' : 'Silenciar');
  });
  vol.addEventListener('input', () => { preparar(); medio.volume = Number(vol.value); });

  return {
    pausar() { if (medio && !medio.paused) medio.pause(); },
    destruir() {
      detenerMedicion();
      if (medio) { medio.pause(); medio.removeAttribute('src'); medio.load(); }
      ctx?.close().catch(() => {});
      raiz.innerHTML = '';
    },
  };
}
