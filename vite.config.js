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