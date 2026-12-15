const NIGHT_MODE = false;

function makeSvg(paths) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">' +
    paths +
    '</svg>'
  );
}

const LINEAR_ICONS = {
  radar: makeSvg(
    '<circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14"/>'
  ),
  satellite: makeSvg(
    '<path d="M13 7 9 3 5 7l4 4"/><path d="m17 11 4 4-4 4-4-4"/><path d="m8 12 4 4 6-6-4-4Z"/><path d="m16 8 3-3"/><path d="M9 21a6 6 0 0 0-6-6"/>'
  ),
  video: makeSvg(
    '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>'
  ),
  smartphone: makeSvg(
    '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>'
  ),
  shield: makeSvg(
    '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>'
  ),
  lock: makeSvg(
    '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'
  ),
  door: makeSvg(
    '<path d="M13 4h3a2 2 0 0 1 2 2v14"/><path d="M2 20h3"/><path d="M13 20h9"/><path d="M10 12v.01"/><path d="M13 4.562v16.157a1 1 0 0 1-1.242.97L5 20V5.562a2 2 0 0 1 1.515-1.94l4-1A2 2 0 0 1 13 4.561Z"/>'
  ),
  pin: makeSvg(
    '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>'
  ),
  eye: makeSvg(
    '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>'
  ),
  alert: makeSvg(
    '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>'
  ),
  cloud: makeSvg(
    '<path d="M12 13v8"/><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="m8 17 4-4 4 4"/>'
  ),
  award: makeSvg(
    '<path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526"/><circle cx="12" cy="8" r="6"/>'
  ),
  fuel: makeSvg(
    '<line x1="3" x2="15" y1="22" y2="22"/><line x1="4" x2="14" y1="9" y2="9"/><path d="M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18"/><path d="M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 2 2a2 2 0 0 0 2-2V9.83a2 2 0 0 0-.59-1.42L18 5"/>'
  ),
  cpu: makeSvg(
    '<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/>'
  ),
  gauge: makeSvg('<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>'),
  checkFile: makeSvg(
    '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m9 15 2 2 4-4"/>'
  ),
  sparkles: makeSvg(
    '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>'
  ),
  layers: makeSvg(
    '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>'
  ),
  trending: makeSvg(
    '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>'
  ),
  refresh: makeSvg(
    '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>'
  )
};

const SCENES = [
  {
    statNumber: '+30K',
    statLabel: 'dispositivos conectados en México',
    title: 'Tu flota más segura y controlada',
    desc: 'Monitoreo de almacén a patio.',
    hotspots: [
      {
        icon: 'radar',
        label: 'Rastreo vivo',
        offsetX: -120,
        offsetY: -225,
        eyebrow: 'TELEMETRÍA CONTINUA',
        title: 'Ubicación satelital segundo a segundo',
        desc: 'Trazabilidad precisa desde la salida de andén, tránsito en carretera y arribo de regreso a patio.',
        metricLabel: 'Frecuencia de reporte',
        metricValue: 'Cada 15 seg'
      },
      {
        icon: 'video',
        label: 'Video con IA',
        offsetX: 115,
        offsetY: -235,
        eyebrow: 'AUDITORÍA VISUAL',
        title: 'Verificación de carga y maniobras',
        desc: 'Evidencia visual en tiempo real al salir del almacén y durante entregas en puntos críticos.',
        metricLabel: 'Resolución en nube',
        metricValue: '1080p HD'
      },
      {
        icon: 'smartphone',
        label: 'Apps móviles',
        offsetX: 395,
        offsetY: -330,
        eyebrow: 'CONTROL EJECUTIVO',
        title: 'Supervisión total desde cualquier lugar',
        desc: 'Consulta estatus de flota, alertas prioritarias y tiempos estimados de arribo desde tu móvil.',
        metricLabel: 'Acceso multiplataforma',
        metricValue: 'iOS / Android'
      },
      {
        icon: 'satellite',
        label: 'Telemática 4G',
        offsetX: 395,
        offsetY: -55,
        eyebrow: 'DOBLE CONECTIVIDAD',
        title: 'Respaldo satelital y red celular 4G',
        desc: 'Transmisión ininterrumpida incluso en tramos carreteros sin cobertura celular tradicional.',
        metricLabel: 'Disponibilidad enlace',
        metricValue: '99.9%'
      }
    ]
  },
  {
    statNumber: '98.6%',
    statLabel: 'recuperación y respuesta anti-robo',
    title: 'Unidad y carga blindadas en ruta',
    desc: 'Detección de jammer, geocercas y paro seguro.',
    hotspots: [
      {
        icon: 'door',
        label: 'Sensores caja',
        offsetX: -185,
        offsetY: -195,
        eyebrow: 'SEGURIDAD DE CARGA',
        title: 'Apertura de puertas y desenganche',
        desc: 'Alerta inmediata ante apertura de remolque o desenganche de quinta rueda fuera de geocerca autorizada.',
        metricLabel: 'Cobertura remolque',
        metricValue: '100% sellado'
      },
      {
        icon: 'lock',
        label: 'Paro seguro',
        offsetX: 115,
        offsetY: -195,
        eyebrow: 'REACCIÓN CONTROLADA',
        title: 'Paro de motor gradual y seguro',
        desc: 'Desaceleración progresiva activada desde centro de monitoreo sin comprometer la integridad vial.',
        metricLabel: 'Tasa de recuperación',
        metricValue: '98.6%'
      },
      {
        icon: 'shield',
        label: 'Anti-Jamming',
        offsetX: 305,
        offsetY: -210,
        eyebrow: 'ESCUDO RF AUTÓNOMO',
        title: 'Detección activa de inhibidores',
        desc: 'Identifica bloqueadores de señal GPS/celular y ejecuta protocolos locales de inmovilización preventiva.',
        metricLabel: 'Tiempo de detección',
        metricValue: '< 3 seg'
      },
      {
        icon: 'pin',
        label: 'Geocercas',
        offsetX: 435,
        offsetY: -210,
        eyebrow: 'CONTROL DE CORREDOR',
        title: 'Validación de rutas y zonas de riesgo',
        desc: 'Notificación automática por desvío de ruta, paradas no programadas o ingreso a polígonos críticos.',
        metricLabel: 'Precisión perimetral',
        metricValue: '± 2.5 m'
      }
    ]
  },
  {
    statNumber: '-45%',
    statLabel: 'menos siniestros con videotelemática IA',
    title: 'Prevención activa en cabina y ruta',
    desc: 'Alertas en tiempo real ante fatiga, distracción y colisión.',
    hotspots: [
      {
        icon: 'eye',
        label: 'Fatiga DMS',
        offsetX: 255,
        offsetY: -185,
        eyebrow: 'SENSOR EN CABINA',
        title: 'Detección de fatiga y distracción',
        desc: 'Reconoce microsueños, bostezos o uso de celular en tiempo real con alerta sonora inmediata al operador.',
        metricLabel: 'Reducción de siniestros',
        metricValue: '-45%'
      },
      {
        icon: 'alert',
        label: 'Colisión ADAS',
        offsetX: 435,
        offsetY: -170,
        eyebrow: 'VISIÓN FRONTAL',
        title: 'Alerta de colisión y cambio de carril',
        desc: 'Calcula distancia de seguimiento y advierte riesgo de impacto frontal o salida involuntaria de carril.',
        metricLabel: 'Anticipación de riesgo',
        metricValue: '2.7 seg'
      },
      {
        icon: 'cloud',
        label: 'Evidencia nube',
        offsetX: 35,
        offsetY: -185,
        eyebrow: 'RESPALDO AUTOMÁTICO',
        title: 'Clips HD en nube ante eventos',
        desc: 'Sube automáticamente 10 segundos previos y posteriores a cada evento crítico para análisis y deslinde.',
        metricLabel: 'Retención segura',
        metricValue: 'Nube cifrada'
      },
      {
        icon: 'award',
        label: 'Coaching',
        offsetX: -75,
        offsetY: -185,
        eyebrow: 'SCORECARD OPERADOR',
        title: 'Retroalimentación diaria al operador',
        desc: 'Evaluación objetiva de hábitos de manejo para formar conductores más seguros y reducir primas.',
        metricLabel: 'Mejora de hábito',
        metricValue: '+38% score'
      }
    ]
  },
  {
    statNumber: '-12%',
    statLabel: 'ahorro en consumo de combustible',
    title: 'Control exacto de diésel y ralentí',
    desc: 'Lectura CAN Bus, cargas conciliadas y alertas de consumo.',
    hotspots: [
      {
        icon: 'cpu',
        label: 'CAN Bus',
        offsetX: -10,
        offsetY: -195,
        eyebrow: 'DIAGNÓSTICO ECU',
        title: 'Lectura directa de computadora',
        desc: 'Obtiene consumo acumulado, RPM, temperatura de motor, odómetro real y códigos de falla activos.',
        metricLabel: 'Exactitud de lectura',
        metricValue: '99.2%'
      },
      {
        icon: 'gauge',
        label: 'Ralentí',
        offsetX: 165,
        offsetY: -195,
        eyebrow: 'EFICIENCIA OPERATIVA',
        title: 'Control de ralentí y revoluciones',
        desc: 'Cuantifica los litros desperdiciados con motor encendido sin desplazamiento para corregir operación.',
        metricLabel: 'Reducción de ralentí',
        metricValue: '-28%'
      },
      {
        icon: 'fuel',
        label: 'Control tanque',
        offsetX: 430,
        offsetY: -305,
        eyebrow: 'SENSOR CAPACITIVO',
        title: 'Detección de ordeña y extracciones',
        desc: 'Medición milimétrica del nivel de diésel con alerta inmediata ante descensos anormales en ruta o parada.',
        metricLabel: 'Ahorro en consumo',
        metricValue: '-12%'
      },
      {
        icon: 'checkFile',
        label: 'Conciliación',
        offsetX: 590,
        offsetY: -305,
        eyebrow: 'AUDITORÍA DE CARGAS',
        title: 'Verificación de cargas de diésel',
        desc: 'Contrasta litros facturados contra litros realmente ingresados al tanque con sello de fecha y lugar.',
        metricLabel: 'Discrepancia detectada',
        metricValue: '± 0.5 L'
      }
    ]
  },
  {
    statNumber: '98.4%',
    statLabel: 'cumplimiento con IA predictiva ANIA',
    title: 'Decisiones rentables de origen a patio',
    desc: 'Prioriza alertas críticas y anticipa riesgos en ruta.',
    hotspots: [
      {
        icon: 'refresh',
        label: 'Ciclo patio',
        offsetX: -75,
        offsetY: -215,
        eyebrow: 'CIERRE DE RUTA',
        title: 'Retorno seguro de vuelta al almacén',
        desc: 'Cierra la bitácora integral del viaje al reingresar a patio y deja la unidad lista para su siguiente salida.',
        metricLabel: 'Trazabilidad total',
        metricValue: 'Origen a patio'
      },
      {
        icon: 'sparkles',
        label: 'Copiloto ANIA',
        offsetX: 145,
        offsetY: -215,
        eyebrow: 'INTELIGENCIA PREDICTIVA',
        title: 'Correlación operativa en tiempo real',
        desc: 'Cruza telemetría, video, clima y tráfico para anticipar riesgos antes de que impacten la entrega.',
        metricLabel: 'Variables analizadas',
        metricValue: '+120 / seg'
      },
      {
        icon: 'layers',
        label: 'Priorización',
        offsetX: 215,
        offsetY: -425,
        eyebrow: 'TORRE DE CONTROL',
        title: 'Filtrado inteligente de alertas',
        desc: 'Elimina el ruido operativo y escala únicamente eventos críticos con acción recomendada.',
        metricLabel: 'Reducción de ruido',
        metricValue: '-74% alertas'
      },
      {
        icon: 'trending',
        label: 'Rentabilidad',
        offsetX: 565,
        offsetY: -425,
        eyebrow: 'KPIs EJECUTIVOS',
        title: 'Optimización de costo por kilómetro',
        desc: 'Detecta patrones de ahorro en combustible, mantenimiento preventivo y cumplimiento de ventana.',
        metricLabel: 'Cumplimiento puntual',
        metricValue: '98.4%'
      }
    ]
  }
];

