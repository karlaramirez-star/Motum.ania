/**
 * <ania-presencia> · La presencia de Ania (Manual de marca Ania v1.0, p. 17–18).
 *
 * "El punto de la i es la presencia de Ania. Cuando habla con el operador, ese punto cobra
 * vida en pantalla como un círculo con halo y degradado azul."
 *
 * Estados oficiales: reposo · escuchando · pensando · hablando · alerta.
 * Estados de interfaz (derivados, mismos colores de marca): atencion · exito.
 *
 * Atributos:
 *   estado="reposo"        estado actual
 *   tamano="220"           lado en px CSS
 *   sigue-puntero          el núcleo mira hacia el puntero (atención)
 *   etiqueta="..."         texto accesible adicional
 * Propiedades: .estado, .nivel (0–1, p. ej. nivel de micrófono o de voz)
 * Evento: "estadocambio" { detail: { estado } }
 */

const ESTADOS = ['reposo', 'atencion', 'escuchando', 'pensando', 'hablando', 'alerta', 'exito'];
const NOMBRES = {
  reposo: 'en reposo',
  atencion: 'atenta',
  escuchando: 'escuchando',
  pensando: 'pensando',
  hablando: 'hablando',
  alerta: 'en alerta',
  exito: 'confirmando',
};

// Colores del núcleo [centro, medio, borde] (paleta Ania; ámbar solo para alerta)
const NUCLEO = {
  reposo: ['#FFFFFF', '#B4C5FF', '#2252E8'],
  atencion: ['#FFFFFF', '#C6D4FF', '#3D68F2'],
  escuchando: ['#F4FBFF', '#93CFFF', '#3C86F5'],
  pensando: ['#FCFAFF', '#CDBDFF', '#7559E0'],
  hablando: ['#FFFFFF', '#B4C5FF', '#2252E8'],
  alerta: ['#FFF7E8', '#FFC45E', '#E38B00'],
  exito: ['#FFFFFF', '#B4C5FF', '#2252E8'],
};

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const NUCLEO_RGB = Object.fromEntries(Object.entries(NUCLEO).map(([k, v]) => [k, v.map(hex)]));
const NUCLEO_VOZ_RGB = ['#C6D4FF', '#5B85FF', '#2D3A9E'].map(hex);
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const TAU = Math.PI * 2;

const mqReducido = typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

class AniaPresencia extends HTMLElement {
  static get observedAttributes() { return ['estado', 'tamano']; }

  constructor() {
    super();
    this._estado = 'reposo';
    this._nivel = 0;
    this._nivelSuave = 0;
    this._pesos = Object.fromEntries(ESTADOS.map((e) => [e, e === 'reposo' ? 1 : 0]));
    this._mirada = { x: 0, y: 0, tx: 0, ty: 0 };
    this._exitoInicio = 0;
    this._visible = false;
    this._t = 0;
    this._ultimo = 0;
    this._loop = this._loop.bind(this);
    this._onPuntero = this._onPuntero.bind(this);
  }

  connectedCallback() {
    if (!this._canvas) {
      this._canvas = document.createElement('canvas');
      this._canvas.setAttribute('aria-hidden', 'true');
      this.appendChild(this._canvas);
      this._ctx = this._canvas.getContext('2d');
    }
    this.setAttribute('role', 'img');
    this.classList.add('ania-presencia');
    if (this.hasAttribute('estado')) this._fijarEstado(this.getAttribute('estado'), true);
    this._medir();
    this._actualizarEtiqueta();
    this._io = new IntersectionObserver(([e]) => {
      this._visible = e.isIntersecting;
      if (this._visible) this._arrancar();
    }, { rootMargin: '80px' });
    this._io.observe(this);
    this._ro = new ResizeObserver(() => this._medir());
    this._ro.observe(this);
    if (this.hasAttribute('sigue-puntero')) window.addEventListener('pointermove', this._onPuntero, { passive: true });
    this._onVis = () => { if (!document.hidden) this._arrancar(); };
    document.addEventListener('visibilitychange', this._onVis);
    this._onMq = () => this._dibujar(0);
    mqReducido?.addEventListener?.('change', this._onMq);
  }

  disconnectedCallback() {
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    this._io?.disconnect();
    this._ro?.disconnect();
    window.removeEventListener('pointermove', this._onPuntero);
    document.removeEventListener('visibilitychange', this._onVis);
    mqReducido?.removeEventListener?.('change', this._onMq);
  }

