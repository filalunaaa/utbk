const NARO_DAY_TTL_SECONDS = 48 * 60 * 60;

function readPositiveLimit(value, fallback) {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 && parsed <= 1000000
    ? parsed
    : fallback;
}

function utcDayKey(timestamp) {
  return new Date(timestamp).toISOString().slice(0, 10);
}

function nextUtcMidnight(timestamp) {
  const now = new Date(timestamp);
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
}

async function userKeyHash(userId) {
  const data = new TextEncoder().encode(String(userId));
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function readCounter(kv, key) {
  const raw = await kv.get(key);
  if (raw == null) return 0;
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error("NARO usage counter is invalid");
  }
  return value;
}

export async function reserveNaroUsage(env, { userId, isAdmin = false, now = Date.now() } = {}) {
  // Admin sudah diverifikasi oleh Worker melalui tabel admin_users.
  // Jangan kenakan kuota akun maupun kuota global kepada admin.
  // Kuota global tetap melindungi penggunaan akun non-admin.
  if (isAdmin === true) {
    return {
      allowed: true,
      usage: {
        scope: "admin",
        isAdmin: true,
        limit: null,
        used: null,
        remaining: null,
        globalLimit: null,
        globalUsed: null,
        globalRemaining: null,
        resetAt: null
      }
    };
  }

  const kv = env?.NARO_WA_DEDUPE;
  if (!kv || typeof kv.get !== "function" || typeof kv.put !== "function") {
    return {
      allowed: false,
      status: 503,
      error: "Pemeriksaan kuota NARO sedang tidak tersedia. Coba beberapa saat lagi."
    };
  }

  const globalLimit = readPositiveLimit(env.NARO_GLOBAL_DAILY_LIMIT, 200);
  const userLimit = readPositiveLimit(env.NARO_USER_DAILY_LIMIT, 10);
  const day = utcDayKey(now);
  const resetAt = nextUtcMidnight(now);
  const ttl = NARO_DAY_TTL_SECONDS;
  const globalKey = "naro:usage:global:" + day;

  try {
    const globalUsed = await readCounter(kv, globalKey);
    if (globalUsed >= globalLimit) {
      return {
        allowed: false,
        status: 429,
        error: "Batas penggunaan AI harian Pytago sudah tercapai. Coba lagi setelah kuota harian diperbarui.",
        usage: {
          scope: "global",
          isAdmin: Boolean(isAdmin),
          limit: globalLimit,
          used: globalUsed,
          remaining: 0,
          resetAt
        }
      };
    }

    let userUsed = 0;
    let userKey = "";
    if (!isAdmin) {
      if (typeof userId !== "string" || !userId.trim()) {
        return {
          allowed: false,
          status: 401,
          error: "Identitas akun tidak dapat digunakan untuk memeriksa kuota."
        };
      }
      userKey = "naro:usage:user:" + await userKeyHash(userId) + ":" + day;
      userUsed = await readCounter(kv, userKey);
      if (userUsed >= userLimit) {
        return {
          allowed: false,
          status: 429,
          error: "Kuota NARO harian kamu sudah habis (" + userLimit + " pertanyaan per hari). Coba lagi setelah kuota diperbarui.",
          usage: {
            scope: "user",
            isAdmin: false,
            limit: userLimit,
            used: userUsed,
            remaining: 0,
            resetAt
          }
        };
      }
    }

    // KV counters are eventually consistent; this is a best-effort reservation.
    // The global guard limits the impact of concurrent requests or cache propagation delay.
    const nextGlobalUsed = globalUsed + 1;
    await kv.put(globalKey, String(nextGlobalUsed), { expirationTtl: ttl });

    if (!isAdmin) {
      await kv.put(userKey, String(userUsed + 1), { expirationTtl: ttl });
    }

    return {
      allowed: true,
      usage: {
        scope: isAdmin ? "admin" : "user",
        isAdmin: Boolean(isAdmin),
        limit: isAdmin ? null : userLimit,
        used: isAdmin ? null : userUsed + 1,
        remaining: isAdmin ? null : Math.max(0, userLimit - userUsed - 1),
        globalLimit,
        globalUsed: nextGlobalUsed,
        globalRemaining: Math.max(0, globalLimit - nextGlobalUsed),
        resetAt
      }
    };
  } catch (error) {
    console.error("NARO quota reservation failed:", error?.name || "Error");
    return {
      allowed: false,
      status: 503,
      error: "Kuota NARO tidak dapat diverifikasi saat ini. Permintaan tidak dikirim ke AI."
    };
  }
}
