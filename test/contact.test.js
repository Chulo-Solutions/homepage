// Verifies the guards that actually matter: honeypot, cooldown, validation,
// and that no webhook URL ever reaches a response body.
//   node test/contact.test.js
import assert from "node:assert/strict";
import rawContact from "../worker/contact.js";

const assertEquals = assert.deepStrictEqual;
const env = { SLACK_WEBHOOK_URL: "https://example.invalid/test" };
const contact = (request) => rawContact(request, env);

const post = (body, ip = "1.2.3.4") =>
  contact(
    new Request("https://x/api/contact", {
      method: "POST",
      headers: { "cf-connecting-ip": ip },
      body: JSON.stringify(body),
    }),
  );

const realFetch = globalThis.fetch;
let called = 0;
let lastBody = "";
globalThis.fetch = (_url, init) => {
  called++;
  lastBody = init.body;
  return Promise.resolve(new Response("ok", { status: 200 }));
};

const good = { name: "Alex", email: "alex@co.com", message: "Need a pod" };

// 1. non-POST rejected
assertEquals((await contact(new Request("https://x/api/contact"))).status, 405);

// 2. bad JSON rejected
assertEquals(
  (
    await contact(
      new Request("https://x/api/contact", { method: "POST", body: "not json" }),
    )
  ).status,
  400,
);

// 3. missing fields rejected
assertEquals((await post({ name: "Alex" })).status, 400);

// 4. malformed email rejected
assertEquals((await post({ ...good, email: "nope" })).status, 400);

// 5. honeypot returns 200 (silently dropped) and never calls Slack
called = 0;
assertEquals((await post({ ...good, chulo_hp: "http://spam" })).status, 200);
assertEquals(called, 0);

// 6. valid submission delivers
assertEquals((await post(good, "9.9.9.9")).status, 200);
assertEquals(called, 1);

// 7. same IP is rate limited
assertEquals((await post(good, "9.9.9.9")).status, 429);

// 8. a different IP is not
assertEquals((await post(good, "8.8.8.8")).status, 200);

// 9. no secret leaks in any response
const leaks = await Promise.all([
  contact(new Request("https://x/api/contact")),
  post({ name: "Alex" }),
  post({ ...good, chulo_hp: "x" }),
]);
for (const r of leaks) {
  const t = await r.text();
  assert(!t.includes("hooks.slack.com"), `leaked webhook URL: ${t}`);
  assert(!t.includes(env.SLACK_WEBHOOK_URL), "leaked env value");
}

// 10. Slack markup from a submitter is escaped, not interpreted
assertEquals((await post({ name: "<!channel>", email: "<!here>@x.io", message: "Ping <!here> & <@U123>" }, "7.7.7.7")).status, 200);
assert(!/<!(here|channel)>/.test(lastBody), `unescaped Slack markup: ${lastBody}`);
assert(lastBody.includes("&lt;!here&gt;") && lastBody.includes("&amp;"), "markup not escaped");

// 11. a failed delivery does not rate-limit the sender
globalThis.fetch = () => Promise.resolve(new Response("down", { status: 500 }));
assertEquals((await post(good, "6.6.6.6")).status, 502);
globalThis.fetch = (_url, init) => Promise.resolve(new Response("ok", { status: 200, body: init.body }));
assertEquals((await post(good, "6.6.6.6")).status, 200);

globalThis.fetch = realFetch;
console.log("all contact-function guards passed");