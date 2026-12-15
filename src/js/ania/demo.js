/**
 * Demostración interactiva "Habla con Ania".
 *
 * Recorre los estados de la presencia con diálogos tomados del manual de voz de Ania
 * (Manual de marca v1.0, p. 19–20). Es una demostración guiada: no se conecta a unidades,
 * rutas ni centros de monitoreo reales, y así se indica en la interfaz.
 *
 * Marcado esperado dentro de [data-ania-demo]:
 *   <ania-presencia>                    presencia
 *   [data-demo-dialogo]                 lista del diálogo (aria-live)
 *   [data-demo-estado]                  línea de estado (aria-live)
 *   [data-escenario="clave"]            botones de escenarios
 *   [data-demo-mic]                     botón de micrófono (opcional)
 *   [data-demo-voz]                     indicador de voz
 */
import './presencia.js';
import { hablar, vozConfigurada } from './voz.js';
import { escuchar, microfonoDisponible, reconocimientoDisponible } from './escucha.js';

export const ESCENARIOS = {
  trafico: {
    titulo: 'Tráfico adelante',
    contexto: 'Unidad en ruta · datos ficticios',
    pasos: [
      { estado: 'pensando', aviso: 'Ania analiza los eventos de la ruta…', ms: 1300 },
      { quien: 'ania', estado: 'hablando', texto: 'Hay tráfico denso adelante. Te propongo una ruta alterna.' },
      { quien: 'operador', estado: 'escuchando', texto: 'Sí, cámbiala.' },
      { estado: 'pensando', aviso: 'Ania actualiza la ruta…', ms: 1000 },
      { quien: 'ania', estado: 'exito', texto: 'Listo, ruta actualizada.' },
    ],
  },
  colision: {
    titulo: 'Riesgo de colisión',
    contexto: 'Cámara en cabina · datos ficticios',
    pasos: [
      { estado: 'pensando', aviso: 'Ania detecta un riesgo en el camino…', ms: 900 },
      { quien: 'ania', estado: 'alerta', texto: 'Riesgo de colisión adelante. Reduce la velocidad.' },
      { quien: 'operador', estado: 'escuchando', texto: 'Enterado, ya reduje.' },
      { quien: 'ania', estado: 'exito', texto: 'Listo, ya avisé a tráfico.' },
    ],
  },
  pregunta: {
    titulo: 'Una pregunta del operador',
    contexto: 'Conversación en cabina · datos ficticios',
    pasos: [
      { quien: 'operador', estado: 'escuchando', texto: 'Oye, Ania, ¿ya confirmaron mi siguiente descarga?' },
      { estado: 'pensando', aviso: 'Ania busca el dato…', ms: 1300 },
      { quien: 'ania', estado: 'hablando', texto: 'Todavía no tengo ese dato. Te aviso en cuanto lo tenga.' },
    ],
  },
};

const espera = (ms, signal) => new Promise((res, rej) => {
  const t = setTimeout(res, ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); rej(new DOMException('Cancelado', 'AbortError')); }, { once: true });
});

