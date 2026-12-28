// Speaking Practice Studio token service (Cloudflare Worker).
// Mints a short-lived ElevenLabs single-use token for Scribe realtime so the API key never
// reaches the browser. Secrets: ELEVENLABS_API_KEY (speech_to_text scope only), STUDIO_PASS.
// Var: ALLOWED_ORIGINS (comma-separated).
export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGINS || "https://jchadalchemy.github.io").split(",").map(s => s.trim());
    const cors = {
      "Access-Control-Allow-Origin": allowed.includes(origin) ? origin : allowed[0],
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "content-type, x-studio-pass",
      "Vary": "Origin"
    };
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (req.method !== "POST") return new Response("ok", { headers: cors });
    if (!allowed.includes(origin)) return new Response("forbidden origin", { status: 403, headers: cors });
    if (env.STUDIO_PASS && req.headers.get("x-studio-pass") !== env.STUDIO_PASS) return new Response("wrong passphrase", { status: 401, headers: cors });
    const r = await fetch("https://api.elevenlabs.io/v1/single-use-token/realtime_scribe?max_session_duration_seconds=900", {
      method: "POST", headers: { "xi-api-key": env.ELEVENLABS_API_KEY }
    });
    return new Response(await r.text(), { status: r.status, headers: { ...cors, "content-type": "application/json" } });
  }
};
