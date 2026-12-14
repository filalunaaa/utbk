/* Live welcome question preview: a random published item from Nalarine's PK bank. */
(() => {
  const root = document.getElementById("wl-preview");
  if (!root) return;

  const questionNode = document.getElementById("wl-preview-question");
  const optionsNode = document.getElementById("wl-preview-options");
  const topicNode = document.getElementById("wl-preview-topic");
  const levelNode = document.getElementById("wl-preview-level");
  const typeNode = document.getElementById("wl-preview-type");
  let renderedFromBank = false;

  function safeFragment(html) {
    const template = document.createElement("template");
    template.innerHTML = String(html == null ? "" : html);
    template.content.querySelectorAll(
      "script,style,iframe,object,embed,form,button,input,textarea,select,link,meta"
    ).forEach((node) => node.remove());

    template.content.querySelectorAll("*").forEach((node) => {
      Array.from(node.attributes).forEach((attribute) => {
        const name = attribute.name.toLowerCase();
        const value = String(attribute.value || "").trim();
        if (name.startsWith("on") || name === "srcdoc") {
          node.removeAttribute(attribute.name);
          return;
        }
        if (
          ["href", "src", "xlink:href"].includes(name) &&
          /^javascript:/i.test(value)
        ) {
          node.removeAttribute(attribute.name);
          return;
        }
        if (name === "style" && /url\s*\(\s*['"]?\s*javascript:/i.test(value)) {
          node.removeAttribute(attribute.name);
        }
      });
    });
    return template.content;
  }

  function appendRich(node, html) {
    node.replaceChildren(safeFragment(html));
  }

  function setMessage(message, state) {
    root.dataset.state = state || "empty";
    questionNode.className = "wl-preview-message";
    questionNode.textContent = message;
    optionsNode.replaceChildren();
    if (topicNode) topicNode.textContent = "";
    if (levelNode) levelNode.textContent = "";
    if (typeNode) typeNode.textContent = "";
  }

  function tipeSoal(question) {
    const tipe = String(question.tipe || "pg").toLowerCase();
    if (["isian", "isian_bilangan_cacah"].includes(tipe)) return "Isian bilangan cacah";
    if (["kompleks", "pg_kompleks", "pgk"].includes(tipe)) return "Pilihan ganda kompleks";
    return "Pilihan ganda";
  }

  function renderQuestion(question) {
    root.dataset.state = "ready";
    questionNode.className = "wl-preview-question";
    appendRich(questionNode, question.soal);

    const topic = String(question.topik || question.subtopik || "Pengetahuan Kuantitatif").trim();
    const level = String(question.tingkatKesulitan || question.kesulitan || "").toLowerCase();
    const levelLabel = ({ mudah: "Mudah", sedang: "Sedang", sulit: "Sulit" })[level] || "";
    if (topicNode) topicNode.textContent = topic;
    if (levelNode) levelNode.textContent = levelLabel;
    if (typeNode) typeNode.textContent = tipeSoal(question);

    const isian = ["isian", "isian_bilangan_cacah"].includes(String(question.tipe || "").toLowerCase());
    const choices = Array.isArray(question.opsi) ? question.opsi : [];
    if (isian) {
      const answer = document.createElement("div");
      answer.className = "wl-preview-answer";
      answer.textContent = "Jawaban bilangan cacah";
      optionsNode.replaceChildren(answer);
    } else {
      const fragment = document.createDocumentFragment();
      choices.forEach((choice, index) => {
        const option = document.createElement("div");
        option.className = "wl-preview-option";

        const letter = document.createElement("span");
        letter.className = "wl-preview-option-letter";
        letter.textContent = String.fromCharCode(65 + (index % 26));

        const text = document.createElement("div");
        text.className = "wl-preview-option-text";
        appendRich(text, choice);

        option.append(letter, text);
        fragment.append(option);
      });
      optionsNode.replaceChildren(fragment);
    }

    renderedFromBank = true;

    if (window.NalarineGraph && typeof window.NalarineGraph.renderAll === "function") {
      try { window.NalarineGraph.renderAll(root); } catch (error) {
        console.warn("Visual soal pada preview welcome tidak dapat dirender:", error);
      }
    }

    const typeset = () => {
      if (window.MathJax && typeof window.MathJax.typesetPromise === "function") {
        window.MathJax.typesetPromise([questionNode, optionsNode]).catch(() => {});
      }
    };
    if (window.MathJax && window.MathJax.startup && window.MathJax.startup.promise) {
      window.MathJax.startup.promise.then(typeset).catch(() => {});
    } else {
      typeset();
    }
  }

  function renderFromBank(list) {
    const bank = (Array.isArray(list) ? list : []).filter((question) => {
      if (!question || String(question.mataPelajaran || "").trim().toUpperCase() !== "PK") return false;
      if (String(question.status || "").trim().toLowerCase() === "draf") return false;
      return typeof question.soal === "string" && question.soal.trim().length > 0;
    });

    if (!bank.length) {
      setMessage("Belum ada soal PK yang tersedia untuk ditampilkan.", "empty");
      return;
    }

    let candidates = bank;
    try {
      const previousId = sessionStorage.getItem("nalarine_welcome_pk_preview_id");
      if (previousId && bank.length > 1) {
        const different = bank.filter((question) => String(question.id) !== previousId);
        if (different.length) candidates = different;
      }
    } catch (_) {}

    const selected = candidates[Math.floor(Math.random() * candidates.length)];
    try {
      sessionStorage.setItem("nalarine_welcome_pk_preview_id", String(selected.id));
    } catch (_) {}

    renderQuestion(selected);
  }

  // A saved copy is written only after a successful full-bank fetch, so it is a
  // safe first paint while the latest Supabase data is being requested.
  try {
    const cache = JSON.parse(localStorage.getItem("utbk_soal_default") || "null");
    if (cache && Array.isArray(cache.soal) && cache.soal.length) {
      renderFromBank(cache.soal);
    }
  } catch (_) {}

  window.addEventListener("nalarine:default-bank-updated", (event) => {
    try {
      const loadedBank = event && event.detail && Array.isArray(event.detail.soal)
        ? event.detail.soal
        : [];
      if (loadedBank.length) renderFromBank(loadedBank);
    } catch (_) {
      setMessage("Soal PK belum dapat dimuat. Coba muat ulang halaman.", "error");
    }
  });

  window.addEventListener("nalarine:default-bank-error", () => {
    if (!renderedFromBank) {
      setMessage("Soal PK belum berhasil diambil dari bank. Coba muat ulang halaman.", "error");
    }
  });

  window.addEventListener("load", () => {
    if (renderedFromBank && window.MathJax && typeof window.MathJax.typesetPromise === "function") {
      window.MathJax.typesetPromise([questionNode, optionsNode]).catch(() => {});
    }
  }, { once: true });

  if (!renderedFromBank) {
    setMessage("Mengambil soal acak dari bank PK…", "loading");
  }
})();
