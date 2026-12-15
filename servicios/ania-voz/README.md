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
