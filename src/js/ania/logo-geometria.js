/**
 * Geometría del logotipo oficial de Ania (public/marca/ania-logo-negativo.svg, viewBox -4 -50 392 154).
 * La comparten la escena 3D y la alternativa 2D: así las partículas reproducen el logotipo exacto.
 */
// Geometría del logotipo oficial (public/marca/ania-logo-negativo.svg, viewBox -4 -50 392 154)
export const LOGO = { ancho: 392, cx: 192, cy: 27, trazo: 18, punto: { x: 253, y: -30, r: 14 } };
const TRAZOS = [
  { tipo: 'anillo', cx: 50, cy: 50, r: 41 },
  { tipo: 'linea', x: 91, y0: 50, y1: 100 },
  { tipo: 'linea', x: 131, y0: 0, y1: 100 },
  { tipo: 'arco', cx: 172, cy: 50, r: 41 }, // mitad superior de la "n"
  { tipo: 'linea', x: 213, y0: 50, y1: 100 },
  { tipo: 'linea', x: 253, y0: 0, y1: 100 },
  { tipo: 'anillo', cx: 334, cy: 50, r: 41 },
  { tipo: 'linea', x: 375, y0: 50, y1: 100 },
];
const areaTrazo = (t) => (t.tipo === 'anillo' ? 2 * Math.PI * t.r : t.tipo === 'arco' ? Math.PI * t.r : t.y1 - t.y0) * LOGO.trazo;

export function muestrearLogo(n, rnd) {
  const pts = [];
  const areas = TRAZOS.map(areaTrazo);
  const areaPunto = Math.PI * LOGO.punto.r ** 2;
  const total = areas.reduce((a, b) => a + b, 0) + areaPunto;
  const nPunto = Math.max(40, Math.round((n * areaPunto) / total) * 2); // el punto, más denso: es la presencia
  for (let i = 0; i < nPunto; i++) {
    const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * LOGO.punto.r;
    pts.push([LOGO.punto.x + Math.cos(a) * r, LOGO.punto.y + Math.sin(a) * r, 1]);
  }
  const resto = n - nPunto;
  const sumaTrazos = areas.reduce((a, b) => a + b, 0);
  TRAZOS.forEach((t, k) => {
    const m = Math.round((resto * areas[k]) / sumaTrazos);
    for (let i = 0; i < m; i++) {
      const o = (rnd() - 0.5) * LOGO.trazo;
      if (t.tipo === 'linea') pts.push([t.x + o, t.y0 + rnd() * (t.y1 - t.y0), 0]);
      else {
        const a = t.tipo === 'anillo' ? rnd() * Math.PI * 2 : Math.PI + rnd() * Math.PI; // y hacia abajo: π..2π = mitad superior
        pts.push([t.cx + Math.cos(a) * (t.r + o), t.cy + Math.sin(a) * (t.r + o), 0]);
      }
    }
  });
  return pts.slice(0, n);
}

// Generador pseudoaleatorio estable (la escena se ve igual en cada visita)
export function prng(semilla = 7) {
  let s = semilla >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

