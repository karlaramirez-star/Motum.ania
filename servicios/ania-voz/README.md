# Voz de Ania · integración con ElevenLabs

**Estado: interfaz lista, conexión pendiente.** El sitio ya tiene la demostración de voz (presentación, activación voluntaria del micrófono, escucha, procesamiento, respuesta y confirmación). Mientras no se configure el servicio de voz, la demo responde por texto y lo indica en pantalla ("Voz: pendiente de conexión"). No se simula ninguna conexión.

## Por qué hay un proxy

GitHub Pages solo sirve archivos estáticos, y todo lo que va en el frontend es público. La clave de ElevenLabs **nunca** debe ir en el código del sitio, en variables `VITE_*` ni en el repositorio. El navegador habla con un servicio propio, y solo ese servicio conoce la clave.

```
Navegador ── POST {texto} ──▶ Proxy de voz (secreto: ELEVENLABS_API_KEY) ──▶ ElevenLabs
          ◀──── audio/mpeg ───
```

## Qué falta para activarla

1. **Cuenta de ElevenLabs** de Motum y la **voz de Ania** elegida (ID de voz). La voz debe seguir el manual: breve, clara, tranquila y cercana.
2. **Publicar el proxy.** `worker.js` es un ejemplo listo para Cloudflare Workers. Cualquier función serverless equivalente sirve.
   ```bash
   npx wrangler secret put ELEVENLABS_API_KEY
   npx wrangler secret put ELEVENLABS_VOICE_ID
   npx wrangler deploy
   ```
   En `wrangler.toml`, define `ORIGENES_PERMITIDOS` con el dominio del sitio.
3. **Apuntar el sitio al proxy.** En GitHub → Settings → Secrets and variables → Actions → *Variables*, crea `VITE_ANIA_VOZ_URL` con la URL pública del proxy. Es una URL, no una credencial. El workflow `main.yml` ya la pasa al build. Basta con volver a publicar.
   En local: `VITE_ANIA_VOZ_URL=https://… npm run dev`.

## Protecciones del ejemplo

- Solo acepta solicitudes de los orígenes permitidos (CORS).
- Limita el texto a 220 caracteres, porque Ania habla breve y así se acota el consumo.
- No registra ni guarda el texto ni el audio.
- Recomendado en producción: límite de solicitudes por IP (Cloudflare Rate Limiting) y alertas de consumo en ElevenLabs.

## Alcance actual de la demo

- Las respuestas son **frases de ejemplo del manual de marca**, elegidas por palabras clave. No hay un modelo conversacional conectado y la demo no promete capacidades que la plataforma no tenga.
- El reconocimiento de voz usa la Web Speech API del navegador (Chrome y Edge). Si no está disponible, la demo funciona con los escenarios guiados.

---

# Presentación de Ania en la bienvenida (archivo de audio o video)

La bienvenida del inicio tiene un reproductor preparado para la presentación oficial de Ania. Es independiente del proxy de ElevenLabs: aquí solo se reproduce un archivo ya producido y no se usan credenciales.

**Estado: activa con la grabación oficial.** `public/audio/ania-bienvenida.mp3` es la grabación original entregada por Motum (27.7 s, MP3 128 kbps, 433 KB). Se publica sin modificaciones (SHA-256 `d1e513a0…42930a1`). No se recorta, no se recodifica ni se procesa: el análisis de Web Audio solo observa la señal.

Si `presentacion.json` no declara un archivo, o el archivo declarado no responde, el control no aparece. Nunca se simula una voz.

**Control de voz (solo audio).** El control vive junto a la presencia y aparece desde la introducción:
- El botón es el punto de Ania y su brillo sigue la voz.
- El anillo marca el avance.
- Siete barras repiten las barras de voz.
- Opciones: reproducir, pausar, volver a escuchar y silenciar.

**Sincronización con la presencia:**
- Al pulsar, pasa a "Hablando".
- El núcleo late y los halos se expanden con la intensidad real (`nivel`, vía AnalyserNode).
- En pausa queda en "Atención".
- Al terminar regresa poco a poco a "Reposo".
- Si el navegador no permite Web Audio, el audio suena igual y la presencia usa una animación alternativa.

Esta grabación es independiente de la voz dinámica (`src/js/ania/voz.js` + proxy de ElevenLabs), que se conserva para funciones futuras.

## Cómo integrarlo

1. Copia el archivo en `public/ania/` (por ejemplo `public/ania/presentacion.mp4` o `public/ania/presentacion.mp3`).
2. Edita `public/ania/presentacion.json`:

   **Si es video (MP4/WebM):**
   ```json
   { "titulo": "Ania se presenta", "video": "ania/presentacion.mp4", "poster": "ania/presentacion.jpg", "subtitulos": "ania/presentacion.vtt" }
   ```
   **Si es solo voz (MP3/WAV/M4A):**
   ```json
   { "titulo": "Ania se presenta", "audio": "ania/presentacion.mp3", "transcripcion": "Hola, soy Ania…" }
   ```
   Si hay video y audio a la vez, se usa el video.
3. Publica. No hace falta cambiar código.

## Cómo se comporta

- **Solo audio:** la presencia 3D pasa a "Hablando". Las barras de voz, el halo y la capa de partículas reaccionan al nivel y a siete bandas de frecuencia del audio real (Web Audio).
- **Video:** reproductor integrado en el panel de vidrio, con controles propios. La presencia también pasa a "Hablando" y reacciona al sonido del video.
- **Controles:** reproducir/pausar, posición, silencio y volumen (en móvil, solo silencio).
- **Carga diferida:** antes de pulsar reproducir solo se hace una consulta de encabezados (HEAD), y el archivo se descarga hasta ese momento. Nunca hay reproducción automática.
- **Accesibilidad:** botones con nombre accesible. Los subtítulos (`.vtt`) son opcionales para video y la transcripción es opcional para audio; ambos se recomiendan.

## Recomendaciones del archivo

- Duración de 20 a 40 s. La voz debe seguir el manual: breve, clara, tranquila y cercana, hablando de tú.
- MP3 a 128 kbps o M4A/AAC. Video H.264 + AAC, 1280×720, menos de 8 MB.
- Que el guion no prometa capacidades que la plataforma todavía no tiene.
