# Vista previa al compartir (WhatsApp y Open Graph)

Dirección pública y canónica del sitio: `https://karlaramirez-star.github.io/Motum.ania/`

**Estado:** la tarjeta real en WhatsApp está por comprobarse.

## Qué lee WhatsApp

Etiquetas de Home, en el HTML inicial, sin depender de JavaScript:

| Etiqueta | Valor |
|---|---|
| `og:title` | «MOTUM · Simplificamos las decisiones de quienes mueven el mundo» |
| `og:description` | Texto institucional aprobado |
| `og:url` | `https://karlaramirez-star.github.io/Motum.ania/` |
| `og:image` | `https://karlaramirez-star.github.io/Motum.ania/imagenes/social/motum-compartir-v2-1200x630.jpg` (1200 × 630, JPG) |

## Límites de WhatsApp

- **Caché.** WhatsApp guarda la vista previa y no ofrece un botón para borrarla. Un mensaje ya enviado no cambia. Para probar, pega el enlace en un mensaje nuevo con un parámetro distinto, por ejemplo `?v=2`.
- **Presentación.** WhatsApp decide si la imagen va grande arriba o pequeña al lado, según versión, dispositivo y conexión. También aplica las negritas del título, recorta textos largos y muestra el dominio del enlace compartido. No se controla desde el HTML.
- **Momento.** La vista previa la genera el teléfono de quien envía: hay que esperar a que aparezca antes de enviar.

## Miniatura lateral: diagnóstico

La causa exacta no se puede confirmar desde el código. Lo que se sabe:

- La imagen PNG anterior ya cumplía los [requisitos oficiales](https://developers.facebook.com/documentation/business-messaging/whatsapp/link-previews/): menos de 600 KB, al menos 300 px de ancho y proporción de hasta 4:1.
- `og:url`, obligatoria según esa guía, faltó hasta el PR #15. Las vistas previas creadas antes pudieron guardarse en formato pequeño.
- Medida aplicada: la misma imagen en JPG y con nombre nuevo, para que WhatsApp no reutilice la copia anterior. El PNG se conserva para los enlaces ya compartidos.
- Para cambiar la imagen en el futuro, usa siempre un nombre de archivo nuevo.
