import { defineConfig } from 'vite';
import { resolve } from 'path';
import { readFileSync, writeFileSync } from 'fs';
import injectHTML from 'vite-plugin-html-inject';

// inicio.html: la misma portada publicada en otra dirección, para compartir con una vista previa que WhatsApp no tenga
// guardada. Se genera desde dist/index.html al compilar; solo cambian las etiquetas de compartir, que se toman de
// src/partials/compartir-inicio.html.
const paginaParaCompartir = () => ({
  name: 'motum-pagina-para-compartir',
  apply: 'build',
  closeBundle() {
    const bloque = readFileSync(resolve(__dirname, 'src/partials/compartir-inicio.html'), 'utf-8');
    const portada = readFileSync(resolve(__dirname, 'dist/index.html'), 'utf-8');
    const sinEtiquetas = portada.replace(/[ \t]*<meta (?:property="og:|name="twitter:)[^>]*>\r?\n?/g, '');
    const html = sinEtiquetas.replace('</title>', () => `</title>\n${bloque.trimEnd()}`);
    if (sinEtiquetas === portada || html === sinEtiquetas) throw new Error('inicio.html: no se pudieron colocar las etiquetas de compartir');
    writeFileSync(resolve(__dirname, 'dist/inicio.html'), html);
  }
});

export default defineConfig({
  base: './',
  plugins: [
    injectHTML(),
    paginaParaCompartir()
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