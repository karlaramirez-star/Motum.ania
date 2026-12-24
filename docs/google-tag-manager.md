# Google Tag Manager

- Contenedor: `GTM-PMCGFVK5`. Se instala en `vite.config.js` (`googleTagManager`), una sola vez por página, al compilar. No se activa en desarrollo local.
- Cubre todas las páginas compiladas, incluidas las rutas de respaldo. Una página nueva lo recibe sin hacer nada.
- Google Analytics 4 (`G-VX8MK2H74H`) se administra dentro del contenedor. No agregues `gtag.js` al código: se contarían las visitas dos veces.
- Prueba: `SOLO=gtm_e2 python3 pruebas-e2e/e2e_e2.py`.

## En Tag Manager

1. Etiqueta de Google con el ID `G-VX8MK2H74H` y el activador «Initialization - All Pages».
2. Revisar con «Vista previa» en `https://karlaramirez-star.github.io/Motum.ania/`.
3. Publicar el contenedor.
