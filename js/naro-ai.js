(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const panel = $("naro-ai-panel");
  if (!panel) return;

  let context = null;
  let questionKey = "";
  let busy = false;
  let selectedMode = "explain";
  let history = [];

  function setStatus(message, isError = false) {
    const node = $("naro-ai-status");
    if (!node) return;
    node.textContent = message;
    node.classList.toggle("is-error", !!isError);
  }

  function htmlToText(value) {
    const element = document.createElement("div");
    element.innerHTML = String(value == null ? "" : value);
    return (element.textContent || element.innerText || "").trim();
  }

  function jsonSafe(value, maxLength) {
    if (value == null) return "";
    let result = "";
    try { result = typeof value === "string" ? value : JSON.stringify(value); }
    catch { result = String(value); }
    return result.slice(0, maxLength);
  }

  function buildPayload(mode, message) {
    const soal = context.soal;
    const session = context.session;
    const jawaban = session && Array.isArray(session.jawab) ? session.jawab[session.i] : null;
    const opsi = Array.isArray(soal.opsi)
      ? soal.opsi.map(option => htmlToText(
          typeof option === "string" ? option :
          (option && (option.teks || option.isi || option.label)) || ""
        )).filter(Boolean).slice(0, 5)
      : [];
    const visualisasi = [];
    if (soal.grafik) visualisasi.push({ grafik: soal.grafik });
    if (soal.visual) visualisasi.push({ visual: soal.visual });

    return {
      mode,
      message,
      context: {
        mataPelajaran: String(soal.mataPelajaran || ""),
        topik: String(soal.subtopik || soal.topik || ""),
        pertanyaan: htmlToText(soal.soal),
        opsi,
        pekerjaanSiswa: mode === "check" ? jsonSafe(jawaban, 1500) : "",
        visualisasi: jsonSafe(visualisasi, 2200),
        riwayat: history.slice(-6).map(item =>
          (item.role === "assistant" ? "NARO: " : "Siswa: ") + item.content
        ).join("\n\n").slice(-2200)
      }
    };
  }

  function setBusy(value) {
    busy = !!value;
    const send = $("naro-ai-send");
    if (send) send.disabled = busy || !context;
    panel.querySelectorAll("[data-naro-mode]").forEach(button => {
      button.disabled = busy;
    });
  }

  async function sendToNaro(mode) {
    if (!context || busy) return;

    const input = $("naro-ai-input");
    let message = input.value.trim();
    if (!message) {
      if (mode === "hint") message = "Berikan satu petunjuk awal untuk mulai menyelesaikan soal ini.";
      else if (mode === "check") message = "Periksa jawaban saya. Tunjukkan bagian yang benar dan bagian yang perlu diperbaiki.";
      else message = "Berikan pembahasan lengkap dan runtut sampai jawaban akhir serta verifikasi.";
    }

    const output = $("naro-ai-output");
    let quotaStatus = "";
    try { window.MathJax?.typesetClear?.([output]); } catch {}
    output.classList.remove("is-error");
    output.classList.add("is-visible");
    output.textContent = "NARO sedang menyusun jawaban melalui Cloudflare Workers AI…";
    setBusy(true);
    setStatus("Mengirim pertanyaan ke NARO AI…");

    try {
      if (typeof tokenAktif !== "function") {
        throw new Error("Modul autentikasi belum siap. Muat ulang halaman lalu coba lagi.");
      }
      const token = await tokenAktif();
      if (!token) throw new Error("Sesi Pytago tidak ditemukan. Masuk kembali ke akunmu.");

      const response = await fetch("/api/ai/tutor", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + token
        },
        body: JSON.stringify(buildPayload(mode, message))
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 429 && data.usage?.resetAt) {
          const resetTime = new Intl.DateTimeFormat("id-ID", {
            timeZone: "Asia/Jakarta",
            hour: "2-digit",
            minute: "2-digit"
          }).format(new Date(data.usage.resetAt));
          quotaStatus = data.usage.scope === "global"
            ? "Batas penggunaan AI Pytago tercapai · reset " + resetTime + " WIB"
            : "Kuota NARO harian habis · reset " + resetTime + " WIB";
        }
        throw new Error(data.error || ("Permintaan NARO gagal (HTTP " + response.status + ")."));
      }
      if (typeof data.answer !== "string" || !data.answer.trim()) {
        throw new Error("NARO belum menghasilkan jawaban. Coba sekali lagi.");
      }

      const answer = data.answer.trim();
      output.textContent = answer;
      output.scrollTop = output.scrollHeight;
      try {
        if (window.MathJax && typeof window.MathJax.typesetPromise === "function") {
          await window.MathJax.typesetPromise([output]);
        }
      } catch {}

      history.push({ role: "user", content: message });
      history.push({ role: "assistant", content: answer });
      history = history.slice(-8);
      if (input.value.trim()) input.value = "";
      if (data.usage?.isAdmin) {
        setStatus("NARO aktif · Admin (tanpa batas kuota akun)");
      } else if (Number.isFinite(data.usage?.remaining) && Number.isFinite(data.usage?.limit)) {
        setStatus("NARO aktif · Sisa kuota hari ini: " + data.usage.remaining + "/" + data.usage.limit);
      } else {
        setStatus("NARO aktif · Cloudflare Workers AI");
      }
    } catch (error) {
      output.classList.add("is-error");
      output.textContent = error && error.message ? error.message : "NARO tidak dapat menyelesaikan permintaan.";
      setStatus(quotaStatus || "NARO belum dapat menjawab. Periksa sesi akun atau coba lagi.", true);
    } finally {
      setBusy(false);
    }
  }

  panel.querySelectorAll("[data-naro-mode]").forEach(button => {
    button.addEventListener("click", () => {
      selectedMode = button.dataset.naroMode || "explain";
      sendToNaro(selectedMode);
    });
  });
  $("naro-ai-send")?.addEventListener("click", () => sendToNaro(selectedMode));
  $("naro-ai-input")?.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      sendToNaro(selectedMode);
    }
  });

  function setContext(soal, mode, session) {
    const isAdmin = typeof ADMIN !== "undefined" && ADMIN === true;
    const isPractice = mode === "latihan" && session && !session.paketTryoutId;
    if (!isAdmin || !isPractice || !soal) {
      panel.hidden = true;
      context = null;
      history = [];
      questionKey = "";
      return;
    }

    panel.hidden = false;
    const nextKey = String(session.i) + ":" + String(soal.id || "");
    if (nextKey !== questionKey) {
      questionKey = nextKey;
      history = [];
      $("naro-ai-output").textContent = "";
      $("naro-ai-output").classList.remove("is-visible", "is-error");
      $("naro-ai-input").value = "";
    }
    context = { soal, session };
    $("naro-ai-tools").hidden = false;
    $("naro-ai-send").disabled = false;
    setStatus("Siap membantu · Cloudflare Workers AI");
  }

  window.NAROWorkerUI = { setContext };
  try {
    if (typeof sesi !== "undefined" && sesi && Array.isArray(sesi.soal) && sesi.soal[sesi.i]) {
      setContext(sesi.soal[sesi.i], sesi.mode, sesi);
    }
  } catch {}
})();
