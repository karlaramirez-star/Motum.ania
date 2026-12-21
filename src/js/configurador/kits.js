// MOTUM V7 · Equipos sugeridos por tipo de operación (mismos kits de productos.html), limitados a los
// equipos del configurador (catalogo.js). Lo usan «Configura tu solución» (Soluciones) y la conversación
// guiada de industrias. Flota mixta no tiene kit: se resuelve con MotumCloud, sin equipo adicional.
export const KIT_POR_OPERACION = {
  'autotransporte-federal': ['telematics', 'maxcam', 'hibrido'],
  reparto: ['track', 'maxcam'],
  refrigerado: ['telematics'],
  'alto-valor': ['hibrido', 'backup'],
  pasajeros: ['maxcam', 'track'],
  construccion: ['track'],
  utilitarios: ['track', 'maxcam'],
};
export const NOMBRE_OPERACION = {
  'autotransporte-federal': 'Autotransporte federal', reparto: 'Reparto y última milla', refrigerado: 'Refrigerado',
  'alto-valor': 'Carga de alto valor', 'flota-mixta': 'Flota mixta', construccion: 'Construcción',
  pasajeros: 'Transporte de pasajeros', utilitarios: 'Utilitarios y servicios',
};
