/**
 * Ania by Motum — Widget flotante
 *
 * V8: el sitio ya no carga este componente (se retiró el chat flotante global). Se conserva el código como
 * referencia; ningún módulo lo importa, por eso tampoco entra al build ni se monta solo.
 * Archivo: /src/js/ania-widget.js
 *
 * Uso:
 *   import initAniaWidget from './ania-widget.js';
 *   const widget = initAniaWidget({
 *     greeting: 'Hola, soy Ania. ¿En qué te ayudo?',
 *     logoSrc: '/public/imagenes/logo-ania.png',
 *     logoCandidates: ['/imagenes/logo-ania.png'],
 *     idleAttentionDelay: 5000,
 *     listenPulseDuration: 6500,
 *     thinkPulseDuration: 5500,
 *     speakPulseDuration: 6500,
 *     onSendMessage: async (text, api) => 'Respuesta de Ania',
 *   });
 *   widget.setState('speaking'); // 'idle' | 'listening' | 'thinking' | 'speaking' | 'alert'
 *
 * Auto-montaje de respaldo: si no se llama a initAniaWidget(), se monta solo al cargar.
 * Para desactivarlo: window.__ANIA_WIDGET_DISABLE_AUTOINIT__ = true
 */

var P = {
  lavanda: '#BDBAF0',
  violeta: '#3B2885',
  azul: '#2252E8',
  indigo: '#6170D0',
  profundo: '#2D3A9E',
  medianoche: '#0B1A4A',
  niebla: '#F3F5FA',
  pizarra: '#34405C',
};
function rgb(h) {
  var n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function ra(c, a) {
  return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
}
function rg(h, a) {
  return ra(rgb(h), a);
}
var BTN = 84,
  PAD = 34,
  SZ = BTN + PAD * 2,
  C = SZ / 2,
  CORE = 34,
  RING = 38,
  MAXR = C - 1,
  TAU = Math.PI * 2;
function rand(a, b) {
  return a + Math.random() * (b - a);
}
function sgn(p) {
  return Math.random() < (p || 0.5) ? 1 : -1;
}

var css =
  '.ania-widget{position:fixed;right:' +
  PAD +
  'px;bottom:' +
  PAD +
  'px;z-index:2147483000;width:' +
  BTN +
  'px;height:' +
  BTN +
  'px;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:' +
  P.pizarra +
  '}' +
  '.ania-widget *{box-sizing:border-box}' +
  '.ania-widget .ania-fab{position:relative!important;display:block!important;width:' +
  BTN +
  'px!important;height:' +
  BTN +
  'px!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;border-radius:50%!important;background:transparent!important;box-shadow:none!important;text-align:center!important}' +
  '.ania-widget .ania-canvas{position:absolute!important;display:block!important;left:-' +
  PAD +
  'px!important;top:-' +
  PAD +
  'px!important;right:auto!important;bottom:auto!important;width:' +
  SZ +
  'px!important;height:' +
  SZ +
  'px!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;transform:none!important;filter:blur(.85px)!important}' +
  '.ania-widget .ania-logo{position:absolute!important;left:50%!important;top:50%!important;right:auto!important;bottom:auto!important;width:38px!important;height:auto!important;min-width:0!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;transform:translate(-50%,-50%)!important}' +
  '.ania-fab{position:relative;display:block;width:' +
  BTN +
  'px;height:' +
  BTN +
  'px;padding:0;border:0;border-radius:50%;background:transparent;cursor:pointer;transition:transform .25s}' +
  '.ania-fab:hover{transform:scale(1.04)}.ania-fab:focus-visible{outline:2px solid ' +
  P.niebla +
  ';outline-offset:5px}' +
  '.ania-canvas{position:absolute;left:-' +
  PAD +
  'px;top:-' +
  PAD +
  'px;width:' +
  SZ +
  'px;height:' +
  SZ +
  'px;pointer-events:none;filter:blur(.85px)}' +
  '.ania-logo{position:absolute;left:50%;top:50%;width:38px;height:auto;transform:translate(-50%,-50%);object-fit:contain;pointer-events:none;filter:drop-shadow(0 2px 6px ' +
  rg(P.medianoche, 0.35) +
  ')}' +
  '.ania-fb{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);line-height:0;filter:drop-shadow(0 2px 6px ' +
  rg(P.medianoche, 0.35) +
  ');color:' +
  P.medianoche +
  ';font-weight:700;font-size:20px;letter-spacing:.01em;pointer-events:none;text-shadow:0 0 8px ' +
  rg(P.niebla, 0.9) +
  '}' +
  '.ania-widget .ania-bubble{position:absolute!important;right:' +
  (BTN + 24) +
  'px!important;top:50%!important;left:auto!important;bottom:auto!important;width:max-content!important;max-width:min(265px,calc(100vw - ' +
  (BTN + PAD + 36) +
  'px))!important;padding:8px 14px!important;border-radius:14px!important;background:linear-gradient(135deg,' +
  P.niebla +
  ',' +
  rg(P.lavanda, 0.32) +
  ')!important;color:' +
  P.medianoche +
  '!important;border:1px solid ' +
  rg(P.violeta, 0.35) +
  '!important;font-size:12px!important;font-weight:500!important;line-height:1.35!important;white-space:normal!important;word-break:normal!important;overflow-wrap:break-word!important;text-align:left!important;box-shadow:0 10px 24px -8px ' +
  rg(P.medianoche, 0.28) +
  ',0 0 0 1px ' +
  rg(P.lavanda, 0.55) +
  '!important;pointer-events:none!important;opacity:0;transform:translate(8px,-50%)!important;transition:opacity .24s,transform .24s}' +
  '.ania-widget .ania-bubble.show{opacity:1!important;transform:translate(0,-50%)!important}' +
  '[hidden]{display:none!important}' +
  '.ania-widget .ania-panel{position:absolute!important;right:0!important;left:auto!important;top:auto!important;bottom:' +
  (BTN + 18) +
  'px!important;width:min(370px,calc(100vw - 40px))!important;height:min(520px,calc(100vh - 160px))!important;display:flex!important;flex-direction:column!important;overflow:hidden!important;background:' +
  P.niebla +
  '!important;color:' +
  P.pizarra +
  '!important;border-radius:20px!important;box-shadow:0 24px 60px -12px ' +
  rg(P.medianoche, 0.55) +
  ',0 0 0 1px ' +
  rg(P.violeta, 0.35) +
  '!important;opacity:0;visibility:hidden;transform:translateY(12px) scale(.98)!important;transform-origin:bottom right!important;transition:opacity .22s,transform .22s,visibility 0s linear .22s}' +
  '.ania-widget .ania-panel.open{opacity:1!important;visibility:visible!important;transform:none!important;transition:opacity .22s,transform .22s,visibility 0s}' +
  '.ania-widget .ania-head{display:flex!important;align-items:center!important;gap:10px!important;padding:14px 14px 14px 16px!important;background:linear-gradient(135deg,' +
  P.medianoche +
  ',' +
  P.violeta +
  ' 58%,' +
  P.profundo +
  ')!important;color:' +
  P.niebla +
  '!important;border-bottom:1px solid ' +
  rg(P.lavanda, 0.25) +
  '!important}' +
  '.ania-widget .ania-head .t{flex:1!important;line-height:1.2!important;background:transparent!important;color:' +
  P.niebla +
  '!important}.ania-widget .ania-head strong{display:block!important;font-size:15px!important;color:' +
  P.niebla +
  '!important}.ania-widget .ania-head span{font-size:12px!important;color:' +
  P.lavanda +
  '!important}' +
  '.ania-widget .ania-x{width:32px!important;height:32px!important;display:grid!important;place-items:center!important;border:0!important;border-radius:50%!important;background:transparent!important;color:' +
  P.niebla +
  '!important;cursor:pointer!important}.ania-widget .ania-x:hover{background:' +
  rg(P.lavanda, 0.22) +
  '!important}' +
  '.ania-widget .ania-msgs{flex:1!important;overflow-y:auto!important;padding:16px!important;display:flex!important;flex-direction:column!important;gap:10px!important;background:' +
  P.niebla +
  '!important}' +
  '.ania-widget .ania-m{max-width:84%!important;padding:10px 13px!important;border-radius:16px!important;font-size:14px!important;line-height:1.45!important;white-space:pre-wrap!important;overflow-wrap:anywhere!important}' +
  '.ania-widget .ania-m.bot{align-self:flex-start!important;background:' +
  rg(P.lavanda, 0.42) +
  '!important;color:' +
  P.medianoche +
  '!important;border:1px solid ' +
  rg(P.indigo, 0.25) +
  '!important;border-bottom-left-radius:5px!important}' +
  '.ania-widget .ania-m.user{align-self:flex-end!important;background:' +
  P.violeta +
  '!important;color:' +
  P.niebla +
  '!important;border-bottom-right-radius:5px!important}' +
  '.ania-widget .ania-m.alert{align-self:stretch!important;max-width:100%!important;font-size:13px!important;color:' +
  P.medianoche +
  '!important;background:' +
  rg(P.lavanda, 0.35) +
  '!important;border:1px solid ' +
  P.violeta +
  '!important;border-radius:12px!important}' +
  '.ania-widget .ania-form{display:flex!important;gap:8px!important;align-items:center!important;padding:12px!important;border-top:1px solid ' +
  rg(P.lavanda, 0.65) +
  '!important;background:' +
  P.niebla +
  '!important}' +
  '.ania-widget .ania-in{flex:1!important;min-width:0!important;padding:11px 14px!important;font:inherit!important;font-size:14px!important;color:' +
  P.pizarra +
  '!important;background:#FFFFFF!important;border:1px solid ' +
  rg(P.indigo, 0.55) +
  '!important;border-radius:999px!important;outline:none!important}' +
  '.ania-widget .ania-in:focus{border-color:' +
  P.violeta +
  '!important;box-shadow:0 0 0 3px ' +
  rg(P.lavanda, 0.65) +
  '!important}' +
  '.ania-widget .ania-send{width:42px!important;height:42px!important;display:grid!important;place-items:center!important;border:0!important;border-radius:50%!important;background:' +
  P.violeta +
  '!important;color:' +
  P.niebla +
  '!important;cursor:pointer!important}.ania-widget .ania-send:hover{background:' +
  P.medianoche +
  '!important}' +
  '@media(max-width:480px){.ania-widget{right:12px;bottom:12px}.ania-widget .ania-fab{transform:scale(.72)!important;transform-origin:100% 100%!important}}' +
  '@media(prefers-reduced-motion:reduce){.ania-fab,.ania-panel,.ania-panel.open,.ania-bubble{transition:none}.ania-fab:hover{transform:none}}';
function injectStyles() {
  if (document.getElementById('ania-widget-styles')) return;
  var st = document.createElement('style');
  st.id = 'ania-widget-styles';
  st.textContent = css;
  document.head.appendChild(st);
}

var STATE_CFG = {
  idle: {
    speed: 0.55,
    breath: 0.7,
    waveAmp: 0.95,
    waveAlpha: 0.05,
    haloBoost: 0.0,
    listenTarget: 0,
    thinkTarget: 0,
    speakTarget: 0,
    caption: '',
  },
  listening: {
    speed: 0.72,
    breath: 1.25,
    waveAmp: 1.0,
    waveAlpha: 0.11,
    haloBoost: 0.1,
    listenTarget: 1,
    thinkTarget: 0,
    speakTarget: 0,
    caption: 'Atenta a lo que quieras hacer.',
  },
  thinking: {
    speed: 0.75,
    breath: 1.0,
    waveAmp: 1.0,
    waveAlpha: 0.08,
    haloBoost: 0.12,
    listenTarget: 0,
    thinkTarget: 1,
    speakTarget: 0,
    caption: 'Buscando opciones para ti.',
  },
  speaking: {
    speed: 0.78,
    breath: 1.0,
    waveAmp: 1.0,
    waveAlpha: 0.08,
    haloBoost: 0.1,
    listenTarget: 0,
    thinkTarget: 0,
    speakTarget: 1,
    caption: 'Disponible para tus ideas',
  },
  alert: {
    speed: 0.75,
    breath: 1.2,
    waveAmp: 1.1,
    waveAlpha: 0.09,
    haloBoost: 0.14,
    listenTarget: 0,
    thinkTarget: 0,
    speakTarget: 0,
    caption: '',
  },
};

function plasma(cv) {
  var ctx = cv.getContext('2d'),
    dpr = 1,
    raf = 0,
    run = false,
    last = 0,
    sm = 0,
    time = 0,
    state = 'idle',
    mood = {
      speed: STATE_CFG.idle.speed,
      breath: STATE_CFG.idle.breath,
      waveAmp: STATE_CFG.idle.waveAmp,
      waveAlpha: STATE_CFG.idle.waveAlpha,
      haloBoost: STATE_CFG.idle.haloBoost,
      listenMix: 0,
      thinkMix: 0,
      speakMix: 0,
    };
  var cN = rgb(P.profundo),
    cL = rgb(P.lavanda),
    cV = rgb(P.violeta),
    cI = rgb(P.indigo),
    cB = rgb(P.niebla),
    conic = typeof ctx.createConicGradient === 'function';
  var rb = [],
    i;
  for (i = 0; i < 6; i++)
    rb.push({
      rx: RING + rand(-3.5, 4.5),
      e: 1,
      tilt: rand(0, TAU),
      tw: 0.1 * sgn(),
      a1: rand(0.9, 1.85),
      k1: 2,
      w1: 0.32 * sgn(),
      p1: rand(0, TAU),
      a2: rand(0.55, 1.15),
      k2: 3,
      w2: 0.38 * sgn(),
      p2: rand(0, TAU),
      spin: 0.24 * sgn(),
      sp0: rand(0, TAU),
      hot: i < 3 ? 1 : 0.6,
      wid: rand(0.9, 1.3),
      base: rand(0.14, 0.22),
    });
  rb.push({
    rx: RING + 1,
    e: 1,
    tilt: 0.6,
    tw: 0.1,
    a1: 1.35,
    k1: 2,
    w1: 0.32,
    p1: 1,
    a2: 0.75,
    k2: 3,
    w2: 0.38,
    p2: 2,
    spin: 0.24,
    sp0: 0,
    hot: 1,
    wid: 1.85,
    base: 0.36,
  });
  var ps = [],
    tn = [cN, cL, cV, cI];
  for (i = 0; i < 150; i++)
    ps.push({
      a: rand(0, TAU),
      r: RING + rand(-7, 6) + Math.pow(Math.random(), 2) * 22,
      w: rand(0.05, 0.28) * sgn(0.75),
      s: rand(0.3, 0.75),
      tw: rand(0, TAU),
      al: rand(0.25, 0.7),
      c: tn[Math.floor(rand(0, 4))],
    });
  ps.forEach(function (p) {
    p.col = ra(p.c, 1);
  });
  function resize() {
    dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1), 3);
    cv.width = Math.round(SZ * dpr);
    cv.height = Math.round(SZ * dpr);
    if (!run) draw(time || 2.4);
  }
  rb.forEach(function (q) {
    var h = q.hot,
      m = q.base,
      s = [
        [0, cV, 0.78 * h],
        [0.14, cI, 0.68 * h],
        [0.32, cL, 0.68 * h + 0.12],
        [0.52, cB, Math.min(0.92, m + 0.45)],
        [0.68, cL, 0.72 * h + 0.1],
        [0.84, cI, 0.58 * h + 0.08],
        [0.95, cV, 0.72 * h],
        [1, cV, 0.78 * h],
      ],
      k;
    q.stops = [];
    if (q.spin > 0) for (k = 0; k < s.length; k++) q.stops.push([s[k][0], ra(s[k][1], s[k][2])]);
    else for (k = s.length - 1; k >= 0; k--) q.stops.push([1 - s[k][0], ra(s[k][1], s[k][2])]);
  });
  var flat = ra(cL, 0.68);
  function grad(q, t) {
    if (!conic) return flat;
    var g = ctx.createConicGradient(q.sp0 + t * q.spin, C, C),
      k;
    for (k = 0; k < q.stops.length; k++) g.addColorStop(q.stops[k][0], q.stops[k][1]);
    return g;
  }
  function stepMood(k) {
    var cfg = STATE_CFG[state] || STATE_CFG.idle;
    mood.speed += (cfg.speed - mood.speed) * k;
    mood.breath += (cfg.breath - mood.breath) * k;
    mood.waveAmp += (cfg.waveAmp - mood.waveAmp) * k;
    mood.waveAlpha += (cfg.waveAlpha - mood.waveAlpha) * k;
    mood.haloBoost += (cfg.haloBoost - mood.haloBoost) * k;
    mood.listenMix += (cfg.listenTarget - mood.listenMix) * k;
    mood.thinkMix += (cfg.thinkTarget - mood.thinkMix) * k;
    mood.speakMix += ((cfg.speakTarget || 0) - mood.speakMix) * k;
  }
  function drawRadarSweep(t) {
    var sweepAng = t * 0.65;
    var sweepWidth = 1.15;
    var rgSweep = ctx.createConicGradient(sweepAng, C, C);
    rgSweep.addColorStop(0, rg(P.lavanda, 0));
    rgSweep.addColorStop(0.04, rg(P.niebla, 0.24));
    rgSweep.addColorStop(0.12, rg(P.lavanda, 0.34));
    rgSweep.addColorStop(0.12 + sweepWidth / TAU, rg(P.lavanda, 0.08));
    rgSweep.addColorStop(0.55, rg(P.lavanda, 0.02));
    rgSweep.addColorStop(1, rg(P.lavanda, 0));

    ctx.save();
    var maskGrad = ctx.createRadialGradient(C, C, CORE * 0.65, C, C, MAXR);
    maskGrad.addColorStop(0, 'rgba(0,0,0,0)');
    maskGrad.addColorStop(0.35, 'rgba(0,0,0,0.85)');
    maskGrad.addColorStop(0.72, 'rgba(0,0,0,0.45)');
    maskGrad.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.beginPath();
    ctx.arc(C, C, MAXR, 0, TAU);
    ctx.fillStyle = rgSweep;
    ctx.fill();

    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = maskGrad;
    ctx.beginPath();
    ctx.arc(C, C, MAXR, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  function drawListeningRipples(t, mix, radiusOffset) {
    if (mix <= 0.01) return;
    var ringCount = 4;
    for (var rIdx = 0; rIdx < ringCount; rIdx++) {
      var ph = (((t * 0.28 + rIdx / ringCount) % 1) + 1) % 1;
      var rad = CORE * 0.78 + ph * (MAXR - CORE * 0.78) + radiusOffset * 0.2;
      var fade = Math.sin(ph * Math.PI) * Math.pow(1 - ph, 0.65) * mix;
      var col = rIdx % 2 === 0 ? P.violeta : P.indigo;
      ctx.beginPath();
      ctx.arc(C, C, rad, 0, TAU);
      ctx.strokeStyle = rg(col, 0.5 * fade);
      ctx.lineWidth = (2.6 - ph * 1.2) * (0.85 + 0.2 * mix);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(C, C, rad, 0, TAU);
      ctx.strokeStyle = rg(P.lavanda, 0.36 * fade);
      ctx.lineWidth = 6.5 * (1 - ph * 0.35);
      ctx.stroke();
    }
  }
  function drawThinkingOrbit(t, mix, radiusOffset) {
    if (mix <= 0.01) return;
    var orbitR = RING + 2 + radiusOffset * 0.25;

    ctx.save();
    ctx.setLineDash([2.5, 4.5]);
    ctx.lineDashOffset = -t * 4;
    ctx.beginPath();
    ctx.arc(C, C, orbitR, 0, TAU);
    ctx.strokeStyle = rg(P.indigo, 0.36 * mix);
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.restore();

    var satellites = [
      { phase: 0.0, radius: 5.4, color: P.niebla, glow: true, speedMult: 0.65 },
      { phase: 2.1, radius: 3.4, color: P.indigo, glow: false, speedMult: 0.65 },
      { phase: 4.2, radius: 4.0, color: P.lavanda, glow: false, speedMult: 0.65 },
    ];

    for (var sIdx = 0; sIdx < satellites.length; sIdx++) {
      var sat = satellites[sIdx];
      var ang = sat.phase + t * sat.speedMult;
      var sx = C + Math.cos(ang) * orbitR;
      var sy = C + Math.sin(ang) * orbitR;

      if (sat.glow) {
        var gg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sat.radius * 2.8);
        gg.addColorStop(0, rg(P.lavanda, 0.65 * mix));
        gg.addColorStop(0.55, rg(P.indigo, 0.24 * mix));
        gg.addColorStop(1, rg(P.indigo, 0));
        ctx.fillStyle = gg;
        ctx.beginPath();
        ctx.arc(sx, sy, sat.radius * 2.8, 0, TAU);
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(sx, sy, sat.radius * (0.8 + 0.2 * mix), 0, TAU);
      ctx.fillStyle = rg(sat.color, 0.94 * mix);
      ctx.fill();
    }
  }
  function drawSpeakingBars(t, mix) {
    if (mix <= 0.01) return;
    var bars = [
      { xOff: -24, baseH: 5.5, amp: 2.2, w: 3.4, col: P.indigo, glow: P.indigo, speed: 2.6, phase: 0.2 },
      { xOff: -16, baseH: 10.5, amp: 4.8, w: 3.6, col: P.lavanda, glow: P.indigo, speed: 3.2, phase: 1.1 },
      { xOff: -8, baseH: 15.5, amp: 7.0, w: 3.8, col: P.niebla, glow: P.lavanda, speed: 3.7, phase: 2.0 },
      { xOff: 0, baseH: 21.5, amp: 8.5, w: 4.2, col: P.niebla, glow: P.lavanda, speed: 4.1, phase: 0.7 },
      { xOff: 8, baseH: 15.5, amp: 7.0, w: 3.8, col: P.niebla, glow: P.lavanda, speed: 3.7, phase: 2.0 },
      { xOff: 16, baseH: 10.5, amp: 4.8, w: 3.6, col: P.lavanda, glow: P.indigo, speed: 3.2, phase: 1.1 },
      { xOff: 24, baseH: 5.5, amp: 2.2, w: 3.4, col: P.indigo, glow: P.indigo, speed: 2.6, phase: 0.2 },
    ];

    ctx.save();
    ctx.lineCap = 'round';
    for (var bIdx = 0; bIdx < bars.length; bIdx++) {
      var b = bars[bIdx];
      var wave = 0.5 + 0.5 * Math.sin(t * b.speed + b.phase);
      var halfH = Math.max(2.5, (b.baseH + wave * b.amp) * mix);
      var bx = C + b.xOff;

      ctx.beginPath();
      ctx.moveTo(bx, C - halfH);
      ctx.lineTo(bx, C + halfH);
      ctx.strokeStyle = rg(b.glow, 0.28 * mix);
      ctx.lineWidth = b.w + 3.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(bx, C - halfH);
      ctx.lineTo(bx, C + halfH);
      ctx.strokeStyle = rg(b.col, 0.96 * mix);
      ctx.lineWidth = b.w;
      ctx.stroke();
    }
    ctx.restore();
  }
  function draw(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, SZ, SZ);
    var pulse = 0.5 + 0.5 * Math.sin(t * 1.45);
    var radiusOffset = Math.sin(t * 1.45) * mood.breath;
    var effectMix = Math.max(mood.listenMix, mood.thinkMix, mood.speakMix);
    var ringVisibility = Math.max(0, 1 - effectMix);

    var g = ctx.createRadialGradient(C, C, 0, C, C, MAXR);
    [
      [0, P.niebla, 0.98],
      [0.32, P.lavanda, 0.72 - effectMix * 0.12],
      [0.54, P.lavanda, 0.32 + pulse * 0.08],
      [0.72, P.indigo, 0.12 + mood.haloBoost * 0.14],
      [0.88, P.lavanda, 0.03],
      [1, P.lavanda, 0],
    ].forEach(function (s) {
      g.addColorStop(s[0], rg(s[1], s[2]));
    });
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(C, C, MAXR, 0, TAU);
    ctx.fill();

    drawRadarSweep(t);

    if (ringVisibility > 0.01) {
      g = ctx.createRadialGradient(C, C, RING - 10 + radiusOffset * 0.35, C, C, RING + 20 + radiusOffset);
      g.addColorStop(0, rg(P.lavanda, 0));
      g.addColorStop(0.45, rg(P.niebla, (0.24 + pulse * 0.14) * ringVisibility));
      g.addColorStop(0.65, rg(P.violeta, (0.12 + pulse * mood.haloBoost * 0.45) * ringVisibility));
      g.addColorStop(0.84, rg(P.indigo, (0.12 + pulse * mood.haloBoost * 0.35) * ringVisibility));
      g.addColorStop(1, rg(P.indigo, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(C, C, RING + 20 + Math.max(0, radiusOffset), 0, TAU);
      ctx.fill();
    }

    drawListeningRipples(t, mood.listenMix, radiusOffset);
    drawThinkingOrbit(t, mood.thinkMix, radiusOffset);
    drawSpeakingBars(t, mood.speakMix);

    if (ringVisibility > 0.01) {
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      var ampScale = mood.waveAmp;
      rb.forEach(function (q) {
        var rot = q.tilt + t * q.tw,
          cr = Math.cos(rot),
          sr = Math.sin(rot);
        ctx.beginPath();
        for (var s = 0; s <= 150; s++) {
          var th = (s / 150) * TAU,
            r =
              q.rx +
              radiusOffset * 0.4 +
              q.a1 * ampScale * Math.sin(q.k1 * th + t * q.w1 + q.p1) +
              q.a2 * ampScale * Math.sin(q.k2 * th - t * q.w2 + q.p2),
            x = Math.cos(th) * r,
            y = Math.sin(th) * r * q.e,
            X = C + x * cr - y * sr,
            Y = C + x * sr + y * cr;
          s ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y);
        }
        ctx.closePath();
        ctx.strokeStyle = grad(q, t);
        ctx.lineWidth = q.wid * 24;
        ctx.globalAlpha = 0.065 * ringVisibility;
        ctx.stroke();
        ctx.lineWidth = q.wid * 15;
        ctx.globalAlpha = 0.12 * ringVisibility;
        ctx.stroke();
        ctx.lineWidth = q.wid * 9;
        ctx.globalAlpha = 0.24 * ringVisibility;
        ctx.stroke();
        ctx.lineWidth = q.wid * 5;
        ctx.globalAlpha = 0.44 * ringVisibility;
        ctx.stroke();
        ctx.lineWidth = q.wid * 2.2;
        ctx.globalAlpha = 0.68 * ringVisibility;
        ctx.stroke();
      });
    }

    ps.forEach(function (p) {
      var a =
          p.al *
          (0.35 + 0.65 * Math.pow(Math.sin(t * 1.05 + p.tw), 2)) *
          (0.55 + 0.45 * effectMix),
        an = p.a + t * p.w * (1 + 0.2 * mood.listenMix),
        r = p.r + Math.sin(t * 0.55 + p.tw) * (1.2 + 0.4 * effectMix);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.col;
      ctx.beginPath();
      ctx.arc(C + Math.cos(an) * r, C + Math.sin(an) * r, p.s, 0, TAU);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  function frame(now) {
    if (!run) return;
    raf = requestAnimationFrame(frame);
    if (!last) last = now;
    var dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
    last = now;
    sm = sm ? sm + (dt - sm) * 0.2 : dt;
    stepMood(0.12);
    time += sm * mood.speed;
    draw(time);
  }
  document.addEventListener('visibilitychange', function () {
    last = 0;
    sm = 0;
  });
  window.addEventListener('resize', resize);
  resize();
  return {
    start: function () {
      if (run) return;
      run = true;
      last = 0;
      sm = 0;
      raf = requestAnimationFrame(frame);
    },
    still: function () {
      run = false;
      cancelAnimationFrame(raf);
      draw(2.4);
    },
    stop: function () {
      run = false;
      cancelAnimationFrame(raf);
    },
    setState: function (next) {
      if (!STATE_CFG[next]) return;
      state = next;
      if (!run) draw(time || 2.4);
    },
    getState: function () {
      return state;
    },
  };
}

function el(tag, cls, html) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
}
function mountWidget(o) {
  injectStyles();
  o = o || {};
  var greet = o.greeting == null ? 'Hola, soy Ania, de Motum. ¿En qué puedo ayudarte?' : o.greeting;
  var idleDelay = typeof o.idleAttentionDelay === 'number' && o.idleAttentionDelay >= 0 ? o.idleAttentionDelay : 5000;
  var listenDuration = typeof o.listenPulseDuration === 'number' && o.listenPulseDuration > 0 ? o.listenPulseDuration : 6500;
  var thinkDuration = typeof o.thinkPulseDuration === 'number' && o.thinkPulseDuration > 0 ? o.thinkPulseDuration : 5500;
  var speakDuration = typeof o.speakPulseDuration === 'number' && o.speakPulseDuration > 0 ? o.speakPulseDuration : 6500;
  var cands = [o.logoSrc]
    .concat(o.logoCandidates || [], [
      'public/imagenes/logo-ania.png',
      '/public/imagenes/logo-ania.png',
      './public/imagenes/logo-ania.png',
      '../public/imagenes/logo-ania.png',
      '../../public/imagenes/logo-ania.png',
      '/imagenes/logo-ania.png',
      'imagenes/logo-ania.png',
      './imagenes/logo-ania.png',
      '../imagenes/logo-ania.png',
      '/logo-ania.png',
    ])
    .filter(Boolean);
  var root = el('div', 'ania-widget'),
    bubble = el('div', 'ania-bubble'),
    fab = el('button', 'ania-fab'),
    cv = el('canvas', 'ania-canvas'),
    logo = el('img', 'ania-logo'),
    fb = el('span', 'ania-fb', 'ania');
  bubble.setAttribute('aria-live', 'polite');
  fab.type = 'button';
  fab.setAttribute('aria-label', 'Abrir chat con Ania');
  fab.setAttribute('aria-expanded', 'false');
  fab.setAttribute('aria-controls', 'ania-chat-panel');
  logo.alt = '';
  logo.hidden = true;
  fb.hidden = true;
  fab.append(cv, logo, fb);
  var panel = el('section', 'ania-panel');
  panel.id = 'ania-chat-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Chat con Ania');
  panel.setAttribute('inert', '');
  var head = el('header', 'ania-head', '<div class="t"><strong>Ania</strong><span>by Motum</span></div>');
  var statusSub = head.querySelector('span');
  var x = el(
    'button',
    'ania-x',
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  );
  x.type = 'button';
  x.setAttribute('aria-label', 'Cerrar chat');
  head.append(x);
  var list = el('div', 'ania-msgs');
  list.setAttribute('role', 'log');
  list.setAttribute('aria-live', 'polite');
  var form = el('form', 'ania-form'),
    inp = el('input', 'ania-in'),
    send = el(
      'button',
      'ania-send',
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    );
  inp.type = 'text';
  inp.placeholder = 'Escribe tu mensaje…';
  inp.setAttribute('aria-label', 'Mensaje para Ania');
  send.type = 'submit';
  send.setAttribute('aria-label', 'Enviar mensaje');
  form.append(inp, send);
  panel.append(head, list, form);
  root.append(bubble, panel, fab);
  root.setAttribute('data-ania-widget', '');
  document.body.appendChild(root);

  var logoReady = false,
    fallbackReady = false;
  function syncBrandVisibility() {
    var hideForSpeaking = pl.getState() === 'speaking';
    if (logoReady) logo.hidden = hideForSpeaking;
    if (fallbackReady) fb.hidden = hideForSpeaking;
  }

  (function probe(i) {
    if (i >= cands.length) {
      fallbackReady = true;
      syncBrandVisibility();
      return;
    }
    var im = new Image();
    im.onload = function () {
      logo.src = cands[i];
      logoReady = true;
      syncBrandVisibility();
    };
    im.onerror = function () {
      probe(i + 1);
    };
    im.src = cands[i];
  })(0);

  function add(t, role) {
    var m = el('div', 'ania-m ' + (role || 'bot'));
    if (role === 'alert') m.setAttribute('role', 'alert');
    m.textContent = t;
    list.appendChild(m);
    list.scrollTop = list.scrollHeight;
  }
  if (greet) add(greet, 'bot');

  var pl = plasma(cv);
  var isOpen = false,
    busy = false,
    autoStep = 0,
    ft = 0,
    idleTimer = 0,
    phaseEndTimer = 0;
  var autoCycle = ['listening', 'thinking', 'speaking'];

  function renderCaption(text) {
    var cfg = STATE_CFG[pl.getState()] || STATE_CFG.idle;
    var msg = typeof text === 'string' ? text : cfg.caption;
    if (msg && !isOpen) {
      bubble.textContent = msg;
      bubble.classList.add('show');
    } else {
      bubble.classList.remove('show');
    }
    if (statusSub) {
      statusSub.textContent = msg && isOpen ? msg : 'by Motum';
    }
  }

  function clearIdleTimers() {
    if (idleTimer) {
      clearTimeout(idleTimer);
      idleTimer = 0;
    }
    if (phaseEndTimer) {
      clearTimeout(phaseEndTimer);
      phaseEndTimer = 0;
    }
  }

  function scheduleIdleAttention() {
    if (idleTimer) {
      clearTimeout(idleTimer);
      idleTimer = 0;
    }
    if (idleDelay <= 0 || isOpen || busy) return;
    idleTimer = setTimeout(function () {
      idleTimer = 0;
      if (isOpen || busy) return;
      var nextAuto = autoCycle[autoStep % autoCycle.length];
      autoStep += 1;
      var dur = nextAuto === 'thinking' ? thinkDuration : nextAuto === 'speaking' ? speakDuration : listenDuration;
      setState(nextAuto, true);
      phaseEndTimer = setTimeout(function () {
        phaseEndTimer = 0;
        if (!isOpen && !busy) {
          setState('idle', true);
          scheduleIdleAttention();
        }
      }, dur);
    }, idleDelay);
  }

  function setState(next, opts) {
    var fromAuto = opts === true;
    var customCaption = opts && typeof opts === 'object' ? opts.caption : undefined;
    pl.setState(next);
    root.setAttribute('data-ania-state', pl.getState());
    syncBrandVisibility();
    renderCaption(customCaption);
    if (!fromAuto) {
      if (phaseEndTimer) {
        clearTimeout(phaseEndTimer);
        phaseEndTimer = 0;
      }
      scheduleIdleAttention();
    }
  }

  function onUserActivity() {
    if (phaseEndTimer) {
      clearTimeout(phaseEndTimer);
      phaseEndTimer = 0;
    }
    if (!isOpen && !busy && (pl.getState() === 'listening' || pl.getState() === 'thinking' || pl.getState() === 'speaking')) {
      setState('idle', true);
    }
    scheduleIdleAttention();
  }

  setState(o.initialState || 'idle');
  scheduleIdleAttention();

  function open() {
    if (isOpen) return;
    isOpen = true;
    panel.classList.add('open');
    panel.removeAttribute('inert');
    fab.setAttribute('aria-expanded', 'true');
    fab.setAttribute('aria-label', 'Cerrar chat con Ania');
    clearIdleTimers();
    setState('idle', true);
    ft = setTimeout(function () {
      inp.focus({ preventScroll: true });
    }, 60);
  }
  function close() {
    if (!isOpen) return;
    isOpen = false;
    clearTimeout(ft);
    panel.classList.remove('open');
    panel.setAttribute('inert', '');
    fab.setAttribute('aria-expanded', 'false');
    fab.setAttribute('aria-label', 'Abrir chat con Ania');
    setState('idle', true);
    scheduleIdleAttention();
    fab.focus({ preventScroll: true });
  }
  fab.onclick = function () {
    isOpen ? close() : open();
  };
  x.onclick = close;
  root.addEventListener('pointerdown', onUserActivity, { passive: true });
  root.addEventListener('keydown', onUserActivity, { passive: true });
  var onKey = function (e) {
    if (e.key === 'Escape' && isOpen) close();
  };
  document.addEventListener('keydown', onKey);

  form.onsubmit = function (e) {
    e.preventDefault();
    var t = inp.value.trim();
    if (!t || busy) return;
    inp.value = '';
    add(t, 'user');
    if (typeof o.onSendMessage !== 'function') {
      add('Gracias por tu mensaje. Un asesor de Motum te responderá en breve.', 'bot');
      scheduleIdleAttention();
      return;
    }
    busy = true;
    send.disabled = true;
    clearIdleTimers();
    setState('thinking', true);
    Promise.resolve()
      .then(function () {
        return o.onSendMessage(t, { addMessage: add, setState: setState });
      })
      .then(function (r) {
        var s = typeof r === 'string' ? r : (r && r.text) || '';
        if (s.trim()) add(s, 'bot');
        setState('idle', true);
      })
      .catch(function () {
        setState('alert', true);
        add('No pude enviar tu mensaje. Inténtalo de nuevo en un momento.', 'alert');
      })
      .then(function () {
        busy = false;
        send.disabled = false;
        if (!isOpen) scheduleIdleAttention();
        inp.focus();
      });
  };

  var mq = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  function motion() {
    mq && mq.matches ? pl.still() : pl.start();
  }
  motion();
  if (mq && mq.addEventListener) mq.addEventListener('change', motion);
  function destroy() {
    clearTimeout(ft);
    clearIdleTimers();
    pl.stop();
    root.removeEventListener('pointerdown', onUserActivity);
    root.removeEventListener('keydown', onUserActivity);
    document.removeEventListener('keydown', onKey);
    if (mq && mq.removeEventListener) mq.removeEventListener('change', motion);
    root.remove();
    if (window.__aniaWidget === inst) {
      delete window.__aniaWidget;
      delete window.__aniaWidgetSig;
    }
  }
  var inst = {
    open: open,
    close: close,
    toggle: function () {
      isOpen ? close() : open();
    },
    setState: setState,
    setCaption: renderCaption,
    getState: function () {
      return pl.getState();
    },
    addMessage: add,
    destroy: destroy,
    element: root,
  };
  return inst;
}

export function initAniaWidget(options = {}) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  const hasOptions = options && Object.keys(options).length > 0;
  const sig = hasOptions
    ? [
        options.greeting,
        options.initialState || '',
        options.idleAttentionDelay ?? '',
        options.listenPulseDuration ?? '',
        options.thinkPulseDuration ?? '',
        options.speakPulseDuration ?? '',
        options.logoSrc,
        (options.logoCandidates || []).join('|'),
        String(options.onSendMessage),
      ].join('\u0001')
    : '';
  if (window.__aniaWidget) {
    if (!hasOptions || sig === window.__aniaWidgetSig) return window.__aniaWidget;
    window.__aniaWidget.destroy();
  }
  const instance = mountWidget(options || {});
  window.__aniaWidget = instance;
  window.__aniaWidgetSig = sig;
  return instance;
}

export default initAniaWidget;

(function autoMount() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__ANIA_WIDGET_DISABLE_AUTOINIT__) return;
  const run = () =>
    window.setTimeout(() => {
      try {
        if (!window.__aniaWidget && !document.querySelector('[data-ania-widget]')) initAniaWidget();
      } catch (err) {
        console.error('[Ania widget] No se pudo montar automáticamente:', err);
      }
    }, 0);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run, { once: true });
  else run();
})();