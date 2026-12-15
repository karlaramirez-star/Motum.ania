// Productos que se venden en línea.
// Fuente: Catálogo de productos Telematics 2026 (DC-03-PRD v6), página Motum Spot Track,
// que ahora se comercializa como Motum Tag.
// PENDIENTE: confirmar si los precios incluyen IVA y si hay costo de envío.
// PENDIENTE: reemplazar equipo-temporal.webp por la foto real del Motum Tag.
export const TIENDA = {
  tag: {
    id: 'tag',
    nombre: 'Motum Tag',
    resumen: 'Rastreador súper pequeño y ligero, sin cables ni SIM.',
    imagen: '/imagenes/productos/equipo-temporal.webp',
    precio: 1150,
    incluye: 'Incluye 24 meses de servicio',
    promo: {
      precio: 999,
      minimo: 10,
      vigencia: '2026-12-31',
      texto: 'Promoción de lanzamiento: $999 c/u desde 10 piezas, válida hasta diciembre de 2026.'
    },
    ficha: 'productos.html#card-tag'
  }
};

// Precio unitario según cantidad (aplica la promoción por volumen si está vigente)
export function precioUnitario(producto, cantidad, hoy = new Date()) {
  const p = producto.promo;
  if (p && cantidad >= p.minimo && hoy <= new Date(p.vigencia + 'T23:59:59')) return p.precio;
  return producto.precio;
}

export const formatoMXN = (n) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(n);
