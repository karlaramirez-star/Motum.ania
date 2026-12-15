/**
 * Proxy de voz de Ania → ElevenLabs (ejemplo para Cloudflare Workers).
 *
 * Este archivo NO contiene credenciales. La clave vive como secreto del servidor:
 *   npx wrangler secret put ELEVENLABS_API_KEY
 *   npx wrangler secret put ELEVENLABS_VOICE_ID
 * Variables (no secretas) en wrangler.toml:
 *   ORIGENES_PERMITIDOS = "https://karlaramirez-star.github.io,http://localhost:5173"
 *   ELEVENLABS_MODELO   = "eleven_multilingual_v2"   (opcional)
 *
 * Contrato con el sitio (src/js/ania/voz.js):
 *   POST { "texto": "Listo, ruta actualizada." }  →  200 audio/mpeg
 */

const MAX_CARACTERES = 220; // Ania habla breve; además limita el consumo por solicitud.

export default {
  async fetch(req, env) {
    const origen = req.headers.get('Origin') || '';
    const permitidos = (env.ORIGENES_PERMITIDOS || '').split(',').map((s) => s.trim()).filter(Boolean);
    const permitido = permitidos.includes(origen);
    const cors = {
      'Access-Control-Allow-Origin': permitido ? origen : 'null',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      Vary: 'Origin',
    };

    if (req.method === 'OPTIONS') return new Response(null, { status: permitido ? 204 : 403, headers: cors });
    if (req.method !== 'POST') return new Response('Método no permitido', { status: 405, headers: cors });
    if (!permitido) return new Response('Origen no permitido', { status: 403, headers: cors });
    if (!env.ELEVENLABS_API_KEY || !env.ELEVENLABS_VOICE_ID) {
      return new Response('Servicio de voz sin configurar', { status: 503, headers: cors });
    }

    let texto = '';
    try {
      ({ texto = '' } = await req.json());
    } catch {
      return new Response('JSON inválido', { status: 400, headers: cors });
    }
    texto = String(texto).trim();
    if (!texto || texto.length > MAX_CARACTERES) {
      return new Response('Texto vacío o demasiado largo', { status: 400, headers: cors });
    }

    const r = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(env.ELEVENLABS_VOICE_ID)}?output_format=mp3_44100_128`,
      {
        method: 'POST',
        headers: { 'xi-api-key': env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
        body: JSON.stringify({ text: texto, model_id: env.ELEVENLABS_MODELO || 'eleven_multilingual_v2' }),
      },
    );
    if (!r.ok) return new Response('Error del proveedor de voz', { status: 502, headers: cors });

    return new Response(r.body, {
      status: 200,
      headers: { ...cors, 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=86400' },
    });
  },
};
