import { defineConfig } from 'vite';
import { resolve } from 'path';
import { readFileSync, writeFileSync } from 'fs';
import injectHTML from 'vite-plugin-html-inject';

// Rutas de respaldo para compartir: la misma portada en otra dirección, generada desde dist/index.html al compilar.
// Solo cambia og:url. La dirección oficial para compartir es la raíz del sitio; estas se conservan para enlaces ya enviados.
const paginasParaCompartir = () => ({
  name: 'motum-paginas-para-compartir',
  apply: 'build',
  closeBundle() {
    const url = 'property="og:url" content="https://karlaramirez-star.github.io/Motum.ania/';
    const portada = readFileSync(resolve(__dirname, 'dist/index.html'), 'utf-8');
    if (!portada.includes(`${url}"`)) throw new Error('Rutas de respaldo: falta og:url en la portada');
    for (const pagina of ['compartir-v4.html', 'inicio.html']) {
      writeFileSync(resolve(__dirname, 'dist', pagina), portada.replace(`${url}"`, `${url}${pagina}"`));
    }
  }
});

// Google Tag Manager: única instalación para todo el sitio. Coloca el fragmento oficial de Google en cada página al
// compilar (no en desarrollo local). Google Analytics 4 se administra dentro del contenedor: no se agrega gtag.js aquí.
const GTM_ID = 'GTM-PMCGFVK5';
const GTM_HEAD = `<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${GTM_ID}');</script>
<!-- End Google Tag Manager -->`;
const GTM_BODY = `<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${GTM_ID}"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->`;
const googleTagManager = () => ({
  name: 'motum-google-tag-manager',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler(html, { path }) {
      if (html.includes('googletagmanager.com')) throw new Error(`${path}: ya contiene Google Tag Manager`);
      const charset = /<meta charset="utf-8"\s*\/?>/i, body = /<body\b[^>]*>/i; // después de charset, que debe ir primero
      if (!charset.test(html) || !body.test(html)) throw new Error(`${path}: falta charset o body para instalar Google Tag Manager`);
      return html.replace(charset, m => `${m}\n${GTM_HEAD}`).replace(body, m => `${m}\n${GTM_BODY}`);
    }
  }
});

export default defineConfig({
  base: './',
  plugins: [
    injectHTML(),
    googleTagManager(),
    paginasParaCompartir()
  ],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        explorarSoluciones: resolve(__dirname, 'explorar-soluciones.html'),
        explorarProductos: resolve(__dirname, 'explorar-productos.html'),
        explorarIndustrias: resolve(__dirname, 'explorar-industrias.html'),
        explorarNosotros: resolve(__dirname, 'explorar-nosotros.html'),
        explorarSoporte: resolve(__dirname, 'explorar-soporte.html'),
        main: resolve(__dirname, 'index.html'),
        nosotros: resolve(__dirname, 'nosotros.html'),
        socios: resolve(__dirname, 'socios.html'),
        productos: resolve(__dirname, 'productos.html'),
        soluciones: resolve(__dirname, 'soluciones.html'),
        casosExito: resolve(__dirname, 'casos-exito.html'),
        blog: resolve(__dirname, 'blog.html'),
        articulo: resolve(__dirname, 'articulo.html'),
        soporte: resolve(__dirname, 'soporte.html'),
        ania: resolve(__dirname, 'ania.html'),
        cotizador: resolve(__dirname, 'cotizador.html'),
        industrias: resolve(__dirname, 'industrias.html'),
        tecnologia: resolve(__dirname, 'tecnologia.html'),
        innovacion: resolve(__dirname, 'innovacion.html'),
        recursos: resolve(__dirname, 'recursos.html'),
        centroDeSoluciones: resolve(__dirname, 'centro-de-soluciones.html'),
        customerSuccess: resolve(__dirname, 'customer-success.html'),
        centroDeInteligencia: resolve(__dirname, 'centro-de-inteligencia.html'),
        servicioTecnico: resolve(__dirname, 'servicio-tecnico.html')
      }
    }
  },
  server: {
    port: 5173,
    open: true
  }
});