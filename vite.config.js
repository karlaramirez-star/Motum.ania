import { defineConfig } from 'vite';
import { resolve } from 'path';
import injectHTML from 'vite-plugin-html-inject';

export default defineConfig({
  base: './',
  plugins: [
    injectHTML()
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