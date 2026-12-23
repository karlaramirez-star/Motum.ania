# Vista previa al compartir (WhatsApp y Open Graph)

**Estado: sin comprobar en WhatsApp.** No se da por resuelto hasta ver la tarjeta real.

## Bloqueo: `https://motum.ai/` no sirve este sitio

Revisado el 23 de diciembre de 2026: `https://motum.ai/` y `https://www.motum.ai/` responden 302 hacia `https://domains.atom.com/lpd/name/motum.ai`, la página de ese dominio en Atom, un mercado de dominios. El despliegue de GitHub Pages registra como dirección publicada `https://karlaramirez-star.github.io/Motum.ania/`.

Mientras sea así, WhatsApp lee la página de Atom al compartir `motum.ai`, y ningún cambio en este repositorio puede corregirlo. Por eso `og:url` usa la dirección publicada y no `motum.ai`: apuntar a un dominio que lleva a otra página puede hacer que las redes tomen los datos de ella.

## Qué lee WhatsApp

| Etiqueta (Home, en el HTML inicial) | Valor |
|---|---|
| `og:title` | Sin cambios: «MOTUM · Simplificamos las decisiones de quienes mueven el mundo» |
| `og:description` | Sin cambios: texto institucional aprobado |
| `og:url` | **Agregada**: `https://karlaramirez-star.github.io/Motum.ania/` |
| `og:image` | Sin cambios: `motum-og-1200x630.png`, 1200 × 630, PNG, 113 KB, dirección absoluta HTTPS |

## Cuando `motum.ai` sirva el sitio

1. Tener el control del dominio y apuntar su DNS a GitHub Pages.
2. Definir `motum.ai` como dominio personalizado en Settings → Pages y activar HTTPS.
3. Cambiar `https://karlaramirez-star.github.io/Motum.ania/` por `https://motum.ai/` en `src/partials/identidad.html`, `index.html` (`og:url` y datos estructurados) y `pruebas-e2e/e2e_e2.py`.

## Límites de WhatsApp

- **Caché.** WhatsApp guarda la vista previa y no ofrece un botón para borrarla. Un mensaje ya enviado no cambia. Para probar, pega el enlace en un mensaje nuevo con un parámetro distinto, por ejemplo `?v=2`.
- **Presentación.** WhatsApp decide si la imagen va grande arriba o pequeña al lado, según versión, dispositivo y conexión. También aplica las negritas del título, recorta textos largos y muestra el dominio del enlace compartido. No se controla desde el HTML.
- **Momento.** La vista previa la genera el teléfono de quien envía: hay que esperar a que aparezca antes de enviar.