  attributeChangedCallback(nombre, _ant, valor) {
    if (nombre === 'estado') this._fijarEstado(valor);
    if (nombre === 'tamano') this._medir();
  }

  get estado() { return this._estado; }
  set estado(v) { this.setAttribute('estado', v); }
  get nivel() { return this._nivel; }
  set nivel(v) { this._nivel = Math.max(0, Math.min(1, Number(v) || 0)); }
  /** Velocidad de mezcla entre estados (7 = normal; menor = más gradual). */
  set transicion(v) { this._vel = Math.max(0.5, Number(v) || 7); }

  _fijarEstado(valor, silencioso = false) {
    const e = ESTADOS.includes(valor) ? valor : 'reposo';
    if (e === this._estado && !silencioso) return;
    this._estado = e;
    if (e === 'exito') this._exitoInicio = performance.now();
    // Estado inicial (o movimiento reducido): se fija sin transición
    if (silencioso || this._reducido()) Object.keys(this._pesos).forEach((k) => (this._pesos[k] = k === e ? 1 : 0));
    this._actualizarEtiqueta();
    if (!silencioso) this.dispatchEvent(new CustomEvent('estadocambio', { detail: { estado: e }, bubbles: true }));
    this._arrancar();
  }

  _actualizarEtiqueta() {
    const extra = this.getAttribute('etiqueta');
    this.setAttribute('aria-label', `Presencia de Ania, ${NOMBRES[this._estado]}${extra ? `. ${extra}` : ''}`);
    this.dataset.estado = this._estado;
  }

  _reducido() { return !!mqReducido?.matches; }