const SCENE_LAYOUT_CONFIG = [
  {
    desktopTruckFactor: 0.43,
    mobileTruckFactor: 0.5,
    warehouseOffsetDesktop: 190,
    warehouseOffsetMobile: 110,
    hotspotShiftX: 0
  },
  {
    desktopTruckFactor: 0.43,
    mobileTruckFactor: 0.5,
    interceptOffsetDesktop: 470,
    interceptOffsetMobile: 330,
    hotspotShiftX: 0
  },
  {
    desktopTruckFactor: 0.43,
    mobileTruckFactor: 0.5,
    accidentOffsetDesktop: 410,
    accidentOffsetMobile: 295,
    hotspotShiftX: 0
  },
  {
    desktopTruckFactor: 0.43,
    mobileTruckFactor: 0.5,
    stationOffsetDesktop: 450,
    stationOffsetMobile: 320,
    hotspotShiftX: 0
  },
  {
    desktopTruckFactor: 0.43,
    mobileTruckFactor: 0.5,
    towerOffsetDesktop: 390,
    towerOffsetMobile: 270,
    hotspotShiftX: 0
  }
];

function getBaseTruckX() {
  const cfg = SCENE_LAYOUT_CONFIG[0];
  if (width < 960) {
    return width * cfg.mobileTruckFactor;
  }
  const minLeftClearance = 450;
  return Math.max(minLeftClearance, width * cfg.desktopTruckFactor);
}

function getWarehouseOffset() {
  const cfg = SCENE_LAYOUT_CONFIG[0];
  return width < 960 ? cfg.warehouseOffsetMobile : cfg.warehouseOffsetDesktop;
}

function getInterceptOffset() {
  const cfg = SCENE_LAYOUT_CONFIG[1];
  return width < 960 ? cfg.interceptOffsetMobile : cfg.interceptOffsetDesktop;
}

function getAccidentOffset() {
  const cfg = SCENE_LAYOUT_CONFIG[2];
  return width < 960 ? cfg.accidentOffsetMobile : cfg.accidentOffsetDesktop;
}

function getStationOffset() {
  const cfg = SCENE_LAYOUT_CONFIG[3];
  return width < 960 ? cfg.stationOffsetMobile : cfg.stationOffsetDesktop;
}

function getTowerOffset() {
  const cfg = SCENE_LAYOUT_CONFIG[4];
  return width < 960 ? cfg.towerOffsetMobile : cfg.towerOffsetDesktop;
}

let activeSceneIndex = 0;
let pendingSceneIndex = null;
let selectedHotspotIndex = null;
let selectedHotspotScreenPos = null;
let currentTruckScreenPos = null;
let isUnitStopped = false;
let statCounterRaf = null;

const SCENE_SPAN = 3100;
const LOOP_LENGTH = SCENE_SPAN * SCENES.length;

const state = {
  worldX: 0,
  startWorldX: 0,
  targetWorldX: 0,
  moveElapsed: 0,
  moveDuration: 4.5,
  isMoving: false,
  velocity: 0,
  wheelAngle: 0,
  cabinPitch: 0,
  cabinBounce: 0,
  arrivalProgress: 1,
  adasBeamAlpha: 0,
  geofenceAlpha: 0,
  hotspotsAlpha: 1,
  hotspotsDriftX: 0,
  time: 0
};

let canvas = null;
let ctx = null;
let asphaltPatternCanvas = null;
let asphaltPattern = null;
let warehouseCleanedCanvas = null;
let hotspotsMount = null;
let popoverEl = null;
let width = 0;
let height = 0;
let lastTimestamp = performance.now();

const ASSET_BASE =
  typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL
    ? import.meta.env.BASE_URL
    : '/';

const TRUCK_ASSET_PATHS = {
  background: `${ASSET_BASE}imagenes/fondo-carretera-motum.jpg`,
  body: `${ASSET_BASE}imagenes/camion-motum.webp`,
  wheel: `${ASSET_BASE}imagenes/llanta-motum.webp`,
  warehouse: `${ASSET_BASE}imagenes/almacen-motum.webp`,
  suv: `${ASSET_BASE}imagenes/suv-interceptor.webp`,
  thief: `${ASSET_BASE}imagenes/ladron-interceptor.webp`,
  accident: `${ASSET_BASE}imagenes/accidente-pipa.webp`,
  gasStation: `${ASSET_BASE}imagenes/gasolinera-motum.webp`,
  aniaTower: `${ASSET_BASE}imagenes/torre-ania.webp`
};

const truckAssets = {
  bgImg: new Image(),
  bodyImg: new Image(),
  wheelImg: new Image(),
  warehouseImg: new Image(),
  suvImg: new Image(),
  thiefImg: new Image(),
  accidentImg: new Image(),
  gasStationImg: new Image(),
  aniaTowerImg: new Image(),
  bgLoaded: false,
  bodyLoaded: false,
  wheelLoaded: false,
  warehouseLoaded: false,
  suvLoaded: false,
  thiefLoaded: false,
  accidentLoaded: false,
  gasStationLoaded: false,
  aniaTowerLoaded: false
};

const TRUCK_AXLES_UV = [
  { u: 0.119, v: 0.801, r: 0.103 },
  { u: 0.197, v: 0.801, r: 0.103 },
  { u: 0.631, v: 0.801, r: 0.103 },
  { u: 0.708, v: 0.801, r: 0.103 },
  { u: 0.931, v: 0.801, r: 0.103 }
];

