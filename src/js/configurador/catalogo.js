/**
 * Catálogo comercial del configurador 3D.
 *
 * Los textos se basan en las descripciones vigentes del cotizador y de productos.html.
 * No se agregan especificaciones técnicas, dimensiones ni ubicaciones de instalación
 * no documentadas: todas las ubicaciones del visor son ILUSTRATIVAS.
 *
 * Los indicadores (sec, road, save) son valores ilustrativos de configuración que ya
 * existían en el cotizador. No son garantías de reducción de robos, accidentes o consumo.
 */
export const PRODUCTOS = [
  {
    id: 'track',
    nombre: 'Motum Track / Fast Installation',
    corto: 'Motum Track',
    etiquetaProteccion: 'Rastreo y geocercas',
    color: '#1A73E8',
    indicadores: { sec: 25, road: 15, save: 15 },
    resumen:
      'Rastreo en tiempo real, geocercas, botón de pánico, antitamper y paro de motor remoto (incluye opción autoinstalable Plug & Play).',
    funcion:
      'Ubica la unidad en tiempo real y permite operar geocercas, botón de pánico, alertas antitamper y paro de motor remoto. La versión Fast Installation es autoinstalable (Plug & Play).',
    riesgos: ['Robo de unidad y de carga', 'Desvíos de ruta no autorizados', 'Manipulación o desconexión del equipo'],
    dispositivos: ['track_unidad', 'track_panico'],
  },
  {
    id: 'telematics',
    nombre: 'Motum Telematics (Lectura de Motor ECM)',
    corto: 'Motum Telematics',
    etiquetaProteccion: 'Datos de motor',
    color: '#0E9FB0',
    indicadores: { sec: 15, road: 20, save: 40 },
    resumen:
      'Extracción directa de computadora de motor: consumo real de combustible, ralentí, RPM, odómetro y códigos de falla + detección de jammer.',
    funcion:
      'Se integra con la computadora del motor (ECM) para obtener consumo real de combustible, ralentí, RPM, odómetro y códigos de falla, con detección de jammer.',
    riesgos: ['Consumo excesivo de combustible y ralentí', 'Fallas mecánicas no detectadas a tiempo', 'Ataques con inhibidores de señal (jammer)'],
    dispositivos: ['telematics_conector', 'telematics_ecm'],
  },
  {
    id: 'hibrido',
    nombre: 'Motum Híbrido (Celular + Satelital Iridium)',
    corto: 'Motum Híbrido',
    etiquetaProteccion: 'Conectividad celular + satelital',
    color: '#4F5BD5',
    indicadores: { sec: 25, road: 5, save: 10 },
    resumen:
      'Cobertura total en zonas sin señal celular o bajo ataque de inhibidores. Envío de botón de pánico y paro de motor vía satélite.',
    funcion:
      'Combina comunicación celular y satelital (Iridium) para mantener la unidad conectada en zonas sin señal celular o bajo ataque de inhibidores, incluido el envío de botón de pánico y paro de motor vía satélite.',
    riesgos: ['Pérdida de comunicación en zonas sin cobertura', 'Uso de inhibidores durante un robo', 'Retraso en la atención de emergencias'],
    dispositivos: ['hibrido_antena'],
  },
  {
    id: 'maxcam',
    nombre: 'Motum Cam / MaxCam Plus (Videotelemática IA)',
    corto: 'MaxCam Plus',
    etiquetaProteccion: 'Videotelemática',
    color: '#0EA5E9',
    indicadores: { sec: 15, road: 50, save: 20 },
    resumen:
      'Cámara dual Full HD (carretera + cabina) con alertas de fatiga, distracción y colisión frontal, más opción de cámaras auxiliares de carga.',
    funcion:
      'Cámara dual (carretera + cabina) con inteligencia artificial que genera alertas de fatiga, distracción y colisión frontal. Admite cámaras auxiliares de carga como opción.',
    riesgos: ['Fatiga y distracción del operador', 'Colisiones frontales', 'Falta de evidencia ante siniestros'],
    dispositivos: ['maxcam_camara'],
  },
  {
    id: 'backup',
    nombre: 'Motum BackUp + Remolque / Spot Track',
    corto: 'BackUp + Remolque',
    etiquetaProteccion: 'Respaldo y remolque',
    color: '#F5A524',
    indicadores: { sec: 20, road: 10, save: 15 },
    resumen:
      'Segunda línea de defensa oculta con paro de motor independiente, rastreo autónomo de remolques y sensores de puertas/quinta rueda.',
    funcion:
      'Equipo de respaldo oculto con paro de motor independiente como segunda línea de defensa, más rastreo autónomo del remolque y sensores de puertas y de quinta rueda.',
    riesgos: ['Neutralización del rastreador principal', 'Robo o desenganche del remolque', 'Apertura no autorizada de puertas'],
    dispositivos: ['backup_unidad', 'backup_spot', 'backup_puertas', 'backup_quinta'],
  },
];

/** Dispositivos y puntos de integración representados en el visor. */
export const DISPOSITIVOS = {
  track_unidad: {
    producto: 'track',
    nombre: 'Equipo de rastreo',
    ubicacion: 'Interior de cabina, detrás del tablero',
    interior: true,
    principal: true,
  },
  track_panico: {
    producto: 'track',
    nombre: 'Botón de pánico',
    ubicacion: 'Al alcance del operador',
    interior: true,
  },
  telematics_conector: {
    producto: 'telematics',
    nombre: 'Integración con ECM',
    ubicacion: 'Conector de diagnóstico de la unidad',
    interior: true,
    principal: true,
  },
  telematics_ecm: {
    producto: 'telematics',
    nombre: 'Computadora del motor (ECM)',
    ubicacion: 'Compartimento del motor (componente de la unidad)',
    interior: true,
  },
  hibrido_antena: {
    producto: 'hibrido',
    nombre: 'Antena celular + satelital',
    ubicacion: 'Techo de la cabina',
    interior: false,
    principal: true,
  },
  maxcam_camara: {
    producto: 'maxcam',
    nombre: 'Cámara dual carretera + cabina',
    ubicacion: 'Parabrisas, al centro',
    interior: false,
    principal: true,
  },
  backup_unidad: {
    producto: 'backup',
    nombre: 'Equipo de respaldo oculto',
    ubicacion: 'Ubicación oculta dentro de la unidad',
    interior: true,
    principal: true,
  },
  backup_spot: {
    producto: 'backup',
    nombre: 'Rastreador de remolque (Spot Track)',
    ubicacion: 'Remolque',
    interior: false,
  },
  backup_puertas: {
    producto: 'backup',
    nombre: 'Sensor de puertas',
    ubicacion: 'Puertas traseras del remolque',
    interior: false,
  },
  backup_quinta: {
    producto: 'backup',
    nombre: 'Sensor de quinta rueda',
    ubicacion: 'Zona de enganche',
    interior: true,
  },
};

export const MODOS = {
  exterior: { nombre: 'Exterior', ayuda: 'La unidad con sus equipos y puntos interactivos.' },
  tecnico: { nombre: 'Técnico', ayuda: 'Carrocería translúcida para ubicar cada dispositivo.' },
  proteccion: { nombre: 'Protección', ayuda: 'Áreas y funciones de protección de tu configuración.' },
};

export const productoPorId = (id) => PRODUCTOS.find((p) => p.id === id);
