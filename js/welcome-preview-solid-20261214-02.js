/* Interactive welcome preview: random published PK questions, excluding visual assets. */
(() => {
  const root = document.getElementById("wl-preview");
  if (!root) return;

  const questionNode = document.getElementById("wl-preview-question");
  const optionsNode = document.getElementById("wl-preview-options");
  const topicNode = document.getElementById("wl-preview-topic");
  const levelNode = document.getElementById("wl-preview-level");
  const typeNode = document.getElementById("wl-preview-type");
  const answerInstructionNode = document.getElementById("wl-preview-answer-instruction");
  const randomQuestionButton = document.getElementById("wl-preview-random");
  const controlsNode = document.getElementById("wl-preview-controls");
  const explanationNode = document.getElementById("wl-preview-explanation");
  const resultNode = document.getElementById("wl-preview-result");
  const explanationContent = document.getElementById("wl-preview-explanation-content");
  let renderedFromBank = false;
  let currentQuestion = null;
  let selectedOptions = new Set();
  let checked = false;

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
        if (["href", "src", "xlink:href"].includes(name) && /^javascript:/i.test(value)) {
          node.removeAttribute(attribute.name);
          return;
        }
        if (name === "style" && /url\s*\(\s*['"]?\s*javascript:/i.test(value)) {
          node.removeAttribute(attribute.name);
        }
      });
    });

    // Tables are first-class content, not inline text. Give them a horizontal
    // scroll boundary so wide data remains readable on narrow screens.
    template.content.querySelectorAll("table").forEach((table) => {
      if (table.parentElement && table.parentElement.classList.contains("wl-preview-table-wrap")) return;
      const wrapper = document.createElement("div");
      wrapper.className = "wl-preview-table-wrap";
      table.parentNode.insertBefore(wrapper, table);
      wrapper.appendChild(table);
    });
    return template.content;
  }

  function appendRich(node, html) {
    node.replaceChildren(safeFragment(html));
  }

  function typeset(nodes) {
    if (window.MathJax && typeof window.MathJax.typesetPromise === "function") {
      window.MathJax.typesetPromise(nodes).catch(() => {});
    }
  }

  function setMessage(message, state) {
    root.dataset.state = state || "empty";
    questionNode.className = "wl-preview-message";
    questionNode.textContent = message;
    optionsNode.replaceChildren();
    controlsNode.replaceChildren();
    explanationNode.hidden = true;
    if (topicNode) topicNode.textContent = "";
    if (levelNode) levelNode.textContent = "";
    if (typeNode) typeNode.textContent = "";
    if (randomQuestionButton) randomQuestionButton.disabled = true;
  }

  function normalizeType(question) {
    const type = String(question.tipe || "pg").toLowerCase();
    if (["isian", "isian_bilangan_cacah"].includes(type)) return "isian";
    if (["kompleks", "pg_kompleks", "pgk"].includes(type)) return "pgk";
    if (type === "pg") return "pg";
    return "";
  }

  function hasVisual(question) {
    const nonEmpty = (value) => {
      if (value == null || value === false || value === "") return false;
      if (Array.isArray(value)) return value.length > 0;
      if (typeof value === "object") return Object.keys(value).length > 0;
      return true;
    };
    if (nonEmpty(question.grafik) || nonEmpty(question.gambarSoal)) return true;
    return /<(?:img|svg|canvas|video|iframe)\b/i.test(String(question.soal || ""));
  }

  function createButton(label, className, onClick) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = label;
    button.addEventListener("click", onClick);
    return button;
  }

  function renderExplanation(question) {
    explanationNode.hidden = false;
    appendRich(explanationContent, question.pembahasan);
    typeset([explanationContent]);
  }

  function answerIsCorrect(question) {
    const type = normalizeType(question);
    if (type === "isian") {
      const input = optionsNode.querySelector("input");
      const raw = input ? input.value.trim().replace(/,/g, ".") : "";
      if (!raw || !Number.isFinite(Number(raw)) || !Number.isInteger(Number(raw)) || Number(raw) < 0) {
        return null;
      }
      return Number(raw) === Number(question.jawaban);
    }

    const expected = type === "pgk"
      ? (Array.isArray(question.jawaban) ? question.jawaban : [])
      : [Number(question.jawaban)];
    if (!expected.length || !selectedOptions.size) return null;
    const actual = Array.from(selectedOptions).sort((a, b) => a - b);
    const correct = expected.map(Number).sort((a, b) => a - b);
    return actual.length === correct.length && actual.every((value, index) => value === correct[index]);
  }

  function checkAnswer() {
    if (!currentQuestion || checked) return;
    const result = answerIsCorrect(currentQuestion);
    if (result === null) {
      resultNode.textContent = normalizeType(currentQuestion) === "isian"
        ? "Masukkan bilangan cacah terlebih dahulu."
        : "Pilih jawaban terlebih dahulu.";
      resultNode.className = "wl-preview-result is-prompt";
      explanationNode.hidden = true;
      return;
    }
    checked = true;
    optionsNode.querySelectorAll("button").forEach((button) => { button.disabled = true; });
    const input = optionsNode.querySelector("input");
    if (input) input.disabled = true;
    resultNode.textContent = result ? "Tepat. Jawabanmu benar." : "Belum tepat. Cek kembali langkah penyelesaiannya.";
    resultNode.className = "wl-preview-result " + (result ? "is-correct" : "is-wrong");
    renderExplanation(currentQuestion);
    controlsNode.appendChild(createButton("Soal berikutnya", "wl-preview-next", () => {
      if (window.__nalarineWelcomePKBank) renderFromBank(window.__nalarineWelcomePKBank, true);
    }));
  }

  function renderQuestion(question) {
    currentQuestion = question;
    selectedOptions = new Set();
    checked = false;
    root.dataset.state = "ready";
    questionNode.className = "wl-preview-question";
    appendRich(questionNode, question.soal);

    const topic = String(question.topik || question.subtopik || "Pengetahuan Kuantitatif").trim();
    const level = String(question.tingkatKesulitan || question.kesulitan || "").toLowerCase();
    const levelLabel = ({ mudah: "Mudah", sedang: "Sedang", sulit: "Sulit" })[level] || "";
    if (topicNode) topicNode.textContent = topic;
    if (levelNode) levelNode.textContent = levelLabel;
    if (answerInstructionNode) answerInstructionNode.textContent = type === "pgk" ? "Pilih semua pernyataan yang benar" : type === "isian" ? "Masukkan bilangan cacah" : "Pilih satu jawaban";
    if (typeNode) typeNode.textContent = normalizeType(question) === "pgk"
      ? "Pilihan ganda kompleks"
      : normalizeType(question) === "isian" ? "Isian bilangan cacah" : "Pilihan ganda";

    const type = normalizeType(question);
    const choices = Array.isArray(question.opsi) ? question.opsi : [];
    optionsNode.replaceChildren();
    controlsNode.replaceChildren();
    explanationNode.hidden = true;
    resultNode.textContent = "";
    explanationContent.replaceChildren();

    if (type === "isian") {
      const answer = document.createElement("div");
      answer.className = "wl-preview-answer";

      const label = document.createElement("label");
      label.className = "wl-preview-answer-label";
      label.htmlFor = "wl-preview-answer-field";
      label.textContent = "Jawabanmu";

      const control = document.createElement("div");
      control.className = "wl-preview-answer-control";

      const prefix = document.createElement("span");
      prefix.className = "wl-preview-answer-prefix";
      prefix.setAttribute("aria-hidden", "true");
      prefix.textContent = "n =";

      const input = document.createElement("input");
      input.className = "wl-preview-input";
      input.id = "wl-preview-answer-field";
      input.type = "number";
      input.min = "0";
      input.step = "1";
      input.inputMode = "numeric";
      input.autocomplete = "off";
      input.placeholder = "0";
      input.setAttribute("aria-label", "Jawaban bilangan cacah");
      input.setAttribute("aria-describedby", "wl-preview-answer-help");

      const hint = document.createElement("p");
      hint.className = "wl-preview-answer-hint";
      hint.id = "wl-preview-answer-help";
      hint.textContent = "Bilangan cacah: 0, 1, 2, 3, dan seterusnya.";

      control.append(prefix, input);
      answer.append(label, control, hint);
      optionsNode.appendChild(answer);
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") checkAnswer();
      });
    } else {
      const fragment = document.createDocumentFragment();
      choices.forEach((choice, index) => {
        const option = createButton("", "wl-preview-option", () => {
          if (checked) return;
          if (type === "pgk") {
            if (selectedOptions.has(index)) selectedOptions.delete(index);
            else selectedOptions.add(index);
          } else {
            selectedOptions = new Set([index]);
          }
          optionsNode.querySelectorAll(".wl-preview-option").forEach((node, i) => {
            const active = selectedOptions.has(i);
            node.classList.toggle("is-selected", active);
            node.setAttribute("aria-pressed", active ? "true" : "false");

          });
        });
        option.setAttribute("aria-pressed", "false");
        // Let the page stylesheet define the surface; avoid forcing every
        // answer choice into the same blue-grey box with inline !important.
        option.style.setProperty("appearance", "none");
        const letter = document.createElement("span");
        letter.className = "wl-preview-option-letter";
        letter.textContent = String.fromCharCode(65 + (index % 26));
        const text = document.createElement("span");
        text.className = "wl-preview-option-text";
        appendRich(text, choice);
        option.append(letter, text);
        fragment.appendChild(option);
      });
      optionsNode.appendChild(fragment);
    }

    controlsNode.appendChild(createButton("Periksa jawaban", "wl-preview-check", checkAnswer));
    renderedFromBank = true;
    typeset([questionNode, optionsNode]);
  }

  function renderFromBank(list, forceDifferent = false) {
    window.__nalarineWelcomePKBank = Array.isArray(list) ? list : [];
    const bank = window.__nalarineWelcomePKBank.filter((question) => {
      if (!question || String(question.mataPelajaran || "").trim().toUpperCase() !== "PK") return false;
      if (String(question.status || "").trim().toLowerCase() === "draf") return false;
      if (hasVisual(question)) return false;
      if (typeof question.soal !== "string" || !question.soal.trim()) return false;
      if (typeof question.pembahasan !== "string" || !question.pembahasan.trim()) return false;
      if (question.jawaban == null) return false;
      const type = normalizeType(question);
      if (!type) return false;
      if (type !== "isian" && (!Array.isArray(question.opsi) || !question.opsi.length)) return false;
      if (type === "pgk" && !Array.isArray(question.jawaban)) return false;
      return true;
    });

    if (!bank.length) {
      setMessage("Belum ada soal PK tanpa visualisasi yang siap ditampilkan.");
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

    if (randomQuestionButton) randomQuestionButton.disabled = bank.length < 2;
    const selected = candidates[Math.floor(Math.random() * candidates.length)];
    try {
      sessionStorage.setItem("nalarine_welcome_pk_preview_id", String(selected.id));
    } catch (_) {}
    renderQuestion(selected);
  }

  if (randomQuestionButton) {
    randomQuestionButton.addEventListener("click", () => {
      const bank = window.__nalarineWelcomePKBank;
      if (Array.isArray(bank) && bank.length > 1) renderFromBank(bank, true);
    });
  }

  try {
    const cache = JSON.parse(localStorage.getItem("utbk_soal_default") || "null");
    if (cache && Array.isArray(cache.soal) && cache.soal.length) renderFromBank(cache.soal);
  } catch (_) {}

  window.addEventListener("nalarine:default-bank-updated", (event) => {
    try {
      const bank = event && event.detail && Array.isArray(event.detail.soal) ? event.detail.soal : [];
      if (bank.length) renderFromBank(bank);
    } catch (_) {
      setMessage("Soal PK belum dapat dimuat. Coba muat ulang halaman.", "error");
    }
  });

  window.addEventListener("nalarine:default-bank-error", () => {
    if (!renderedFromBank) setMessage("Soal PK belum berhasil diambil dari bank. Coba muat ulang halaman.", "error");
  });

  window.addEventListener("load", () => {
    if (renderedFromBank) typeset([questionNode, optionsNode]);
  }, { once: true });

  if (!renderedFromBank) setMessage("Mengambil soal acak dari bank PK…", "loading");
})();