function createSeededRandom(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function applyEdgeFeatherMask(canvasEl) {
  if (!canvasEl) return canvasEl;
  const w = canvasEl.width;
  const h = canvasEl.height;
  const fCanvas = document.createElement('canvas');
  fCanvas.width = w;
  fCanvas.height = h;
  const fCtx = fCanvas.getContext('2d');
  if (!fCtx) return canvasEl;

  fCtx.drawImage(canvasEl, 0, 0);
  fCtx.globalCompositeOperation = 'destination-in';

  const hGrad = fCtx.createLinearGradient(0, 0, w, 0);
  hGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  hGrad.addColorStop(0.07, 'rgba(0, 0, 0, 0.65)');
  hGrad.addColorStop(0.14, 'rgba(0, 0, 0, 1)');
  hGrad.addColorStop(0.86, 'rgba(0, 0, 0, 1)');
  hGrad.addColorStop(0.93, 'rgba(0, 0, 0, 0.65)');
  hGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  fCtx.fillStyle = hGrad;
  fCtx.fillRect(0, 0, w, h);

  const vGrad = fCtx.createLinearGradient(0, 0, 0, h);
  vGrad.addColorStop(0, 'rgba(0, 0, 0, 0.9)');
  vGrad.addColorStop(0.08, 'rgba(0, 0, 0, 1)');
  vGrad.addColorStop(0.75, 'rgba(0, 0, 0, 1)');
  vGrad.addColorStop(0.79, 'rgba(0, 0, 0, 0)');
  vGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  fCtx.fillStyle = vGrad;
  fCtx.fillRect(0, 0, w, h);

  return fCanvas;
}

function cleanBlackBackgroundToAlpha(img) {
  if (!img || !img.complete || img.naturalWidth <= 0) return null;
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const cCtx = c.getContext('2d');
  if (!cCtx) return img;

  cCtx.drawImage(img, 0, 0, w, h);
  const imageData = cCtx.getImageData(0, 0, w, h);
  const data = imageData.data;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const maxChannel = Math.max(r, g, b);

    if (maxChannel <= 16) {
      data[i + 3] = 0;
    } else if (maxChannel < 36) {
      const alphaFactor = (maxChannel - 16) / 20;
      data[i + 3] = Math.round(data[i + 3] * alphaFactor);
    }
  }

  cCtx.putImageData(imageData, 0, 0);
  return applyEdgeFeatherMask(c);
}

function buildAsphaltPattern() {
  if (!ctx) return;
  const tileSize = 180;
  const pCanvas = document.createElement('canvas');
  pCanvas.width = tileSize;
  pCanvas.height = tileSize;
  const pCtx = pCanvas.getContext('2d');
  if (!pCtx) return;

  const rand = createSeededRandom(20260405);
  pCtx.clearRect(0, 0, tileSize, tileSize);

  for (let i = 0; i < 1500; i++) {
    const x = rand() * tileSize;
    const y = rand() * tileSize;
    const r = 0.5 + rand() * 0.95;
    const isLight = rand() > 0.55;
    pCtx.fillStyle = isLight
      ? `rgba(226, 234, 244, ${(0.03 + rand() * 0.05).toFixed(3)})`
      : `rgba(15, 23, 42, ${(0.05 + rand() * 0.08).toFixed(3)})`;
    pCtx.beginPath();
    pCtx.arc(x, y, r, 0, Math.PI * 2);
    pCtx.fill();
  }

  asphaltPatternCanvas = pCanvas;
  asphaltPattern = ctx.createPattern(pCanvas, 'repeat');
}

function preloadTruckAssets() {
  truckAssets.bgImg.onload = () => {
    truckAssets.bgLoaded = true;
  };
  truckAssets.bgImg.onerror = () => {
    console.warn('No se pudo cargar el fondo en:', truckAssets.bgImg.src);
  };
  truckAssets.bodyImg.onload = () => {
    truckAssets.bodyLoaded = true;
  };
  truckAssets.wheelImg.onload = () => {
    truckAssets.wheelLoaded = true;
  };
  truckAssets.warehouseImg.onload = () => {
    warehouseCleanedCanvas = cleanBlackBackgroundToAlpha(truckAssets.warehouseImg);
    truckAssets.warehouseLoaded = true;
  };
  truckAssets.suvImg.onload = () => {
    truckAssets.suvLoaded = true;
  };
  truckAssets.thiefImg.onload = () => {
    truckAssets.thiefLoaded = true;
  };
  truckAssets.accidentImg.onload = () => {
    truckAssets.accidentLoaded = true;
  };
  truckAssets.gasStationImg.onload = () => {
    truckAssets.gasStationLoaded = true;
  };
  truckAssets.aniaTowerImg.onload = () => {
    truckAssets.aniaTowerLoaded = true;
  };

  truckAssets.bgImg.src = TRUCK_ASSET_PATHS.background;
  truckAssets.bodyImg.src = TRUCK_ASSET_PATHS.body;
  truckAssets.wheelImg.src = TRUCK_ASSET_PATHS.wheel;
  truckAssets.warehouseImg.src = TRUCK_ASSET_PATHS.warehouse;
  truckAssets.suvImg.src = TRUCK_ASSET_PATHS.suv;
  truckAssets.thiefImg.src = TRUCK_ASSET_PATHS.thief;
  truckAssets.accidentImg.src = TRUCK_ASSET_PATHS.accident;
  truckAssets.gasStationImg.src = TRUCK_ASSET_PATHS.gasStation;
  truckAssets.aniaTowerImg.src = TRUCK_ASSET_PATHS.aniaTower;
}

function setUnitStoppedState(stopped) {
  if (!hotspotsMount) return;
  if (isUnitStopped === stopped) return;
  isUnitStopped = stopped;
  if (stopped) {
    if (pendingSceneIndex !== null && pendingSceneIndex !== activeSceneIndex) {
      activeSceneIndex = pendingSceneIndex;
      pendingSceneIndex = null;
      renderSceneHotspots(activeSceneIndex);
    }
    state.hotspotsDriftX = 0;
    state.hotspotsAlpha = 0.08;
    const roadLineY = Math.min(height - 125, Math.max(height * 0.67, 360));
    const baseTruckX = getBaseTruckX();
    const baseTruckY = roadLineY + 78;
    updateHotspotsScreenPositions(baseTruckX, baseTruckY);
    hotspotsMount.classList.add('is-visible');
  } else {
    closeHotspotPopover();
    hotspotsMount.classList.remove('is-visible');
  }
}

function rectOverlapArea(a, b) {
  const overlapW = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
  const overlapH = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  return overlapW * overlapH;
}

function getTruckRectInParent(parent, parentRect) {
  if (!currentTruckScreenPos) return null;
  const natW = truckAssets.bodyImg.naturalWidth || 2816;
  const natH = truckAssets.bodyImg.naturalHeight || 978;
  const drawW = width < 960 ? 410 : 620;
  const drawH = drawW * (natH / natW);
  const leftX = -drawW * 0.52;
  const topY = -drawH * 0.905;

  const canvasRect = canvas ? canvas.getBoundingClientRect() : parentRect;
  const originX = canvasRect.left - parentRect.left + currentTruckScreenPos.x;
  const originY = canvasRect.top - parentRect.top + currentTruckScreenPos.y;

  const pad = 16;
  return {
    left: originX + leftX - pad,
    top: originY + topY - pad,
    right: originX + leftX + drawW + pad,
    bottom: originY + topY + drawH * 0.92 + pad
  };
}

function getRobberyRectInParent(parent, parentRect) {
  if (activeSceneIndex !== 1 || !currentTruckScreenPos) return null;
  const cyclePos = ((state.worldX % LOOP_LENGTH) + LOOP_LENGTH) % LOOP_LENGTH;
  const robberyWorldX = 1 * SCENE_SPAN;
  const relX = robberyWorldX - cyclePos;
  const robberyScreenX = currentTruckScreenPos.x + relX + getInterceptOffset();

  const scale = width < 960 ? 0.92 : 1.15;
  const suvW = 305 * scale;
  const suvH = 128 * scale;
  const suvCenterX = robberyScreenX + 48 * scale;
  const laneY = currentTruckScreenPos.y;

  const canvasRect = canvas ? canvas.getBoundingClientRect() : parentRect;
  const baseLeft = canvasRect.left - parentRect.left;
  const baseTop = canvasRect.top - parentRect.top;

  const pad = 18;
  return {
    left: baseLeft + suvCenterX - suvW * 0.52 - pad,
    top: baseTop + laneY - suvH * 0.85 - pad,
    right: baseLeft + suvCenterX + suvW * 0.52 + pad,
    bottom: baseTop + laneY + 14 + pad
  };
}

