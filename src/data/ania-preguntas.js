export const ANIA_ESCENARIOS = [
  {
    id: 'ubicacion-unidad',
    titulo: '¿Dónde está la unidad?',
    keywords: ['donde esta', 'dónde está', 'ubicacion', 'ubicación', 'posicion', 'posición', 'xf5230', '2550', 'vin'],
    preguntasEjemplo: [
      '¿Dónde está la unidad XF5230?',
      'Recupera la posición de la unidad 2550.',
      '¿Cuál es la última ubicación reportada del VIN?'
    ],
    responder: (texto) => {
      const unidadMatch = texto.match(/\b(xf\d+|2550|vin\s*[a-z0-9]+)\b/i);
      const unidad = unidadMatch ? unidadMatch[0].toUpperCase() : 'XF5230';
      return (
        `Unidad ${unidad} · Último reporte hace 18 seg:\n` +
        `• Ubicación: Autopista México–Puebla, km 74 (sentido Puebla)\n` +
        `• Velocidad: 68 km/h · Motor encendido · En ruta autorizada`
      );
    }
  },
  {
    id: 'sin-posicion',
    titulo: '¿Qué unidades no tienen posición?',
    keywords: ['sin posicion', 'sin posición', 'no tienen posicion', 'no tienen posición', 'desconectad', 'sin reporte', 'without position'],
    preguntasEjemplo: [
      'Muéstrame las unidades sin posición.',
      '¿Qué unidades llevan más de 30 minutos sin reportar?'
    ],
    responder: () =>
      `Unidades sin posición reciente (ejemplo de demo):\n` +
      `• 3 unidades con +25 min sin reporte (posible zona sin cobertura celular o apagado de batería).\n` +
      `• Puedes revisar su último punto conocido y filtrar por corredor o antigüedad de reporte.`
  },
  {
    id: 'trafico-accidentes',
    titulo: '¿Hay tráfico o accidentes?',
    keywords: ['trafico', 'tráfico', 'accidente', 'accidentes', 'cierre', 'cierres', 'bloqueo', 'incidents', 'traffic'],
    preguntasEjemplo: [
      '¿Hay accidentes o cierres en la ruta?',
      'Show incidents near Monterrey.'
    ],
    responder: () =>
      `Alertas viales y de ruta (ejemplo de demo):\n` +
      `• Se reporta carga vehicular moderada en tramos carreteros principales y un incidente vial en carril de baja.\n` +
      `• Te conviene validar si tienes unidades próximas al tramo para ajustar ETA o ruta.`
  },
  {
    id: 'robos-zona',
    titulo: '¿Existen robos en una zona?',
    keywords: ['robo', 'robos', 'nuevo laredo', 'celaya', 'riesgo', 'inseguridad', 'peligro'],
    preguntasEjemplo: [
      'Compárteme los robos en Nuevo Laredo.',
      '¿Hay robos en la zona de Celaya?'
    ],
    responder: (texto) => {
      const zona = /nuevo laredo/i.test(texto)
        ? 'Nuevo Laredo'
        : /celaya/i.test(texto)
        ? 'Celaya'
        : 'la zona consultada';
      return (
        `Historial y zonas de riesgo en ${zona} (ejemplo de demo):\n` +
        `• Consulta el comportamiento histórico de incidencias en ${zona} y sus accesos carreteros.\n` +
        `• Recomendación: reforzar geocercas, evitar paradas no programadas y validar protocolos de escolta/monitoreo.`
      );
    }
  },
  {
    id: 'comando-recuperacion',
    titulo: '¿No responde la unidad?',
    keywords: ['no responde', 'recuperacion', 'recuperación', 'comando', 'reintento', 'reintentos', 'ping'],
    preguntasEjemplo: [
      'Envía un comando de recuperación a la unidad 2550.',
      'Recupera la posición del VIN XXXXX con reintentos automáticos.'
    ],
    responder: (texto, api) => {
      const unidadMatch = texto.match(/\b(xf\d+|2550|vin\s*[a-z0-9]+)\b/i);
      const unidad = unidadMatch ? unidadMatch[0].toUpperCase() : '2550';
      if (api && typeof api.addMessage === 'function') {
        api.addMessage(
          `Solicitud inicial enviada a la unidad ${unidad}. Preparando reintentos automáticos hasta confirmar recepción...`,
          'bot'
        );
      }
      return (
        `Estado del comando (${unidad}):\n` +
        `• Reintento 1/3 enviado · En espera de confirmación del dispositivo.\n` +
        `• Si la unidad responde, se actualizará su última coordenada y estatus de enlace.`
      );
    }
  },
  {
    id: 'ingles',
    titulo: 'Consultas en inglés',
    keywords: ['show me', 'units', 'near monterrey', 'where is', 'status'],
    preguntasEjemplo: [
      'Show me units without position.',
      'Show incidents near Monterrey.'
    ],
    responder: () =>
      `Ania bilingual response (demo preview):\n` +
      `• Checked fleet telemetry and regional incident alerts.\n` +
      `• You can ask in English or Spanish for unit location, offline/no-position units, traffic/incidents, or recovery commands.`
  }
];

function normalizar(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function resolverRespuestaAnia(mensajeUsuario, api) {
  const limpio = normalizar(mensajeUsuario);
  if (!limpio) {
    return 'Escribe una pregunta sobre una unidad, sin posición, tráfico, robos o comandos.';
  }

  let mejorEscenario = null;
  let mejorPuntaje = 0;

  for (const esc of ANIA_ESCENARIOS) {
    let puntaje = 0;
    for (const kw of esc.keywords) {
      const kwNorm = normalizar(kw);
      if (kwNorm && limpio.includes(kwNorm)) {
        puntaje += kwNorm.length;
      }
    }
    if (puntaje > mejorPuntaje) {
      mejorPuntaje = puntaje;
      mejorEscenario = esc;
    }
  }

  if (mejorEscenario && mejorPuntaje > 0) {
    return mejorEscenario.responder(mensajeUsuario, api);
  }

  return (
    `Puedo ayudarte con ejemplos de:\n` +
    `• Ubicación: "¿Dónde está la unidad XF5230?"\n` +
    `• Sin posición: "Muéstrame las unidades sin posición."\n` +
    `• Tráfico/accidentes: "¿Hay accidentes en la ruta?"\n` +
    `• Robos: "¿Hay robos en la zona de Celaya?"\n` +
    `• Recuperación: "Envía un comando de recuperación a la unidad 2550."\n` +
    `• Inglés: "Show me units without position."`
  );
}