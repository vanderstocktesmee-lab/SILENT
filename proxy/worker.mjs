/* SILENT — AI-proxy (Cloudflare Worker)
   Wat dit doet: de browser stuurt een verzoek naar DEZE worker; de worker
   stuurt het door naar Z.ai met jouw API-key als geheim (ZAI_KEY).
   De key staat dus alleen hier op de server — nooit in de browser, nooit
   in app.js. Geen audio gaat over de lijn, alleen de soortenlijst + metingen.

   Installatie: zie INSTRUCTIE.txt naast dit bestand. In het kort:
   1. Plak dit hele bestand in de online editor van een (gratis) Cloudflare Worker.
   2. Deploy.
   3. Settings → Variables and Secrets → Secret toevoegen:
         Naam:  ZAI_KEY
         Waarde: jouw Z.ai API-key
   4. De URL van de worker (https://...workers.dev) plak je in SILENT bij
      "Proxy URL" — en laat het API-key-veld leeg.                                */

const UPSTREAM = 'https://api.z.ai/api/paas/v4/chat/completions';
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
  'access-control-max-age': '3600'
};

function jsonBericht(status, obj) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...CORS, 'content-type': 'application/json' }
  });
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (request.method === 'GET') {
      // /geo: land van de bezoeker (voor de taalkeuze van SILENT: NL/BE → Nederlands).
      const url = new URL(request.url);
      if (url.pathname === '/geo') {
        const land = ((request.cf && request.cf.country) || request.headers.get('cf-ipcountry') || '').toUpperCase();
        return jsonBericht(200, { country: land });
      }
      return jsonBericht(404, { error: { message: 'not found — use POST / for AI advice or GET /geo for the visitor country' } });
    }
    if (request.method !== 'POST') return jsonBericht(405, { error: { message: 'POST only' } });

    const key = env && env.ZAI_KEY;
    if (!key) return jsonBericht(500, { error: { message: 'ZAI_KEY secret is not set on this worker (Settings → Variables and Secrets).' } });

    let body;
    try { body = await request.json(); }
    catch (e) { return jsonBericht(400, { error: { message: 'invalid JSON body' } }); }
    if (!body || !Array.isArray(body.messages) || !body.messages.length) {
      return jsonBericht(400, { error: { message: 'messages[] required' } });
    }

    let upstream;
    try {
      upstream = await fetch(UPSTREAM, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'authorization': 'Bearer ' + key
        },
        body: JSON.stringify({
          model: body.model || 'glm-4.5-flash',
          messages: body.messages,
          temperature: typeof body.temperature === 'number' ? body.temperature : 0.3,
          max_tokens: body.max_tokens || 1500,
          thinking: { type: 'disabled' }
        })
      });
    } catch (e) {
      return jsonBericht(502, { error: { message: 'could not reach api.z.ai' } });
    }

    const tekst = await upstream.text();
    return new Response(tekst, {
      status: upstream.status,
      headers: { ...CORS, 'content-type': 'application/json' }
    });
  }
};