function getGasStationInfoInParent(parent, parentRect) {
  if (activeSceneIndex !== 3 || !currentTruckScreenPos) return null;
  const cyclePos = ((state.worldX % LOOP_LENGTH) + LOOP_LENGTH) % LOOP_LENGTH;
  const milestoneWorldX = 3 * SCENE_SPAN;
  const relX = milestoneWorldX - cyclePos;
  const stationOffsetX = getStationOffset();
  const stationCenterX = currentTruckScreenPos.x + relX + stationOffsetX;

  const natW = truckAssets.gasStationImg.naturalWidth || 1200;
  const natH = truckAssets.gasStationImg.naturalHeight || 600;
  const drawW = width < 960 ? 480 : 620;
  const drawH = drawW * (natH / natW);

  const roadLineY = Math.min(height - 125, Math.max(height * 0.67, 360));
  const stationBottomY = roadLineY + 78;
  const stationTopY = stationBottomY - drawH;

  const canvasRect = canvas ? canvas.getBoundingClientRect() : parentRect;
  const baseLeft = canvasRect.left - parentRect.left;
  const baseTop = canvasRect.top - parentRect.top;

  const pad = 16;
  return {
    rect: {
      left: baseLeft + stationCenterX - drawW * 0.48 - pad,
      top: baseTop + stationTopY - pad,
      right: baseLeft + stationCenterX + drawW * 0.48 + pad,
      bottom: baseTop + stationBottomY + pad
    },
    canopyTop: baseTop + stationTopY,
    leftCanopyX: baseLeft + stationCenterX - drawW * 0.24,
    rightCanopyX: baseLeft + stationCenterX + drawW * 0.22
  };
}

function getAniaTowerInfoInParent(parent, parentRect) {
  if (activeSceneIndex !== 4 || !currentTruckScreenPos) return null;
  const cyclePos = ((state.worldX % LOOP_LENGTH) + LOOP_LENGTH) % LOOP_LENGTH;
  const milestoneWorldX = 4 * SCENE_SPAN;
  const relX = milestoneWorldX - cyclePos;
  const towerOffsetX = getTowerOffset();
  const towerCenterX = currentTruckScreenPos.x + relX + towerOffsetX;

  const natW = truckAssets.aniaTowerImg.naturalWidth || 600;
  const natH = truckAssets.aniaTowerImg.naturalHeight || 900;
  const drawW = width < 960 ? 210 : 280;
  const drawH = drawW * (natH / natW);

  const roadLineY = Math.min(height - 125, Math.max(height * 0.67, 360));
  const towerBottomY = roadLineY + 6;
  const towerTopY = towerBottomY - drawH * 0.96;

  const canvasRect = canvas ? canvas.getBoundingClientRect() : parentRect;
  const baseLeft = canvasRect.left - parentRect.left;
  const baseTop = canvasRect.top - parentRect.top;

  const pad = 16;
  return {
    rect: {
      left: baseLeft + towerCenterX - drawW * 0.48 - pad,
      top: baseTop + towerTopY - pad,
      right: baseLeft + towerCenterX + drawW * 0.48 + pad,
      bottom: baseTop + towerBottomY + pad
    },
    leftUpperX: baseLeft + towerCenterX - drawW * 0.55,
    rightUpperX: baseLeft + towerCenterX + drawW * 0.55,
    upperTopY: baseTop + towerTopY + 12
  };
}

function updateHotspotPopoverPosition() {
  if (!popoverEl || selectedHotspotIndex === null) return;

  const activeBtn = document.querySelector(`.pure-icon-hotspot[data-hp-idx="${selectedHotspotIndex}"]`);
  if (!activeBtn) return;

  const parent = popoverEl.offsetParent || popoverEl.parentElement;
  if (!parent) return;

  const parentRect = parent.getBoundingClientRect();
  const btnRect = activeBtn.getBoundingClientRect();
  const cardW = popoverEl.offsetWidth || 300;
  const cardH = popoverEl.offsetHeight || 190;

  const iconCenterX = btnRect.left - parentRect.left + btnRect.width * 0.5;
  const iconCenterY = btnRect.top - parentRect.top + btnRect.height * 0.5;

  const containerW = parent.clientWidth || parentRect.width || window.innerWidth;
  const containerH = parent.clientHeight || parentRect.height || window.innerHeight;
  const margin = 12;
  const gap = 24;
  const iconPad = 44;

  const activeIconRect = {
    left: btnRect.left - parentRect.left - iconPad,
    top: btnRect.top - parentRect.top - iconPad,
    right: btnRect.right - parentRect.left + iconPad,
    bottom: btnRect.bottom - parentRect.top + iconPad
  };

  const truckRect = getTruckRectInParent(parent, parentRect);
  const robberyRect = getRobberyRectInParent(parent, parentRect);
  const gasStationInfo = getGasStationInfoInParent(parent, parentRect);
  const gasStationRect = gasStationInfo ? gasStationInfo.rect : null;
  const aniaTowerInfo = getAniaTowerInfoInParent(parent, parentRect);
  const aniaTowerRect = aniaTowerInfo ? aniaTowerInfo.rect : null;

  const editorialEl = document.querySelector('.home-editorial-card');
  let editorialRect = null;
  if (editorialEl && containerW >= 960) {
    const er = editorialEl.getBoundingClientRect();
    editorialRect = {
      left: er.left - parentRect.left - 12,
      top: er.top - parentRect.top - 10,
      right: er.right - parentRect.left + 16,
      bottom: er.bottom - parentRect.top + 14
    };
  }

  const minAllowedLeft = editorialRect
    ? Math.min(containerW - cardW - margin, Math.max(margin, editorialRect.right))
    : margin;

  const allIconRects = [activeIconRect];
  document.querySelectorAll('.pure-icon-hotspot').forEach((btn, idx) => {
    if (idx === selectedHotspotIndex) return;
    const r = btn.getBoundingClientRect();
    allIconRects.push({
      left: r.left - parentRect.left - iconPad,
      top: r.top - parentRect.top - iconPad,
      right: r.right - parentRect.left + iconPad,
      bottom: r.bottom - parentRect.top + iconPad
    });
  });

  const clampLeft = (val) => Math.max(minAllowedLeft, Math.min(containerW - cardW - margin, val));
  const clampTop = (val) => Math.max(margin, Math.min(containerH - cardH - 64, val));

  const preferRight = iconCenterX < containerW * 0.52;
  const sideA = preferRight ? 'right' : 'left';
  const sideB = preferRight ? 'left' : 'right';

  const leftForSide = (side) =>
    side === 'right'
      ? clampLeft(iconCenterX + btnRect.width * 0.5 + gap)
      : clampLeft(iconCenterX - btnRect.width * 0.5 - gap - cardW);

  const candidates = [];

  if (activeSceneIndex === 3 && gasStationInfo) {
    if (selectedHotspotIndex === 2) {
      candidates.push({
        side: 'above',
        left: clampLeft(gasStationInfo.leftCanopyX - cardW * 0.5),
        top: clampTop(gasStationInfo.canopyTop - cardH - 22)
      });
    } else if (selectedHotspotIndex === 3) {
      candidates.push({
        side: 'above',
        left: clampLeft(gasStationInfo.rightCanopyX - cardW * 0.5),
        top: clampTop(gasStationInfo.canopyTop - cardH - 22)
      });
    } else if (selectedHotspotIndex === 0) {
      candidates.push({
        side: 'above',
        left: clampLeft(iconCenterX - cardW * 0.4),
        top: clampTop(iconCenterY - cardH - 18)
      });
    } else if (selectedHotspotIndex === 1) {
      candidates.push({
        side: 'above',
        left: clampLeft(iconCenterX - cardW * 0.55),
        top: clampTop(iconCenterY - cardH - 18)
      });
    }
  } else if (activeSceneIndex === 4 && aniaTowerInfo) {
    if (selectedHotspotIndex === 1) {
      candidates.push({
        side: 'left',
        left: clampLeft(iconCenterX - cardW - 36),
        top: clampTop(iconCenterY - cardH * 0.5)
      });
      candidates.push({
        side: 'above',
        left: clampLeft(iconCenterX - cardW * 0.5),
        top: clampTop(iconCenterY - cardH - 28)
      });
    } else if (selectedHotspotIndex === 2) {
      candidates.push({
        side: 'left',
        left: clampLeft(aniaTowerInfo.leftUpperX - cardW - 14),
        top: clampTop(aniaTowerInfo.upperTopY)
      });
    } else if (selectedHotspotIndex === 3) {
      candidates.push({
        side: 'right',
        left: clampLeft(aniaTowerInfo.rightUpperX + 14),
        top: clampTop(aniaTowerInfo.upperTopY)
      });
    } else if (selectedHotspotIndex === 0) {
      candidates.push({
        side: 'above',
        left: clampLeft(iconCenterX - cardW * 0.5),
        top: clampTop(iconCenterY - cardH - 18)
      });
    }
  }

  candidates.push(
    { side: sideA, left: clampLeft(iconCenterX - cardW * 0.5), top: clampTop(iconCenterY - cardH - btnRect.height * 0.5 - gap) },
    { side: sideA, left: leftForSide(sideA), top: clampTop(iconCenterY - cardH * 0.5) },
    { side: sideB, left: leftForSide(sideB), top: clampTop(iconCenterY - cardH * 0.5) },
    { side: sideA, left: clampLeft(iconCenterX - cardW * 0.5), top: clampTop(iconCenterY + btnRect.height * 0.5 + gap) },
    { side: sideB, left: clampLeft(iconCenterX - cardW * 0.5), top: clampTop(iconCenterY - cardH - btnRect.height * 0.5 - gap) },
    { side: sideB, left: clampLeft(iconCenterX - cardW * 0.5), top: clampTop(iconCenterY + btnRect.height * 0.5 + gap) }
  );

  let best = candidates[0];
  let bestScore = Infinity;

  candidates.forEach((cand) => {
    const cardRect = { left: cand.left, top: cand.top, right: cand.left + cardW, bottom: cand.top + cardH };
    let overlap = 0;
    allIconRects.forEach((ir) => {
      overlap += rectOverlapArea(cardRect, ir) * 6;
    });
    if (truckRect) overlap += rectOverlapArea(cardRect, truckRect) * 4;
    if (robberyRect) overlap += rectOverlapArea(cardRect, robberyRect) * 4;
    if (gasStationRect) overlap += rectOverlapArea(cardRect, gasStationRect) * 4;
    if (aniaTowerRect) overlap += rectOverlapArea(cardRect, aniaTowerRect) * 4;
    if (editorialRect) overlap += rectOverlapArea(cardRect, editorialRect) * 4;
    const dist = Math.hypot(cand.left + cardW * 0.5 - iconCenterX, cand.top + cardH * 0.5 - iconCenterY);
    const score = overlap * 100000 + dist;
    if (score < bestScore) {
      bestScore = score;
      best = cand;
    }
  });

  popoverEl.style.left = `${best.left.toFixed(1)}px`;
  popoverEl.style.top = `${best.top.toFixed(1)}px`;
  popoverEl.classList.remove('is-right', 'is-left', 'is-above', 'is-below');
}

