# Spanish Coach proxy

Cloudflare Worker that holds the Gemini key. The app calls `/chat`, `/translate`, `/review`, `/explain` (and others; see `src/index.js`).

- Accepts only requests from `ALLOWED_ORIGINS` carrying the right `x-install-token`.
- Secrets: `GEMINI_API_KEY`, `INSTALL_TOKEN` (set with `wrangler secret put`, never committed).
- Spend cap: use a Google AI Studio key with billing not enabled, so the free tier is the ceiling.

Deploy:

    cd worker
    npx wrangler login
    npx wrangler secret put GEMINI_API_KEY
    npx wrangler secret put INSTALL_TOKEN     # generate with: openssl rand -hex 16
    npx wrangler deploy
