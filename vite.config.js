import { defineConfig } from 'vite';
import { resolve } from 'path';
import { readFileSync, writeFileSync } from 'fs';
import injectHTML from 'vite-plugin-html-inject';

// Páginas para compartir: la misma portada en direcciones que WhatsApp no tenga guardadas. Se generan desde
// dist/index.html al compilar; solo cambian las etiquetas de compartir (src/partials/etiquetas-compartir.html).
// compartir-v4.html es la vigente; inicio.html se conserva para los enlaces ya enviados.
const paginasParaCompartir = () => ({
  name: 'motum-paginas-para-compartir',
  apply: 'build',
  closeBundle() {
    const bloque = readFileSync(resolve(__dirname, 'src/partials/etiquetas-compartir.html'), 'utf-8');
    const portada = readFileSync(resolve(__dirname, 'dist/index.html'), 'utf-8');
    const sinEtiquetas = portada.replace(/[ \t]*<meta (?:property="og:|name="twitter:)[^>]*>\r?\n?/g, '');
    if (sinEtiquetas === portada || !bloque.includes('compartir-v4.html')) throw new Error('Páginas para compartir: faltan las etiquetas');
    for (const pagina of ['compartir-v4.html', 'inicio.html']) {
      const etiquetas = bloque.trimEnd().replace('compartir-v4.html', pagina); // og:url propia de cada página
      writeFileSync(resolve(__dirname, 'dist', pagina), sinEtiquetas.replace('</title>', () => `</title>\n${etiquetas}`));
    }
  }
});

export default defineConfig({
  base: './',
  plugins: [
    injectHTML(),
    paginasParaCompartir()
  ],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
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