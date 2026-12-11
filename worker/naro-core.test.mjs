import test from "node:test";
import assert from "node:assert/strict";
import {
  buildNaroTutorSystemPrompt,
  buildNaroTutorUserPrompt,
  extractNaroAnswer,
  naroText,
  runNaroModel,
  sanitizeNaroTutorContext
} from "./naro-core.js";

test("sanitizes text and enforces maximum length", () => {
  assert.equal(naroText("  Halo\\u0000 NARO  ", 20), "Halo NARO");
  assert.equal(naroText("abcdef", 3), "abc");
});

test("preserves subject and topic context", () => {
  const context = sanitizeNaroTutorContext({ mataPelajaran: "PK", topik: "Aljabar" });
  assert.equal(context.mataPelajaran, "PK");
  assert.equal(context.topik, "Aljabar");
});

test("rejects non-data-url images and accepts valid image data", () => {
  const context = sanitizeNaroTutorContext({
    gambar: ["https://example.com/a.png", "data:image/png;base64,AAAA"]
  });
  assert.deepEqual(context.gambar, ["data:image/png;base64,AAAA"]);
});

test("keeps only the five most recent previous questions", () => {
  const context = sanitizeNaroTutorContext({
    soalSebelumnya: Array.from({ length: 7 }, (_, i) => ({ nomor: i + 1, pertanyaan: "Soal " + (i + 1) }))
  });
  assert.equal(context.soalSebelumnya.length, 5);
  assert.equal(context.soalSebelumnya[0].nomor, 3);
});

test("system prompt requires arithmetic checks within the same answer", () => {
  const prompt = buildNaroTutorSystemPrompt();
  assert.match(prompt, /CEK HITUNGAN DALAM SATU JAWABAN/);
  assert.match(prompt, /jangan menjalankan inference atau proses verifikasi AI kedua/);
});

test("user prompt contains mode, question context, and student message", () => {
  const context = sanitizeNaroTutorContext({
    mataPelajaran: "PK",
    topik: "Aljabar",
    pertanyaan: "2x + 3 = 7"
  });
  const prompt = buildNaroTutorUserPrompt({
    mode: "explain",
    context,
    message: "Tolong selesaikan."
  });
  assert.match(prompt, /Mode bantuan: explain/);
  assert.match(prompt, /2x \+ 3 = 7/);
  assert.match(prompt, /Tolong selesaikan\./);
});

test("sanitizes valid multimodal image context", () => {
  const context = sanitizeNaroTutorContext({ gambar: ["data:image/png;base64,AAAA"] });
  assert.equal(context.gambar.length, 1);
  assert.match(context.gambar[0], /^data:image\/png;base64,/);
});

test("runNaroModel performs exactly one call to Workers AI", async () => {
  let calls = 0;
  const env = {
    AI: {
      run: async (model, options) => {
        calls++;
        assert.equal(model, "@cf/google/gemma-4-26b-a4b-it");
        assert.equal(options.chat_template_kwargs.enable_thinking, false);
        return { response: "4" };
      }
    }
  };
  const result = await runNaroModel(env, [{ role: "user", content: "2 + 2" }], {
    chat_template_kwargs: { enable_thinking: false }
  });
  assert.equal(calls, 1);
  assert.equal(result.response, "4");
});

test("extracts answers from Workers AI response shapes", () => {
  assert.equal(extractNaroAnswer({ response: "Jawaban." }), "Jawaban.");
  assert.equal(extractNaroAnswer({
    choices: [{ message: { content: "Jawaban kedua." } }]
  }), "Jawaban kedua.");
});
