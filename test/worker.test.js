// Worker routing: /api/contact hits the contact function, everything else
// is delegated to the static assets binding.
//   SLACK_WEBHOOK_URL=https://example.invalid/test node --experimental-strip-types test/worker.test.js
import assert from "node:assert/strict";

const { default: worker } = await import("../src/worker.js");

let assetHits = 0;
const env = {
  SLACK_WEBHOOK_URL: "https://example.invalid/test",
  ASSETS: { fetch: () => (assetHits++, new Response("asset")) },
};

assert.equal((await worker.fetch(new Request("https://x/api/contact"), env)).status, 405);
assert.equal(assetHits, 0);
assert.equal(await (await worker.fetch(new Request("https://x/portfolio/"), env)).text(), "asset");
assert.equal(assetHits, 1);
console.log("all worker routing checks passed");
