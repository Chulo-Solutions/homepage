#!/bin/sh
# Sends one real form submission and prints the JSON response.
# Posts to your Slack channel, so only run it on purpose.
#   ./test/contact-smoke.sh https://chulo-contact.rabin-s.workers.dev
#   ./test/contact-smoke.sh http://localhost:8787        (cd worker && npx wrangler dev)
set -e
base=${1:?usage: $0 <base-url>}
curl -sS -w '\nhttp %{http_code}\n' -X POST "$base/" \
  -H 'content-type: application/json' \
  -d '{"name":"Smoke Test","email":"test@example.com","message":"Deploy smoke test - ignore"}'
