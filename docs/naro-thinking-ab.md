# NARO inference behavior

NARO uses one Workers AI inference per student message.

- Model: `@cf/google/gemma-4-26b-a4b-it`
- Thinking: disabled (`chat_template_kwargs.enable_thinking: false`)
- Completion limit: 1,800 tokens for the primary tutor response.
- No second AI verification call.
- No thinking-mode A/B comparison endpoint.

The main system prompt instructs Gemma to check arithmetic, signs, algebraic transformations, substitutions, units, and whether the conclusion answers the question within the same response generation. This is a self-check instruction, not an independent proof or a formal symbolic verification. A same-model self-check can still miss mistakes, so it must not be described as guaranteed verification.

## Isolated Cloudflare preview

The branch includes `worker/test-preview.js`, deployed as a separate Worker named `naro-test`:

- Preview UI: https://naro-test.nalarine.workers.dev/
- Runtime self-tests: https://naro-test.nalarine.workers.dev/api/self-test
- Health: https://naro-test.nalarine.workers.dev/api/health

The preview uses a separate KV namespace and does not modify the production Worker named `id`. Use the preview page to test the ordinary NARO chat flow. The health endpoint reports one inference per question and thinking disabled.
