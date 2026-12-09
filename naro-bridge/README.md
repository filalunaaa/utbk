# NARO Bridge (legacy experiment — no longer used by Pytago)

> **Deprecated for the active Pytago website.** The tutor interface now sends requests to the Cloudflare Worker endpoint `/api/ai/tutor` and uses Cloudflare Workers AI. Users do not need Node.js, this local companion, or a ChatGPT Plan connection for the active tutor feature.

This directory is retained as an archived technical experiment only. Do not start or distribute it as part of the current Pytago setup. Its former ChatGPT-plan usage flow had separate eligibility and licensing requirements and was never verified for production use.

For the active AI implementation, see:
- `worker/index.js` — authenticated `/api/ai/tutor` endpoint
- `js/naro-ai.js` — browser client for Cloudflare Workers AI
- `wrangler.jsonc` — Workers AI binding configuration
