// Cloudflare Worker: POST /  ->  Slack (shared logic in the contact function).
// The site is served from GitHub Pages, so this adds CORS for those origins.
import contact from "../netlify/edge-functions/contact.js";

const ALLOWED = ["https://chulo-solutions.com", "https://www.chulo-solutions.com"];

export default {
  async fetch(request, env) {
    const origin = request.headers.get("origin");
    const cors = ALLOWED.includes(origin)
      ? { "access-control-allow-origin": origin, vary: "origin" }
      : {};

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          ...cors,
          "access-control-allow-methods": "POST, OPTIONS",
          "access-control-allow-headers": "content-type",
          "access-control-max-age": "86400",
        },
      });
    }
    if (origin && !cors["access-control-allow-origin"]) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { "content-type": "application/json" },
      });
    }

    const res = await contact(request, env);
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(cors)) out.headers.set(k, v);
    return out;
  },
};
