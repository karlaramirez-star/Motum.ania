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
    duracion: Number(cfg.duracion) > 0 ? Number(cfg.duracion) : 0,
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


/* ------------------------------------------------------------------ */
/* Voz de bienvenida: control con la identidad de Ania (solo audio)     */
/* ------------------------------------------------------------------ */
const ICONO_VOZ = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5v11l9-5.5z" fill="currentColor"/></svg>',
  pausa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h3v12H8zM13 6h3v12h-3z" fill="currentColor"/></svg>',
  otraVez: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4.5v3.7h3.7"/></svg>',
};

/**
 * Control de la presentación de bienvenida. El botón es el punto de Ania; el anillo que lo rodea
 * marca el avance (lenguaje del estado de éxito) y siete barras repiten las barras de voz.
 * Reproduce la grabación original tal cual: sin recortes ni procesamiento (el análisis es en paralelo).
 * @returns {{ pausar():void, destruir():void, elemento:HTMLElement }}
 */
// Solo una voz de bienvenida suena a la vez (Formulario_ANIA → Bienvenido a MOTUM, sin superponerse)
let vozActiva = null;

export function montarVozBienvenida(raiz, cfg, { onNivel, onBandas, onEspectro, onProgreso, onEstado, onAnalisis, textos = {} } = {}) {
  raiz.innerHTML = `
    <div class="bv-voz" data-estado="listo">
      <button type="button" class="bv-voz__boton">
        <svg class="bv-voz__anillo" viewBox="0 0 64 64" aria-hidden="true">
          <circle class="bv-voz__pista" cx="32" cy="32" r="29" />
          <circle class="bv-voz__avance" cx="32" cy="32" r="29" pathLength="100" />
        </svg>
        <span class="bv-voz__punto" aria-hidden="true"></span>
        <span class="bv-voz__icono"></span>
      </button>
      <span class="bv-voz__texto" aria-hidden="true">
        <strong data-voz-titulo></strong>
        <small data-voz-sub></small>
      </span>
      <span class="bv-voz__barras" aria-hidden="true">${'<i></i>'.repeat(7)}</span>
      <span class="bv-voz__volumen">
        <button type="button" class="bv-voz__sonido" aria-pressed="false" aria-label="Silenciar">${ICONO.sonido}</button>
        <label class="bv-voz__rango"><span class="visually-hidden">Volumen de la voz de Ania</span><input type="range" min="0" max="1" step="0.05" value="1" data-voz-volumen /></label>
      </span>
      <p class="visually-hidden" role="status" data-voz-anuncio></p>
    </div>`;
  const caja = raiz.querySelector('.bv-voz');
  const boton = caja.querySelector('.bv-voz__boton');
  const icono = caja.querySelector('.bv-voz__icono');
  const avance = caja.querySelector('.bv-voz__avance');
  const titulo = caja.querySelector('[data-voz-titulo]');
  const sub = caja.querySelector('[data-voz-sub]');
  const barras = [...caja.querySelectorAll('.bv-voz__barras i')];
  const btnSonido = caja.querySelector('.bv-voz__sonido');
  const rango = caja.querySelector('[data-voz-volumen]');
  const anuncio = caja.querySelector('[data-voz-anuncio]');

  let medio = null, ctx = null, analizador = null, raf = 0, preparado = false, estadoActual = 'listo', sinWebAudio = false, destruido = false;
  let quitarEspera = null;
  const datosT = new Uint8Array(1024), datosF = new Uint8Array(512);
  const duracion = () => (medio && Number.isFinite(medio.duration) ? medio.duration : cfg.duracion);
  const nombre = textos.nombre || 'la presentación de Ania';

  const TEXTOS = {
    listo: [textos.listo || 'Escucha a Ania', () => `${textos.sub || 'Su presentación'} · ${mmss(cfg.duracion)}`, ICONO_VOZ.play, `Escuchar ${nombre}`],
    bloqueado: [textos.bloqueado || 'Activa la voz de Ania', () => 'Tu navegador espera tu permiso para el sonido', ICONO_VOZ.play, `Activar el sonido y escuchar ${nombre}`],
    cargando: ['Ania va a hablar', () => 'Un momento…', ICONO_VOZ.pausa, `Pausar ${nombre}`],
    reproduciendo: [textos.hablando || 'Ania te está hablando', () => `${mmss(medio?.currentTime || 0)} / ${mmss(duracion())}`, ICONO_VOZ.pausa, `Pausar ${nombre}`],
    pausa: ['En pausa', () => 'Continuar escuchando', ICONO_VOZ.play, `Continuar ${nombre}`],
    fin: [textos.fin || '¿Quieres oírla otra vez?', () => 'Volver a escuchar', ICONO_VOZ.otraVez, `Volver a escuchar ${nombre}`],
    error: ['Voz no disponible', () => 'Puedes continuar sin audio', ICONO_VOZ.play, 'Voz no disponible'],
  };
  function pintar(e) {
    const [t, s, ic, etiqueta] = TEXTOS[e];
    caja.dataset.estado = e;
    titulo.textContent = t;
    sub.textContent = s();
    if (icono.dataset.ic !== e) { icono.innerHTML = ic; icono.dataset.ic = e; }
    boton.setAttribute('aria-label', etiqueta);
  }
  function estado(e) {
    if (e === estadoActual) return;
    estadoActual = e;
    pintar(e);
    if (e === 'reproduciendo') anuncio.textContent = `Reproduciendo ${nombre}.`;
    if (e === 'fin') anuncio.textContent = 'La voz terminó.';
    if (e === 'bloqueado') anuncio.textContent = 'El navegador bloqueó el sonido automático. Pulsa el botón de Ania para escucharla.';
    onEstado?.(e);
  }
  pintar('listo');

  function preparar(precargar = false) {
    if (preparado) return;
    preparado = true;
    medio = new Audio();
    medio.preload = precargar ? 'auto' : 'none';
    medio.src = cfg.src; // grabación original, sin procesar
    medio.volume = Number(rango.value);
    medio.addEventListener('timeupdate', () => {
      const d = duracion();
      if (d) {
        avance.style.strokeDasharray = `${Math.min(100, (medio.currentTime / d) * 100)} 100`;
        onProgreso?.({ valor: medio.currentTime / d, visible: true });
      }
      if (estadoActual === 'reproduciendo') sub.textContent = TEXTOS.reproduciendo[1]();
    });
    medio.addEventListener('playing', () => { estado('reproduciendo'); medir(); });
    medio.addEventListener('waiting', () => { if (!medio.paused) estado('cargando'); });
    medio.addEventListener('pause', () => { if (!medio.ended && estadoActual !== 'bloqueado') estado('pausa'); detener(); });
    medio.addEventListener('ended', () => {
      avance.style.strokeDasharray = '100 100';
      onProgreso?.({ valor: 1, visible: false });
      detener();
      estado('fin');
      if (vozActiva === control) vozActiva = null;
    });
    medio.addEventListener('error', () => { detener(); estado('error'); boton.disabled = true; });
  }

  // El analizador solo se conecta con un contexto de audio activo: si el contexto estuviera suspendido,
  // la voz quedaría en silencio. La señal llega al altavoz sin procesar; el analizador solo observa.
  function conectar() {
    if (analizador || sinWebAudio || !medio) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) throw new Error('Sin Web Audio');
      if (!ctx) ctx = new AC();
      if (ctx.state !== 'running') return;
      const fuente = ctx.createMediaElementSource(medio);
      analizador = ctx.createAnalyser();
      analizador.fftSize = 2048;
      analizador.smoothingTimeConstant = 0.6;
      fuente.connect(ctx.destination);
      fuente.connect(analizador);
      caja.dataset.analisis = 'si';
      onAnalisis?.(true);
      // V7: si el audio ya sonaba (reproducción automática o contexto reanudado), la medición empieza aquí;
      // antes el evento "playing" llegaba sin analizador y la voz no movía la visualización.
      if (!medio.paused && !medio.ended) medir();
    } catch {
      sinWebAudio = true;
      caja.dataset.analisis = 'no';
      onAnalisis?.(false);
    }
  }

  function medir() {
    cancelAnimationFrame(raf);
    if (!analizador) { onNivel?.(0); return; }
    const corte = (hz) => Math.round(hz / (ctx.sampleRate / 2) * datosF.length);
    const bandas = [90, 180, 320, 560, 950, 1600, 2700, 4800].map(corte);
    const bordes = Array.from({ length: 33 }, (_, i) => Math.max(1, corte(80 * Math.pow(100, i / 32))));
    const espectro = new Array(32).fill(0);
    const paso = () => {
      analizador.getByteTimeDomainData(datosT);
      let suma = 0;
      for (const v of datosT) suma += ((v - 128) / 128) ** 2;
      const nivel = Math.min(1, Math.sqrt(suma / datosT.length) * 4);
      onNivel?.(nivel);
      caja.style.setProperty('--nivel', nivel.toFixed(3));
      analizador.getByteFrequencyData(datosF);
      const b = [];
      for (let i = 0; i < 7; i++) {
        let s = 0;
        for (let j = bandas[i]; j < bandas[i + 1]; j++) s += datosF[j];
        b.push(Math.min(1, s / Math.max(1, bandas[i + 1] - bandas[i]) / 190));
      }
      onBandas?.(b);
      if (onEspectro) {
        for (let i = 0; i < 32; i++) {
          let s = 0, n = 0;
          for (let j = bordes[i]; j <= Math.max(bordes[i], bordes[i + 1] - 1); j++) { s += datosF[j]; n++; }
          espectro[i] = Math.min(1, Math.max(0, (s / n - 40) / 170));
        }
        onEspectro(espectro);
      }
      barras.forEach((el, i) => el.style.setProperty('--h', (0.18 + b[i] * 0.82).toFixed(3)));
      raf = requestAnimationFrame(paso);
    };
    paso();
  }
  function detener() {
    cancelAnimationFrame(raf);
    onNivel?.(0);
    onBandas?.(new Array(7).fill(0));
    onEspectro?.(new Array(32).fill(0));
    barras.forEach((el) => el.style.removeProperty('--h'));
    caja.style.removeProperty('--nivel');
  }

  // Reproducir desde una acción del visitante (clic, tecla): el contexto de audio se activa aquí mismo
  function reproducirConGesto() {
    if (destruido) return;
    preparar();
    cancelarEspera();
    if (vozActiva && vozActiva !== control) vozActiva.detener();
    vozActiva = control;
    conectar();
    if (ctx && ctx.state === 'suspended') ctx.resume().then(conectar).catch(() => {});
    if (medio.ended) medio.currentTime = 0;
    estado('cargando');
    medio.play().catch((e) => {
      if (e?.name === 'NotAllowedError') { estado('bloqueado'); esperarInteraccion(); }
      else if (e?.name !== 'AbortError') { detener(); estado('error'); }
    });
  }

  // Intento de reproducción automática al abrir. Si el navegador la bloquea (NotAllowedError), se ofrece
  // el control visible y se reanuda con la primera interacción válida. Nunca se usa una reproducción
  // silenciada para eludir la política del navegador.
  async function intentarAuto() {
    if (destruido) return;
    preparar(true);
    if (vozActiva && vozActiva !== control) vozActiva.detener();
    vozActiva = control;
    try {
      estado('cargando');
      await medio.play();
      conectar();
    } catch (e) {
      if (destruido) return;
      if (e?.name === 'NotAllowedError') { estado('bloqueado'); esperarInteraccion(); }
      else if (e?.name !== 'AbortError') { detener(); estado('error'); }
    }
  }
  function esperarInteraccion() {
    if (quitarEspera) return;
    const al = (ev) => {
      if (!ev.isTrusted || caja.contains(ev.target)) return; // el propio botón ya reproduce
      if (ev.type === 'keydown' && (ev.key === 'Escape' || ev.key === 'Tab' || ev.key === 'Shift')) return;
      if (estadoActual === 'bloqueado') reproducirConGesto();
      else cancelarEspera();
    };
    const tipos = ['click', 'keydown', 'touchend'];
    tipos.forEach((t) => document.addEventListener(t, al, true));
    quitarEspera = () => tipos.forEach((t) => document.removeEventListener(t, al, true));
  }
  function cancelarEspera() { quitarEspera?.(); quitarEspera = null; }

  boton.addEventListener('click', () => {
    preparar();
    if (estadoActual === 'bloqueado' || medio.paused || medio.ended) reproducirConGesto();
    else medio.pause();
  });
  btnSonido.addEventListener('click', () => {
    preparar();
    medio.muted = !medio.muted;
    btnSonido.innerHTML = medio.muted ? ICONO.silencio : ICONO.sonido;
    btnSonido.setAttribute('aria-pressed', String(medio.muted));
    btnSonido.setAttribute('aria-label', medio.muted ? 'Activar sonido' : 'Silenciar');
  });
  rango.addEventListener('input', () => {
    preparar();
    medio.volume = Number(rango.value);
    if (medio.muted && medio.volume > 0) btnSonido.click();
  });

  const control = {
    elemento: caja,
    get estado() { return estadoActual; },
    intentarAuto,
    reproducir: reproducirConGesto,
    pausar() { if (medio && !medio.paused) medio.pause(); },
    detener() {
      cancelarEspera();
      if (medio && !medio.paused) medio.pause();
      if (vozActiva === control) vozActiva = null;
    },
    destruir() {
      destruido = true;
      cancelarEspera();
      detener();
      if (vozActiva === control) vozActiva = null;
      if (medio) { medio.pause(); medio.removeAttribute('src'); medio.load(); }
      ctx?.close().catch(() => {});
      raiz.innerHTML = '';
    },
  };
  return control;
}
