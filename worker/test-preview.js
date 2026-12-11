import app from "./index.js";
import {
  buildNaroTutorSystemPrompt,
  buildNaroTutorUserPrompt,
  extractNaroAnswer,
  naroText,
  runNaroModel,
  sanitizeNaroTutorContext
} from "./naro-core.js";

const PREVIEW_HTML = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#ffffff">
<title>NARO — Tutor Belajar</title>
<style>
:root{color-scheme:light;font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:#f8fafc;color:#172033}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;background:#f8fafc}
button,input,textarea{font:inherit}
button{cursor:pointer}
.hidden{display:none!important}
.shell{min-height:100vh;max-width:900px;margin:0 auto;padding:0 18px;display:flex;flex-direction:column}
.topbar{height:68px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e8ebf0;flex-shrink:0}
.brand{display:flex;align-items:center;gap:11px}
.brandmark{width:38px;height:38px;border-radius:13px;display:grid;place-items:center;background:#fef3c7;color:#92400e;font-size:20px}
.brandname{font-weight:750;font-size:17px;letter-spacing:-.02em}
.branddesc{color:#788397;font-size:12px;margin-top:2px}
.header-actions{display:flex;align-items:center;gap:10px}
.pill{font-size:11px;font-weight:650;color:#64748b;background:#f1f5f9;border-radius:999px;padding:6px 10px}
.text-button{border:0;background:transparent;color:#64748b;padding:8px 10px;border-radius:9px;font-size:13px}
.text-button:hover{background:#f1f5f9;color:#172033}
.main{flex:1;display:flex;flex-direction:column;min-height:0}
.login-wrap{width:100%;max-width:430px;margin:auto;padding:24px 0}
.login-card{background:#fff;border:1px solid #e7eaf0;border-radius:18px;padding:26px;box-shadow:0 8px 32px rgba(15,23,42,.04)}
.login-card h1{font-size:23px;letter-spacing:-.03em;margin:0 0 8px}
.login-card p{font-size:14px;color:#738096;line-height:1.55;margin:0 0 20px}
.google-button{width:100%;border:1px solid #d9dee7;background:white;color:#263247;border-radius:11px;padding:12px 14px;font-size:14px;font-weight:650;display:flex;align-items:center;justify-content:center;gap:10px}
.google-button:hover{background:#f8fafc}
.google-g{font-size:17px;font-weight:800;color:#4285f4}
.login-divider{display:flex;align-items:center;gap:10px;color:#9aa4b2;font-size:12px;margin:18px 0}
.login-divider:before,.login-divider:after{content:"";height:1px;background:#edf0f4;flex:1}
.login-card details summary{font-size:13px;color:#64748b;cursor:pointer;text-align:center;list-style:none}
.login-card details summary::-webkit-details-marker{display:none}
.field{width:100%;border:1px solid #dbe1e9;border-radius:10px;padding:11px 12px;margin-top:10px;background:white;color:#172033;font-size:14px;outline:none}
.field:focus,.composer:focus{border-color:#9aa8bd;box-shadow:0 0 0 3px rgba(148,163,184,.16)}
.login-submit{width:100%;margin-top:10px;background:#1f2937;color:white;border:0;border-radius:10px;padding:11px;font-size:14px;font-weight:650}
.status{font-size:12px;color:#64748b;line-height:1.5;margin:12px 0 0;min-height:18px}
.chat{flex:1;display:flex;flex-direction:column;min-height:0}
.messages{flex:1;overflow:auto;padding:28px 4px 20px;display:flex;flex-direction:column;gap:18px;scroll-behavior:smooth}
.message{display:flex;gap:10px;max-width:88%;align-items:flex-start}
.message.user{align-self:flex-end;flex-direction:row-reverse}
.avatar{width:31px;height:31px;border-radius:11px;display:grid;place-items:center;flex:0 0 31px;font-size:16px;background:#fef3c7;color:#92400e}
.message.user .avatar{background:#e8edf5;color:#43516a;font-size:12px;font-weight:700}
.bubble{padding:12px 15px;border-radius:15px;background:#fff;border:1px solid #e9edf2;font-size:14px;line-height:1.68;white-space:pre-wrap;overflow-wrap:anywhere;color:#253148}
.message.user .bubble{background:#eaf0f8;border-color:#eaf0f8;border-top-right-radius:5px}
.message.assistant .bubble{border-top-left-radius:5px}
.message-meta{font-size:11px;color:#94a0b1;margin:5px 2px 0}
.message.user .message-content{display:flex;flex-direction:column;align-items:flex-end}
.message.assistant .message-content{min-width:0}
.welcome{color:#7b8798;font-size:12px;padding:0 2px 6px}
.composer-wrap{padding:12px 0 18px;background:#f8fafc;flex-shrink:0}
.composer-box{display:flex;align-items:flex-end;gap:10px;border:1px solid #dfe4eb;border-radius:18px;background:white;padding:9px 10px 9px 14px;box-shadow:0 4px 18px rgba(15,23,42,.035)}
.composer{border:0;outline:0;box-shadow:none!important;resize:none;max-height:130px;min-height:28px;flex:1;padding:4px 0;background:transparent;color:#172033;font-size:14px;line-height:1.5}
.composer::placeholder{color:#a0a9b7}
.send{width:36px;height:36px;flex:0 0 36px;border:0;border-radius:12px;background:#1f2937;color:white;display:grid;place-items:center}
.send:disabled{opacity:.4;cursor:not-allowed}
.send svg{width:17px;height:17px}
.composer-hint{font-size:11px;color:#a0a9b7;text-align:center;margin:8px 0 0}
.typing{display:inline-flex;align-items:center;gap:4px;padding:5px 0}
.typing i{width:5px;height:5px;border-radius:50%;background:#9aa5b4;animation:pulse 1s infinite ease-in-out}
.typing i:nth-child(2){animation-delay:.15s}.typing i:nth-child(3){animation-delay:.3s}
@keyframes pulse{0%,80%,100%{opacity:.35;transform:translateY(0)}40%{opacity:1;transform:translateY(-3px)}}
@media(max-width:600px){.shell{padding:0 12px}.topbar{height:60px}.messages{padding-top:20px}.message{max-width:95%}.bubble{font-size:14px;padding:11px 13px}.login-card{padding:22px}.composer-wrap{padding-bottom:max(12px,env(safe-area-inset-bottom))}}
</style>
</head>
<body>
<div class="shell">
  <header class="topbar">
    <div class="brand">
      <div class="brandmark">✦</div>
      <div><div class="brandname">NARO</div><div class="branddesc">Teman belajar Nalarine</div></div>
    </div>
    <div class="header-actions">
      <span id="adminPill" class="pill hidden">Preview admin</span>
      <button id="logout" class="text-button hidden" type="button">Keluar</button>
    </div>
  </header>

  <main class="main">
    <section id="loginView" class="login-wrap">
      <div class="login-card">
        <h1>Masuk ke NARO</h1>
        <p>Gunakan akun admin Nalarine untuk mencoba tutor AI di lingkungan preview.</p>
        <button id="loginGoogle" class="google-button" type="button"><span class="google-g">G</span> Lanjutkan dengan Google</button>
        <div class="login-divider">atau email dan password</div>
        <details>
          <summary>Masuk dengan password Supabase</summary>
          <input id="email" class="field" type="email" autocomplete="username" placeholder="Email akun">
          <input id="password" class="field" type="password" autocomplete="current-password" placeholder="Password Supabase">
          <button id="login" class="login-submit" type="button">Masuk</button>
        </details>
        <p id="loginStatus" class="status"></p>
      </div>
    </section>

    <section id="chatView" class="chat hidden">
      <div id="messages" class="messages" aria-live="polite">
        <div class="message assistant">
          <div class="avatar">✦</div>
          <div class="message-content">
            <div class="bubble">Hai! Aku NARO. Ada soal atau materi yang ingin kamu bahas hari ini?</div>
          </div>
        </div>
      </div>
      <div class="composer-wrap">
        <form id="chatForm" class="composer-box">
          <textarea id="question" class="composer" rows="1" placeholder="Tanyakan sesuatu ke NARO…" aria-label="Pesan untuk NARO"></textarea>
          <button id="send" class="send" type="submit" aria-label="Kirim pesan">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
          </button>
        </form>
        <div class="composer-hint">Enter untuk mengirim · Shift + Enter untuk baris baru</div>
      </div>
    </section>
  </main>
</div>

<script>
(() => {
  const SUPABASE_URL = "https://umgmagvfbmtjpzprhdnj.supabase.co";
  const SUPABASE_KEY = "sb_publishable_8x2rSfCmbAWYr1oxE4I8vQ_hDVt928p";
  let accessToken = "";
  let userEmail = "";
  let busy = false;
  const $ = (id) => document.getElementById(id);
  const setText = (id, value) => { $(id).textContent = String(value || ""); };

  function showLoggedIn(email, token) {
    accessToken = token;
    userEmail = email || "akun Pytago";
    $("loginView").classList.add("hidden");
    $("chatView").classList.remove("hidden");
    $("logout").classList.remove("hidden");
    $("adminPill").classList.remove("hidden");
  }

  function showMessage(role, text, meta = "") {
    const row = document.createElement("div");
    row.className = "message " + role;
    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = role === "assistant" ? "✦" : "K";
    const content = document.createElement("div");
    content.className = "message-content";
    const bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.textContent = text;
    content.appendChild(bubble);
    if (meta) {
      const footer = document.createElement("div");
      footer.className = "message-meta";
      footer.textContent = meta;
      content.appendChild(footer);
    }
    row.append(avatar, content);
    $("messages").appendChild(row);
    $("messages").scrollTop = $("messages").scrollHeight;
    return {row, bubble, content};
  }

  function showTyping() {
    const item = showMessage("assistant", "");
    item.bubble.innerHTML = '<span class="typing" aria-label="NARO sedang mengetik"><i></i><i></i><i></i></span>';
    return item.row;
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
    setText("loginStatus", "Memeriksa sesi…");
    try {
      const response = await fetch(SUPABASE_URL + "/auth/v1/user", {
        headers: {"apikey": SUPABASE_KEY, "Authorization": "Bearer " + token}
      });
      const user = await response.json();
      if (!response.ok || !user?.id) throw new Error(user.message || "Sesi Google tidak dapat diverifikasi.");
      showLoggedIn(user.email, token);
    } catch (error) {
      setText("loginStatus", error.message || "Sesi Google tidak valid.");
    }
  }

  $("loginGoogle").addEventListener("click", () => {
    const redirectTo = location.origin + "/";
    const url = SUPABASE_URL + "/auth/v1/authorize?provider=google&prompt=select_account&redirect_to=" + encodeURIComponent(redirectTo);
    window.location.assign(url);
  });

  $("login").addEventListener("click", async () => {
    const email = $("email").value.trim();
    const password = $("password").value;
    if (!email || !password) { setText("loginStatus", "Masukkan email dan password."); return; }
    $("login").disabled = true;
    setText("loginStatus", "Memeriksa akun…");
    try {
      const response = await fetch(SUPABASE_URL + "/auth/v1/token?grant_type=password", {
        method: "POST",
        headers: {"apikey": SUPABASE_KEY, "Content-Type": "application/json"},
        body: JSON.stringify({email, password})
      });
      const result = await response.json();
      $("password").value = "";
      if (!response.ok || !result.access_token) throw new Error(result.msg || result.message || result.error_description || "Login gagal.");
      showLoggedIn(result.user?.email || email, result.access_token);
    } catch (error) {
      setText("loginStatus", error.message || "Tidak dapat login.");
    } finally {
      $("login").disabled = false;
    }
  });

  $("logout").addEventListener("click", () => {
    accessToken = "";
    userEmail = "";
    $("chatView").classList.add("hidden");
    $("loginView").classList.remove("hidden");
    $("logout").classList.add("hidden");
    $("adminPill").classList.add("hidden");
    setText("loginStatus", "");
  });

  async function sendMessage(text) {
    if (busy || !accessToken || !text.trim()) return;
    const message = text.trim();
    busy = true;
    $("send").disabled = true;
    showMessage("user", message);
    $("question").value = "";
    $("question").style.height = "auto";
    const typing = showTyping();
    try {
      const response = await fetch("/api/ai/tutor", {
        method: "POST",
        headers: {"Authorization": "Bearer " + accessToken, "Content-Type": "application/json"},
        body: JSON.stringify({
          message,
          mode: "explain",
          context: {
            mataPelajaran: "Pengetahuan Kuantitatif",
            topik: "Latihan matematika",
            pertanyaan: message
          }
        })
      });
      const result = await response.json();
      typing.remove();
      if (!response.ok) throw new Error(result.error || "NARO belum bisa menjawab. Coba lagi.");
      const answer = typeof result.answer === "string" ? result.answer : "Maaf, NARO belum menghasilkan jawaban.";
      showMessage("assistant", answer);
    } catch (error) {
      typing.remove();
      showMessage("assistant", error.message || "NARO sedang mengalami kendala. Coba lagi sebentar.");
    } finally {
      busy = false;
      $("send").disabled = false;
      $("question").focus();
    }
  }

  $("chatForm").addEventListener("submit", (event) => {
    event.preventDefault();
    sendMessage($("question").value);
  });

  $("question").addEventListener("input", () => {
    $("question").style.height = "auto";
    $("question").style.height = Math.min($("question").scrollHeight, 130) + "px";
  });

  $("question").addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      $("chatForm").requestSubmit();
    }
  });

  handleOAuthCallback();
})();
</script>
</body>
</html>`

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
        inferencePerQuestion: 1,
        thinkingEnabled: false,
        calculationCheck: "same-pass",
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

      await check("teks input dibersihkan dan dibatasi", () => {
        assert(naroText("  Halo\\u0000 NARO  ", 20) === "Halo NARO", "Sanitasi teks gagal");
        assert(naroText("abcdef", 3) === "abc", "Batas panjang teks gagal");
      });
      await check("konteks topik dan mata pelajaran dipertahankan", () => {
        const context = sanitizeNaroTutorContext({ mataPelajaran: "PK", topik: "Aljabar" });
        assert(context.mataPelajaran === "PK" && context.topik === "Aljabar", "Konteks topik hilang");
      });
      await check("lampiran gambar tidak valid ditolak", () => {
        const context = sanitizeNaroTutorContext({ gambar: ["https://example.com/a.png", "data:image/png;base64,AAAA"] });
        assert(context.gambar.length === 1, "Penyaringan gambar gagal");
        assert(context.gambar[0].startsWith("data:image/png;base64,"), "Data gambar tidak valid");
      });
      await check("riwayat soal dibatasi ke lima item terakhir", () => {
        const context = sanitizeNaroTutorContext({ soalSebelumnya: Array.from({length: 7}, (_, i) => ({nomor:i+1, pertanyaan:"Soal "+(i+1)})) });
        assert(context.soalSebelumnya.length === 5, "Jumlah riwayat tidak dibatasi");
        assert(context.soalSebelumnya[0].nomor === 3, "Riwayat lama tidak dipangkas");
      });
      await check("system prompt meminta pemeriksaan hitungan satu kali", () => {
        const prompt = buildNaroTutorSystemPrompt();
        assert(prompt.includes("CEK HITUNGAN DALAM SATU JAWABAN"), "Instruksi cek hitungan tidak ditemukan");
        assert(prompt.includes("jangan menjalankan inference atau proses verifikasi AI kedua"), "Larangan inference kedua tidak ditemukan");
      });
      await check("user prompt memuat mode dan soal", () => {
        const context = sanitizeNaroTutorContext({ mataPelajaran: "PK", topik: "Aljabar", pertanyaan: "2x + 3 = 7" });
        const prompt = buildNaroTutorUserPrompt({ mode:"explain", context, message:"Tolong selesaikan." });
        assert(prompt.includes("Mode bantuan: explain"), "Mode hilang");
        assert(prompt.includes("2x + 3 = 7"), "Konteks soal hilang");
        assert(prompt.includes("Tolong selesaikan."), "Pesan siswa hilang");
      });
      await check("konteks multimodal tetap disanitasi", () => {
        const context = sanitizeNaroTutorContext({ gambar: ["data:image/png;base64,AAAA"] });
        assert(context.gambar.length === 1, "Lampiran gambar valid hilang");
      });
      await check("satu pemanggilan runNaroModel menghasilkan satu inference", async () => {
        let calls = 0;
        const envStub = { AI: { run: async (model, options) => { calls++; return { response: "4" }; } } };
        const result = await runNaroModel(envStub, [{role:"user", content:"2+2"}], { chat_template_kwargs:{enable_thinking:false} });
        assert(calls === 1, "Jumlah inference bukan satu");
        assert(result.response === "4", "Hasil model tidak diteruskan");
      });
      await check("ekstraksi jawaban mendukung format response Workers AI", () => {
        assert(extractNaroAnswer({response:"Jawaban."}) === "Jawaban.", "Format response tidak terbaca");
        assert(extractNaroAnswer({choices:[{message:{content:"Jawaban kedua."}}]}) === "Jawaban kedua.", "Format choices tidak terbaca");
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
