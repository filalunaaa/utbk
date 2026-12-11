import test from "node:test";
import assert from "node:assert/strict";
import * as verification from "./naro-verification.js";

test("detects math subject contexts for verification", () => {
  assert.equal(verification.shouldVerifyNaroMath({ mataPelajaran: "Pengetahuan Kuantitatif" }, ""), true);
  assert.equal(verification.shouldVerifyNaroMath({ mataPelajaran: "Penalaran Matematika" }, ""), true);
});

test("detects explicit calculation prompts without subject metadata", () => {
  assert.equal(verification.shouldVerifyNaroMath({}, "Tentukan 15% dari 240."), true);
});

test("does not run math verification for unrelated casual chat", () => {
  assert.equal(verification.shouldVerifyNaroMath({}, "Halo NARO, kamu lagi apa?"), false);
});

test("builds a verification prompt with original question, draft, and image context", () => {
  const messages = verification.buildNaroVerificationMessages({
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

test("verification uses thinking mode and requires an explicit completion marker", async () => {
  let captured;
  const runModel = async (env, messages, options) => {
    captured = { messages, options };
    return { response: "VERIFIED_OK\n\n[[NARO_VERIFY_END]]" };
  };

  const result = await verification.verifyNaroAnswer(runModel, {
    env: {},
    mode: "explain",
    context: { mataPelajaran: "PK", pertanyaan: "2 + 2 = ?" },
    message: "Tolong jelaskan.",
    draftAnswer: "Draft."
  });

  assert.equal(captured.options.chat_template_kwargs.enable_thinking, true);
  assert.equal(captured.options.max_completion_tokens, 1000);
  assert.equal(result.answer, "Draft.");
  assert.equal(result.status, "verified");
});

test("verification uses an explicitly corrected answer when a definite error is found", async () => {
  const runModel = async () => ({ response: "CORRECTED:\nJawaban benar adalah 42.\n\n[[NARO_VERIFY_END]]" });
  const result = await verification.verifyNaroAnswer(runModel, {
    env: {},
    mode: "explain",
    context: {},
    message: "Hitung 6 x 7.",
    draftAnswer: "Jawabannya 41."
  });

  assert.deepEqual(result, { answer: "Jawaban benar adalah 42.", status: "corrected" });
});

test("verification keeps the draft when the review returns no usable answer", async () => {
  const runModel = async () => ({ response: "" });
  const result = await verification.verifyNaroAnswer(runModel, {
    env: {},
    mode: "explain",
    context: {},
    message: "Hitung 2 + 2.",
    draftAnswer: "Draft asli."
  });

  assert.deepEqual(result, { answer: "Draft asli.", status: "unverified" });
});

test("does not apply a correction when the verifier response is truncated", async () => {
  const runModel = async () => ({
    response: "CORRECTED: Jawaban yang belum lengkap",
    choices: [{ finish_reason: "length" }]
  });
  const result = await verification.verifyNaroAnswer(runModel, {
    env: {},
    mode: "explain",
    context: {},
    message: "Selesaikan persamaan.",
    draftAnswer: "Draft awal."
  });

  assert.deepEqual(result, { answer: "Draft awal.", status: "unverified" });
});

test("thinking comparison uses identical prompts and toggles only thinking", async () => {
  const calls = [];
  const runModel = async (env, messages, options) => {
    calls.push({ messages, options });
    const enabled = options.chat_template_kwargs.enable_thinking;
    return {
      response: enabled ? "Jawaban thinking aktif." : "Jawaban thinking nonaktif.",
      usage: { neurons: enabled ? 20 : 10 },
      choices: [{ finish_reason: "stop" }]
    };
  };
  const messages = [
    { role: "system", content: "Tutor matematika." },
    { role: "user", content: "Hitung 2 + 2." }
  ];

  const result = await verification.compareNaroThinking(runModel, {
    env: {},
    messages,
    options: {
      temperature: 0.25,
      max_completion_tokens: 500
    }
  });

  assert.equal(calls.length, 2);
  assert.deepEqual(
    calls.map((call) => call.options.chat_template_kwargs.enable_thinking).sort(),
    [false, true]
  );
  assert.deepEqual(calls[0].messages, messages);
  assert.deepEqual(calls[1].messages, messages);
  assert.equal(result.thinkingOff.answer, "Jawaban thinking nonaktif.");
  assert.equal(result.thinkingOn.answer, "Jawaban thinking aktif.");
  assert.ok(result.thinkingOff.elapsedMs >= 0);
  assert.ok(result.thinkingOn.elapsedMs >= 0);
  assert.equal(result.thinkingOn.usage.neurons, 20);
});
