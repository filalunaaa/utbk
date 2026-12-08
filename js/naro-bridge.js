(() => {
  "use strict";

  const BRIDGE = "http://127.0.0.1:1456";
  const $ = id => document.getElementById(id);
  const panel = $("naro-ai-panel");
  if (!panel) return;

  let context = null;
  let questionKey = "";
  let connected = false;
  let busy = false;
  let selectedMode = "explain";
  let history = [];

  function setStatus(message) {
    const node = $("naro-ai-status");
    if (node) node.textContent = message;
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

  function showConnected(state) {
    connected = !!(state && state.connected && state.usageEnabled);
    $("naro-ai-connect-btn").hidden = !!(state && state.connected);
    $("naro-ai-disconnect-btn").hidden = !(state && state.connected);
    $("naro-ai-tools").hidden = !connected;
    if (state && state.connected && state.usageEnabled) {
      setStatus("ChatGPT terhubung" + (state.email ? " · " + state.email : ""));
    } else if (state && state.connected) {
      setStatus("Akun terhubung, tetapi izin penggunaan paket ChatGPT belum aktif.");
    } else {
      setStatus("Belum terhubung ke ChatGPT.");
    }
    $("naro-ai-send").disabled = !connected || busy;
  }

  async function loadModels() {
    const response = await fetch(BRIDGE + "/models", { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Daftar model tidak dapat dimuat.");
    const select = $("naro-ai-model");
    const current = select.value;
    const models = Array.isArray(data.models) ? data.models : [];
    select.replaceChildren();
    for (const model of models) {
      const option = document.createElement("option");
      option.value = model.slug;
      option.textContent = model.display_name || model.slug;
      select.appendChild(option);
    }
    if (!models.length) {
      const option = document.createElement("option");
      option.value = "gpt-6.2-sol";
      option.textContent = "Model default";
      select.appendChild(option);
    } else if (models.some(item => item.slug === current)) {
      select.value = current;
    }
  }

  async function checkBridge() {
    setStatus("Memeriksa NARO Bridge di perangkat ini…");
    try {
      const response = await fetch(BRIDGE + "/health", { cache: "no-store" });
      const state = await response.json().catch(() => ({}));
      if (!response.ok || !state.ok) throw new Error(state.error || "Bridge tidak merespons.");
      showConnected(state);
      if (state.connected && state.usageEnabled) {
        try { await loadModels(); }
        catch (error) { setStatus(error.message || "Model belum dapat dimuat."); }
      }
      return state;
    } catch (error) {
      connected = false;
      $("naro-ai-tools").hidden = true;
      $("naro-ai-connect-btn").hidden = true;
      $("naro-ai-disconnect-btn").hidden = true;
      setStatus("NARO Bridge belum berjalan. Jalankan Start-NARO-Bridge.bat di komputer ini, lalu periksa lagi. Jika browser meminta izin jaringan lokal, izinkan untuk Pytago.");
      return null;
    }
  }

  async function connectChatGPT() {
    const button = $("naro-ai-connect-btn");
    button.disabled = true;
    setStatus("Membuka halaman otorisasi ChatGPT…");
    try {
      const response = await fetch(BRIDGE + "/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}"
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Tidak dapat memulai koneksi.");
      setStatus("Selesaikan persetujuan pada tab OpenAI. NARO akan memeriksa koneksi secara berkala.");
      for (let attempt = 0; attempt < 90; attempt++) {
        await new Promise(resolve => setTimeout(resolve, 2000));
        const state = await checkBridge();
        if (state && state.connected && state.usageEnabled) {
          setStatus("ChatGPT berhasil terhubung" + (state.email ? " · " + state.email : ""));
          return;
        }
      }
      setStatus("Otorisasi belum terdeteksi. Selesaikan tab OpenAI lalu tekan Periksa koneksi.");
    } catch (error) {
      setStatus(error.message || "Koneksi ChatGPT gagal. Pastikan NARO Bridge berjalan.");
    } finally {
      button.disabled = false;
    }
  }

  async function disconnectChatGPT() {
    try {
      const response = await fetch(BRIDGE + "/disconnect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}"
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Gagal memutuskan koneksi.");
      history = [];
      showConnected({ connected: false });
      setStatus("Akun ChatGPT sudah diputuskan dari perangkat ini.");
    } catch (error) {
      setStatus(error.message || "Tidak dapat memutuskan koneksi.");
    }
  }

  function setBusy(value) {
    busy = !!value;
    $("naro-ai-send").disabled = busy || !connected;
    $("naro-ai-connect-btn").disabled = busy;
    panel.querySelectorAll("[data-naro-mode]").forEach(button => { button.disabled = busy; });
  }

  function buildContextPayload(mode, message) {
    const s = context.soal;
    const session = context.session;
    const answer = session && Array.isArray(session.jawab) ? session.jawab[session.i] : null;
    const options = Array.isArray(s.opsi) ? s.opsi.map(option => htmlToText(
      typeof option === "string" ? option : (option && (option.teks || option.isi || option.label)) || ""
    )).filter(Boolean) : [];
    const visuals = [];
    if (s.grafik) visuals.push({ grafik: s.grafik });
    if (s.visual) visuals.push({ visual: s.visual });
    return {
      mode,
      mataPelajaran: String(s.mataPelajaran || ""),
      topik: String(s.subtopik || s.topik || ""),
      pertanyaan: htmlToText(s.soal),
      opsi: options,
      visualisasi: jsonSafe(visuals, 6000),
      pekerjaanSiswa: mode === "check" ? jsonSafe(answer, 5000) : "",
      riwayat: history.slice(-8).map(item =>
        (item.role === "assistant" ? "NARO: " : "Siswa: ") + item.content
      ).join("\n\n").slice(-8500),
      message: message,
      model: $("naro-ai-model").value || "gpt-6.2-sol"
    };
  }

  function parseSseBlock(block, onEvent) {
    const data = block.split(/\r?\n/).filter(line => line.startsWith("data:"))
      .map(line => line.slice(5).trim()).join("\n");
    if (!data || data === "[DONE]") return;
    let event;
    try { event = JSON.parse(data); } catch { return; }
    onEvent(event);
  }

  async function sendToNaro(mode) {
    if (!connected || !context || busy) return;
    const input = $("naro-ai-input");
    let message = input.value.trim();
    if (!message) {
      if (mode === "hint") message = "Berikan satu petunjuk awal untuk mulai menyelesaikan soal ini.";
      else if (mode === "check") message = "Periksa jawaban saya. Tunjukkan langkah yang benar dan bagian yang perlu diperbaiki.";
      else message = "Berikan pembahasan lengkap dan runtut sampai jawaban akhir serta verifikasi.";
    }
    const output = $("naro-ai-output");
    try { window.MathJax?.typesetClear?.([output]); } catch {}
    output.classList.remove("is-error");
    output.classList.add("is-visible");
    output.textContent = "NARO sedang menyusun jawaban…\n\n";
    setBusy(true);
    try {
      const response = await fetch(BRIDGE + "/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildContextPayload(mode, message))
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Permintaan NARO gagal.");
      }
      if (!response.body) throw new Error("Browser tidak mendukung streaming jawaban NARO.");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let answer = "";
      let finished = false;
      const onEvent = event => {
        if (event.type === "delta" && typeof event.text === "string") {
          answer += event.text;
          output.textContent = answer;
          output.scrollTop = output.scrollHeight;
        } else if (event.type === "completed") {
          finished = true;
        } else if (event.type === "error") {
          throw new Error(event.message || "Respons NARO belum selesai.");
        }
      };
      while (true) {
        const part = await reader.read();
        if (part.done) break;
        buffer += decoder.decode(part.value, { stream: true }).replace(/\r\n/g, "\n");
        let boundary;
        while ((boundary = buffer.indexOf("\n\n")) >= 0) {
          const block = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);
          parseSseBlock(block, onEvent);
        }
      }
      buffer += decoder.decode();
      if (buffer.trim()) parseSseBlock(buffer, onEvent);
      if (!finished) throw new Error("Aliran jawaban berakhir sebelum NARO menyelesaikan pembahasan.");
      try {
        if (window.MathJax && typeof window.MathJax.typesetPromise === "function") {
          await window.MathJax.typesetPromise([output]);
        }
      } catch {}
      history.push({ role: "user", content: message });
      history.push({ role: "assistant", content: answer });
      if (input.value.trim()) input.value = "";
    } catch (error) {
      if (output.textContent === "NARO sedang menyusun jawaban…\n\n") output.textContent = "";
      output.classList.add("is-error");
      output.textContent += (output.textContent ? "\n\n" : "") + (error.message || "NARO tidak dapat menyelesaikan permintaan.");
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
  $("naro-ai-check-bridge").addEventListener("click", checkBridge);
  $("naro-ai-connect-btn").addEventListener("click", connectChatGPT);
  $("naro-ai-disconnect-btn").addEventListener("click", disconnectChatGPT);
  $("naro-ai-send").addEventListener("click", () => sendToNaro(selectedMode));
  $("naro-ai-input").addEventListener("keydown", event => {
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
  }

  async function adminBridgeCheck() {
    const response = await fetch(BRIDGE + "/health", { cache: "no-store" });
    const state = await response.json().catch(() => ({}));
    if (!response.ok || !state.ok) throw new Error(state.error || "NARO Bridge tidak merespons.");
    return state;
  }

  async function adminBridgeConnect() {
    const response = await fetch(BRIDGE + "/connect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}"
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Tidak dapat memulai otorisasi ChatGPT.");
    return data;
  }

  async function adminBridgeDisconnect() {
    const response = await fetch(BRIDGE + "/disconnect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}"
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Tidak dapat memutus koneksi ChatGPT.");
    history = [];
    return data;
  }

  async function adminBridgeTest() {
    const state = await adminBridgeCheck();
    if (!state.connected || !state.usageEnabled) {
      throw new Error("ChatGPT belum terhubung dengan izin penggunaan paket yang diperlukan.");
    }
    const modelsResponse = await fetch(BRIDGE + "/models", { cache: "no-store" });
    const modelsData = await modelsResponse.json().catch(() => ({}));
    if (!modelsResponse.ok) throw new Error(modelsData.error || "Daftar model ChatGPT gagal dimuat.");
    const model = Array.isArray(modelsData.models) && modelsData.models.length ? modelsData.models[0].slug : "";
    if (!model) throw new Error("Tidak ada model yang tersedia untuk akun ini.");

    const response = await fetch(BRIDGE + "/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "explain",
        mataPelajaran: "PK",
        topik: "Uji koneksi NARO",
        pertanyaan: "",
        opsi: [],
        pekerjaanSiswa: "",
        visualisasi: "",
        riwayat: "",
        message: "Ini adalah tes konektivitas NARO. Balas persis dengan kalimat: CHATGPT PLAN BERHASIL TERHUBUNG KE NARO BRIDGE.",
        model
      })
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || "Permintaan tes ke ChatGPT gagal.");
    }
    if (!response.body) throw new Error("Browser tidak mendukung aliran jawaban NARO.");
    const textBody = await response.text();
    const blocks = textBody.split(/\\r?\\n\\r?\\n/);
    let answer = "";
    let completed = false;
    for (const block of blocks) {
      const dataText = block.split(/\\r?\\n/).filter(line => line.startsWith("data:"))
        .map(line => line.slice(5).trim()).join("\\n");
      if (!dataText || dataText === "[DONE]") continue;
      let event;
      try { event = JSON.parse(dataText); } catch { continue; }
      if (event.type === "delta" && typeof event.text === "string") answer += event.text;
      else if (event.type === "completed") completed = true;
      else if (event.type === "error") throw new Error(event.message || "Respons ChatGPT gagal.");
    }
    if (!completed || !answer.trim()) throw new Error("Aliran respons berakhir sebelum jawaban uji selesai.");
    return { answer: answer.trim(), model };
  }

  window.NAROBridgeAdmin = {
    check: adminBridgeCheck,
    connect: adminBridgeConnect,
    disconnect: adminBridgeDisconnect,
    test: adminBridgeTest
  };

  window.NAROBridgeUI = { setContext };
  try {
    if (typeof sesi !== "undefined" && sesi && Array.isArray(sesi.soal) && sesi.soal[sesi.i]) {
      setContext(sesi.soal[sesi.i], sesi.mode, sesi);
    }
  } catch {}
})();