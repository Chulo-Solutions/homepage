// Cloudflare Pages Function: serves /api/contact (Slack webhook relay).
// Everything else is served as static files from public/.
import contact from "../../netlify/edge-functions/contact.js";

export const onRequest = ({ request, env }) => contact(request, env);
