# Recursos visuales y migración a Google Drive

## Estado de esta entrega

- Las imágenes que utiliza actualmente el sitio se conservaron y optimizaron en `public/imagenes/` para evitar que la página pierda sus fotografías.
- Las fotografías PNG/JPG de gran tamaño se convirtieron a WebP y se actualizaron sus referencias en HTML y JavaScript.
- El video local `public/videos/motum-hero.mp4` se retiró. La portada ahora utiliza `public/imagenes/home/hero-poster.webp` como imagen fija.
- No se encontraron enlaces de Google Drive dentro del proyecto original. Por lo tanto, esta versión todavía sirve las imágenes optimizadas desde el propio proyecto; no se inventaron URLs de Drive.

## Para conectar los recursos a Drive

1. Sube los archivos que se encuentran en `public/imagenes/` a Google Drive.
2. Configura cada archivo que deba mostrarse en la web con acceso **Cualquier persona con el enlace – Lector**.
3. Comparte los enlaces individuales de los archivos. Un enlace de carpeta no basta para que el navegador conozca automáticamente cada archivo.
4. Con esos enlaces se pueden sustituir las rutas locales por URLs directas, conservando los nombres y usos actuales.

Nota: Google Drive no es un CDN especializado. Para una web pública, puede aplicar límites de descarga o impedir la entrega directa de algunos archivos. Conviene probar cada URL desde una ventana privada antes de retirar la copia local.

## Video de portada

El video original no se incluye en esta entrega para reducir el tamaño. La portada usa una imagen fija. Para volver a mostrar video, será necesario proporcionar el enlace compartido del video alojado en Drive y comprobar que permite reproducción/streaming desde el navegador.
