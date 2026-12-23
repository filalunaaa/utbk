import {
  buildNaroTutorSystemPrompt,
  buildNaroTutorUserPrompt,
  extractNaroAnswer,
  NARO_MODEL,
  naroCorsHeaders,
  naroText,
  runNaroModel,
  sanitizeNaroTutorContext
} from "./naro-core.js";
import { handleWhatsAppWebhook } from "./whatsapp.js";
import { reserveNaroUsage } from "./naro-usage.js";
import { resolveNaroTutorAccess } from "./naro-access.js";

const API_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "public, max-age=0, s-maxage=600, stale-while-revalidate=300"
};

const FEEDS = [
  "https://news.google.com/rss/search?q=" +
    encodeURIComponent('UTBK OR SNBT OR SNPMB OR TKA OR "Tes Kemampuan Akademik"') +
    "&hl=id&gl=ID&ceid=ID:id",
  "https://www.bing.com/news/search?q=" +
    encodeURIComponent('UTBK OR SNBT OR SNPMB OR "Tes Kemampuan Akademik"') +
    "&format=rss"
];


const FRONTEND_COMMIT = "2c506ea591050cc831c1de2b8ed202e64eb31665";
const FRONTEND_BUILD = "aljabar-lab-20261223-03";
// Frontend source pin must be a Git commit SHA (never a file/blob SHA).

const REPO_STATIC_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".json": "application/json; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8"
};

async function fetchRepoStaticAsset(pathname, search = "") {
  const path = pathname.startsWith("/") ? pathname : "/" + pathname;
  // Teruskan token versi (?v=...) ke origin agar cache edge/browser tidak
  // menghidangkan bundle lama setelah HTML meminta aset frontend terbaru.
  let versionQuery = "";
  try {
    const version = new URLSearchParams(search).get("v");
    if (version) versionQuery = "?v=" + encodeURIComponent(version.slice(0, 100));
  } catch {}
  const dot = path.lastIndexOf(".");
  const extension = dot >= 0 ? path.slice(dot).toLowerCase() : "";
  const contentType = REPO_STATIC_TYPES[extension];
  if (!contentType) return null;

  // Prefer GitHub's raw origin from the Worker server; CDN is a secondary fallback.
  const sources = [
    "https://raw.githubusercontent.com/filalunaaa/utbk/" + FRONTEND_COMMIT + path + versionQuery,
    "https://cdn.jsdelivr.net/gh/filalunaaa/utbk@" + FRONTEND_COMMIT + path + versionQuery
  ];

  for (const source of sources) {
    try {
      const response = await fetch(source, {
        headers: { "Accept": contentType, "User-Agent": "Nalarine-Static-Assets/1.0" },
        signal: AbortSignal.timeout(12000)
      });
      if (!response.ok) continue;

      const headers = new Headers(response.headers);
      headers.delete("Content-Length");
      headers.delete("Content-Encoding");
      headers.delete("ETag");
      headers.set("Content-Type", contentType);
      headers.set("X-Content-Type-Options", "nosniff");
      headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
      headers.set("X-Nalarine-Build", FRONTEND_BUILD);
      headers.set("X-Nalarine-Asset-Source", source.includes("raw.githubusercontent.com") ? "github-raw" : "jsdelivr");
      return new Response(response.body, {
        status: 200,
        headers
      });
    } catch (error) {
      console.error("Gagal mengambil aset statis:", path, source.includes("jsdelivr") ? "cdn" : "github");
    }
  }
  return null;
}

function decodeXml(value) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .trim();
}

function readTag(tag, block) {
  const match = block.match(
    new RegExp("<" + tag + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + tag + ">", "i")
  );
  return match ? decodeXml(match[1]) : "";
}

function parseFeed(xml) {
  const items = [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)]
    .map((match) => {
      const block = match[1];
      let judul = readTag("title", block);
      const sumber = readTag("source", block) || readTag("news:source", block);
      if (sumber && judul.endsWith(" - " + sumber)) {
        judul = judul.slice(0, -(sumber.length + 3));
      }
      return {
        judul,
        sumber,
        tanggal: readTag("pubDate", block),
        link: readTag("link", block)
      };
    })
    .filter((item) => item.judul && item.link);

  const unik = new Map();
  items.forEach((item) => {
    const key = item.link || item.judul;
    if (!unik.has(key)) unik.set(key, item);
  });
  return [...unik.values()].slice(0, 15);
}

async function ambilDariFeed(url) {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; PytagoNews/1.0)",
      "Accept": "application/rss+xml, application/xml, text/xml, */*"
    },
    signal: AbortSignal.timeout(9000)
  });
  if (!response.ok) throw new Error("Feed returned HTTP " + response.status);

  const xml = await response.text();
  const items = parseFeed(xml);
  if (!items.length) throw new Error("Feed tidak berisi berita yang dapat dibaca");
  return items;
}


