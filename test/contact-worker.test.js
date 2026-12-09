// CORS + routing for worker/index.js
//   node --experimental-strip-types test/contact-worker.test.js
import assert from "node:assert/strict";
const { default: w } = await import("../worker/index.js");
const env = { SLACK_WEBHOOK_URL: "https://example.invalid/test" };
const ok = "https://chulo-solutions.com";

let r = await w.fetch(new Request("https://w/", { method: "OPTIONS", headers: { origin: ok } }), env);
assert.equal(r.status, 204);
assert.equal(r.headers.get("access-control-allow-origin"), ok);

r = await w.fetch(new Request("https://w/", { method: "POST", headers: { origin: "https://evil.example" }, body: "{}" }), env);
assert.equal(r.status, 403);

r = await w.fetch(new Request("https://w/", { method: "GET", headers: { origin: ok } }), env);
assert.equal(r.status, 405);
assert.equal(r.headers.get("access-control-allow-origin"), ok);
console.log("contact worker checks passed");