function renderSceneHotspots(sceneIdx) {
  const scene = SCENES[sceneIdx];
  selectedHotspotIndex = null;
  selectedHotspotScreenPos = null;
  if (popoverEl) popoverEl.classList.remove('visible');
  if (!hotspotsMount) return;

  hotspotsMount.innerHTML = scene.hotspots
    .map(
      (hp, idx) =>
        `<button type="button" class="pure-icon-hotspot" data-hp-idx="${idx}" onclick="toggleHotspotPopover(${idx}, event)" aria-label="${hp.title}">${LINEAR_ICONS[hp.icon]}<span class="icon-tag">${hp.label}</span></button>`
    )
    .join('');

  if (width > 0 && height > 0) {
    const roadLineY = Math.min(height - 125, Math.max(height * 0.67, 360));
    const baseTruckX = getBaseTruckX();
    const baseTruckY = roadLineY + 78;
    updateHotspotsScreenPositions(baseTruckX, baseTruckY);
  }
}

function toggleHotspotPopover(hpIdx, event) {
  if (event) event.stopPropagation();

  if (selectedHotspotIndex === hpIdx) {
    closeHotspotPopover();
    return;
  }

  selectedHotspotIndex = hpIdx;
  const scene = SCENES[activeSceneIndex];
  const hp = scene.hotspots[hpIdx];

  document.querySelectorAll('.pure-icon-hotspot').forEach((btn, idx) => {
    btn.classList.toggle('is-selected', idx === hpIdx);
    if (idx === hpIdx) {
      const leftVal = parseFloat(btn.style.left);
      const topVal = parseFloat(btn.style.top);
      if (!Number.isNaN(leftVal) && !Number.isNaN(topVal)) {
        selectedHotspotScreenPos = { x: leftVal, y: topVal };
      }
    }
  });

  const eyebrowEl = document.getElementById('popover-eyebrow');
  const titleEl = document.getElementById('popover-title');
  const descEl = document.getElementById('popover-desc');
  const metricLabelEl = document.getElementById('popover-metric-label');
  const metricValueEl = document.getElementById('popover-metric-value');

  if (eyebrowEl) eyebrowEl.textContent = hp.eyebrow;
  if (titleEl) titleEl.textContent = hp.title;
  if (descEl) descEl.textContent = hp.desc;
  if (metricLabelEl) metricLabelEl.textContent = hp.metricLabel;
  if (metricValueEl) metricValueEl.textContent = hp.metricValue;
  if (popoverEl) {
    popoverEl.classList.add('visible');
    requestAnimationFrame(updateHotspotPopoverPosition);
  }
}

function closeHotspotPopover() {
  selectedHotspotIndex = null;
  selectedHotspotScreenPos = null;
  if (popoverEl) popoverEl.classList.remove('visible');
  document.querySelectorAll('.pure-icon-hotspot').forEach((btn) => {
    btn.classList.remove('is-selected');
  });
}

function parseStatValue(rawText) {
  const str = String(rawText || '').trim();
  const match = str.match(/^([+-]?)\s*([0-9]+(?:\.[0-9]+)?)\s*(.*)$/);
  if (!match) {
    return { prefix: '', target: null, suffix: '', decimals: 0, raw: str };
  }
  const sign = match[1] || '';
  const numPart = match[2];
  const suffix = match[3] || '';
  const decimals = numPart.includes('.') ? numPart.split('.')[1].length : 0;
  return {
    prefix: sign,
    target: parseFloat(numPart),
    suffix,
    decimals,
    raw: str
  };
}

function renderStatText(el, prefix, numVal, suffix, decimals) {
  if (!el) return;
  const formatted =
    decimals > 0
      ? numVal.toFixed(decimals)
      : Math.round(numVal).toLocaleString('en-US');
  if (prefix === '+') {
    el.innerHTML = `<span>+</span>${formatted}${suffix}`;
  } else {
    el.textContent = `${prefix}${formatted}${suffix}`;
  }
}

function animateStatCounter(el, targetRawText, duration = 2400) {
  if (!el) return;
  if (statCounterRaf) {
    cancelAnimationFrame(statCounterRaf);
    statCounterRaf = null;
  }

  const parsed = parseStatValue(targetRawText);
  if (parsed.target === null) {
    el.textContent = parsed.raw;
    return;
  }

  const startVal = parsed.target * 0.25;
  const startTime = performance.now();

  function step(now) {
    const elapsed = now - startTime;
    const t = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - t, 2.4);
    const currentVal = startVal + (parsed.target - startVal) * eased;

    renderStatText(el, parsed.prefix, currentVal, parsed.suffix, parsed.decimals);

    if (t < 1) {
      statCounterRaf = requestAnimationFrame(step);
    } else {
      renderStatText(el, parsed.prefix, parsed.target, parsed.suffix, parsed.decimals);
      statCounterRaf = null;
    }
  }

  statCounterRaf = requestAnimationFrame(step);
}

function updateEditorialUI(index) {
  const scene = SCENES[index];

  const statNumberEl = document.getElementById('hero-stat-number');
  const statLabelEl = document.getElementById('hero-stat-label');
  const titleEl = document.getElementById('hero-title');
  const descEl = document.getElementById('hero-desc');
  const primaryBtn = document.getElementById('hero-primary-btn');
  const secondaryBtn = document.getElementById('hero-secondary-btn');

  if (statNumberEl && scene.statNumber) {
    animateStatCounter(statNumberEl, scene.statNumber, 2400);
  }
  if (statLabelEl && scene.statLabel) {
    statLabelEl.textContent = scene.statLabel;
  }
  if (titleEl) titleEl.textContent = scene.title;
  if (descEl) descEl.textContent = scene.desc;

  [primaryBtn, secondaryBtn].forEach((btn) => {
    if (!btn) return;
    btn.style.display = 'none';
    btn.onclick = null;
    if (btn.parentElement && btn.parentElement.classList.contains('hero-cta-row')) {
      btn.parentElement.style.display = 'none';
    }
  });

  document.querySelectorAll('.dock-btn').forEach((btn, idx) => {
    btn.classList.toggle('active', idx === index);
  });
}

function easeSmoothHeavyVehicle(t) {
  return t * t * (3 - 2 * t);
}

function startTravelTo(targetX) {
  const distance = targetX - state.worldX;
  if (Math.abs(distance) < 0.5) {
    state.worldX = targetX;
    state.isMoving = false;
    state.velocity = 0;
    state.arrivalProgress = 1;
    state.cabinPitch = 0;
    state.cabinBounce = 0;
    state.hotspotsDriftX = 0;
    setUnitStoppedState(true);
    return;
  }

  state.startWorldX = state.worldX;
  state.targetWorldX = targetX;
  state.moveElapsed = 0;
  state.arrivalProgress = 0;
  const spans = Math.max(1, Math.abs(distance) / SCENE_SPAN);
  state.moveDuration = Math.min(5.6, Math.max(3.8, 3.3 + spans * 0.45));
  state.isMoving = true;
  setUnitStoppedState(false);
}

