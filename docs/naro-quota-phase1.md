# NARO free access — daily quota policy

NARO tutor is available at no charge to every user with a valid, signed-in Pytago account. The tutor endpoint still verifies the Supabase access token with Supabase Auth before accepting a request. Guest sessions without a Supabase user session cannot call the tutor endpoint because chat history and memories are stored per account.

## Access and limits

- Signed-in non-admin accounts: **10 accepted tutor requests per UTC day**.
- Aggregate non-admin safety cap: **200 accepted tutor requests per UTC day**.
- Admin accounts: retain the existing no-per-account-quota behavior.
- Day rollover: 00:00 UTC (07:00 WIB).
- A request that passes authentication and payload validation reserves one unit before Workers AI is called. A model error after reservation still counts as an attempt.
- Invalid sessions, malformed requests, and requests rejected before quota reservation do not consume a unit.

The aggregate cap is a request-count circuit breaker, not an exact Neurons or currency budget. Actual cost varies with prompt and completion length. Review Cloudflare Analytics before changing either limit.

## Worker variables

| Variable | Production value | Purpose |
| --- | ---: | --- |
| `NARO_USER_DAILY_LIMIT` | `10` | Daily request quota per signed-in non-admin account |
| `NARO_GLOBAL_DAILY_LIMIT` | `200` | Aggregate daily request cap for non-admin accounts |

These are non-secret settings in `wrangler.jsonc`. No test-user allowlist is required.

## Storage

Usage counters reuse the existing KV binding `NARO_WA_DEDUPE` with separate key prefixes:

- `naro:usage:global:<YYYY-MM-DD>`
- `naro:usage:user:<SHA-256(user.id)>:<YYYY-MM-DD>`

The user's Supabase UUID is hashed before it appears in the KV key. Keys expire after 48 hours. Existing WhatsApp keys (`message:`, `rate:`, `welcome:`) are not read or overwritten.

## Consistency limitation

Cloudflare KV is eventually consistent and does not provide atomic read-modify-write counters. Two simultaneous requests can read the same prior value and both reserve a unit, so a quota may be exceeded slightly under concurrency. This is a best-effort safety cap, not a mathematically strict ceiling.

If KV is unavailable or a counter is malformed, the endpoint fails closed with HTTP 503 and does not call the model.

## Frontend

The tutor panel is available during regular practice sessions for all signed-in users. It remains unavailable outside regular practice and during tryouts. Non-admin users see their remaining daily quota in the NARO status line; admins retain the existing no-per-account-limit status.

## Security

- The Worker validates the bearer token with Supabase Auth. The browser cannot grant itself access by changing a client-side role flag.
- The `admin_users` lookup is retained only to identify accounts that receive the existing admin quota treatment. It no longer grants or denies access to the tutor.
- Conversation, message, and memory tables keep RLS enabled. Their policies restrict each signed-in user to rows owned by their own `auth.uid()`.
- Admin-only controls, such as the Worker connectivity test and question-bank administration, remain admin-only.

## Related files

- `worker/index.js`: authenticated tutor endpoint and quota enforcement.
- `worker/naro-access.js`: signed-in identity validation and admin classification.
- `worker/naro-usage.js`: per-user and aggregate UTC-day counters.
- `wrangler.jsonc`: daily limits and KV binding.
- `js/naro-ai.js`: student-facing tutor context and quota status.
