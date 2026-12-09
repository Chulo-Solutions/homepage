var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// netlify/edge-functions/contact.js
var webhookFor = /* @__PURE__ */ __name((env) => env?.SLACK_WEBHOOK_URL ?? (typeof Deno !== "undefined" ? Deno.env.get("SLACK_WEBHOOK_URL") : void 0), "webhookFor");
var COOLDOWN_MS = 6e4;
var lastPost = /* @__PURE__ */ new Map();
var json = /* @__PURE__ */ __name((body, status) => new Response(JSON.stringify(body), {
  status,
  headers: { "content-type": "application/json" }
}), "json");
var clean = /* @__PURE__ */ __name((s, max) => String(s ?? "").trim().slice(0, max), "clean");
var md = /* @__PURE__ */ __name((s) => s.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c]), "md");
async function contact(request, env) {
  const WEBHOOK = webhookFor(env);
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!WEBHOOK) return json({ error: "Not configured" }, 500);
  const ip = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-nf-client-connection-ip") ?? "unknown";
  const prev = lastPost.get(ip) ?? 0;
  if (Date.now() - prev < COOLDOWN_MS) {
    return json({ error: "Please wait a minute before sending again." }, 429);
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request" }, 400);
  }
  if (clean(body.chulo_hp, 100)) return json({ ok: true });
  const name = clean(body.name, 120);
  const email = clean(body.email, 200);
  const message = clean(body.message, 4e3);
  if (!name || !email || !message) {
    return json({ error: "Name, email, and message are required." }, 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: "Please provide a valid email." }, 400);
  }
  let res;
  try {
    res = await fetch(WEBHOOK, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        text: `New build enquiry from ${name} (${email})`,
        blocks: [
          {
            type: "section",
            text: {
              type: "mrkdwn",
              text: `*New build enquiry*
*Name:* ${md(name)}
*Email:* ${md(email)}

${md(message)}`
            }
          }
        ]
      })
    });
  } catch {
    return json({ error: "Could not reach us. Please try again." }, 502);
  }
  if (!res.ok) return json({ error: "Could not deliver. Email us instead." }, 502);
  lastPost.set(ip, Date.now());
  return json({ ok: true });
}
__name(contact, "contact");

// src/worker.js
var worker_default = {
  fetch(request, env) {
    if (new URL(request.url).pathname === "/api/contact") return contact(request, env);
    return env.ASSETS.fetch(request);
  }
};
export {
  worker_default as default
};
//# sourceMappingURL=worker.js.map