function selectScene(index) {
  const targetIndex = ((index % SCENES.length) + SCENES.length) % SCENES.length;
  const currentMod = ((state.worldX % LOOP_LENGTH) + LOOP_LENGTH) % LOOP_LENGTH;
  const desiredMod = targetIndex * SCENE_SPAN;

  let forwardDelta = desiredMod - currentMod;
  if (forwardDelta < -0.5) {
    forwardDelta += LOOP_LENGTH;
  }

  pendingSceneIndex = targetIndex;
  updateEditorialUI(targetIndex);
  startTravelTo(state.worldX + Math.max(0, forwardDelta));
}

function nextScene() {
  selectScene((activeSceneIndex + 1) % SCENES.length);
}

function prevScene() {
  const prevIdx = (activeSceneIndex - 1 + SCENES.length) % SCENES.length;
  const currentMod = ((state.worldX % LOOP_LENGTH) + LOOP_LENGTH) % LOOP_LENGTH;
  const desiredMod = prevIdx * SCENE_SPAN;
  let delta = desiredMod - currentMod;
  if (delta > 0.5) delta -= LOOP_LENGTH;

  pendingSceneIndex = prevIdx;
  updateEditorialUI(prevIdx);
  startTravelTo(state.worldX + delta);
}

function resizeCanvas() {
  if (!canvas || !ctx) return;
  const container = document.getElementById('threejs-canvas-container') || canvas.parentElement;
  const rect = container ? container.getBoundingClientRect() : canvas.getBoundingClientRect();
  width = Math.max(
    320,
    Math.floor((container && container.clientWidth) || rect.width || window.innerWidth || 1280)
  );
  height = Math.max(
    360,
    Math.floor(
      (container && container.clientHeight) || rect.height || window.innerHeight || 680
    )
  );

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  buildAsphaltPattern();
  updateHotspotPopoverPosition();
}

function drawGroundShadow(cx, cy, rx, ry, alpha = 0.22) {
  ctx.save();
  const grad = ctx.createRadialGradient(cx, cy, rx * 0.12, cx, cy, rx);
  grad.addColorStop(0, `rgba(15, 23, 42, ${alpha.toFixed(3)})`);
  grad.addColorStop(0.6, `rgba(15, 23, 42, ${(alpha * 0.35).toFixed(3)})`);
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHighwayBackground(roadLineY) {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, roadLineY);
  skyGrad.addColorStop(0, '#B9D6F2');
  skyGrad.addColorStop(0.55, '#E2EEF9');
  skyGrad.addColorStop(1, '#EEF3F8');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, roadLineY);

  if (!truckAssets.bgLoaded || truckAssets.bgImg.naturalWidth <= 0) return;

  const img = truckAssets.bgImg;
  const natW = img.naturalWidth;
  const natH = img.naturalHeight;

  const horizonUV = 0.675;
  const bgScale = Math.max((roadLineY + 12) / (natH * horizonUV), (width / natW) * 1.65);
  const drawW = natW * bgScale;
  const drawH = natH * bgScale;
  const bgY = roadLineY - drawH * horizonUV;

  const panRange = Math.max(80, drawW - width);
  const smoothRatio = 1 - Math.exp(-state.worldX * 0.000045);
  const bgX = -panRange * smoothRatio;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, roadLineY);
  ctx.clip();

  ctx.drawImage(img, 0, 0, natW, natH, bgX, bgY, drawW, drawH);

  const valleyMist = ctx.createLinearGradient(0, roadLineY - 46, 0, roadLineY);
  valleyMist.addColorStop(0, 'rgba(232, 240, 248, 0)');
  valleyMist.addColorStop(1, 'rgba(198, 208, 218, 0.34)');
  ctx.fillStyle = valleyMist;
  ctx.fillRect(0, roadLineY - 46, width, 46);

  ctx.restore();
}

function drawRealisticPavementRoad(roadLineY, dashY) {
  const roadBottom = height;
  const roadHeight = Math.max(120, roadBottom - roadLineY);

  const asphaltGrad = ctx.createLinearGradient(0, roadLineY, 0, roadBottom);
  asphaltGrad.addColorStop(0, '#6B727D');
  asphaltGrad.addColorStop(0.18, '#5E6570');
  asphaltGrad.addColorStop(0.58, '#515862');
  asphaltGrad.addColorStop(1, '#444A54');
  ctx.fillStyle = asphaltGrad;
  ctx.fillRect(0, roadLineY, width, roadHeight);

  if (asphaltPattern && asphaltPatternCanvas) {
    const tileW = asphaltPatternCanvas.width;
    const offsetX = -((((state.worldX * 0.92) % tileW) + tileW) % tileW);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, roadLineY, width, roadHeight);
    ctx.clip();
    ctx.translate(offsetX, roadLineY);
    ctx.fillStyle = asphaltPattern;
    ctx.fillRect(-offsetX, 0, width + tileW * 2, roadHeight);
    ctx.restore();
  }

  ctx.fillStyle = 'rgba(241, 245, 249, 0.32)';
  ctx.fillRect(0, roadLineY + 1, width, 1.2);

  const dashPeriod = 140;
  const dashOffset = (((state.worldX * 0.92) % dashPeriod) + dashPeriod) % dashPeriod;
  ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
  for (let dx = -dashPeriod; dx <= width + dashPeriod; dx += dashPeriod) {
    ctx.fillRect(dx - dashOffset, dashY, 68, 3);
  }
}

function drawLeftTextOverlayVeil(roadLineY) {
  const veilWidth = Math.min(width, Math.max(width * 0.72, 640));
  const leftEditorialWash = ctx.createLinearGradient(0, 0, veilWidth, 0);
  leftEditorialWash.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
  leftEditorialWash.addColorStop(0.4, 'rgba(255, 255, 255, 0.62)');
  leftEditorialWash.addColorStop(0.75, 'rgba(255, 255, 255, 0.16)');
  leftEditorialWash.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = leftEditorialWash;
  ctx.fillRect(0, 0, veilWidth, height);

  const leftTextHalo = ctx.createRadialGradient(
    width * 0.19,
    height * 0.16,
    25,
    width * 0.21,
    height * 0.18,
    width * 0.4
  );
  leftTextHalo.addColorStop(0, 'rgba(255, 255, 255, 0.86)');
  leftTextHalo.addColorStop(0.68, 'rgba(255, 255, 255, 0.32)');
  leftTextHalo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = leftTextHalo;
  ctx.fillRect(0, 0, veilWidth, roadLineY);
}

function drawWarehouseDepartureYard(screenX, roadLineY) {
  const source = warehouseCleanedCanvas || truckAssets.warehouseImg;
  if (!source || !truckAssets.warehouseLoaded) return;

  const natW = source.width || source.naturalWidth || 1280;
  const natH = source.height || source.naturalHeight || 720;
  const drawH = Math.min(height * 0.46, 390);
  const drawW = drawH * (natW / natH);
  const xPos = screenX + getWarehouseOffset();
  const yPos = roadLineY - drawH + 38;

  if (xPos > width + 600 || xPos + drawW < -600) return;

  ctx.save();
  drawGroundShadow(xPos + drawW * 0.5, roadLineY + 2, drawW * 0.4, 7, 0.18);
  ctx.drawImage(source, 0, 0, natW, natH, xPos, yPos, drawW, drawH);
  ctx.restore();
}