  _medir() {
    if (!this._canvas) return;
    const base = parseFloat(this.getAttribute('tamano')) || 220;
    this.style.setProperty('--presencia-base', `${base}px`);
    const tam = Math.round(this.clientWidth) || base;
    if (tam === this._S && this._canvas.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this._S = tam;
    this._canvas.width = Math.round(tam * dpr);
    this._canvas.height = Math.round(tam * dpr);
    this._ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this._dibujar(0);
  }

  _onPuntero(ev) {
    const r = this.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const dx = ev.clientX - cx, dy = ev.clientY - cy;
    const d = Math.hypot(dx, dy) || 1;
    const alcance = Math.max(r.width * 2.2, 320);
    const f = Math.min(1, d / alcance);
    this._mirada.tx = (dx / d) * f;
    this._mirada.ty = (dy / d) * f;
    this._cerca = d < alcance * 0.6;
    this._arrancar();
  }

  _arrancar() {
    if (this._raf || !this.isConnected) return;
    if (this._reducido()) { this._dibujar(0); return; }
    this._ultimo = performance.now();
    this._raf = requestAnimationFrame(this._loop);
  }

  _loop(ahora) {
    this._raf = 0;
    if (!this._visible || document.hidden) return;
    const dt = Math.min(0.05, (ahora - this._ultimo) / 1000);
    this._ultimo = ahora;
    this._t += dt;
    this._dibujar(dt);
    this._raf = requestAnimationFrame(this._loop);
  }

  _dibujar(dt) {
    const ctx = this._ctx;
    if (!this.isConnected) return;
    const S = this._S || 220;
    if (!ctx) return;
    const reducido = this._reducido();
    const t = reducido ? 1.2 : this._t;
    const C = S / 2;
    const R = S * 0.17;

    // Pesos de mezcla entre estados (transiciones suaves)
    const objetivo = this._estado === 'reposo' && this._cerca && this.hasAttribute('sigue-puntero') ? 'atencion' : this._estado;
    const k = reducido ? 1 : 1 - Math.exp(-dt * (this._vel || 7));
    for (const e of ESTADOS) this._pesos[e] += ((e === objetivo ? 1 : 0) - this._pesos[e]) * k;
    const w = this._pesos;
    this._nivelSuave += (this._nivel - this._nivelSuave) * (reducido ? 1 : 1 - Math.exp(-dt * 14));
    const nivel = this._nivelSuave;
    const m = this._mirada;
    m.x += (m.tx - m.x) * (reducido ? 0 : 1 - Math.exp(-dt * 4));
    m.y += (m.ty - m.y) * (reducido ? 0 : 1 - Math.exp(-dt * 4));

    ctx.clearRect(0, 0, S, S);

    // Respiración (reposo: lenta; alerta: latido)
    const resp = Math.sin((t / 4.8) * TAU);
    const latido = (() => {
      const p = (t % 1.15) / 1.15;
      const b1 = Math.exp(-Math.pow((p - 0.08) / 0.05, 2));
      const b2 = Math.exp(-Math.pow((p - 0.28) / 0.06, 2)) * 0.6;
      return b1 + b2;
    })();

    // ---- Halo de presencia (reposo, atención, éxito, hablando tenue) ----
    // Atributo opcional nucleo-voz (bienvenida): al hablar el núcleo permanece y late con la voz
    const voz = this.hasAttribute('nucleo-voz');
    const wHalo = w.reposo + w.atencion + w.exito + w.hablando * (voz ? 1 : 0.35);
    if (wHalo > 0.01) {
      const s = 1 + resp * 0.035 + w.atencion * 0.05 + (voz ? nivel * 0.2 * w.hablando : 0);
      ctx.fillStyle = `rgba(45,58,158,${0.28 * wHalo})`;
      ctx.beginPath(); ctx.arc(C, C, R * 2.12 * s, 0, TAU); ctx.fill();
      ctx.fillStyle = `rgba(34,82,232,${(0.42 + w.atencion * 0.12) * wHalo})`;
      ctx.beginPath(); ctx.arc(C, C, R * 1.6 * (1 + resp * 0.025), 0, TAU); ctx.fill();
    }

    // ---- Ondas que se abren (escuchando) ----
    if (w.escuchando > 0.01) {
      const n = 3;
      for (let i = 0; i < n; i++) {
        const fase = reducido ? i / n : ((t * (0.38 + nivel * 0.5)) + i / n) % 1;
        const rad = R * (1.28 + fase * 1.45 + nivel * 0.25);
        const a = (1 - fase) * 0.75 * w.escuchando;
        ctx.strokeStyle = `rgba(150,175,255,${a})`;
        ctx.lineWidth = Math.max(1.2, R * 0.045);
        ctx.beginPath(); ctx.arc(C, C, rad, 0, TAU); ctx.stroke();
      }
    }

    // ---- Órbita (pensando) ----
    if (w.pensando > 0.01) {
      const ro = R * 1.75;
      ctx.save();
      ctx.setLineDash([2, 5]);
      ctx.strokeStyle = `rgba(160,160,240,${0.55 * w.pensando})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(C, C, ro, 0, TAU); ctx.stroke();
      ctx.restore();
      const puntos = [
        { f: 0, r: R * 0.16, c: '255,255,255' },
        { f: 0.36, r: R * 0.1, c: '150,170,255' },
        { f: 0.62, r: R * 0.12, c: '189,186,240' },
      ];
      for (const p of puntos) {
        const ang = -Math.PI / 2 + (t * 0.9 + p.f) * TAU;
        ctx.fillStyle = `rgba(${p.c},${w.pensando})`;
        ctx.beginPath(); ctx.arc(C + Math.cos(ang) * ro, C + Math.sin(ang) * ro, p.r, 0, TAU); ctx.fill();
      }
    }

    // ---- Alerta: anillos ámbar que laten ----
    if (w.alerta > 0.01) {
      const s = 1 + latido * 0.06;
      ctx.strokeStyle = `rgba(120,96,70,${0.8 * w.alerta})`;
      ctx.lineWidth = Math.max(1.2, R * 0.04);
      ctx.beginPath(); ctx.arc(C, C, R * 1.95 * (1 + latido * 0.04), 0, TAU); ctx.stroke();
      ctx.strokeStyle = `rgba(245,165,36,${w.alerta})`;
      ctx.lineWidth = Math.max(1.6, R * 0.075);
      ctx.beginPath(); ctx.arc(C, C, R * 1.42 * s, 0, TAU); ctx.stroke();
      ctx.fillStyle = `rgba(245,165,36,${0.18 * latido * w.alerta})`;
      ctx.beginPath(); ctx.arc(C, C, R * 2.2, 0, TAU); ctx.fill();
    }

    // ---- Núcleo (degradado radial; mezcla de colores por estado) ----
    const pulsoVoz = nivel > 0.02 ? nivel : reducido ? 0.4 : 0.35 + 0.25 * Math.sin(t * 6.1) * Math.sin(t * 2.3 + 1);
    const escalaNucleo = voz ? 1 - w.hablando * (0.28 - pulsoVoz * 0.3) : 1 - w.hablando * 0.92;
    if (escalaNucleo > 0.02) {
      const cols = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      let suma = 0;
      for (const e of ESTADOS) {
        if (w[e] < 0.001) continue;
        suma += w[e];
        const paleta = voz && e === 'hablando' ? NUCLEO_VOZ_RGB : NUCLEO_RGB[e];
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) cols[i][j] += paleta[i][j] * w[e];
      }
      if (suma > 0) cols.forEach((c) => c.forEach((_, j) => (c[j] /= suma)));
      const latidoNucleo = 1 + latido * 0.05 * w.alerta;
      const rr = R * escalaNucleo * (1 + resp * 0.02 * (w.reposo + w.atencion)) * latidoNucleo * (1 + nivel * 0.06 * w.escuchando);
      const ox = m.x * R * 0.32, oy = m.y * R * 0.32;
      const g = ctx.createRadialGradient(C + ox, C + oy, 0, C, C, rr);
      g.addColorStop(0, rgba(cols[0], 1));
      g.addColorStop(0.5, rgba(cols[1], 1));
      g.addColorStop(1, rgba(cols[2], 1));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(C, C, rr, 0, TAU); ctx.fill();
    }

    // ---- Barras de voz (hablando) ----
    if (w.hablando > 0.01) {
      const patron = [0.36, 0.56, 0.8, 1, 0.8, 0.56, 0.36];
      const colores = ['111,139,255', '169,186,255', '226,232,255', '255,255,255', '226,232,255', '169,186,255', '111,139,255'];
      const ancho = R * 0.2, sep = R * 0.33, alto = R * (voz ? 1.5 : 2.0);
      patron.forEach((base, i) => {
        const ruido = reducido ? 0.8 : 0.55 + 0.45 * Math.abs(Math.sin(t * (5.2 + i * 0.9) + i * 1.7) * Math.cos(t * 2.3 + i));
        const amp = nivel > 0.02 ? 0.35 + nivel * 0.9 * (0.6 + 0.4 * ruido) : ruido;
        const h = Math.max(ancho, alto * base * amp) * w.hablando;
        const x = C + (i - 3) * sep - ancho / 2;
        ctx.fillStyle = `rgba(${colores[i]},${w.hablando})`;
        this._barra(ctx, x, C - h / 2, ancho, h, ancho / 2);
      });
    }

    // ---- Éxito: el anillo se cierra y aparece la confirmación ----
    if (w.exito > 0.01) {
      const p = reducido ? 1 : Math.min(1, (performance.now() - this._exitoInicio) / 750);
      const e = 1 - Math.pow(1 - p, 3);
      ctx.strokeStyle = `rgba(160,185,255,${w.exito})`;
      ctx.lineWidth = Math.max(1.6, R * 0.07);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(C, C, R * 1.95, -Math.PI / 2, -Math.PI / 2 + TAU * e); ctx.stroke();
      const pc = Math.max(0, Math.min(1, (p - 0.35) / 0.5));
      if (pc > 0) {
        ctx.strokeStyle = `rgba(34,82,232,${w.exito})`;
        ctx.lineWidth = Math.max(1.8, R * 0.13);
        ctx.lineJoin = 'round';
        const a = [C - R * 0.38, C + R * 0.02], b = [C - R * 0.08, C + R * 0.3], c = [C + R * 0.42, C - R * 0.28];
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        const l1 = Math.min(1, pc * 2);
        ctx.lineTo(a[0] + (b[0] - a[0]) * l1, a[1] + (b[1] - a[1]) * l1);
        if (pc > 0.5) {
          const l2 = (pc - 0.5) * 2;
          ctx.lineTo(b[0] + (c[0] - b[0]) * l2, b[1] + (c[1] - b[1]) * l2);
        }
        ctx.stroke();
      }
    }
  }

  _barra(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.fill();
  }
}

if (typeof window !== 'undefined' && !customElements.get('ania-presencia')) {
  customElements.define('ania-presencia', AniaPresencia);
}

export { AniaPresencia, ESTADOS };
