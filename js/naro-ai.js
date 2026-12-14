(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const panel = $("naro-ai-panel");
  if (!panel) return;
  const workspace = panel.closest(".ex-workspace");

  const MAX_HISTORY_MESSAGES = 80;
  const HISTORY_CONTEXT_MESSAGES = 8;
  const MAX_MEMORY_NOTES = 20;
  const MAX_SESSION_QUESTION_CONTEXT = 5;
  const CATEGORY_LABELS = {
    preferensi_belajar: "Cara belajar",
    tujuan_belajar: "Target belajar",
    materi: "Materi",
    lainnya: "Catatan"
  };

  let context = null;
  let questionKey = "";
  let sessionQuestionTrail = [];
  let trailSessionRef = null;
  let busy = false;
  let selectedMode = "explain";
  let history = [];
  let memories = [];
  let conversations = [];
  let currentConversationId = null;
  let currentUserId = null;
  let initialisingPromise = null;
  let accountReady = false;
  let sidebarOpen = true;
  let historyDrawerOpen = false;
  let sidebarWidth = 350;
  let mobileChatOpen = false;
  let resizePointer = null;
  let deleteConfirmationOpen = false;
  let replyTarget = null;
  let replyPressState = null;

  function setStatus(message, isError = false) {
    const node = $("naro-ai-status");
    if (!node) return;
    node.textContent = message;
    node.classList.toggle("is-error", !!isError);
  }

  function setError(message) {
    const node = $("naro-chat-error");
    if (!node) return;
    node.textContent = message || "";
    node.hidden = !message;
  }

  function syncSidebarLayout() {
    const toggle = $("naro-sidebar-toggle");
    const hasContext = !!context && document.body.dataset.hal === "kuis";
    const desktop = window.matchMedia && window.matchMedia("(min-width: 1280px)").matches;
    const mobile = !desktop;

    if (!hasContext) {
      setHistoryDrawer(false);
      mobileChatOpen = false;
      panel.hidden = true;
      panel.classList.remove("is-collapsed", "is-mobile-open");
      panel.setAttribute("aria-hidden", "true");
      workspace?.classList.remove("has-naro");
      document.body.classList.remove("naro-sidebar-open", "naro-mobile-chat-open");
      document.documentElement.classList.remove("naro-sidebar-open", "naro-mobile-chat-open");
      if (toggle) toggle.hidden = true;
      return;
    }

    panel.hidden = false;
    applySidebarWidth();
    if (desktop) mobileChatOpen = false;
    const collapsed = desktop && !sidebarOpen;
    const mobileOpen = mobile && mobileChatOpen;
    const panelUnavailable = collapsed || (mobile && !mobileOpen);
    panel.classList.toggle("is-collapsed", collapsed);
    panel.classList.toggle("is-mobile-open", mobileOpen);
    panel.setAttribute("aria-hidden", String(panelUnavailable));
    workspace?.classList.toggle("has-naro", desktop && sidebarOpen);
    document.body.classList.toggle("naro-sidebar-open", desktop && sidebarOpen);
    document.body.classList.toggle("naro-mobile-chat-open", mobileOpen);
    document.documentElement.classList.toggle("naro-mobile-chat-open", mobileOpen);

    if (toggle) {
      toggle.hidden = false;
      toggle.setAttribute("aria-expanded", String(!panelUnavailable));
      const label = toggle.querySelector("span");
      if (label) label.textContent = panelUnavailable ? "Buka NARO" : "Tutup NARO";
      toggle.title = panelUnavailable ? "Buka chat NARO" : "Kembali ke soal";
      toggle.setAttribute("aria-label", panelUnavailable ? "Buka chat NARO" : "Tutup chat NARO dan kembali ke soal");
    }
  }

  function applySidebarWidth() {
    const maxWidth = Math.max(290, Math.min(620, Math.floor(window.innerWidth * 0.56)));
    sidebarWidth = Math.max(290, Math.min(maxWidth, sidebarWidth));
    document.documentElement.style.setProperty("--naro-sidebar-width", sidebarWidth + "px");
    const handle = $("naro-sidebar-resize");
    if (handle) handle.setAttribute("aria-valuenow", String(Math.round(sidebarWidth)));
  }

  function setHistoryDrawer(open) {
    historyDrawerOpen = !!open;
    const drawer = $("naro-history-drawer");
    const toggle = $("naro-history-toggle");
    const backdrop = $("naro-history-backdrop");
    drawer?.classList.toggle("is-open", historyDrawerOpen);
    drawer?.setAttribute("aria-hidden", String(!historyDrawerOpen));
    toggle?.classList.toggle("is-active", historyDrawerOpen);
    toggle?.setAttribute("aria-expanded", String(historyDrawerOpen));
    toggle?.setAttribute("aria-label", historyDrawerOpen ? "Tutup riwayat percakapan" : "Buka riwayat percakapan");
    if (backdrop) backdrop.hidden = !historyDrawerOpen;
  }

  function ensureMobileCloseButton() {
    const header = panel.querySelector(".naro-chat-header");
    if (!header || $("naro-mobile-chat-close")) return;

    const button = document.createElement("button");
    button.type = "button";
    button.id = "naro-mobile-chat-close";
    button.className = "naro-icon-button naro-mobile-chat-close";
    button.setAttribute("aria-label", "Kembali ke soal");
    button.title = "Kembali ke soal";
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg>';
    button.addEventListener("click", () => {
      mobileChatOpen = false;
      setHistoryDrawer(false);
      syncSidebarLayout();
      $("naro-sidebar-toggle")?.focus({ preventScroll: true });
    });
    header.append(button);
  }

  ensureMobileCloseButton();

  function syncNaroMobileViewport() {
    const height = window.visualViewport?.height || window.innerHeight;
    if (Number.isFinite(height) && height > 0) {
      document.documentElement.style.setProperty("--naro-mobile-viewport-height", Math.round(height) + "px");
    }
  }

  syncNaroMobileViewport();

  function startSidebarResize(event) {
    if (!window.matchMedia("(min-width: 1280px)").matches || !sidebarOpen) return;
    const handle = $("naro-sidebar-resize");
    if (!handle) return;
    event.preventDefault();
    resizePointer = { id: event.pointerId, x: event.clientX, width: sidebarWidth };
    handle.setPointerCapture?.(event.pointerId);
    document.body.classList.add("naro-is-resizing");
  }

  function moveSidebarResize(event) {
    if (!resizePointer || event.pointerId !== resizePointer.id) return;
    sidebarWidth = resizePointer.width + (event.clientX - resizePointer.x);
    applySidebarWidth();
  }

  function stopSidebarResize(event) {
    if (!resizePointer || (event && event.pointerId !== resizePointer.id)) return;
    resizePointer = null;
    document.body.classList.remove("naro-is-resizing");
    try { localStorage.setItem("naro_sidebar_width_v1", String(Math.round(sidebarWidth))); } catch {}
  }

  function onSidebarResizeKey(event) {
    if (!window.matchMedia("(min-width: 1280px)").matches) return;
    const step = event.shiftKey ? 40 : 16;
    if (event.key === "ArrowLeft") { event.preventDefault(); sidebarWidth -= step; }
    else if (event.key === "ArrowRight") { event.preventDefault(); sidebarWidth += step; }
    else if (event.key === "Home") { event.preventDefault(); sidebarWidth = 290; }
    else if (event.key === "End") { event.preventDefault(); sidebarWidth = 620; }
    else return;
    applySidebarWidth();
    try { localStorage.setItem("naro_sidebar_width_v1", String(Math.round(sidebarWidth))); } catch {}
  }

  function currentSessionUserId() {
    try {
      const session = JSON.parse(localStorage.getItem("utbk_sesi") || "null");
      return session && typeof session.user_id === "string" ? session.user_id : null;
    } catch {
      return null;
    }
  }

  async function ensureAuthReady() {
    if (typeof tokenAktif !== "function" || typeof rest !== "function") {
      throw new Error("Modul akun Pytago belum siap. Muat ulang halaman lalu coba lagi.");
    }
    const token = await tokenAktif();
    const userId = currentSessionUserId();
    if (!token || !userId) {
      throw new Error("Sesi Pytago tidak ditemukan. Masuk kembali ke akunmu.");
    }
    return userId;
  }

  function htmlToText(value) {
    const element = document.createElement("div");
    element.innerHTML = String(value == null ? "" : value);
    return (element.textContent || element.innerText || "").trim();
  }

  function jsonSafe(value, maxLength) {
    if (value == null) return "";
    let result = "";
    try {
      result = typeof value === "string" ? value : JSON.stringify(value);
    } catch {
      result = String(value);
    }
    return result.slice(0, maxLength);
  }

  const NARO_MAX_VISION_IMAGES = 4;
  const NARO_MAX_VISION_EDGE = 1400;
  const NARO_MAX_VISION_DATA_CHARS = 620000;
  const NARO_MAX_VISION_TOTAL_CHARS = 1550000;

  function createNaroImageCanvas(sourceWidth, sourceHeight) {
    if (!Number.isFinite(sourceWidth) || !Number.isFinite(sourceHeight) || sourceWidth < 1 || sourceHeight < 1) {
      return null;
    }
    const scale = Math.min(1, NARO_MAX_VISION_EDGE / Math.max(sourceWidth, sourceHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(sourceWidth * scale));
    canvas.height = Math.max(1, Math.round(sourceHeight * scale));
    const draw = canvas.getContext("2d", { alpha: false });
    if (!draw) return null;
    draw.fillStyle = "#ffffff";
    draw.fillRect(0, 0, canvas.width, canvas.height);
    return { canvas, draw };
  }

  function encodeNaroImage(source, sourceWidth, sourceHeight) {
    const target = createNaroImageCanvas(sourceWidth, sourceHeight);
    if (!target) return "";
    try {
      target.draw.drawImage(source, 0, 0, target.canvas.width, target.canvas.height);
      let dataUrl = target.canvas.toDataURL("image/jpeg", 0.9);
      if (dataUrl.length > NARO_MAX_VISION_DATA_CHARS) {
        dataUrl = target.canvas.toDataURL("image/jpeg", 0.78);
      }
      return dataUrl.length <= NARO_MAX_VISION_DATA_CHARS ? dataUrl : "";
    } catch (error) {
      console.warn("NARO tidak dapat mengambil salah satu visual soal:", error?.name || "Error");
      return "";
    }
  }

  async function captureNaroImageElement(image) {
    if (!image.complete) {
      await Promise.race([
        new Promise((resolve) => {
          image.addEventListener("load", resolve, { once: true });
          image.addEventListener("error", resolve, { once: true });
        }),
        new Promise((resolve) => setTimeout(resolve, 1800))
      ]);
    }
    if (!image.naturalWidth || !image.naturalHeight) return "";
    return encodeNaroImage(image, image.naturalWidth, image.naturalHeight);
  }

  async function captureNaroSvgElement(svg) {
    const viewBox = svg.viewBox?.baseVal;
    const rect = svg.getBoundingClientRect();
    const width = Number(svg.getAttribute("width")) || Number(viewBox?.width) || rect.width;
    const height = Number(svg.getAttribute("height")) || Number(viewBox?.height) || rect.height;
    if (!width || !height) return "";

    const clone = svg.cloneNode(true);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", String(width));
    clone.setAttribute("height", String(height));

    // Inline computed CSS from graph-builder so SVG labels and lines survive rasterization.
    const styleProperties = [
      "fill", "fill-opacity", "fill-rule", "stroke", "stroke-width",
      "stroke-linecap", "stroke-linejoin", "stroke-dasharray", "stroke-dashoffset",
      "opacity", "color", "font-family", "font-size", "font-style", "font-weight",
      "text-anchor", "dominant-baseline", "visibility", "display", "paint-order",
      "shape-rendering", "clip-path", "marker-start", "marker-mid", "marker-end",
      "stop-color", "stop-opacity"
    ];
    const originals = [svg, ...svg.querySelectorAll("*")];
    const copies = [clone, ...clone.querySelectorAll("*")];
    originals.forEach((original, index) => {
      const copy = copies[index];
      if (!copy?.style) return;
      const computed = window.getComputedStyle(original);
      styleProperties.forEach((property) => {
        const value = computed.getPropertyValue(property);
        if (value) copy.style.setProperty(property, value);
      });
    });

    const objectUrl = URL.createObjectURL(new Blob(
      [new XMLSerializer().serializeToString(clone)],
      { type: "image/svg+xml;charset=utf-8" }
    ));
    try {
      const image = new Image();
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error("SVG soal tidak dapat dirender"));
        image.src = objectUrl;
      });
      return encodeNaroImage(image, width, height);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  async function captureNaroVisualInputs() {
    const roots = [$("teks-soal"), $("opsi-list"), $("feedback")].filter(Boolean);
    const annotatedSnapshots = window.NalarineGraph?.captureAnnotatedVisuals
      ? await window.NalarineGraph.captureAnnotatedVisuals($("teks-soal"))
      : [];
    const annotatedContainers = new Set();
    const images = [];
    const annotations = [];
    let totalImageChars = 0;

    // Coretan dikirim sebagai satu gambar komposit: visual asli + tinta siswa.
    // Hindari mengirim kanvas dasar dan lapisan tinta secara terpisah karena
    // model dapat kehilangan hubungan posisi antar-keduanya.
    for (const snapshot of annotatedSnapshots) {
      if (!snapshot?.dataUrl || images.length >= NARO_MAX_VISION_IMAGES) continue;
      const dataUrl = String(snapshot.dataUrl);
      if (
        dataUrl.length > NARO_MAX_VISION_DATA_CHARS ||
        !/^data:image\/(?:png|jpe?g|webp);base64,/i.test(dataUrl) ||
        totalImageChars + dataUrl.length > NARO_MAX_VISION_TOTAL_CHARS
      ) continue;
      images.push(dataUrl);
      totalImageChars += dataUrl.length;
      if (snapshot.container) annotatedContainers.add(snapshot.container);
      annotations.push(snapshot.label || "Visualisasi dengan coretan siswa");
    }

    const seen = new Set();
    const nodes = [];
    roots.forEach((root) => {
      root.querySelectorAll("img, .ng-visualisasi canvas, .ng-visualisasi svg").forEach((node) => {
        if (seen.has(node) || node.closest("mjx-container")) return;
        if (annotatedContainers.has(node)) return;
        const visualContainer = node.closest(".ng-canvas-wrap");
        if (visualContainer && annotatedContainers.has(visualContainer)) return;
        if (node.classList?.contains("ng-ink-layer")) return;
        seen.add(node);
        nodes.push(node);
      });
    });

    // Prioritaskan grafik/kanvas, lalu gambar soal dan gambar pembahasan.
    nodes.sort((a, b) => Number(a instanceof HTMLImageElement) - Number(b instanceof HTMLImageElement));
    for (const node of nodes) {
      if (images.length >= NARO_MAX_VISION_IMAGES) break;
      try {
        let dataUrl = "";
        if (node instanceof HTMLImageElement) {
          dataUrl = await captureNaroImageElement(node);
        } else if (node instanceof HTMLCanvasElement) {
          dataUrl = encodeNaroImage(node, node.width, node.height);
        } else if (node instanceof SVGElement) {
          dataUrl = await captureNaroSvgElement(node);
        }
        if (
          dataUrl &&
          dataUrl.length <= NARO_MAX_VISION_DATA_CHARS &&
          totalImageChars + dataUrl.length <= NARO_MAX_VISION_TOTAL_CHARS
        ) {
          images.push(dataUrl);
          totalImageChars += dataUrl.length;
        }
      } catch (error) {
        console.warn("Visual soal dilewati saat menyiapkan konteks NARO:", error?.message || "Gagal mengambil gambar");
      }
    }
    return {
      gambar: images,
      coretan: annotations.length
        ? "Siswa membuat coretan digital pada visual berikut: " + annotations.join("; ") +
          ". Baca coretan bersama visual aslinya. Identifikasi tanda, angka, garis bantu, perhitungan, dan urutan langkah yang terlihat. Koreksi bagian yang keliru secara spesifik. Jika tulisan atau simbol tidak terbaca, nyatakan bagian itu; jangan menebak."
        : ""
    };
  }

  async function buildPayload(mode, message, replyingTo = null) {
    const soal = context.soal;
    const visualInput = await captureNaroVisualInputs();
    const gambar = visualInput.gambar;
    const session = context.session;
    const jawaban = session && Array.isArray(session.jawab) ? session.jawab[session.i] : null;
    const opsi = Array.isArray(soal.opsi)
      ? soal.opsi.map((option) => htmlToText(
          typeof option === "string" ? option :
          (option && (option.teks || option.isi || option.label)) || ""
        )).filter(Boolean).slice(0, 5)
      : [];
    const visualisasi = [];
    if (soal.grafik) visualisasi.push({ grafik: soal.grafik });
    if (soal.visual) visualisasi.push({ visual: soal.visual });
    if (Array.isArray(soal.visualBlocks)) {
      soal.visualBlocks.forEach((block) => {
        if (block?.grafik) visualisasi.push({ id: block.id || "", grafik: block.grafik });
      });
    }

    return {
      mode,
      message,
      context: {
        mataPelajaran: String(soal.mataPelajaran || ""),
        topik: String(soal.subtopik || soal.topik || ""),
        pertanyaan: htmlToText(soal.soal),
        // Gunakan field soal sebagai sumber utama. Jika field tidak ikut terbawa
        // pada objek sesi, ambil isi pembahasan yang benar-benar sedang dirender.
        pembahasan: htmlToText(
          soal.pembahasan || $("feedback")?.querySelector(":scope > div")?.innerHTML || ""
        ),
        soalSebelumnya: sessionQuestionTrail.slice(-MAX_SESSION_QUESTION_CONTEXT).map((item) => ({
          nomor: item.nomor,
          topik: item.topik,
          pertanyaan: item.pertanyaan,
          opsi: item.opsi,
          jawabanSiswa: item.jawabanSiswa,
          status: item.status,
          pembahasan: item.pembahasan,
          visualisasi: item.visualisasi
        })),
        opsi,
        pekerjaanSiswa: mode === "check" ? jsonSafe(jawaban, 1500) : "",
        visualisasi: jsonSafe(visualisasi, 2200),
        coretan: visualInput.coretan,
        gambar,
        replyTo: replyingTo ? {
          id: replyingTo.id,
          bubbleIndex: replyingTo.bubbleIndex,
          role: replyingTo.role,
          content: replyingTo.content
        } : null,
        riwayat: history.slice(-HISTORY_CONTEXT_MESSAGES).map((item) => {
          const quotedContext = item.replyTo
            ? "Membalas pesan " + replySenderLabel(item.replyTo.role) + ': «' +
              replyPreviewText(item.replyTo.content, 180) + "»\n"
            : "";
          return quotedContext + (item.role === "assistant" ? "NARO: " : "Siswa: ") + item.content;
        }).join("\n\n").slice(-2200),
        memori: memories.slice(0, MAX_MEMORY_NOTES).map((item) =>
          "[" + (CATEGORY_LABELS[item.category] || "Catatan") + "] " + item.content
        ).join("\n").slice(0, 1200)
      }
    };
  }

  function formatTime(value) {
    const date = value ? new Date(value) : new Date();
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit"
    }).format(date);
  }

  function formatShortDate(value) {
    const date = value ? new Date(value) : new Date();
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short"
    }).format(date);
  }

  function scrollMessagesToBottom() {
    const area = $("naro-chat-messages");
    if (area) area.scrollTop = area.scrollHeight;
  }

  function renderWelcome() {
    const area = $("naro-chat-messages");
    if (!area) return;
    area.replaceChildren();

    const welcome = document.createElement("div");
    welcome.className = "naro-chat-welcome";

    const copy = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = "Halo! Aku NARO.";
    const description = document.createElement("p");
    description.textContent = "Tanyakan bagian soal yang belum kamu pahami. Kita bahas langkah demi langkah.";

    copy.append(title, description);
    welcome.append(copy);
    area.append(welcome);
  }


  // Render a safe Markdown subset using DOM nodes; never inject model output as HTML.
  function appendInlineFormatted(parent, text) {
    const pattern = /(\$\$[\s\S]+?\$\$|\$[^$\n]+\$|\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\]|\*\*[^*\n]+\*\*|(?<!\*)\*[^*\n]+\*(?!\*))/g;
    let cursor = 0;
    let match;
    while ((match = pattern.exec(text))) {
      if (match.index > cursor) parent.append(document.createTextNode(text.slice(cursor, match.index)));
      const token = match[0];
      if (token.startsWith("**") && token.endsWith("**")) {
        const strong = document.createElement("strong");
        strong.textContent = token.slice(2, -2);
        parent.append(strong);
      } else if (token.startsWith("*") && token.endsWith("*")) {
        const em = document.createElement("em");
        em.textContent = token.slice(1, -1);
        parent.append(em);
      } else {
        parent.append(document.createTextNode(token));
      }
      cursor = pattern.lastIndex;
    }
    if (cursor < text.length) parent.append(document.createTextNode(text.slice(cursor)));
  }

  function renderNaroMarkdown(container, rawText) {
    container.replaceChildren();
    const lines = String(rawText || "").replace(/\r\n?/g, "\n").split("\n");
    let paragraph = [];
    let list = null;
    let listType = "";
    const flushParagraph = () => {
      if (!paragraph.length) return;
      const p = document.createElement("p");
      appendInlineFormatted(p, paragraph.join(" "));
      container.append(p);
      paragraph = [];
    };
    const flushList = () => {
      if (!list) return;
      container.append(list);
      list = null;
      listType = "";
    };
    for (const line of lines) {
      const trimmed = line.trim();
      const itemMatch = trimmed.match(/^([-*]|\d+[.)])\s+(.+)$/);
      if (!trimmed) {
        flushParagraph();
        flushList();
        continue;
      }
      if (itemMatch) {
        flushParagraph();
        const nextType = /^\d/.test(itemMatch[1]) ? "ol" : "ul";
        if (!list || listType !== nextType) {
          flushList();
          list = document.createElement(nextType);
          listType = nextType;
        }
        const li = document.createElement("li");
        appendInlineFormatted(li, itemMatch[2]);
        list.append(li);
        continue;
      }
      flushList();
      paragraph.push(trimmed);
    }
    flushParagraph();
    flushList();
  }

  function replyPreviewText(value, maxLength = 180) {
    const clean = String(value || "")
      .replace(/\[\[BUBBLE\]\]/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!clean) return "Pesan";
    return clean.length > maxLength ? clean.slice(0, maxLength - 1).trimEnd() + "…" : clean;
  }

  function replySenderLabel(role) {
    return role === "assistant" ? "NARO" : "Kamu";
  }

  function renderReplyComposerPreview() {
    const preview = $("naro-reply-preview");
    if (!preview) return;
    preview.hidden = !replyTarget;
    if (!replyTarget) return;

    const sender = $("naro-reply-preview-sender");
    const text = $("naro-reply-preview-text");
    if (sender) sender.textContent = replySenderLabel(replyTarget.role);
    if (text) text.textContent = replyPreviewText(replyTarget.content, 150);
  }

  function setReplyTarget(target) {
    if (!target || !target.id || !["user", "assistant"].includes(target.role)) return;
    replyTarget = {
      id: String(target.id),
      bubbleIndex: Math.max(0, Number(target.bubbleIndex) || 0),
      role: target.role,
      content: String(target.content || "").slice(0, 420),
      created_at: target.created_at || null
    };
    renderReplyComposerPreview();
    $("naro-ai-input")?.focus();
    setStatus("Membalas pesan " + replySenderLabel(replyTarget.role));
  }

  function clearReplyTarget(focusInput = false) {
    replyTarget = null;
    renderReplyComposerPreview();
    if (focusInput) $("naro-ai-input")?.focus();
  }

  function appendReplyQuote(bubble, target) {
    if (!target) return;
    const quote = document.createElement("button");
    quote.type = "button";
    quote.className = "naro-chat-quoted-message";
    quote.setAttribute("aria-label", "Lihat pesan yang dibalas dari " + replySenderLabel(target.role));

    const sender = document.createElement("span");
    sender.className = "naro-chat-quoted-sender";
    sender.textContent = replySenderLabel(target.role);

    const excerpt = document.createElement("span");
    excerpt.className = "naro-chat-quoted-text";
    excerpt.textContent = replyPreviewText(target.content, 150);

    quote.append(sender, excerpt);
    quote.__naroJumpTarget = {
      id: target.id || "",
      bubbleIndex: Math.max(0, Number(target.bubbleIndex) || 0)
    };
    bubble.prepend(quote);
  }

  function scrollToRepliedBubble(target) {
    if (!target?.id) return;
    const area = $("naro-chat-messages");
    if (!area) return;
    const targetWrap = Array.from(area.querySelectorAll(".naro-chat-bubble-wrap")).find((node) =>
      node.dataset.messageId === String(target.id) &&
      Number(node.dataset.bubbleIndex || 0) === Number(target.bubbleIndex || 0)
    );
    if (!targetWrap) {
      setStatus("Pesan yang dibalas tidak ada di bagian riwayat yang sedang dimuat.");
      return;
    }
    targetWrap.scrollIntoView({ behavior: "smooth", block: "center" });
    targetWrap.classList.add("is-jump-highlight");
    window.setTimeout(() => targetWrap.classList.remove("is-jump-highlight"), 1500);
  }

  function handleMessageAreaClick(event) {
    const replyButton = event.target.closest(".naro-chat-reply-button");
    if (replyButton) {
      setReplyTarget(replyButton.__naroReplyTarget);
      return;
    }
    const quote = event.target.closest(".naro-chat-quoted-message");
    if (quote) scrollToRepliedBubble(quote.__naroJumpTarget);
  }

  function startReplyLongPress(event) {
    if (event.pointerType !== "touch") return;
    if (event.target.closest(".naro-chat-reply-button, .naro-chat-quoted-message")) return;
    const wrap = event.target.closest(".naro-chat-bubble-wrap");
    const button = wrap?.querySelector(".naro-chat-reply-button");
    if (!button || button.disabled) return;
    cancelReplyLongPress();
    const state = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, target: button.__naroReplyTarget };
    state.timer = window.setTimeout(() => {
      setReplyTarget(state.target);
      replyPressState = null;
    }, 520);
    replyPressState = state;
  }

  function moveReplyLongPress(event) {
    if (!replyPressState || event.pointerId !== replyPressState.pointerId) return;
    if (Math.hypot(event.clientX - replyPressState.x, event.clientY - replyPressState.y) > 12) {
      cancelReplyLongPress();
    }
  }

  function cancelReplyLongPress(event) {
    if (!replyPressState) return;
    if (event && event.pointerId !== replyPressState.pointerId) return;
    window.clearTimeout(replyPressState.timer);
    replyPressState = null;
  }

  function appendMessage(message, options = {}) {
    const area = $("naro-chat-messages");
    if (!area) return null;
    const welcome = $("naro-chat-welcome");
    if (welcome && welcome.parentNode === area) welcome.remove();

    const role = message.role === "assistant" ? "assistant" : "user";
    const row = document.createElement("div");
    row.className = "naro-chat-message-row is-" + role + (options.pending ? " is-pending" : "");
    if (options.pending) row.dataset.pending = "true";

    const content = document.createElement("div");
    content.className = "naro-chat-message-content";

    const messageText = String(message.content || "");
    const parts = role === "assistant" && !options.pending
      ? (options.singleBubble ? [messageText] : splitNaroBubbles(messageText))
      : [messageText];
    const bubbles = [];
    (parts.length ? parts : [messageText]).forEach((part, index) => {
      const wrap = document.createElement("div");
      wrap.className = "naro-chat-bubble-wrap";
      wrap.dataset.messageId = message.id ? String(message.id) : "";
      const bubbleIndex = options.singleBubble
        ? Math.max(0, Number(message.bubbleIndex) || 0)
        : index;
      wrap.dataset.bubbleIndex = String(bubbleIndex);

      const bubble = document.createElement("div");
      bubble.className = "naro-chat-bubble";
      if (options.pending) {
        bubble.classList.add("naro-typing-bubble");
        bubble.setAttribute("aria-label", "NARO sedang mengetik");
        const dots = document.createElement("span");
        dots.className = "naro-typing-dots";
        dots.innerHTML = "<i></i><i></i><i></i>";
        bubble.append(dots);
      } else if (role === "assistant") {
        renderNaroMarkdown(bubble, part);
        if (message.replyTo && index === 0) appendReplyQuote(bubble, message.replyTo);
      } else {
        bubble.textContent = part;
        if (message.replyTo && index === 0) appendReplyQuote(bubble, message.replyTo);
      }

      wrap.append(bubble);
      if (!options.pending) {
        const replyButton = document.createElement("button");
        replyButton.type = "button";
        replyButton.className = "naro-chat-reply-button";
        replyButton.setAttribute("aria-label", "Balas pesan " + replySenderLabel(role));
        replyButton.title = "Balas";
        replyButton.disabled = !message.id;
        replyButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5"></path><path d="M4 9h9a6 6 0 0 1 0 12h-2"></path></svg>';
        replyButton.__naroReplyTarget = {
          id: message.id || "",
          bubbleIndex,
          role,
          content: part,
          created_at: message.created_at || null
        };
        wrap.append(replyButton);
      }
      content.append(wrap);
      bubbles.push(bubble);
    });

    if (!options.pending) {
      const meta = document.createElement("span");
      meta.className = "naro-chat-message-meta";
      meta.textContent = formatTime(message.created_at);
      content.append(meta);
    }
    row.append(content);
    area.append(row);

    row.mathTypesetPromise = Promise.resolve();
    if (!options.pending && window.MathJax && typeof window.MathJax.typesetPromise === "function") {
      row.mathTypesetPromise = window.MathJax.typesetPromise(bubbles).catch((error) => {
        console.warn("NARO MathJax typesetting failed:", error);
      });
    }
    scrollMessagesToBottom();
    return row;
  }

  function splitNaroBubbles(answer) {
    // Normalize both real line breaks and escaped line-break sequences.
    const normalized = String(answer || "")
      .replace(/\r\n?/g, "\n")
      .replace(/\\n/g, "\n")
      .replace(/\[\[BUBBLE\]\]/gi, "\n\n")
      .trim();
    if (!normalized) return [];

    let parts = normalized.split(/\n[ \t]*\n+/).map((part) => part.trim()).filter(Boolean);

    // If the model ignored blank-line separators, use line breaks as boundaries.
    if (parts.length === 1) {
      const lines = normalized.split(/\n+/).map((part) => part.trim()).filter(Boolean);
      if (lines.length > 1) parts = lines;
    }

    // Last-resort fallback: separate distinct sentences so a one-paragraph answer
    // cannot arrive as one giant bubble.
    if (parts.length === 1) {
      const sentences = parts[0]
        .split(/(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ0-9“"'(])/u)
        .map((part) => part.trim())
        .filter(Boolean);
      if (sentences.length > 1) parts = sentences;
    }

    // Break unusually long unpunctuated text into readable chat-sized chunks.
    if (parts.length === 1 && Array.from(parts[0]).length > 250) {
      const words = parts[0].split(/\s+/);
      const chunks = [];
      let chunk = "";
      for (const word of words) {
        const next = chunk ? chunk + " " + word : word;
        if (chunk && Array.from(next).length > 180) {
          chunks.push(chunk);
          chunk = word;
        } else {
          chunk = next;
        }
      }
      if (chunk) chunks.push(chunk);
      parts = chunks;
    }

    return parts;
  }

  function naroTypingDuration(text) {
    // Estimate visible typing effort. Keep LaTeX source characters in the count:
    // commands, fractions, roots and grouped expressions should not feel instant.
    const plain = String(text || "")
      .replace(/\$\$?/g, "")
      .replace(/\\\(|\\\)|\\\[|\\\]/g, "")
      .replace(/[*_\x60#]/g, "")
      .trim();
    const characters = Array.from(plain).length;
    const words = (plain.match(/\S+/g) || []).length;
    const pauses = (plain.match(/[,.!?;:]/g) || []).length;
    // A deliberate, slower cadence; even short bubbles get enough typing time.
    return Math.max(1200, Math.min(9000, 850 + characters * 48 + words * 35 + pauses * 115));
  }

  async function revealNaroBubbles(answer, conversationId, messageId = null) {
    const parts = splitNaroBubbles(answer);
    for (let index = 0; index < parts.length; index += 1) {
      if (currentConversationId !== conversationId) return;

      // A visible pause between the previous bubble and the next typing indicator.
      if (index > 0) {
        await new Promise((resolve) => setTimeout(resolve, 350));
        if (currentConversationId !== conversationId) return;
      }

      const part = parts[index];
      const statusNode = $("naro-ai-status");
      const previousStatus = statusNode?.textContent || "";
      setStatus("Sedang mengetik…");
      const typingRow = appendMessage({
        role: "assistant",
        content: "",
        created_at: new Date().toISOString()
      }, { pending: true });

      await new Promise((resolve) => setTimeout(resolve, naroTypingDuration(part)));
      if (statusNode && statusNode.textContent === "Sedang mengetik…") setStatus(previousStatus);
      if (currentConversationId !== conversationId) {
        typingRow?.remove();
        return;
      }

      typingRow?.remove();
      const message = {
        id: messageId,
        role: "assistant",
        content: part,
        bubbleIndex: index,
        created_at: new Date().toISOString()
      };
      history.push(message);
      const visibleRow = appendMessage(message, { singleBubble: true });

      // Do not start the next typing cycle until this bubble is fully visible,
      // including any asynchronous MathJax formula rendering.
      if (visibleRow?.mathTypesetPromise) {
        await visibleRow.mathTypesetPromise;
      }
      if (currentConversationId !== conversationId) return;
    }
  }

  function conversationGroupLabel(value) {
    const date = new Date(value || 0);
    if (Number.isNaN(date.getTime())) return "Sebelumnya";
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const daysAgo = Math.floor((today.getTime() - day.getTime()) / 86400000);
    if (daysAgo <= 0) return "Hari ini";
    if (daysAgo === 1) return "Kemarin";
    if (daysAgo < 7) return "7 hari terakhir";
    return "Sebelumnya";
  }

  function getPinnedConversationIds() {
    try {
      const value = JSON.parse(localStorage.getItem("naro_pinned_conversations_v1") || "[]");
      return Array.isArray(value) ? value : [];
    } catch { return []; }
  }

  function savePinnedConversationIds(ids) {
    try { localStorage.setItem("naro_pinned_conversations_v1", JSON.stringify(ids)); } catch {}
  }

  function renderConversationList() {
    const list = $("naro-chat-history");
    const count = $("naro-chat-history-count");
    if (!list) return;
    if (count) count.textContent = String(conversations.length);
    list.replaceChildren();

    if (!conversations.length) {
      const empty = document.createElement("p");
      empty.className = "naro-chat-muted";
      empty.textContent = "Belum ada percakapan. Mulai chat baru untuk menyimpan obrolanmu.";
      list.append(empty);
      return;
    }

    const search = String($("naro-chat-search")?.value || "").trim().toLocaleLowerCase("id-ID");
    const pinnedIds = getPinnedConversationIds();
    const sorted = conversations.slice().sort((a, b) => {
      const pinDiff = Number(pinnedIds.includes(b.id)) - Number(pinnedIds.includes(a.id));
      if (pinDiff) return pinDiff;
      return new Date(b.last_message_at || b.updated_at || 0) - new Date(a.last_message_at || a.updated_at || 0);
    });
    const visibleConversations = search
      ? sorted.filter((conversation) => String(conversation.title || "").toLocaleLowerCase("id-ID").includes(search))
      : sorted;
    if (!visibleConversations.length) {
      const empty = document.createElement("p");
      empty.className = "naro-chat-muted";
      empty.textContent = "Tidak ada percakapan yang cocok.";
      list.append(empty);
      return;
    }

    let previousGroup = "";
    visibleConversations.forEach((conversation) => {
      const isPinned = pinnedIds.includes(conversation.id);
      const group = isPinned ? "Disematkan" : conversationGroupLabel(conversation.last_message_at || conversation.updated_at);
      if (group !== previousGroup) {
        const heading = document.createElement("div");
        heading.className = "naro-history-group-label";
        heading.textContent = group;
        list.append(heading);
        previousGroup = group;
      }

      const row = document.createElement("div");
      row.className = "naro-chat-history-row" + (conversation.id === currentConversationId ? " is-active" : "");
      row.dataset.conversationId = conversation.id;

      const titleButton = document.createElement("button");
      titleButton.type = "button";
      titleButton.className = "naro-chat-history-item" + (conversation.id === currentConversationId ? " is-active" : "");
      titleButton.dataset.conversationId = conversation.id;
      titleButton.title = conversation.title || "Percakapan baru";
      if (conversation.id === currentConversationId) titleButton.setAttribute("aria-current", "true");
      const title = document.createElement("span");
      title.className = "naro-chat-history-title";
      title.textContent = conversation.title || "Percakapan baru";
      titleButton.append(title);
      if (isPinned) {
        const pin = document.createElement("span");
        pin.className = "naro-chat-history-pin";
        pin.textContent = "•";
        pin.title = "Disematkan";
        titleButton.append(pin);
      }

      const menuToggle = document.createElement("button");
      menuToggle.type = "button";
      menuToggle.className = "naro-chat-history-menu-toggle";
      menuToggle.dataset.historyMenuToggle = conversation.id;
      menuToggle.setAttribute("aria-label", "Menu percakapan");
      menuToggle.title = "Opsi percakapan";
      menuToggle.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.5"></circle><circle cx="12" cy="12" r="1.5"></circle><circle cx="19" cy="12" r="1.5"></circle></svg>';

      const menu = document.createElement("div");
      menu.className = "naro-chat-history-menu";
      menu.hidden = true;
      menu.dataset.historyMenu = conversation.id;

      const makeAction = (action, label) => {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.historyAction = action;
        button.dataset.conversationId = conversation.id;
        button.textContent = label;
        return button;
      };
      menu.append(
        makeAction("pin", isPinned ? "Lepas sematan" : "Sematkan"),
        makeAction("rename", "Ganti nama"),
        makeAction("delete", "Hapus")
      );
      row.append(titleButton, menuToggle, menu);
      list.append(row);
    });
  }

  async function deleteConversationById(conversationId) {
    if (!conversationId) return;
    try {
      await rest("naro_conversations?id=eq." + encodeURIComponent(conversationId), {
        method: "DELETE",
        prefer: "return=minimal"
      });
      const wasCurrent = currentConversationId === conversationId;
      if (wasCurrent) {
        currentConversationId = null;
        history = [];
        renderWelcome();
      }
      const pinned = getPinnedConversationIds().filter((id) => id !== conversationId);
      savePinnedConversationIds(pinned);
      await refreshConversations();
      if (wasCurrent && conversations.length) await openConversation(conversations[0].id);
      setError("");
      setStatus("Percakapan dihapus");
    } catch (error) {
      setError(error.message || "Percakapan tidak dapat dihapus.");
    }
  }

  async function renameConversation(conversationId, newTitle) {
    const title = String(newTitle || "").replace(/\\s+/g, " ").trim().slice(0, 80);
    if (!conversationId || !title) return;
    try {
      await rest("naro_conversations?id=eq." + encodeURIComponent(conversationId), {
        method: "PATCH",
        prefer: "return=minimal",
        body: { title }
      });
      await refreshConversations();
      setStatus("Nama percakapan diperbarui");
    } catch (error) {
      setError(error.message || "Nama percakapan gagal diperbarui.");
    }
  }

  function handleConversationListClick(event) {
    const target = event.target.closest("button");
    if (!target) return;
    const id = target.dataset.conversationId || target.dataset.historyMenuToggle;
    if (!id) return;

    if (target.dataset.historyMenuToggle) {
      const menu = $("naro-chat-history").querySelector('[data-history-menu="' + CSS.escape(id) + '"]');
      const willOpen = !!menu?.hidden;
      $("naro-chat-history").querySelectorAll("[data-history-menu]").forEach((node) => { node.hidden = true; });
      if (menu) menu.hidden = !willOpen;
      event.stopPropagation();
      return;
    }

    const action = target.dataset.historyAction;
    if (action === "pin") {
      const pinned = getPinnedConversationIds();
      const next = pinned.includes(id) ? pinned.filter((value) => value !== id) : [id, ...pinned];
      savePinnedConversationIds(next);
      renderConversationList();
      return;
    }
    if (action === "rename") {
      const row = target.closest(".naro-chat-history-row");
      const current = conversations.find((item) => item.id === id);
      if (!row || !current) return;
      const input = document.createElement("input");
      input.type = "text";
      input.maxLength = 80;
      input.value = current.title || "";
      input.className = "naro-history-rename-input";
      const save = document.createElement("button");
      save.type = "button";
      save.textContent = "Simpan";
      save.className = "naro-history-inline-action";
      save.addEventListener("click", () => renameConversation(id, input.value));
      const cancel = document.createElement("button");
      cancel.type = "button";
      cancel.textContent = "Batal";
      cancel.className = "naro-history-inline-action";
      cancel.addEventListener("click", renderConversationList);
      const editor = document.createElement("div");
      editor.className = "naro-history-rename";
      editor.append(input, save, cancel);
      row.replaceChildren(editor);
      input.focus();
      input.select();
      input.addEventListener("keydown", (keyEvent) => {
        if (keyEvent.key === "Enter") { keyEvent.preventDefault(); renameConversation(id, input.value); }
        if (keyEvent.key === "Escape") renderConversationList();
      });
      return;
    }
    if (action === "delete") {
      const row = target.closest(".naro-chat-history-row");
      if (!row) return;
      const confirm = document.createElement("div");
      confirm.className = "naro-history-delete-confirm";
      const label = document.createElement("span");
      label.textContent = "Hapus percakapan ini?";
      const yes = document.createElement("button");
      yes.type = "button";
      yes.textContent = "Hapus";
      yes.className = "naro-history-inline-action is-danger";
      yes.addEventListener("click", () => deleteConversationById(id));
      const no = document.createElement("button");
      no.type = "button";
      no.textContent = "Batal";
      no.className = "naro-history-inline-action";
      no.addEventListener("click", renderConversationList);
      confirm.append(label, yes, no);
      row.replaceChildren(confirm);
      return;
    }
    if (target.dataset.conversationId && !action) openConversation(id);
  }

  function renderMemories() {
    const list = $("naro-memory-list");
    const count = $("naro-memory-count");
    if (!list) return;
    if (count) count.textContent = String(memories.length);
    list.replaceChildren();

    if (!memories.length) {
      const empty = document.createElement("p");
      empty.className = "naro-chat-muted";
      empty.textContent = "Belum ada catatan. Tambahkan hal yang ingin NARO ingat untuk sesi belajar berikutnya.";
      list.append(empty);
      return;
    }

    memories.forEach((memory) => {
      const item = document.createElement("div");
      item.className = "naro-memory-item";

      const copy = document.createElement("p");
      const category = document.createElement("small");
      category.textContent = CATEGORY_LABELS[memory.category] || "Catatan";
      const text = document.createElement("span");
      text.textContent = memory.content;
      copy.append(category, text);

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "naro-memory-delete";
      remove.dataset.memoryId = memory.id;
      remove.setAttribute("aria-label", "Hapus memori");
      remove.title = "Hapus memori";
      remove.textContent = "×";

      item.append(copy, remove);
      list.append(item);
    });
  }

  async function refreshConversations() {
    const rows = await rest(
      "naro_conversations?select=id,title,updated_at,last_message_at&order=last_message_at.desc&limit=30"
    );
    conversations = Array.isArray(rows) ? rows : [];
    renderConversationList();
  }

  async function refreshMemories() {
    const rows = await rest(
      "naro_memories?select=id,category,content,created_at&order=created_at.desc&limit=" + MAX_MEMORY_NOTES
    );
    memories = Array.isArray(rows) ? rows : [];
    renderMemories();
  }

  async function initialiseForAccount() {
    if (initialisingPromise) return initialisingPromise;

    initialisingPromise = (async () => {
      const userId = await ensureAuthReady();
      if (accountReady && currentUserId === userId) return;

      currentUserId = userId;
      accountReady = false;
      currentConversationId = null;
      history = [];
      conversations = [];
      memories = [];
      renderWelcome();
      renderConversationList();
      renderMemories();
      setStatus("Memuat riwayat dan memori…");

      const results = await Promise.allSettled([
        refreshConversations(),
        refreshMemories()
      ]);

      if (results[0].status === "rejected") {
        throw new Error("Riwayat percakapan tidak dapat dimuat: " + results[0].reason.message);
      }
      if (results[1].status === "rejected") {
        memories = [];
        renderMemories();
        setError("Memori belum dapat dimuat. Riwayat chat tetap bisa digunakan.");
      } else {
        setError("");
      }

      accountReady = true;
      if (conversations.length) {
        await openConversation(conversations[0].id);
      } else {
        startNewChat(false);
      }
      setStatus("NARO siap · Riwayat dan memori tersimpan");
    })();

    try {
      await initialisingPromise;
    } finally {
      initialisingPromise = null;
    }
  }

  async function openConversation(conversationId) {
    if (!conversationId) return;
    clearReplyTarget();
    setStatus("Membuka percakapan…");
    const rows = await rest(
      "naro_messages?select=id,role,content,created_at,reply_to_id,reply_to_index,reply_to_role,reply_to_content&conversation_id=eq." +
      encodeURIComponent(conversationId) +
      "&order=created_at.desc&limit=" + MAX_HISTORY_MESSAGES
    );
    history = (Array.isArray(rows) ? rows.slice().reverse() : []).map((row) => ({
      id: row.id,
      role: row.role,
      content: row.content,
      created_at: row.created_at,
      replyTo: row.reply_to_id ? {
        id: row.reply_to_id,
        bubbleIndex: Number(row.reply_to_index) || 0,
        role: row.reply_to_role,
        content: row.reply_to_content || ""
      } : null
    }));
    currentConversationId = conversationId;
    setHistoryDrawer(false);

    const area = $("naro-chat-messages");
    if (area) area.replaceChildren();
    if (history.length) {
      history.forEach((message) => appendMessage(message));
    } else {
      renderWelcome();
    }
    $("naro-chat-delete-confirm").hidden = true;
    renderConversationList();
    setError("");
    setStatus("NARO siap · Memori percakapan dimuat");
  }

  function startNewChat(focusInput = true) {
    setHistoryDrawer(false);
    currentConversationId = null;
    history = [];
    clearReplyTarget();
    renderWelcome();
    $("naro-chat-delete-confirm").hidden = true;
    deleteConfirmationOpen = false;
    renderConversationList();
    setError("");
    setStatus("Percakapan baru · NARO siap");
    if (focusInput) $("naro-ai-input")?.focus();
  }

  function makeConversationTitle(message) {
    const clean = String(message || "").replace(/\s+/g, " ").trim();
    if (!clean) return "Percakapan baru";
    return clean.length > 56 ? clean.slice(0, 53).trimEnd() + "…" : clean;
  }

  async function ensureConversation(message) {
    if (currentConversationId) return currentConversationId;
    const rows = await rest("naro_conversations?select=id,title,updated_at,last_message_at", {
      method: "POST",
      prefer: "return=representation",
      body: { title: makeConversationTitle(message) }
    });
    if (!Array.isArray(rows) || !rows[0]?.id) {
      throw new Error("Percakapan baru tidak dapat disimpan.");
    }
    currentConversationId = rows[0].id;
    await refreshConversations();
    const legacyDeleteButton = $("naro-ai-delete-chat");
    if (legacyDeleteButton) legacyDeleteButton.disabled = false;
    return currentConversationId;
  }

  async function saveMessage(role, content, replyingTo = null) {
    if (!currentConversationId) throw new Error("Percakapan belum dibuat.");
    const body = {
      conversation_id: currentConversationId,
      role,
      content: String(content).slice(0, 6000)
    };
    if (replyingTo?.id && ["user", "assistant"].includes(replyingTo.role)) {
      body.reply_to_id = replyingTo.id;
      body.reply_to_index = Math.max(0, Math.min(24, Number(replyingTo.bubbleIndex) || 0));
      body.reply_to_role = replyingTo.role;
      body.reply_to_content = replyPreviewText(replyingTo.content, 420);
    }
    const rows = await rest("naro_messages", {
      method: "POST",
      prefer: "return=representation",
      body
    });
    const savedMessage = Array.isArray(rows) ? rows[0] : null;
    const now = new Date().toISOString();
    await rest("naro_conversations?id=eq." + encodeURIComponent(currentConversationId), {
      method: "PATCH",
      prefer: "return=minimal",
      body: { updated_at: now, last_message_at: now }
    });
    return savedMessage;
  }

  async function saveMemory(event) {
    event?.preventDefault();
    const input = $("naro-memory-input");
    const content = String(input?.value || "").trim();
    const category = $("naro-memory-category").value || "preferensi_belajar";
    if (!content) {
      setError("Tulis catatan yang ingin NARO ingat terlebih dahulu.");
      return;
    }
    if (memories.length >= MAX_MEMORY_NOTES) {
      setError("Memori sudah mencapai " + MAX_MEMORY_NOTES + " catatan. Hapus satu catatan lama sebelum menambahkan yang baru.");
      return;
    }
    if (content.length > 400) {
      setError("Memori maksimal 400 karakter.");
      return;
    }

    const button = $("naro-memory-save");
    button.disabled = true;
    try {
      await ensureAuthReady();
      await rest("naro_memories", {
        method: "POST",
        prefer: "return=minimal",
        body: { category, content }
      });
      input.value = "";
      await refreshMemories();
      setError("");
      setStatus("Memori belajar berhasil disimpan");
    } catch (error) {
      setError(error.message || "Memori tidak dapat disimpan.");
    } finally {
      button.disabled = false;
    }
  }

  async function deleteMemory(memoryId) {
    if (!memoryId) return;
    try {
      await rest("naro_memories?id=eq." + encodeURIComponent(memoryId), {
        method: "DELETE",
        prefer: "return=minimal"
      });
      await refreshMemories();
      setError("");
      setStatus("Memori berhasil dihapus");
    } catch (error) {
      setError(error.message || "Memori tidak dapat dihapus.");
    }
  }

  async function deleteCurrentConversation() {
    if (!currentConversationId) return;
    const id = currentConversationId;
    $("naro-chat-delete-confirm-button").disabled = true;
    try {
      await rest("naro_conversations?id=eq." + encodeURIComponent(id), {
        method: "DELETE",
        prefer: "return=minimal"
      });
      currentConversationId = null;
      history = [];
      await refreshConversations();
      renderWelcome();
      const legacyDeleteButton = $("naro-ai-delete-chat");
      if (legacyDeleteButton) legacyDeleteButton.disabled = true;
      $("naro-chat-delete-confirm").hidden = true;
      deleteConfirmationOpen = false;
      setError("");
      setStatus("Percakapan dihapus");
    } catch (error) {
      setError(error.message || "Percakapan tidak dapat dihapus.");
    } finally {
      $("naro-chat-delete-confirm-button").disabled = false;
    }
  }

  function setBusy(value) {
    busy = !!value;
    const send = $("naro-ai-send");
    if (send) send.disabled = busy || !context;
    const input = $("naro-ai-input");
    if (input) input.disabled = busy;
    panel.querySelectorAll("[data-naro-mode]").forEach((button) => {
      button.disabled = busy;
    });
    const newChatButton = $("naro-ai-new-chat");
    if (newChatButton) newChatButton.disabled = busy;
  }

  async function sendToNaro(mode) {
    if (!context || busy) return;
    setError("");

    const input = $("naro-ai-input");
    let message = String(input.value || "").trim();
    if (!message) {
      if (mode === "hint") message = "Berikan satu petunjuk awal untuk mulai menyelesaikan soal ini.";
      else if (mode === "check") message = "Periksa jawaban saya. Tunjukkan bagian yang benar dan bagian yang perlu diperbaiki.";
      else message = "Berikan pembahasan lengkap dan runtut sampai jawaban akhir serta verifikasi.";
    }

    setBusy(true);
    setStatus("Menyimpan pesan…");
    try {
      await initialiseForAccount();
      const replyingTo = replyTarget ? { ...replyTarget } : null;
      const payload = await buildPayload(mode, message, replyingTo);
      await ensureConversation(message);
      const savedUserMessage = await saveMessage("user", message, replyingTo);

      const userMessage = {
        id: savedUserMessage?.id || null,
        role: "user",
        content: message,
        replyTo: replyingTo,
        created_at: savedUserMessage?.created_at || new Date().toISOString()
      };
      history.push(userMessage);
      appendMessage(userMessage);
      clearReplyTarget();
      input.value = "";
      input.style.height = "";
      setStatus("NARO sedang berpikir…");

      const pending = appendMessage({
        role: "assistant",
        content: "NARO sedang menyusun jawaban…",
        created_at: new Date().toISOString()
      }, { pending: true });

      const token = await tokenAktif();
      if (!token) throw new Error("Sesi Pytago berakhir. Masuk kembali untuk melanjutkan chat.");

      const response = await fetch("/api/ai/tutor", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + token
        },
        body: JSON.stringify(payload)
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        let quotaStatus = "";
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
        throw new Error(data.error || quotaStatus || ("Permintaan NARO gagal (HTTP " + response.status + ")."));
      }
      if (typeof data.answer !== "string" || !data.answer.trim()) {
        throw new Error("NARO belum menghasilkan jawaban. Coba sekali lagi.");
      }

      const answer = data.answer.trim();
      pending?.remove();
      let savedAssistantMessage = null;
      try {
        savedAssistantMessage = await saveMessage("assistant", answer);
      } catch (saveError) {
        setError("Jawaban sudah diterima, tetapi riwayat balasannya gagal disimpan: " + (saveError.message || "coba lagi nanti."));
      }
      await revealNaroBubbles(answer, currentConversationId, savedAssistantMessage?.id || null);

      if (data.usage?.isAdmin) {
        setStatus("NARO aktif · Admin (tanpa batas kuota akun)");
      } else if (Number.isFinite(data.usage?.remaining) && Number.isFinite(data.usage?.limit)) {
        setStatus("NARO aktif · Sisa kuota hari ini: " + data.usage.remaining + "/" + data.usage.limit);
      } else {
        setStatus("NARO aktif · Cloudflare Workers AI");
      }
      refreshConversations().catch(() => {});
    } catch (error) {
      panel.querySelectorAll('[data-pending="true"]').forEach((node) => node.remove());
      setError(error && error.message ? error.message : "NARO tidak dapat menyelesaikan permintaan.");
      setStatus("NARO belum dapat menjawab. Periksa sesi akun atau coba lagi.", true);
    } finally {
      setBusy(false);
      if (!input.value.trim()) input.focus();
    }
  }

  panel.querySelectorAll("[data-naro-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      selectedMode = button.dataset.naroMode || "explain";
      sendToNaro(selectedMode);
    });
  });

  $("naro-chat-messages")?.addEventListener("click", handleMessageAreaClick);
  $("naro-chat-messages")?.addEventListener("pointerdown", startReplyLongPress);
  $("naro-chat-messages")?.addEventListener("pointermove", moveReplyLongPress);
  $("naro-chat-messages")?.addEventListener("pointerup", cancelReplyLongPress);
  $("naro-chat-messages")?.addEventListener("pointercancel", cancelReplyLongPress);
  $("naro-chat-messages")?.addEventListener("lostpointercapture", cancelReplyLongPress);
  $("naro-reply-cancel")?.addEventListener("click", () => clearReplyTarget(true));

  $("naro-chat-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    sendToNaro(selectedMode);
  });

  $("naro-ai-input")?.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendToNaro(selectedMode);
    }
  });

  $("naro-ai-input")?.addEventListener("input", (event) => {
    const node = event.target;
    node.style.height = "auto";
    node.style.height = Math.min(node.scrollHeight, 140) + "px";
  });

  $("naro-chat-history")?.addEventListener("click", handleConversationListClick);
  $("naro-history-toggle")?.addEventListener("click", () => setHistoryDrawer(!historyDrawerOpen));
  $("naro-history-close")?.addEventListener("click", () => setHistoryDrawer(false));
  $("naro-history-backdrop")?.addEventListener("click", () => setHistoryDrawer(false));
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (historyDrawerOpen) setHistoryDrawer(false);
    else if (mobileChatOpen && !window.matchMedia("(min-width: 1280px)").matches) {
      mobileChatOpen = false;
      syncSidebarLayout();
      $("naro-sidebar-toggle")?.focus({ preventScroll: true });
    } else if (replyTarget) clearReplyTarget();
  });

  $("naro-sidebar-resize")?.addEventListener("pointerdown", startSidebarResize);
  $("naro-sidebar-resize")?.addEventListener("pointermove", moveSidebarResize);
  $("naro-sidebar-resize")?.addEventListener("pointerup", stopSidebarResize);
  $("naro-sidebar-resize")?.addEventListener("pointercancel", stopSidebarResize);
  $("naro-sidebar-resize")?.addEventListener("lostpointercapture", stopSidebarResize);
  $("naro-sidebar-resize")?.addEventListener("keydown", onSidebarResizeKey);

  try {
    const savedWidth = Number(localStorage.getItem("naro_sidebar_width_v1"));
    if (Number.isFinite(savedWidth) && savedWidth >= 290 && savedWidth <= 620) sidebarWidth = savedWidth;
  } catch {}
  applySidebarWidth();

  const NaroFabPosition = window.NaroFabPosition;
  if (!NaroFabPosition) {
    console.error("NARO launcher geometry helper belum dimuat.");
  }

  let naroFabDragged = false;
  let naroFabPointer = null;
  let naroFabPortal = null;
  const NARO_FAB_POSITION_KEY = "naro_mobile_fab_position_v3";
  const NARO_FAB_LEGACY_KEYS = ["naro_mobile_fab_position_v2", "naro_mobile_fab_position_v1"];
  const NARO_FAB_SIZE = 56;
  const naroFabButton = $("naro-sidebar-toggle");
  const naroFabPlaceholder = document.createComment("NARO floating button home");
  naroFabButton?.parentNode?.insertBefore(naroFabPlaceholder, naroFabButton);

  function isNaroMobileViewport() {
    return !window.matchMedia("(min-width: 1280px)").matches;
  }

  // Floating launcher lives in an isolated viewport layer, outside the exam layout
  // and every horizontally scrolling/clipping container.
  function ensureNaroFabPortal() {
    if (naroFabPortal?.isConnected) return naroFabPortal;
    naroFabPortal = document.getElementById("naro-fab-portal");
    if (!naroFabPortal) {
      naroFabPortal = document.createElement("div");
      naroFabPortal.id = "naro-fab-portal";
      naroFabPortal.setAttribute("aria-hidden", "false");
      document.documentElement.appendChild(naroFabPortal);
    }
    return naroFabPortal;
  }

  function mountNaroFab() {
    if (!naroFabButton) return;
    if (isNaroMobileViewport()) {
      const portal = ensureNaroFabPortal();
      if (naroFabButton.parentNode !== portal) portal.appendChild(naroFabButton);
      return;
    }

    if (naroFabPlaceholder.parentNode && naroFabButton.parentNode !== naroFabPlaceholder.parentNode) {
      naroFabPlaceholder.parentNode.insertBefore(naroFabButton, naroFabPlaceholder.nextSibling);
    }
    if (naroFabPortal?.isConnected) naroFabPortal.remove();
    naroFabPortal = null;
    naroFabButton.style.position = "";
    naroFabButton.style.left = "";
    naroFabButton.style.top = "";
    naroFabButton.style.right = "";
    naroFabButton.style.bottom = "";
  }

  function currentNaroFabSize() {
    const rect = naroFabButton?.getBoundingClientRect();
    return {
      width: rect?.width > 0 ? rect.width : NARO_FAB_SIZE,
      height: rect?.height > 0 ? rect.height : NARO_FAB_SIZE
    };
  }

  function clampNaroFabPosition(x, y) {
    const viewportWidth = window.visualViewport?.width || window.innerWidth;
    const viewportHeight = window.visualViewport?.height || window.innerHeight;
    const size = currentNaroFabSize();
    return NaroFabPosition.clampPosition(
      x, y, viewportWidth, viewportHeight,
      Math.max(size.width, size.height), 10
    );
  }

  function applyNaroFabPosition(x, y) {
    if (!naroFabButton) return null;
    const position = clampNaroFabPosition(x, y);
    // Keep the launcher at the portal origin and move it on the compositor layer.
    naroFabButton.style.position = "absolute";
    naroFabButton.style.left = "0px";
    naroFabButton.style.top = "0px";
    naroFabButton.style.right = "auto";
    naroFabButton.style.bottom = "auto";
    naroFabButton.style.setProperty("--naro-fab-x", Math.round(position.left) + "px");
    naroFabButton.style.setProperty("--naro-fab-y", Math.round(position.top) + "px");
    return position;
  }

  function saveNaroFabPosition(x, y) {
    try {
      const position = applyNaroFabPosition(x, y);
      if (position) localStorage.setItem(NARO_FAB_POSITION_KEY, JSON.stringify(position));
      return position;
    } catch {
      return null;
    }
  }

  function restoreNaroFabPosition() {
    if (!naroFabButton || !isNaroMobileViewport()) return;
    try {
      let saved = NaroFabPosition.parseStoredPosition(localStorage.getItem(NARO_FAB_POSITION_KEY));
      if (!saved) {
        for (const key of NARO_FAB_LEGACY_KEYS) {
          const legacy = NaroFabPosition.parseStoredPosition(localStorage.getItem(key));
          if (NaroFabPosition.isUsableLegacyPosition(legacy, 8)) {
            saved = legacy;
            break;
          }
        }
      }
      const defaultLeft = Math.max(10, window.innerWidth - NARO_FAB_SIZE - 18);
      const defaultTop = Math.max(10, window.innerHeight - NARO_FAB_SIZE - 18);
      const position = saved
        ? applyNaroFabPosition(saved.left, saved.top)
        : applyNaroFabPosition(defaultLeft, defaultTop);
      if (position && saved) localStorage.setItem(NARO_FAB_POSITION_KEY, JSON.stringify(position));
    } catch {}
  }

  function beginNaroFabDrag(event) {
    if (!naroFabButton || !isNaroMobileViewport()) return;
    if (event.button !== undefined && event.button !== 0) return;
    if (!event.isPrimary) return;

    const rect = naroFabButton.getBoundingClientRect();
    if (!NaroFabPosition.hasVisibleRect(rect)) return;
    naroFabPointer = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      left: rect.left,
      top: rect.top,
      moved: false
    };
    naroFabDragged = false;
    try { naroFabButton.setPointerCapture(event.pointerId); } catch {}
  }

  function moveNaroFabDrag(event) {
    if (!naroFabPointer || event.pointerId !== naroFabPointer.pointerId) return;
    const dx = event.clientX - naroFabPointer.startX;
    const dy = event.clientY - naroFabPointer.startY;
    if (!naroFabPointer.moved && Math.hypot(dx, dy) < 6) return;

    naroFabPointer.moved = true;
    naroFabDragged = true;
    naroFabButton.classList.add("is-dragging");
    event.preventDefault();
    naroFabPointer.lastDx = dx;
    naroFabPointer.lastDy = dy;
    applyNaroFabPosition(naroFabPointer.left + dx, naroFabPointer.top + dy);
  }

  function finishNaroFabDrag(event) {
    if (!naroFabPointer || (event && event.pointerId !== naroFabPointer.pointerId)) return;
    if (naroFabPointer.moved) {
      const left = naroFabPointer.left + (naroFabPointer.lastDx || 0);
      const top = naroFabPointer.top + (naroFabPointer.lastDy || 0);
      if (Number.isFinite(left) && Number.isFinite(top)) saveNaroFabPosition(left, top);
    }
    naroFabButton.classList.remove("is-dragging");
    naroFabPointer = null;
  }

  function handleNaroFabViewportChange() {
    if (!naroFabButton) return;
    mountNaroFab();
    if (!isNaroMobileViewport()) return;

    const rect = naroFabButton.getBoundingClientRect();
    if (!NaroFabPosition.hasVisibleRect(rect)) return;

    const position = NaroFabPosition.parseStoredPosition(localStorage.getItem(NARO_FAB_POSITION_KEY));
    if (position) {
      const adjusted = clampNaroFabPosition(position.left, position.top);
      applyNaroFabPosition(adjusted.left, adjusted.top);
      localStorage.setItem(NARO_FAB_POSITION_KEY, JSON.stringify(adjusted));
      return;
    }
    restoreNaroFabPosition();
  }

  if (naroFabButton) {
    // Prevent the browser's native image drag ghost; movement is handled only by Pointer Events.
    naroFabButton.draggable = false;
    const naroFabLogo = naroFabButton.querySelector(".naro-fab-logo");
    if (naroFabLogo) {
      naroFabLogo.draggable = false;
      naroFabLogo.setAttribute("draggable", "false");
    }
    naroFabButton.addEventListener("dragstart", (event) => event.preventDefault());
    naroFabButton.addEventListener("drag", (event) => event.preventDefault());
    naroFabButton.setAttribute("aria-label", "Buka chat NARO. Tekan dan tahan untuk memindahkan tombol.");
    naroFabButton.title = "Tekan dan tahan, lalu geser untuk memindahkan tombol NARO";
    mountNaroFab();
    restoreNaroFabPosition();
    naroFabButton.addEventListener("pointerdown", beginNaroFabDrag);
    naroFabButton.addEventListener("pointermove", moveNaroFabDrag);
    naroFabButton.addEventListener("pointerup", finishNaroFabDrag);
    naroFabButton.addEventListener("pointercancel", finishNaroFabDrag);
    naroFabButton.addEventListener("lostpointercapture", finishNaroFabDrag);
    window.addEventListener("resize", handleNaroFabViewportChange, { passive: true });
    window.visualViewport?.addEventListener("resize", handleNaroFabViewportChange, { passive: true });
    window.visualViewport?.addEventListener("scroll", handleNaroFabViewportChange, { passive: true });
  }

  naroFabButton?.addEventListener("click", (event) => {
    if (naroFabDragged) {
      event.preventDefault();
      event.stopImmediatePropagation();
      naroFabDragged = false;
      return;
    }
    if (!context) return;
    if (window.matchMedia("(min-width: 1280px)").matches) {
      sidebarOpen = !sidebarOpen;
    } else {
      mobileChatOpen = !mobileChatOpen;
      if (mobileChatOpen) setHistoryDrawer(false);
    }
    syncSidebarLayout();
  });

  window.addEventListener("resize", () => {
    applySidebarWidth();
    syncNaroMobileViewport();
    syncSidebarLayout();
  }, { passive: true });
  window.visualViewport?.addEventListener("resize", syncNaroMobileViewport, { passive: true });

  $("naro-ai-new-chat")?.addEventListener("click", () => startNewChat());
  $("naro-memory-form")?.addEventListener("submit", saveMemory);

  $("naro-chat-search")?.addEventListener("input", renderConversationList);

  $("naro-chat-history")?.addEventListener("click", handleConversationListClick);

  $("naro-memory-list")?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-memory-id]");
    if (button) deleteMemory(button.dataset.memoryId);
  });

  $("naro-chat-delete-cancel")?.addEventListener("click", () => {
    deleteConfirmationOpen = false;
    $("naro-chat-delete-confirm").hidden = true;
  });

  $("naro-chat-delete-confirm-button")?.addEventListener("click", deleteCurrentConversation);

  function snapshotSessionQuestion(previousContext) {
    if (!previousContext?.soal || !previousContext?.session) return null;
    const previousSoal = previousContext.soal;
    const previousSession = previousContext.session;
    const index = previousContext.questionIndex;
    const feedback = $("feedback")?.querySelector(":scope > div")?.innerHTML || "";
    const options = Array.isArray(previousSoal.opsi)
      ? previousSoal.opsi.map((option) => htmlToText(
          typeof option === "string" ? option :
          (option && (option.teks || option.isi || option.label)) || ""
        )).filter(Boolean).slice(0, 5)
      : [];
    const answer = Array.isArray(previousSession.jawab) ? previousSession.jawab[index] : null;
    const evaluated = Array.isArray(previousSession.kunci) ? !!previousSession.kunci[index] : false;

    return {
      nomor: index + 1,
      topik: String(previousSoal.subtopik || previousSoal.topik || ""),
      pertanyaan: htmlToText(previousSoal.soal).slice(0, 1500),
      opsi: options,
      jawabanSiswa: answer == null ? "" : jsonSafe(answer, 500),
      status: evaluated ? "Sudah diperiksa" : answer == null ? "Dilewati / belum dijawab" : "Sudah dijawab, belum diperiksa",
      pembahasan: htmlToText(previousSoal.pembahasan || feedback).slice(0, 1800),
      visualisasi: jsonSafe({
        grafik: previousSoal.grafik || null,
        visual: previousSoal.visual || null
      }, 1400)
    };
  }

  function setContext(soal, mode, session) {
    const isAdmin = typeof ADMIN !== "undefined" && ADMIN === true;
    const isPractice = mode === "latihan" && session && !session.paketTryoutId;
    if (!isAdmin || !isPractice || !soal) {
      context = null;
      questionKey = "";
      sessionQuestionTrail = [];
      trailSessionRef = null;
      syncSidebarLayout();
      return;
    }

    if (trailSessionRef !== session) {
      sessionQuestionTrail = [];
      trailSessionRef = session;
    }

    const nextQuestionKey = String(session.i) + ":" + String(soal.id || "");
    if (context && context.session === session && context.questionKey !== nextQuestionKey) {
      const previous = snapshotSessionQuestion(context);
      if (previous) {
        sessionQuestionTrail = sessionQuestionTrail
          .filter((item) => item.nomor !== previous.nomor && item.nomor !== Number(session.i) + 1)
          .concat(previous)
          .slice(-MAX_SESSION_QUESTION_CONTEXT);
      }
    }

    questionKey = nextQuestionKey;
    context = { soal, session, questionIndex: Number(session.i) || 0, questionKey };
    syncSidebarLayout();
    $("naro-ai-send").disabled = false;
    initialiseForAccount().catch((error) => {
      setStatus("NARO belum siap", true);
      setError(error.message || "Riwayat NARO tidak dapat dimuat.");
    });
  }

  // The launcher is portaled outside the exam page, so explicitly clear it
  // whenever the app navigates away from the question screen.
  function clearNaroContextOutsideQuiz() {
    if (document.body.dataset.hal === "kuis" || !context) return;
    context = null;
    questionKey = "";
    sessionQuestionTrail = [];
    trailSessionRef = null;
    syncSidebarLayout();
  }

  const naroPageObserver = new MutationObserver(clearNaroContextOutsideQuiz);
  naroPageObserver.observe(document.body, {
    attributes: true,
    attributeFilter: ["data-hal"]
  });
  clearNaroContextOutsideQuiz();

  window.NAROWorkerUI = {
    setContext,
    newChat: startNewChat,
    reload: () => initialiseForAccount()
  };

  try {
    if (typeof sesi !== "undefined" && sesi && Array.isArray(sesi.soal) && sesi.soal[sesi.i]) {
      setContext(sesi.soal[sesi.i], sesi.mode, sesi);
    }
  } catch {}
})();
