# NARO WhatsApp Cloud API setup

This Worker integration provides a dedicated NARO WhatsApp Business number. Users send a message directly to that NARO number; the Worker replies using the existing Cloudflare Workers AI binding and Gemma model.

It does **not** connect to, read, or send messages from a user's personal WhatsApp account or other chats.

## Endpoint

Webhook callback URL:

`https://id.nalarine.workers.dev/api/whatsapp/webhook`

The Worker supports Meta's GET verification handshake and signed POST notifications. It validates `X-Hub-Signature-256` with the Meta App Secret before parsing incoming events. Subscribe the WhatsApp Business Account webhook to the `messages` field.

## Required Worker settings

Set these in Cloudflare Dashboard → Workers & Pages → `id` → Settings → Variables and Secrets. Add sensitive values as **Secrets**, not plain text variables.

| Name | Type | Purpose |
| --- | --- | --- |
| `WHATSAPP_VERIFY_TOKEN` | Secret | A long random string you choose; enter the exact same value in Meta's webhook Verify Token field. |
| `WHATSAPP_APP_SECRET` | Secret | App Secret for the Meta app; used to verify webhook signatures. |
| `WHATSAPP_ACCESS_TOKEN` | Secret | Server-side WhatsApp Cloud API access token. Never put this in browser code or GitHub. |
| `WHATSAPP_PHONE_NUMBER_ID` | Secret | Phone Number ID for the NARO Business number, not the visible phone number. |
| `WHATSAPP_GRAPH_API_VERSION` | Text variable | A currently supported Graph API version shown in the Meta app/dashboard, formatted like `vNN.N`. |
| `WHATSAPP_ALLOWED_SENDERS` | Secret | Comma-separated test phone numbers in international digits-only format, without `+`. Keep this restricted during testing. |

The `NARO_WA_DEDUPE` KV binding is declared in `wrangler.jsonc`. It stores hashed message identifiers and short-lived rate-limit counters; message text is not stored by this integration.

## Activation sequence

1. An authorized adult/business administrator creates and manages the Meta app and WhatsApp Business assets. Do not use another person's credentials or bypass organization policies.
2. Add the WhatsApp product and attach an approved/test WhatsApp Business number.
3. Add the Worker callback URL above and the exact `WHATSAPP_VERIFY_TOKEN` value in Meta's webhook configuration.
4. Subscribe the WhatsApp Business Account to the `messages` webhook field.
5. Add the App Secret, access token, Phone Number ID, Graph API version, and the initial tester number(s) to the Worker settings.
6. Send a text message from an allow-listed tester to the NARO Business number.

## Current limits

- Only text messages are sent to the AI. Images, audio, documents, and location messages receive a short text-only notice.
- Each inbound message is handled independently. Conversation history is not stored.
- The sender allow-list is required; unlisted numbers are ignored. Do not open the service to all senders until an authorized administrator has reviewed usage limits, privacy notice, and costs.
- The first reply tells the user that their message is processed by Pytago and Cloudflare Workers AI.
- The user must start the WhatsApp conversation. Replies are intended for the user-initiated customer-service window; messages outside Meta's allowed window may require approved templates.
- Meta/WhatsApp and Cloudflare policies, pricing, and account eligibility still apply. A real message test cannot pass until the Meta business assets and Worker secrets are configured.

## Privacy notes

The Worker does not persist incoming message text or generated answers. It uses the sender number only for the immediate reply and to create a one-way hash for an expiring welcome flag / rate-limit key. It stores a one-way hash of each inbound WhatsApp message ID for deduplication. Do not send passwords, login codes, or sensitive personal data to the bot.

Before releasing the bot to students, publish a privacy notice that identifies WhatsApp/Meta and Cloudflare as processors and explains the purpose and retention of the data.
