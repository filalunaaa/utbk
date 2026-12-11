import test from "node:test";
import assert from "node:assert/strict";
import * as core from "./naro-core.js";

test("detects math subject contexts for verification", () => {
  assert.equal(core.shouldVerifyNaroMath({ mataPelajaran: "Pengetahuan Kuantitatif" }, ""), true);
  assert.equal(core.shouldVerifyNaroMath({ mataPelajaran: "Penalaran Matematika" }, ""), true);
});

test("detects explicit calculation prompts without subject metadata", () => {
  assert.equal(core.shouldVerifyNaroMath({}, "Tentukan 15% dari 240."), true);
});

test("does not run math verification for unrelated casual chat", () => {
  assert.equal(core.shouldVerifyNaroMath({}, "Halo NARO, kamu lagi apa?"), false);
});

test("builds a verification prompt with original question, draft, and image context", () => {
  const messages = core.buildNaroVerificationMessages({
    mode: "explain",
    message: "Hitung luas segitiga.",
    context: {
      mataPelajaran: "Pengetahuan Kuantitatif",
      topik: "Geometri",
      pertanyaan: "Alas 10 cm dan tinggi 8 cm.",
      gambar: ["data:image/png;base64,AAAA"]
    },
    draftAnswer: "Luasnya 80 cm2."
  });

  assert.equal(messages.length, 2);
  assert.equal(messages[0].role, "system");
  assert.equal(messages[1].role, "user");
  assert.ok(Array.isArray(messages[1].content));
  assert.equal(messages[1].content[0].type, "image_url");
  assert.match(messages[1].content[1].text, /Alas 10 cm dan tinggi 8 cm/);
  assert.match(messages[1].content[1].text, /Luasnya 80 cm2/);
});

test("verification uses the same model with thinking disabled and returns the review", async () => {
  let captured;
  const env = {
    AI: {
      async run(model, options) {
        captured = { model, options };
        return { response: "Jawaban yang sudah diperiksa." };
      }
    }
  };

  const result = await core.verifyNaroAnswer(env, {
    mode: "explain",
    context: { mataPelajaran: "PK", pertanyaan: "2 + 2 = ?" },
    message: "Tolong jelaskan.",
    draftAnswer: "Draft."
  });

  assert.equal(captured.model, core.NARO_MODEL);
  assert.equal(captured.options.chat_template_kwargs.enable_thinking, false);
  assert.equal(result.answer, "Jawaban yang sudah diperiksa.");
  assert.equal(result.status, "checked");
});

test("verification keeps the draft when the review returns no usable answer", async () => {
  const env = { AI: { async run() { return { response: "" }; } } };
  const result = await core.verifyNaroAnswer(env, {
    mode: "explain",
    context: {},
    message: "Hitung 2 + 2.",
    draftAnswer: "Draft asli."
  });

  assert.deepEqual(result, { answer: "Draft asli.", status: "unavailable" });
});

test("thinking comparison uses identical prompts and toggles only thinking", async () => {
  const calls = [];
  const env = {
    AI: {
      async run(model, options) {
        calls.push({ model, options });
        const enabled = options.chat_template_kwargs.enable_thinking;
        return {
          response: enabled ? "Jawaban thinking aktif." : "Jawaban thinking nonaktif.",
          usage: { neurons: enabled ? 20 : 10 },
          choices: [{ finish_reason: "stop" }]
        };
      }
    }
  };
  const messages = [
    { role: "system", content: "Tutor matematika." },
    { role: "user", content: "Hitung 2 + 2." }
  ];

  const result = await core.compareNaroThinking(env, messages, {
    temperature: 0.25,
    max_completion_tokens: 500
  });

  assert.equal(calls.length, 2);
  assert.equal(calls[0].model, core.NARO_MODEL);
  assert.equal(calls[1].model, core.NARO_MODEL);
  assert.deepEqual(
    calls.map((call) => call.options.chat_template_kwargs.enable_thinking).sort(),
    [false, true]
  );
  assert.deepEqual(calls[0].options.messages, messages);
  assert.deepEqual(calls[1].options.messages, messages);
  assert.equal(result.thinkingOff.answer, "Jawaban thinking nonaktif.");
  assert.equal(result.thinkingOn.answer, "Jawaban thinking aktif.");
  assert.ok(result.thinkingOff.elapsedMs >= 0);
  assert.ok(result.thinkingOn.elapsedMs >= 0);
  assert.equal(result.thinkingOn.usage.neurons, 20);
});
