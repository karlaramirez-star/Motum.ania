/**
 * Escucha de Ania (entrada de voz), siempre por activación voluntaria del usuario.
 * - Nivel real del micrófono (Web Audio) para animar el estado "escuchando".
 * - Transcripción con la API de reconocimiento de voz del navegador cuando está disponible.
 * Nada se envía a servidores de Motum: el audio no se graba ni se almacena.
 */

export const reconocimientoDisponible = () =>
  typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

export const microfonoDisponible = () =>
  typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);

/**
 * @param {{ onNivel?:(n:number)=>void, onTexto?:(t:string, final:boolean)=>void, maxMs?:number }} op
 * @returns {Promise<{ detener: () => void, terminado: Promise<string> }>}
 */
export async function escuchar({ onNivel, onTexto, maxMs = 7000 } = {}) {
  const flujo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = new Ctx();
  const fuente = ctx.createMediaStreamSource(flujo);
  const analizador = ctx.createAnalyser();
  analizador.fftSize = 1024;
  fuente.connect(analizador);
  const datos = new Uint8Array(analizador.fftSize);
  let raf = 0;
  const medir = () => {
    analizador.getByteTimeDomainData(datos);
    let suma = 0;
    for (const v of datos) suma += ((v - 128) / 128) ** 2;
    onNivel?.(Math.min(1, Math.sqrt(suma / datos.length) * 5));
    raf = requestAnimationFrame(medir);
  };
  raf = requestAnimationFrame(medir);

  let textoFinal = '';
  let reconocedor = null;
  let resolver;
  const terminado = new Promise((r) => (resolver = r));
  let cerrado = false;

  const detener = () => {
    if (cerrado) return;
    cerrado = true;
    cancelAnimationFrame(raf);
    onNivel?.(0);
    try { reconocedor?.stop(); } catch { /* ya detenido */ }
    flujo.getTracks().forEach((t) => t.stop());
    ctx.close().catch(() => {});
    clearTimeout(limite);
    resolver(textoFinal.trim());
  };

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR) {
    reconocedor = new SR();
    reconocedor.lang = 'es-MX';
    reconocedor.interimResults = true;
    reconocedor.continuous = false;
    reconocedor.onresult = (ev) => {
      let parcial = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const r = ev.results[i];
        if (r.isFinal) textoFinal += r[0].transcript;
        else parcial += r[0].transcript;
      }
      onTexto?.((textoFinal + ' ' + parcial).trim(), false);
    };
    reconocedor.onend = () => detener();
    reconocedor.onerror = () => detener();
    try { reconocedor.start(); } catch { /* sin reconocimiento */ }
  }
  const limite = setTimeout(detener, maxMs);
  return { detener, terminado };
}
