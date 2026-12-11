# NARO daily quota — Phase 1

This phase adds server-side usage limits to `POST /api/ai/tutor`. It does not open NARO to all students.

## Initial policy

- Per-user daily limit: **10 accepted tutor requests per UTC day** for non-admin pilot accounts.
- Admin accounts: no per-account daily limit.
- Global safety cap: **200 accepted tutor requests per UTC day**, including admins.
- Day rollover: 00:00 UTC (07:00 WIB).
- Each request that passes auth, pilot access, and payload validation reserves one usage unit before calling Workers AI. A model error after reservation still counts as an attempt.
- Requests rejected before reservation (invalid session, no pilot access, malformed input) do not consume quota.

The global cap is a request-count circuit breaker, not an exact Neurons or currency budget. Actual cost varies with prompt and completion length. Review real usage in Cloudflare Analytics before changing this cap.

## Worker variables

`wrangler.jsonc` defines these non-secret settings:

| Variable | Initial value | Purpose |
| --- | ---: | --- |
| `NARO_USER_DAILY_LIMIT` | `10` | Non-admin pilot account daily quota |
| `NARO_GLOBAL_DAILY_LIMIT` | `200` | Global daily request cap for tutor endpoint |
| `NARO_QUOTA_TEST_USER_IDS` | empty | Comma-separated Supabase Auth user UUIDs allowed to test as non-admins |

`NARO_QUOTA_TEST_USER_IDS` is deliberately empty. Until an authorized administrator adds specific tester UUIDs, access remains restricted to accounts in `admin_users`. Do not add the whole student population during Phase 1.

## Storage

Usage counters reuse the existing KV binding `NARO_WA_DEDUPE` with separate key prefixes:

- `naro:usage:global:<YYYY-MM-DD>`
- `naro:usage:user:<SHA-256(user.id)>:<YYYY-MM-DD>`

The user's Supabase UUID is hashed before it appears in the KV key. Keys expire after 48 hours. Existing WhatsApp keys (`message:`, `rate:`, `welcome:`) are not read or overwritten.

## Consistency limitation

Cloudflare KV is eventually consistent and does not provide atomic read-modify-write counters. Two simultaneous requests can read the same prior value and both reserve a unit, so a quota may be exceeded slightly under concurrency. The global cap reduces exposure but is not a mathematically strict ceiling.

For strict enforcement before broad student rollout, replace the counter reservation with a Supabase Postgres RPC that atomically locks/increments a row per user and a global daily row, or use a suitable transactional storage primitive. This was intentionally not added in Phase 1 to avoid a database schema change.

If KV is unavailable or a counter is malformed, the endpoint fails closed with HTTP 503 and does not call the model.

## Frontend

`js/naro-ai.js` shows remaining daily quota for an explicitly allow-listed non-admin tester, and explains the next reset time when a 429 response is returned. Admins see that they have no per-account limit.

## Access control

The existing `admin_users` check remains in place. A non-admin is admitted by the Worker only when their Supabase Auth UUID is present in `NARO_QUOTA_TEST_USER_IDS`. The setting is deliberately empty in the current deployment, so only admins can call the tutor endpoint. The current frontend also keeps the panel hidden unless `ADMIN === true`; do not populate the test-user variable until the student-facing UI gate is deliberately updated in Phase 2. Phase 1 validates the quota helper with isolated tests and does not launch a student pilot.

## Files changed

- `worker/naro-usage.js`: quota reservation and UTC-day counters.
- `worker/index.js`: access gate and quota enforcement before Workers AI.
- `wrangler.jsonc`: daily limits and empty pilot allowlist.
- `js/naro-ai.js`: quota status and reset display.
- `index.html`: cache-bust for the updated NARO script.


## Math answer verification

When `NARO_MATH_VERIFY_ENABLED` is not `false` (default: enabled), math-context tutor requests run a second, short Workers AI review after the first draft. The verifier rechecks arithmetic, signs, algebraic steps, substitutions, units, and whether the conclusion answers the question.

- `VERIFIED_OK`: keep the original draft unchanged.
- `CORRECTED:`: replace the draft only when the verifier finds a definite error.
- `UNVERIFIED` or an inference failure: keep the original draft and return a non-verified status.

This is a second pass by the same Gemma model, not a formal computer-algebra proof. It can catch mistakes but can also share the model's blind spots. A symbolic calculator/CAS integration would be required for stronger deterministic verification.

The second pass runs Gemma with thinking enabled and a 1,000-token completion ceiling. It requires an explicit `[[NARO_VERIFY_END]]` marker; a missing marker or a length-truncated result is treated as `UNVERIFIED`, and the original draft is kept. Live spot checks corrected an intentionally wrong linear-algebra answer and a wrong quadratic root, and accepted a correct linear solution; this is encouraging but not a proof of general reliability. The second pass means a math question normally triggers two model inferences. The current daily quota still counts one accepted student question, not each internal model call; Cloudflare AI usage reflects both inferences. Set `NARO_MATH_VERIFY_ENABLED` to `false` in Worker variables to turn the second pass off without changing the frontend.
