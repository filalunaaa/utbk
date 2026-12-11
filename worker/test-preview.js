import app from "./index.js";
import {
  buildNaroVerificationMessages,
  compareNaroThinking,
  shouldVerifyNaroMath,
  verifyNaroAnswer
} from "./naro-verification.js";

const PREVIEW_HTML = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>NARO — Preview Tester</title>
<style>
:root{color-scheme:light;font-family:Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:#f6f7f9;color:#172033}
*{box-sizing:border-box}body{margin:0;padding:28px 16px}.shell{max-width:860px;margin:0 auto}.card{background:white;border:1px solid #e5e7eb;border-radius:16px;padding:22px;margin:14px 0}.eyebrow{font-size:12px;font-weight:700;letter-spacing:.08em;color:#526078;text-transform:uppercase}h1{font-size:26px;margin:8px 0}p{line-height:1.5;color:#526078}.note{background:#f8fafc;border:1px solid #e2e8f0;padding:12px;border-radius:10px;font-size:13px}label{display:block;font-size:13px;font-weight:650;margin:14px 0 6px}input,textarea,select{width:100%;border:1px solid #d1d5db;border-radius:10px;padding:11px 12px;font:inherit;background:white;color:#172033}textarea{min-height:120px;resize:vertical}button{border:0;border-radius:10px;padding:11px 16px;background:#1f2937;color:white;font:inherit;font-weight:650;cursor:pointer}button.secondary{background:#e5e7eb;color:#172033}button:disabled{opacity:.5;cursor:not-allowed}.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.row>*{flex:1}.check{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:500}.check input{width:auto}pre{white-space:pre-wrap;word-break:break-word;background:#0b1220;color:#e5e7eb;padding:16px;border-radius:12px;min-height:80px;overflow:auto}.status{font-size:13px;color:#475569}.hidden{display:none}@media(max-width:600px){body{padding:14px 10px}.card{padding:16px}}
</style>
</head>
<body>
<div class="shell">
  <div class="card">
    <div class="eyebrow">Nalarine internal test environment</div>
    <h1>NARO — Preview Tester</h1>
    <p>Tempat menguji verifikasi jawaban matematika dan membandingkan mode thinking tanpa mengubah Worker produksi.</p>
    <div class="note">Login dilakukan langsung ke Supabase Auth. Kata sandi dikirim ke Supabase untuk autentikasi, tidak dikirim ke endpoint NARO, dan token sesi hanya disimpan sementara di memori halaman ini. Hanya akun admin Pytago yang dapat menjalankan uji tutor.</div>
    <p id="health" class="status">Memeriksa status preview…</p>
  </div>

  <section class="card" id="loginCard">
    <h2>Login admin</h2>
    <p>Gunakan metode login yang sama dengan aplikasi utama Nalarine.</p>
    <div class="row" style="margin-top:12px"><button id="loginGoogle" type="button">Lanjutkan dengan Google</button></div>
    <p class="status">Untuk akun yang biasanya masuk lewat Google, gunakan tombol di atas. Form email dan kata sandi hanya untuk akun yang memang memiliki kata sandi Supabase.</p>
    <div class="note">Google OAuth akan kembali ke alamat preview ini. Jika Supabase menolak redirect, tambahkan URL preview ini ke daftar Redirect URLs di Authentication → URL Configuration.</div>
    <hr style="border:0;border-top:1px solid #e5e7eb;margin:18px 0">
    <h3>Atau masuk dengan email dan kata sandi Supabase</h3>
    <label for="email">Email akun Pytago</label>
    <input id="email" type="email" autocomplete="username" placeholder="admin@email.com">
    <label for="password">Kata sandi</label>
    <input id="password" type="password" autocomplete="current-password" placeholder="Kata sandi akun">
    <div class="row" style="margin-top:14px"><button id="login">Masuk ke preview</button></div>
    <p id="loginStatus" class="status"></p>
  </section>

  <section class="card hidden" id="testCard">
    <div class="row"><div><h2>Uji NARO</h2><p id="account" class="status"></p></div><button id="logout" class="secondary" style="flex:0 0 auto">Keluar</button></div>
    <label for="question">Soal atau instruksi untuk NARO</label>
    <textarea id="question">Selesaikan persamaan 3(x - 2) = 2x + 5. Tunjukkan langkah dan periksa jawaban dengan substitusi.</textarea>
    <div class="row">
      <div><label for="mode">Mode jawaban</label><select id="mode"><option value="explain">Pembahasan lengkap</option><option value="hint">Petunjuk</option><option value="check">Periksa jawaban saya</option></select></div>
      <div><label for="topic">Topik</label><input id="topic" value="Persamaan Linear"></div>
    </div>
    <label class="check"><input id="compare" type="checkbox"> Bandingkan thinking aktif vs nonaktif (2 inferensi)</label>
    <p class="status">Mode biasa akan menghasilkan jawaban lalu menjalankan pemeriksa matematika jika soal terdeteksi sebagai soal matematika. Mode perbandingan hanya membandingkan dua jawaban model dan tidak menjalankan pemeriksa tahap kedua.</p>
    <div class="row"><button id="run">Jalankan pengujian</button></div>
    <p id="runStatus" class="status"></p>
    <label for="output">Hasil pengujian</label>
    <pre id="output">Belum ada pengujian dijalankan.</pre>
  </section>
</div>
<script>
(() => {
  const SUPABASE_URL = "https://umgmagvfbmtjpzprhdnj.supabase.co";
  const SUPABASE_KEY = "sb_publishable_8x2rSfCmbAWYr1oxE4I8vQ_hDVt928p";
  let accessToken = "";
  let userEmail = "";
  const $ = (id) => document.getElementById(id);
  const setText = (id, value) => { $(id).textContent = String(value || ""); };

  function showLoggedIn(email, token) {
    accessToken = token;
    userEmail = email || "akun Pytago";
    $("loginCard").classList.add("hidden");
    $("testCard").classList.remove("hidden");
    setText("account", "Login sebagai " + userEmail + " · token hanya disimpan sementara di halaman ini.");
  }

  async function handleOAuthCallback() {
    const hash = window.location.hash;
    if (!hash || !/(?:access_token|error_description)=/.test(hash)) return;
    const params = new URLSearchParams(hash.slice(1));
    history.replaceState(null, "", location.pathname + location.search);
    if (params.get("error_description")) {
      setText("loginStatus", "Login Google gagal: " + params.get("error_description"));
      return;
    }
    const token = params.get("access_token");
    if (!token) {
      setText("loginStatus", "Google tidak mengembalikan sesi Supabase. Silakan coba lagi.");
      return;
    }
    setText("loginStatus", "Memeriksa sesi Google melalui Supabase…");
    try {
      const response = await fetch(SUPABASE_URL + "/auth/v1/user", {
        headers: { "apikey": SUPABASE_KEY, "Authorization": "Bearer " + token }
      });
      const user = await response.json();
      if (!response.ok || !user?.id) throw new Error(user.message || "Sesi Google tidak dapat diverifikasi.");
      showLoggedIn(user.email, token);
      setText("loginStatus", "");
    } catch (error) {
      setText("loginStatus", error.message || "Sesi Google tidak valid.");
    }
  }

  $("loginGoogle").addEventListener("click", () => {
    const redirectTo = location.origin + "/";
    const url = SUPABASE_URL + "/auth/v1/authorize?provider=google&prompt=select_account&redirect_to=" + encodeURIComponent(redirectTo);
    window.location.assign(url);
  });

  handleOAuthCallback();

  fetch("/api/health").then(r => r.json()).then(data => {
    setText("health", "Preview aktif · " + data.worker + " · " + data.model + " · verifier " + (data.mathVerification ? "aktif" : "nonaktif"));
  }).catch(() => setText("health", "Status preview belum bisa dibaca."));

  $("login").addEventListener("click", async () => {
    const email = $("email").value.trim();
    const password = $("password").value;
    if (!email || !password) { setText("loginStatus", "Masukkan email dan kata sandi."); return; }
    $("login").disabled = true;
    setText("loginStatus", "Mengautentikasi melalui Supabase…");
    try {
      const response = await fetch(SUPABASE_URL + "/auth/v1/token?grant_type=password", {
        method: "POST",
        headers: { "apikey": SUPABASE_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const result = await response.json();
      $("password").value = "";
      if (!response.ok || !result.access_token) throw new Error(result.msg || result.message || result.error_description || "Login Supabase gagal.");
      accessToken = result.access_token;
      userEmail = result.user?.email || email;
      $("loginCard").classList.add("hidden");
      $("testCard").classList.remove("hidden");
      setText("account", "Login sebagai " + userEmail + " · token hanya disimpan sementara di halaman ini.");
      setText("loginStatus", "");
    } catch (error) {
      setText("loginStatus", error.message || "Tidak dapat login.");
    } finally {
      $("login").disabled = false;
    }
  });

  $("logout").addEventListener("click", () => {
    accessToken = "";
    userEmail = "";
    $("testCard").classList.add("hidden");
    $("loginCard").classList.remove("hidden");
    $("email").value = "";
    $("password").value = "";
    setText("account", "");
    setText("runStatus", "");
    setText("output", "Sesi preview telah dihapus dari memori halaman.");
  });

  $("run").addEventListener("click", async () => {
    if (!accessToken) { setText("runStatus", "Login admin terlebih dahulu."); return; }
    const message = $("question").value.trim();
    if (message.length < 2) { setText("runStatus", "Isi pertanyaan minimal 2 karakter."); return; }
    const compareThinking = $("compare").checked;
    $("run").disabled = true;
    setText("runStatus", compareThinking ? "Menjalankan dua varian Gemma…" : "Menjalankan jawaban dan pemeriksa matematika…");
    setText("output", "Sedang memproses…");
    try {
      const response = await fetch("/api/ai/tutor", {
        method: "POST",
        headers: { "Authorization": "Bearer " + accessToken, "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          mode: $("mode").value,
          context: {
            mataPelajaran: "Pengetahuan Kuantitatif",
            topik: $("topic").value.trim(),
            pertanyaan: message
          },
          ...(compareThinking ? { compareThinking: true } : {})
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Request NARO gagal dengan HTTP " + response.status);
      setText("output", JSON.stringify(result, null, 2));
      setText("runStatus", "Selesai · HTTP " + response.status);
    } catch (error) {
      setText("output", error.message || "Pengujian gagal.");
      setText("runStatus", "Pengujian gagal.");
    } finally {
      $("run").disabled = false;
    }
  });
})();
</script>
</body>
</html>`;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/" && request.method === "GET") {
      return new Response(PREVIEW_HTML, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
          "Content-Security-Policy": "default-src 'self' https://*.supabase.co https://cdn.jsdelivr.net; script-src 'self' 'unsafe-inline' https://*.supabase.co; style-src 'self' 'unsafe-inline'; connect-src 'self' https://*.supabase.co"
        }
      });
    }
    if (url.pathname === "/api/health" && request.method === "GET") {
      return Response.json({
        ok: true,
        worker: "naro-test",
        model: "@cf/google/gemma-4-26b-a4b-it",
        mathVerification: env.NARO_MATH_VERIFY_ENABLED !== "false",
        environment: "preview"
      }, { headers: { "Cache-Control": "no-store" } });
    }
    if (url.pathname === "/api/self-test" && request.method === "GET") {
      const results = [];
      const check = async (name, fn) => {
        try {
          await fn();
          results.push({ name, passed: true });
        } catch (error) {
          results.push({ name, passed: false, error: error?.message || String(error) });
        }
      };
      const assert = (condition, message) => { if (!condition) throw new Error(message); };

      await check("deteksi konteks PK/PM", () => {
        assert(shouldVerifyNaroMath({ mataPelajaran: "Pengetahuan Kuantitatif" }, ""), "PK tidak terdeteksi");
        assert(shouldVerifyNaroMath({ mataPelajaran: "Penalaran Matematika" }, ""), "PM tidak terdeteksi");
      });
      await check("deteksi pertanyaan hitung", () => {
        assert(shouldVerifyNaroMath({}, "Tentukan 15% dari 240."), "Pertanyaan hitung tidak terdeteksi");
      });
      await check("obrolan biasa tidak perlu diverifikasi", () => {
        assert(!shouldVerifyNaroMath({}, "Halo NARO, apa kabar?"), "Obrolan biasa salah ditandai sebagai matematika");
      });
      await check("konteks soal dan gambar diteruskan ke pemeriksa", () => {
        const messages = buildNaroVerificationMessages({
          mode: "explain",
          message: "Hitung luas segitiga.",
          context: {
            mataPelajaran: "PK",
            topik: "Geometri",
            pertanyaan: "Alas 10 cm dan tinggi 8 cm.",
            gambar: ["data:image/png;base64,AAAA"]
          },
          draftAnswer: "Luas 40 cm2."
        });
        assert(Array.isArray(messages[1].content), "Konten multimodal tidak diteruskan");
        assert(messages[1].content[0].type === "image_url", "Gambar tidak disertakan");
        assert(messages[1].content[1].text.includes("Alas 10 cm"), "Pertanyaan asal tidak disertakan");
        assert(messages[1].content[1].text.includes("Luas 40 cm2"), "Draft tidak disertakan");
      });
      await check("pemeriksa memakai thinking dan menerima verdict lengkap", async () => {
        let captured;
        const runModel = async (_env, _messages, options) => {
          captured = options;
          return { response: "VERIFIED_OK\n\n[[NARO_VERIFY_END]]" };
        };
        const result = await verifyNaroAnswer(runModel, {
          env, mode: "explain", context: { mataPelajaran: "PK" },
          message: "Periksa.", draftAnswer: "Draft benar."
        });
        assert(captured.chat_template_kwargs.enable_thinking === true, "Thinking tidak aktif pada verifier");
        assert(captured.max_completion_tokens === 1000, "Batas token verifier berubah");
        assert(result.status === "verified" && result.answer === "Draft benar.", "Verdict benar tidak diterapkan dengan tepat");
      });
      await check("koreksi diterapkan hanya pada verdict koreksi lengkap", async () => {
        const runModel = async () => ({ response: "CORRECTED:\nJawaban benar adalah 42.\n\n[[NARO_VERIFY_END]]" });
        const result = await verifyNaroAnswer(runModel, {
          env, mode: "explain", context: {},
          message: "Hitung 6 x 7.", draftAnswer: "Jawabannya 41."
        });
        assert(result.status === "corrected" && result.answer === "Jawaban benar adalah 42.", "Koreksi tidak diterapkan");
      });
      await check("verdict tanpa penanda akhir ditolak dengan aman", async () => {
        const runModel = async () => ({ response: "CORRECTED: jawaban belum lengkap" });
        const result = await verifyNaroAnswer(runModel, {
          env, mode: "explain", context: {},
          message: "Hitung.", draftAnswer: "Draft awal."
        });
        assert(result.status === "unverified" && result.answer === "Draft awal.", "Draft terpotong menggantikan jawaban awal");
      });
      await check("verdict terpotong ditolak dengan aman", async () => {
        const runModel = async () => ({
          response: "CORRECTED: jawaban belum lengkap",
          choices: [{ finish_reason: "length" }]
        });
        const result = await verifyNaroAnswer(runModel, {
          env, mode: "explain", context: {},
          message: "Hitung.", draftAnswer: "Draft awal."
        });
        assert(result.status === "unverified" && result.answer === "Draft awal.", "Hasil terpotong dianggap selesai");
      });
      await check("pembanding memakai prompt identik dan membalik flag thinking", async () => {
        const messages = [{ role: "user", content: "Hitung 2 + 2." }];
        const calls = [];
        const runModel = async (_env, receivedMessages, options) => {
          calls.push({ messages: receivedMessages, options });
          return {
            response: options.chat_template_kwargs.enable_thinking ? "aktif" : "nonaktif",
            usage: { neurons: options.chat_template_kwargs.enable_thinking ? 20 : 10 },
            choices: [{ finish_reason: "stop" }]
          };
        };
        const result = await compareNaroThinking(runModel, { env, messages, options: { temperature: 0.25 } });
        assert(calls.length === 2, "Jumlah pemanggilan bukan dua");
        assert(calls.every(call => call.messages === messages), "Prompt tidak identik");
        assert(calls[0].options.chat_template_kwargs.enable_thinking !== calls[1].options.chat_template_kwargs.enable_thinking, "Flag thinking tidak dibedakan");
        assert(result.thinkingOff.answer === "nonaktif" && result.thinkingOn.answer === "aktif", "Hasil perbandingan salah");
      });

      const failed = results.filter(item => !item.passed);
      return Response.json({
        ok: failed.length === 0,
        passed: results.length - failed.length,
        total: results.length,
        results
      }, {
        status: failed.length ? 500 : 200,
        headers: { "Cache-Control": "no-store" }
      });
    }

    return app.fetch(request, env, ctx);
  }
};
