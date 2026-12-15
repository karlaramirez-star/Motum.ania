/**
 * Voz de Ania (salida de audio).
 *
 * Arquitectura segura: el navegador NUNCA recibe la clave de ElevenLabs. La síntesis se pide a
 * un servicio propio (proxy) que guarda la clave como secreto del servidor y responde audio/mpeg.
 * Ver servicios/ania-voz/README.md.
 *
 * Configuración en compilación: VITE_ANIA_VOZ_URL=https://…/voz  (URL pública del proxy).
 * Si no está configurada, la voz queda "pendiente" y la interfaz lo indica sin simular audio.
 */
const URL_VOZ = (import.meta.env?.VITE_ANIA_VOZ_URL || '').trim();

export const vozConfigurada = () => Boolean(URL_VOZ);

let ctxAudio = null;

/**
 * Reproduce un texto con la voz de Ania.
 * @param {string} texto
 * @param {{ onNivel?: (n:number)=>void, signal?: AbortSignal }} op
 * @returns {Promise<boolean>} true si se reprodujo audio real.
 */
export async function hablar(texto, { onNivel, signal } = {}) {
  if (!URL_VOZ) return false;
  const r = await fetch(URL_VOZ, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ texto }),
    signal,
  });
  if (!r.ok) throw new Error(`Servicio de voz: HTTP ${r.status}`);
  const blob = await r.blob();
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  ctxAudio = ctxAudio || new (window.AudioContext || window.webkitAudioContext)();
  if (ctxAudio.state === 'suspended') await ctxAudio.resume();
  const fuente = ctxAudio.createMediaElementSource(audio);
  const analizador = ctxAudio.createAnalyser();
  analizador.fftSize = 512;
  fuente.connect(analizador);
  analizador.connect(ctxAudio.destination);
  const datos = new Uint8Array(analizador.fftSize);
  let raf = 0;
  const medir = () => {
    analizador.getByteTimeDomainData(datos);
    let suma = 0;
    for (const v of datos) suma += ((v - 128) / 128) ** 2;
    onNivel?.(Math.min(1, Math.sqrt(suma / datos.length) * 4));
    raf = requestAnimationFrame(medir);
  };
  return new Promise((resolve, reject) => {
    const terminar = (ok) => {
      cancelAnimationFrame(raf);
      onNivel?.(0);
      URL.revokeObjectURL(url);
      fuente.disconnect();
      ok === true ? resolve(true) : reject(ok);
    };
    audio.addEventListener('ended', () => terminar(true), { once: true });
    audio.addEventListener('error', () => terminar(new Error('No se pudo reproducir la voz')), { once: true });
    signal?.addEventListener('abort', () => { audio.pause(); terminar(true); }, { once: true });
    audio.play().then(() => { raf = requestAnimationFrame(medir); }).catch(terminar);
  });
}
