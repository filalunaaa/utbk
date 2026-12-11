# NARO thinking-mode comparison

The tutor endpoint supports a restricted admin-only comparison mode for evaluating the same prompt with Gemma thinking disabled and enabled.

## Request

Send the normal `POST /api/ai/tutor` body and add `"compareThinking": true`. Keep the same `message`, `mode`, and `context` for each test.

Example body:

```json
{
  "message": "Selesaikan 3(x - 2) = 2x + 5 dan periksa dengan substitusi.",
  "mode": "explain",
  "context": {
    "mataPelajaran": "Pengetahuan Kuantitatif",
    "topik": "Persamaan Linear"
  },
  "compareThinking": true
}
```

The request still requires a valid Supabase bearer token and an account present in `admin_users`. Non-admin pilot accounts receive HTTP 403 for this mode.

## Response

The response contains `variants.thinkingOff` and `variants.thinkingOn`. Each variant includes:
- `answer`: student-facing answer only; internal reasoning is not returned.
- `elapsedMs`: elapsed inference time.
- `finishReason`: completion status from the model, when supplied.
- `usage`: provider usage details, including Neurons when supplied.

Both runs use the same message array, temperature, seed, and token limit. The only intentional difference is `chat_template_kwargs.enable_thinking`.

## Evaluation protocol

Use a fixed question set covering arithmetic, algebra, geometry, word problems, and diagram interpretation. Score each variant on:
1. final-answer correctness;
2. correctness of every intermediate step;
3. whether it obeys the requested mode and format;
4. completeness (a response ending with `finishReason: "length"` is truncated and should not be counted as a successful answer);
5. latency and Neurons consumed.

Thinking-on is an experiment, not the production default. Keep thinking disabled unless a larger, repeatable benchmark demonstrates enough accuracy gain to justify added latency and usage.
