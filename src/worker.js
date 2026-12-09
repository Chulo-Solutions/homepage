// Cloudflare Worker entry: only /api/* reaches this file (run_worker_first in
// wrangler.toml); every other request is served straight from public/.
import contact from "../netlify/edge-functions/contact.js";

export default {
  fetch(request, env) {
    if (new URL(request.url).pathname === "/api/contact") return contact(request, env);
    return env.ASSETS.fetch(request);
  },
};