const reducido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function montarDemo(raiz) {
  if (!raiz || raiz.__demo) return raiz?.__demo;
  const presencia = raiz.querySelector('ania-presencia');
  const dialogo = raiz.querySelector('[data-demo-dialogo]');
  const estadoEl = raiz.querySelector('[data-demo-estado]');
  const vozEl = raiz.querySelector('[data-demo-voz]');
  const micBtn = raiz.querySelector('[data-demo-mic]');
  const botones = [...raiz.querySelectorAll('[data-escenario]')];
  let control = null;
  let escuchaActiva = null;

  if (vozEl) {
    vozEl.dataset.voz = vozConfigurada() ? 'conectada' : 'pendiente';
    vozEl.textContent = vozConfigurada() ? 'Voz de Ania activa' : 'Voz: pendiente de conexión';
    vozEl.title = vozConfigurada()
      ? 'La voz se genera con el servicio de voz configurado.'
      : 'La voz de Ania (ElevenLabs) se activará al conectar el servicio seguro de voz. Mientras tanto, la demostración se muestra en texto.';
  }
  if (micBtn && !microfonoDisponible()) micBtn.hidden = true;

  const fijar = (estado) => { if (presencia) presencia.estado = estado; raiz.dataset.estado = estado; };
  const aviso = (t) => { if (estadoEl) estadoEl.textContent = t; };

  const agregar = (quien, texto) => {
    const li = document.createElement('li');
    li.className = `demo-msg demo-msg--${quien}`;
    li.innerHTML = `<span class="demo-msg__quien">${quien === 'ania' ? 'Ania' : 'Operador'}</span><p></p>`;
    dialogo.appendChild(li);
    const p = li.querySelector('p');
    requestAnimationFrame(() => li.classList.add('is-visible'));
    dialogo.scrollTo?.({ top: dialogo.scrollHeight, behavior: reducido() ? 'auto' : 'smooth' });
    return p;
  };

  const escribir = async (p, texto, signal, porPalabra = 85) => {
    if (reducido()) { p.textContent = texto; return; }
    const palabras = texto.split(' ');
    for (let i = 0; i < palabras.length; i++) {
      p.textContent = palabras.slice(0, i + 1).join(' ');
      await espera(porPalabra, signal);
    }
  };

  const decir = async (texto, signal) => {
    if (vozConfigurada()) {
      try {
        await hablar(texto, { signal, onNivel: (n) => { if (presencia) presencia.nivel = n; } });
        return;
      } catch (err) {
        if (err.name === 'AbortError') throw err;
        console.warn('[Ania] Voz no disponible:', err);
      }
    }
    await espera(Math.max(1400, texto.length * 55), signal);
  };

  async function reproducir(clave) {
    const esc = ESCENARIOS[clave];
    if (!esc) return;
    control?.abort();
    escuchaActiva?.detener();
    control = new AbortController();
    const { signal } = control;
    botones.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.escenario === clave)));
    raiz.classList.add('is-activa');
    dialogo.innerHTML = '';
    aviso(`${esc.titulo} · ${esc.contexto}`);
    try {
      fijar('atencion');
      await espera(350, signal);
      for (const paso of esc.pasos) {
        fijar(paso.estado);
        if (paso.aviso) aviso(paso.aviso);
        if (!paso.quien) { await espera(paso.ms || 1000, signal); continue; }
        const p = agregar(paso.quien, paso.texto);
        if (paso.quien === 'ania') {
          const escritura = escribir(p, paso.texto, signal);
          await Promise.all([escritura, decir(paso.texto, signal)]);
          if (paso.estado === 'exito') { aviso('Acción confirmada.'); await espera(1600, signal); }
          else await espera(500, signal);
        } else {
          if (presencia) presencia.nivel = 0.5;
          await escribir(p, paso.texto, signal, 120);
          if (presencia) presencia.nivel = 0;
          await espera(450, signal);
        }
      }
      fijar('reposo');
      aviso('Ania sigue atenta. Elige otra situación o pregúntale con tu voz.');
    } catch (err) {
      if (err.name !== 'AbortError') console.error(err);
    } finally {
      if (presencia) presencia.nivel = 0;
    }
  }

  async function escucharMicrofono() {
    control?.abort();
    if (escuchaActiva) { escuchaActiva.detener(); return; }
    control = new AbortController();
    const { signal } = control;
    dialogo.innerHTML = '';
    botones.forEach((b) => b.setAttribute('aria-pressed', 'false'));
    raiz.classList.add('is-activa');
    let p = null;
    try {
      micBtn?.setAttribute('aria-pressed', 'true');
      fijar('escuchando');
      aviso(reconocimientoDisponible() ? 'Te escucho. Habla con naturalidad…' : 'Te escucho. Tu navegador no transcribe voz; Ania solo reacciona al sonido.');
      escuchaActiva = await escuchar({
        onNivel: (n) => { if (presencia) presencia.nivel = n; },
        onTexto: (t) => { if (!p) p = agregar('operador', ''); p.textContent = t; },
      });
      const texto = await escuchaActiva.terminado;
      escuchaActiva = null;
      micBtn?.setAttribute('aria-pressed', 'false');
      if (!p) p = agregar('operador', texto || '(sin transcripción)');
      fijar('pensando');
      aviso('Ania procesa lo que dijiste…');
      await espera(1200, signal);
      const t = (texto || '').toLowerCase();
      let respuesta = 'Todavía no tengo ese dato. Te aviso en cuanto lo tenga.';
      let estado = 'hablando';
      if (/(tr[aá]fico|ruta|desv[ií]o)/.test(t)) respuesta = 'Hay tráfico denso adelante. Te propongo una ruta alterna.';
      else if (/(choque|colisi[oó]n|fren|accidente)/.test(t)) { respuesta = 'Riesgo de colisión adelante. Reduce la velocidad.'; estado = 'alerta'; }
      fijar(estado);
      const pa = agregar('ania', '');
      await Promise.all([escribir(pa, respuesta, signal), decir(respuesta, signal)]);
      await espera(600, signal);
      fijar('reposo');
      aviso('Esto es una demostración: Ania respondió con frases de ejemplo de su manual de voz.');
    } catch (err) {
      escuchaActiva = null;
      micBtn?.setAttribute('aria-pressed', 'false');
      if (err.name === 'AbortError') return;
      fijar('reposo');
      aviso(err.name === 'NotAllowedError' ? 'Sin permiso de micrófono. Puedes elegir una situación de ejemplo.' : 'No fue posible usar el micrófono. Puedes elegir una situación de ejemplo.');
    }
  }

  botones.forEach((b) => b.addEventListener('click', () => reproducir(b.dataset.escenario)));
  micBtn?.addEventListener('click', escucharMicrofono);

  const api = { reproducir, escuchar: escucharMicrofono, detener: () => { control?.abort(); escuchaActiva?.detener(); fijar('reposo'); } };
  raiz.__demo = api;
  return api;
}