async function ambilDariApiVercel() {
  const response = await fetch("https://nalarin-id.vercel.app/api/berita", {
    headers: { "Accept": "application/json" },
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) throw new Error("API Vercel returned HTTP " + response.status);

  const data = await response.json();
  if (!Array.isArray(data) || !data.length) {
    throw new Error("API Vercel tidak mengembalikan daftar berita");
  }

  const items = data
    .filter((item) => item && item.judul && item.link)
    .slice(0, 15);

  if (!items.length) throw new Error("Format berita dari API Vercel tidak valid");
  return items;
}

async function berita() {
  const hasil = await Promise.any([ambilDariApiVercel(), ...FEEDS.map((url) => ambilDariFeed(url))]);
  return Response.json(hasil, { headers: API_HEADERS });
}


function naroJson(data, status = 200, headers = {}) {
  return Response.json(data, { status, headers });
}

async function naroTutor(request, env) {
  const origin = request.headers.get("Origin") || "";
  const corsHeaders = naroCorsHeaders(origin, env);
  if (!corsHeaders) {
    return Response.json(
      { error: "Origin tidak diizinkan." },
      { status: 403, headers: { "Cache-Control": "no-store", "Vary": "Origin" } }
    );
  }
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return naroJson({ error: "Method tidak diizinkan." }, 405, corsHeaders);
  }

  const authorization = request.headers.get("Authorization") || "";
  const tokenMatch = authorization.match(/^Bearer\s+([^\s]+)$/i);
  if (!tokenMatch) return naroJson({ error: "Silakan masuk ke akun Pytago terlebih dahulu." }, 401, corsHeaders);
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    return naroJson({ error: "Konfigurasi autentikasi NARO AI belum tersedia." }, 503, corsHeaders);
  }

  try {
    const authResponse = await fetch(env.SUPABASE_URL + "/auth/v1/user", {
      headers: {
        "apikey": env.SUPABASE_ANON_KEY,
        "Authorization": "Bearer " + tokenMatch[1]
      },
      signal: AbortSignal.timeout(8000)
    });
    if (!authResponse.ok) {
      return naroJson({ error: "Sesi Pytago tidak valid atau sudah berakhir." }, 401, corsHeaders);
    }
    const user = await authResponse.json();
    const identity = resolveNaroTutorAccess(user);
    if (!identity.allowed) {
      return naroJson({ error: identity.error }, identity.status, corsHeaders);
    }

    // Semua akun dengan sesi Supabase valid dapat memakai tutor NARO.
    // Tabel admin hanya menentukan perlakuan kuota, bukan hak akses tutor.
    const adminUrl = env.SUPABASE_URL + "/rest/v1/admin_users?select=user_id&user_id=eq." + encodeURIComponent(identity.userId);
    const adminResponse = await fetch(adminUrl, {
      headers: {
        "apikey": env.SUPABASE_ANON_KEY,
        "Authorization": "Bearer " + tokenMatch[1]
      },
      signal: AbortSignal.timeout(8000)
    });
    if (!adminResponse.ok) {
      return naroJson({ error: "Status akses NARO AI tidak dapat diverifikasi." }, 503, corsHeaders);
    }
    const adminRows = await adminResponse.json();
    const access = resolveNaroTutorAccess(user, adminRows);
    if (!access.allowed) {
      return naroJson({ error: access.error }, access.status, corsHeaders);
    }

    const maxRequestChars = 2000000;
    const declaredLength = Number(request.headers.get("Content-Length") || 0);
    if (declaredLength > maxRequestChars) return naroJson({ error: "Lampiran visual terlalu besar. Coba gunakan gambar yang lebih kecil." }, 413, corsHeaders);
    const rawBody = await request.text();
    if (rawBody.length > maxRequestChars) return naroJson({ error: "Lampiran visual terlalu besar. Coba gunakan gambar yang lebih kecil." }, 413, corsHeaders);

    let body;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return naroJson({ error: "Format permintaan tidak valid." }, 400, corsHeaders);
    }

    const message = naroText(body?.message, 2500);
    if (!message) return naroJson({ error: "Tulis pertanyaan terlebih dahulu." }, 400, corsHeaders);
    if (message.length < 2) return naroJson({ error: "Pertanyaan terlalu pendek." }, 400, corsHeaders);

    const context = sanitizeNaroTutorContext(body?.context);
    const mode = ["hint", "explain", "check"].includes(body?.mode) ? body.mode : "hint";

    const reservation = await reserveNaroUsage(env, { userId: access.userId, isAdmin: access.isAdmin });
    if (!reservation.allowed) {
      return naroJson(
        { error: reservation.error, usage: reservation.usage || null },
        reservation.status || 503,
        corsHeaders
      );
    }

    const userPrompt = buildNaroTutorUserPrompt({ mode, context, message });
    const userContent = context.gambar.length
      ? [
          // Gemma 4 menerima konten multimodal; kirim gambar sebelum teks prompt.
          ...context.gambar.map((url) => ({
            type: "image_url",
            image_url: { url }
          })),
          { type: "text", text: userPrompt }
        ]
      : userPrompt;

    const messages = [
      { role: "system", content: buildNaroTutorSystemPrompt() },
      { role: "user", content: userContent }
    ];

    const result = await runNaroModel(env, messages, {
      max_completion_tokens: 1800,
      temperature: 0.25,
      chat_template_kwargs: { enable_thinking: false }
    });
    const answer = extractNaroAnswer(result);
    if (!answer) {
      console.error("NARO AI returned an empty or unsupported response shape.");
      return naroJson({ error: "NARO AI belum menghasilkan jawaban. Coba lagi." }, 502, corsHeaders);
    }
    return naroJson({ answer, model: NARO_MODEL, mode, usage: reservation.usage }, 200, corsHeaders);
  } catch (error) {
    console.error("NARO AI request failed:", error?.name || "Error");
    return naroJson({ error: "NARO AI sedang mengalami kendala. Coba beberapa saat lagi." }, 502, corsHeaders);
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === "/api/__lab-asset-check" && request.method === "GET") {
      const probe = await fetchRepoStaticAsset("/js/jelajahi-materi.js", "?v=nalarine-lab-source-probe");
      if (!probe) return Response.json({ error: "Asset unavailable", build: FRONTEND_BUILD, commit: FRONTEND_COMMIT }, { status: 503 });
      const body = await probe.text();
      return Response.json({
        build: FRONTEND_BUILD,
        commit: FRONTEND_COMMIT,
        source: probe.headers.get("X-Nalarine-Asset-Source"),
        servedBuild: probe.headers.get("X-Nalarine-Build"),
        length: body.length,
        hasAlgebraLab: body.includes("function mountLabAljabar"),
        hasCorrectSequenceScale: body.includes("base=96,out=''") && body.includes("Math.abs(v)*54/max"),
        hasOldSequenceScale: body.includes("base=126,out=''") || body.includes("Math.abs(v)*78/max")
      }, { headers: { "Cache-Control": "no-store" } });
    }

    // Social preview: both legacy .jpg and canonical .png URLs map to the JPEG asset.
    if (url.pathname === "/og-image.jpg" || url.pathname === "/og-image.png") {
      const assetUrl = new URL(request.url);
      assetUrl.pathname = "/og-image.png";
      const assetRequest = new Request(assetUrl, {
        method: request.method,
        headers: request.headers
      });
      const assetResponse = await fetchRepoStaticAsset("/og-image.png", assetUrl.search);
      if (!assetResponse) return new Response("Aset pratinjau belum tersedia.", { status: 503, headers: { "Cache-Control": "no-store" } });
      if (!assetResponse.ok) return assetResponse;
      const headers = new Headers(assetResponse.headers);
      headers.set("Content-Type", "image/jpeg");
      headers.set("X-Content-Type-Options", "nosniff");
      headers.set("Cache-Control", "public, max-age=86400, s-maxage=604800");
      return new Response(assetResponse.body, {
        status: assetResponse.status,
        statusText: assetResponse.statusText,
        headers
      });
    }

    // Ensure social crawlers receive current Open Graph metadata from the root document.
    if (url.pathname === "/" && request.method === "GET") {
      let page = null;
      try {
        const remote = await fetch("https://raw.githubusercontent.com/filalunaaa/utbk/" + FRONTEND_COMMIT + "/index.html", {
          headers: { "Accept": "text/html", "User-Agent": "Nalarine-Static-Assets/1.0" },
          signal: AbortSignal.timeout(12000)
        });
        if (remote.ok) page = remote;
      } catch (error) {
        console.error("Gagal mengambil index.html dari CDN:", error);
      }
      if (!page) {
        try {
          const remote = await fetch("https://cdn.jsdelivr.net/gh/filalunaaa/utbk@" + FRONTEND_COMMIT + "/index.html", {
            headers: { "Accept": "text/html" },
            signal: AbortSignal.timeout(12000)
          });
          if (remote.ok) page = remote;
        } catch (error) {
          console.error("Gagal mengambil index.html dari GitHub:", error);
        }
      }
      if (!page) return new Response("Halaman sedang tidak dapat dimuat. Coba beberapa saat lagi.", { status: 503, headers: { "Cache-Control": "no-store" } });
      if (!page.ok) return page;
      let html = await page.text();
      // The browser receives environment-specific public Supabase settings.
      // Preview values are configured separately under wrangler.jsonc "previews";
      // they must never fall back to the production project.
      const runtimeConfig = JSON.stringify({
        supabaseUrl: String(env.SUPABASE_URL || ""),
        supabaseAnonKey: String(env.SUPABASE_ANON_KEY || "")
      }).replace(/</g, "\\u003c");
      const runtimeConfigScript =
        '<script id="pytago-runtime-config">window.PYTAGO_RUNTIME_CONFIG=' +
        runtimeConfig + ';</script>';
      html = html.replace("</head>", runtimeConfigScript + "</head>");
      // Hard guard: the preview is a single example question, not question 01.
      // Remove the old marker from any stale HTML response before it reaches the browser.
      html = html.replace(
        /<span\b(?=[^>]*\bclass=["'][^"']*\bwl-playground-index\b[^"']*["'])[^>]*>[\s\S]*?<\/span>/gi,
        ""
      );
      const noPreviewIndexStyle =
        '<style id="pytago-no-preview-index-live">' +
        '#welcome .wl-playground-index{display:none!important;width:0!important;min-width:0!important;height:0!important;margin:0!important;padding:0!important;overflow:hidden!important}' +
        '</style>';
      html = html.replace("</head>", noPreviewIndexStyle + "</head>");
      const imageUrl = "https://id.nalarine.workers.dev/og-image.png?v=4";
      html = html.split("https://id.nalarine.workers.dev/og-image.jpg?v=2").join(imageUrl);
      html = html.split("https://id.nalarine.workers.dev/og-image.png?v=3").join(imageUrl);
      if (!html.includes('property="og:image"')) {
        const socialTags =
          '<meta property="og:image" content="' + imageUrl + '">' +
          '<meta property="og:image:secure_url" content="' + imageUrl + '">' +
          '<meta property="og:image:type" content="image/jpeg">' +
          '<meta property="og:image:width" content="1376">' +
          '<meta property="og:image:height" content="768">' +
          '<meta name="twitter:card" content="summary_large_image">' +
          '<meta name="twitter:image" content="' + imageUrl + '">';
        html = html.replace("</head>", socialTags + "</head>");
      }
      const headers = new Headers(page.headers);
      // GitHub Raw sends a restrictive default-src 'none' CSP intended for raw file
      // viewing. This Worker serves the file as the actual application origin, so
      // strip the upstream policy instead of blocking our own CSS, JS, and images.
      headers.delete("Content-Security-Policy");
      headers.delete("Content-Security-Policy-Report-Only");
      headers.delete("Content-Length");
      headers.delete("Content-Encoding");
      headers.delete("ETag");
      headers.set("Content-Type", "text/html; charset=utf-8");
      headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
      headers.set("X-Nalarine-Build", FRONTEND_BUILD);
      return new Response(html, {
        status: page.status,
        statusText: page.statusText,
        headers
      });
    }

    // Serve local CSS, JS, images, fonts, and JSON through the repository CDN.
    // This also covers paths that are not present in the deployed ASSETS manifest.
    if (request.method === "GET" && REPO_STATIC_TYPES[
      url.pathname.slice(url.pathname.lastIndexOf(".")).toLowerCase()
    ]) {
      const assetResponse = await fetchRepoStaticAsset(url.pathname, url.search);
      if (assetResponse) return assetResponse;
      return new Response("Aset frontend tidak ditemukan pada versi build aktif: " + FRONTEND_BUILD, {
        status: 503,
        headers: { "Cache-Control": "no-store", "X-Nalarine-Build": FRONTEND_BUILD }
      });
    }

    if (url.pathname === "/api/whatsapp/webhook") {
      return await handleWhatsAppWebhook(request, env, ctx);
    }

    if (url.pathname === "/api/ai/tutor") {
      return await naroTutor(request, env);
    }

    if (url.pathname === "/api/berita") {
      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: API_HEADERS });
      }
      if (request.method !== "GET") {
        return Response.json(
          { error: "Method tidak diizinkan" },
          { status: 405, headers: API_HEADERS }
        );
      }
      try {
        return await berita();
      } catch (error) {
        console.error("Gagal mengambil feed berita:", error);
        return Response.json(
          { error: "Sumber berita sedang tidak dapat dijangkau" },
          {
            status: 502,
            headers: {
              "Access-Control-Allow-Origin": "*",
              "Access-Control-Allow-Methods": "GET, OPTIONS",
              "Access-Control-Allow-Headers": "Content-Type",
              "Cache-Control": "no-store"
            }
          }
        );
      }
    }

    return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  }
};