function drawPulsingGeofence(truckX, baseTruckY, alpha) {
  if (alpha <= 0.01) return;

  const scale = width < 960 ? 0.68 : 1;
  const pulseWave = 0.5 + 0.5 * Math.sin(state.time * 2.4);
  const rx = (565 + pulseWave * 14) * scale;
  const ry = (38 + pulseWave * 3) * scale;
  const centerX = truckX + (width < 960 ? 225 : 315) * scale;
  const centerY = baseTruckY + 4 * scale;

  ctx.save();
  ctx.globalAlpha = alpha;

  const fillGrad = ctx.createRadialGradient(centerX, centerY, rx * 0.15, centerX, centerY, rx);
  fillGrad.addColorStop(0, `rgba(0, 86, 184, ${0.12 + pulseWave * 0.06})`);
  fillGrad.addColorStop(0.75, `rgba(0, 86, 184, ${0.06 + pulseWave * 0.04})`);
  fillGrad.addColorStop(1, 'rgba(0, 86, 184, 0)');

  ctx.fillStyle = fillGrad;
  ctx.beginPath();
  ctx.ellipse(centerX, centerY, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = `rgba(0, 86, 184, ${0.46 + pulseWave * 0.28})`;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(centerX, centerY, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  const innerRx = rx * 0.94;
  const innerRy = ry * 0.88;
  ctx.strokeStyle = `rgba(0, 91, 187, ${0.28 + (1 - pulseWave) * 0.22})`;
  ctx.lineWidth = 1.2;
  ctx.setLineDash([8, 5]);
  ctx.beginPath();
  ctx.ellipse(centerX, centerY, innerRx, innerRy, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();
}

function drawRealisticRobberyIntercept(screenX, laneY) {
  if (screenX < -520 || screenX > width + 520) return;
  const scale = width < 960 ? 0.92 : 1.15;

  drawGroundShadow(screenX - 18 * scale, laneY - 2 * scale, 180 * scale, 9 * scale, 0.22);

  ctx.save();
  ctx.translate(screenX, laneY);
  ctx.scale(scale, scale);

  ctx.save();
  ctx.translate(48, 0);
  if (truckAssets.suvLoaded && truckAssets.suvImg.naturalWidth > 0) {
    const natW = truckAssets.suvImg.naturalWidth;
    const natH = truckAssets.suvImg.naturalHeight;
    const drawW = 305;
    const drawH = drawW * (natH / natW);
    ctx.drawImage(truckAssets.suvImg, -drawW * 0.5, -drawH * 0.785, drawW, drawH);
  }
  ctx.restore();

  ctx.save();
  ctx.translate(-118, 2);
  if (truckAssets.thiefLoaded && truckAssets.thiefImg.naturalWidth > 0) {
    const natW = truckAssets.thiefImg.naturalWidth;
    const natH = truckAssets.thiefImg.naturalHeight;
    const drawH = 116;
    const drawW = drawH * (natW / natH);
    ctx.drawImage(truckAssets.thiefImg, -drawW * 0.5, -drawH * 0.95, drawW, drawH);
  }
  ctx.restore();

  ctx.restore();
}

function drawForegroundAccident(screenX, truckLaneY) {
  if (screenX < -720 || screenX > width + 720) return;
  if (!truckAssets.accidentLoaded || truckAssets.accidentImg.naturalWidth <= 0) return;

  const targetBottomY = height - 54;
  const lowerLaneY = Math.min(height - 46, Math.max(truckLaneY + 36, targetBottomY));
  const natW = truckAssets.accidentImg.naturalWidth;
  const natH = truckAssets.accidentImg.naturalHeight;
  const drawW = width < 960 ? 420 : 510;
  const drawH = drawW * (natH / natW);

  drawGroundShadow(screenX + 10, lowerLaneY - 6, drawW * 0.42, 11, 0.24);

  ctx.save();
  ctx.translate(screenX, lowerLaneY);
  ctx.drawImage(truckAssets.accidentImg, -drawW * 0.5, -drawH * 0.90, drawW, drawH);
  ctx.restore();
}

function drawAdasScanBeam(truckX, baseTruckY, accidentScreenX, accidentLaneY, alpha) {
  if (alpha <= 0.01) return;

  const scale = width < 960 ? 0.68 : 1;
  const frontX = truckX + 245 * scale;
  const frontY = baseTruckY - 76 * scale;
  const targetX = accidentScreenX - 55 * scale;
  const targetY = accidentLaneY - 58 * scale;
  const pulse = 0.5 + Math.sin(state.time * 2.8) * 0.5;

  ctx.save();
  ctx.globalAlpha = alpha;

  const coneGrad = ctx.createLinearGradient(frontX, frontY, targetX, targetY);
  coneGrad.addColorStop(0, 'rgba(0, 91, 187, 0.28)');
  coneGrad.addColorStop(0.75, 'rgba(0, 91, 187, 0.13)');
  coneGrad.addColorStop(1, 'rgba(0, 86, 184, 0.20)');

  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(frontX, frontY - 6 * scale);
  ctx.lineTo(targetX, targetY - 54 * scale);
  ctx.lineTo(targetX, targetY + 32 * scale);
  ctx.lineTo(frontX, frontY + 10 * scale);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(0, 91, 187, 0.58)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(frontX, frontY - 6 * scale);
  ctx.lineTo(targetX, targetY - 54 * scale);
  ctx.moveTo(frontX, frontY + 10 * scale);
  ctx.lineTo(targetX, targetY + 32 * scale);
  ctx.stroke();

  const waveCount = 3;
  for (let w = 0; w < waveCount; w++) {
    const t = (state.time * 0.65 + w / waveCount) % 1;
    const wx = frontX + (targetX - frontX) * t;
    const wy = frontY + (targetY - frontY) * t;
    const halfSpan = (8 + t * 40) * scale;
    ctx.strokeStyle = `rgba(0, 91, 187, ${(1 - t) * 0.45})`;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(wx, wy - halfSpan);
    ctx.lineTo(wx, wy + halfSpan * 0.7);
    ctx.stroke();
  }

  ctx.strokeStyle = `rgba(0, 86, 184, ${0.38 + pulse * 0.28})`;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.ellipse(targetX + 42 * scale, targetY - 10 * scale, 118 * scale, 52 * scale, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();
}

function drawAniaTowerSignal(emitterX, emitterY) {
  if (emitterX < -820 || emitterX > width + 820) return;

  ctx.save();

  const corePulse = 0.5 + 0.5 * Math.sin(state.time * 4);
  ctx.fillStyle = `rgba(0, 86, 184, ${0.65 + corePulse * 0.25})`;
  ctx.beginPath();
  ctx.arc(emitterX, emitterY, 4.5, 0, Math.PI * 2);
  ctx.fill();

  const ringCount = 4;
  for (let r = 0; r < ringCount; r++) {
    const progress = (state.time * 0.45 + r / ringCount) % 1;
    const radius = 20 + progress * 680;
    const fade = Math.pow(1 - progress, 1.8);

    ctx.strokeStyle = `rgba(0, 86, 184, ${fade * 0.52})`;
    ctx.lineWidth = 1.7 - progress * 0.8;
    ctx.beginPath();
    ctx.arc(emitterX, emitterY + 95, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(0, 91, 187, ${fade * 0.3})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(emitterX, emitterY + 95, radius * 0.92, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawMilestone(sceneIdx, screenX, roadLineY) {
  if (sceneIdx !== 3 && sceneIdx !== 4) return;

  ctx.save();
  ctx.translate(screenX, roadLineY);

  if (sceneIdx === 3 && truckAssets.gasStationLoaded && truckAssets.gasStationImg.naturalWidth > 0) {
    const stationOffsetX = getStationOffset();
    const natW = truckAssets.gasStationImg.naturalWidth;
    const natH = truckAssets.gasStationImg.naturalHeight;
    const drawW = width < 960 ? 480 : 620;
    const drawH = drawW * (natH / natW);
    drawGroundShadow(stationOffsetX, 74, drawW * 0.4, 9, 0.2);
    ctx.save();
    ctx.translate(stationOffsetX, 78);
    ctx.drawImage(truckAssets.gasStationImg, -drawW * 0.5, -drawH, drawW, drawH);
    ctx.restore();
  } else if (sceneIdx === 4 && truckAssets.aniaTowerLoaded && truckAssets.aniaTowerImg.naturalWidth > 0) {
    const towerOffsetX = getTowerOffset();
    const natW = truckAssets.aniaTowerImg.naturalWidth;
    const natH = truckAssets.aniaTowerImg.naturalHeight;
    const drawW = width < 960 ? 210 : 280;
    const drawH = drawW * (natH / natW);
    drawGroundShadow(towerOffsetX, 4, drawW * 0.35, 8, 0.2);
    ctx.save();
    ctx.translate(towerOffsetX, 6);
    drawAniaTowerSignal(0, -drawH * 0.94);
    ctx.drawImage(truckAssets.aniaTowerImg, -drawW * 0.5, -drawH * 0.96, drawW, drawH);
    ctx.restore();
  }

  ctx.restore();
}

function drawMotumTruck(truckX, baseTruckY, wheelAngle, cabinPitch, cabinBounce = 0) {
  if (!truckAssets.bodyLoaded) return;

  const natW = truckAssets.bodyImg.naturalWidth || 2816;
  const natH = truckAssets.bodyImg.naturalHeight || 978;
  const drawW = width < 960 ? 410 : 620;
  const drawH = drawW * (natH / natW);
  const leftX = -drawW * 0.52;
  const topY = -drawH * 0.905;

  ctx.save();
  ctx.translate(truckX, baseTruckY);

  drawGroundShadow(drawW * 0.02, -drawH * 0.095, drawW * 0.44, 9.5, 0.24);

  ctx.save();
  ctx.translate(0, cabinBounce);
  ctx.rotate(cabinPitch);
  ctx.drawImage(truckAssets.bodyImg, leftX, topY, drawW, drawH);
  ctx.restore();

  TRUCK_AXLES_UV.forEach((axle) => {
    const wx = leftX + drawW * axle.u;
    const wy = topY + drawH * axle.v;
    const radius = drawH * axle.r;

    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(wheelAngle);

    if (truckAssets.wheelLoaded) {
      ctx.drawImage(truckAssets.wheelImg, -radius, -radius, radius * 2, radius * 2);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#081E43';
      ctx.fill();
    }
    ctx.restore();
  });

  ctx.restore();
}

function updateHotspotsScreenPositions(truckX, baseTruckY) {
  currentTruckScreenPos = { x: truckX, y: baseTruckY };
  const scene = SCENES[activeSceneIndex];
  const cfg = SCENE_LAYOUT_CONFIG[activeSceneIndex] || SCENE_LAYOUT_CONFIG[0];
  if (!scene || !hotspotsMount) return;

  hotspotsMount.style.opacity = state.hotspotsAlpha.toFixed(3);
  hotspotsMount.style.pointerEvents = state.hotspotsAlpha > 0.35 && !state.isMoving ? 'auto' : 'none';

  const xScale = width < 960 ? 0.68 : 1;
  const yScale = width < 960 ? 0.82 : 1;
  const buttons = hotspotsMount.querySelectorAll('.pure-icon-hotspot');
  buttons.forEach((btn, idx) => {
    const hp = scene.hotspots[idx];
    if (!hp) return;
    const x = truckX + (hp.offsetX + (cfg.hotspotShiftX || 0)) * xScale;
    const y = baseTruckY + hp.offsetY * yScale;
    btn.style.left = `${x.toFixed(1)}px`;
    btn.style.top = `${y.toFixed(1)}px`;
    btn.style.transform = state.isMoving
      ? `translate(-50%, -50%) translateX(${state.hotspotsDriftX.toFixed(1)}px)`
      : 'translate(-50%, -50%)';
    if (selectedHotspotIndex === idx) {
      selectedHotspotScreenPos = { x, y };
    }
  });

  if (selectedHotspotIndex !== null && popoverEl && popoverEl.classList.contains('visible')) {
    updateHotspotPopoverPosition();
  }
}

function animate(now) {
  if (!canvas || !ctx) return;

  if (width === 0 || height === 0) {
    resizeCanvas();
  }

  const dt = Math.min((now - lastTimestamp) / 1000, 0.05);
  lastTimestamp = now;
  state.time += dt;

  if (state.isMoving) {
    const prevX = state.worldX;

    state.moveElapsed += dt;
    const progress = Math.min(state.moveElapsed / state.moveDuration, 1);
    const eased = easeSmoothHeavyVehicle(progress);

    state.worldX = state.startWorldX + (state.targetWorldX - state.startWorldX) * eased;
    state.arrivalProgress = eased;
    const deltaX = state.worldX - prevX;
    state.velocity = deltaX / Math.max(dt, 0.001);
    state.wheelAngle += deltaX * 0.068;

    const fadeOutProgress = Math.min(state.moveElapsed / 0.45, 1);
    state.hotspotsAlpha = 1 - fadeOutProgress;
    const dirSign = state.targetWorldX >= state.startWorldX ? -1 : 1;
    state.hotspotsDriftX = dirSign * fadeOutProgress * 16;

    const accelNorm = 6 * progress * (1 - progress);
    const dirPitch = state.targetWorldX >= state.startWorldX ? -1 : 1;
    const targetPitch = dirPitch * (accelNorm - 0.75) * 0.00065;
    state.cabinPitch += (targetPitch - state.cabinPitch) * Math.min(dt * 6, 1);

    const speedFactor = Math.min(1, Math.abs(state.velocity) / 900);
    const targetBounce =
      Math.sin(state.wheelAngle * 1.45) * 1.35 * speedFactor +
      Math.cos(state.wheelAngle * 0.7) * 0.55 * speedFactor;
    state.cabinBounce += (targetBounce - state.cabinBounce) * Math.min(dt * 12, 1);

    if (progress >= 1) {
      state.worldX = state.targetWorldX;
      state.isMoving = false;
      state.velocity = 0;
      state.arrivalProgress = 1;
      state.cabinPitch = 0;
      state.cabinBounce = 0;
      state.hotspotsDriftX = 0;
      setUnitStoppedState(true);
    }
  } else {
    state.velocity = 0;
    state.cabinPitch += (0 - state.cabinPitch) * Math.min(dt * 8, 1);
    state.cabinBounce += (0 - state.cabinBounce) * Math.min(dt * 10, 1);
    state.arrivalProgress = 1;
    state.hotspotsAlpha += (1 - state.hotspotsAlpha) * Math.min(dt * 3.4, 1);
    state.hotspotsDriftX += (0 - state.hotspotsDriftX) * Math.min(dt * 8, 1);
  }

  const cyclePos = ((state.worldX % LOOP_LENGTH) + LOOP_LENGTH) % LOOP_LENGTH;

  ctx.clearRect(0, 0, width, height);

  const roadLineY = Math.min(height - 125, Math.max(height * 0.67, 360));
  const baseTruckX = getBaseTruckX();
  const truckScreenX = baseTruckX;

  const baseTruckY = roadLineY + 78;
  const dashY = baseTruckY + 26;

  drawHighwayBackground(roadLineY);
  drawRealisticPavementRoad(roadLineY, dashY);

  for (let cycleOffset = -1; cycleOffset <= 1; cycleOffset++) {
    for (let i = 3; i < SCENES.length; i++) {
      const milestoneWorldX = i * SCENE_SPAN + cycleOffset * LOOP_LENGTH;
      const relX = milestoneWorldX - cyclePos;
      const screenX = baseTruckX + relX;

      if (screenX > -780 && screenX < width + 780) {
        drawMilestone(i, screenX, roadLineY);
      }
    }
  }

  for (let cycleOffset = -1; cycleOffset <= 1; cycleOffset++) {
    const warehouseWorldX = cycleOffset * LOOP_LENGTH;
    const relX = warehouseWorldX - cyclePos;
    const screenX = baseTruckX + relX;
    drawWarehouseDepartureYard(screenX, roadLineY);
  }

  drawLeftTextOverlayVeil(roadLineY);

  const targetGeofenceAlpha = !state.isMoving && activeSceneIndex === 1 ? 1 : 0;
  state.geofenceAlpha += (targetGeofenceAlpha - state.geofenceAlpha) * Math.min(dt * 4.5, 1);
  drawPulsingGeofence(truckScreenX, baseTruckY, state.geofenceAlpha);

  const accidentOffset = getAccidentOffset();
  let activeAccidentScreenX = null;
  let accidentProximityFactor = 0;

  for (let cycleOffset = -1; cycleOffset <= 1; cycleOffset++) {
    const accidentWorldX = 2 * SCENE_SPAN + cycleOffset * LOOP_LENGTH;
    const relX = accidentWorldX - cyclePos;
    if (Math.abs(relX) < SCENE_SPAN * 0.5) {
      activeAccidentScreenX = baseTruckX + relX + accidentOffset;
      accidentProximityFactor = Math.max(0, 1 - Math.abs(relX) / (SCENE_SPAN * 0.35));
    }
  }

  const targetAdasAlpha = !state.isMoving && activeSceneIndex === 2 ? accidentProximityFactor : 0;
  state.adasBeamAlpha += (targetAdasAlpha - state.adasBeamAlpha) * Math.min(dt * 4.5, 1);

  if (activeAccidentScreenX !== null && state.adasBeamAlpha > 0.01) {
    drawAdasScanBeam(truckScreenX, baseTruckY, activeAccidentScreenX, baseTruckY, state.adasBeamAlpha);
  }

  drawMotumTruck(truckScreenX, baseTruckY, state.wheelAngle, state.cabinPitch, state.cabinBounce);

  for (let cycleOffset = -1; cycleOffset <= 1; cycleOffset++) {
    const robberyWorldX = 1 * SCENE_SPAN + cycleOffset * LOOP_LENGTH;
    const relX = robberyWorldX - cyclePos;
    const screenX = baseTruckX + relX + getInterceptOffset();
    drawRealisticRobberyIntercept(screenX, baseTruckY);
  }

  for (let cycleOffset = -1; cycleOffset <= 1; cycleOffset++) {
    const accidentWorldX = 2 * SCENE_SPAN + cycleOffset * LOOP_LENGTH;
    const relX = accidentWorldX - cyclePos;
    const screenX = baseTruckX + relX + accidentOffset;
    drawForegroundAccident(screenX, baseTruckY);
  }

  updateHotspotsScreenPositions(truckScreenX, baseTruckY);

  requestAnimationFrame(animate);
}

let homeSceneInitialized = false;

function initHomeScene() {
  if (homeSceneInitialized) return;
  canvas =
    document.getElementById('motum-linear-canvas') ||
    document.querySelector('#threejs-canvas-container canvas') ||
    document.querySelector('canvas');
  hotspotsMount = document.getElementById('hotspot-buttons-mount');
  popoverEl = document.getElementById('hotspot-popover');

  if (!canvas) return;
  homeSceneInitialized = true;
  ctx = canvas.getContext('2d');
  if (!ctx) return;

  window.selectScene = selectScene;
  window.nextScene = nextScene;
  window.prevScene = prevScene;
  window.toggleHotspotPopover = toggleHotspotPopover;
  window.closeHotspotPopover = closeHotspotPopover;
  window.initHomeScene = initHomeScene;

  canvas.addEventListener('click', () => {
    if (selectedHotspotIndex !== null) {
      closeHotspotPopover();
    }
  });

  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('load', resizeCanvas);

  preloadTruckAssets();
  resizeCanvas();
  updateEditorialUI(0);
  renderSceneHotspots(0);
  startTravelTo(0);
  lastTimestamp = performance.now();
  requestAnimationFrame(animate);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHomeScene);
  } else {
    initHomeScene();
  }
}