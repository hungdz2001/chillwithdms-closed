const COUNTER_NAME = "farewell_clicks";
const MEMORY_LIMIT = 20;
const moods = {
  smile: "Mỉm cười",
  thanks: "Biết ơn",
  quiet: "Lặng lẽ"
};
const ALLOWED_ORIGINS = new Set([
  "http://chillwithdms.io.vn",
  "https://chillwithdms.io.vn",
  "http://www.chillwithdms.io.vn",
  "https://www.chillwithdms.io.vn",
  "http://localhost:4173",
  "http://127.0.0.1:4173"
]);

function corsHeaders(request) {
  const origin = request.headers.get("Origin");
  const allowOrigin = ALLOWED_ORIGINS.has(origin) ? origin : "https://chillwithdms.io.vn";

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept",
    "Vary": "Origin"
  };
}

function jsonResponse(request, body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...corsHeaders(request)
    }
  });
}

function emptyResponse(request, status = 204) {
  return new Response(null, {
    status,
    headers: corsHeaders(request)
  });
}

function sanitizeText(value, maxLength = 180) {
  return String(value ?? "")
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

function normalizeMood(value) {
  return Object.prototype.hasOwnProperty.call(moods, value) ? value : "smile";
}

function formatMemory(row) {
  const mood = normalizeMood(row?.mood);

  return {
    id: Number(row?.id),
    name: sanitizeText(row?.name, 28) || "Khách ghé qua",
    message: sanitizeText(row?.message, 160),
    mood,
    moodLabel: moods[mood],
    createdAt: row?.created_at || new Date().toISOString()
  };
}

async function ensureCounter(db) {
  await db
    .prepare("INSERT OR IGNORE INTO counters (name, value) VALUES (?, 0)")
    .bind(COUNTER_NAME)
    .run();
}

async function readCount(db) {
  await ensureCounter(db);
  const row = await db
    .prepare("SELECT value FROM counters WHERE name = ?")
    .bind(COUNTER_NAME)
    .first();

  return Number.isFinite(Number(row?.value)) ? Number(row.value) : 0;
}

async function incrementCount(db) {
  await ensureCounter(db);
  await db
    .prepare("UPDATE counters SET value = value + 1, updated_at = CURRENT_TIMESTAMP WHERE name = ?")
    .bind(COUNTER_NAME)
    .run();

  return readCount(db);
}

async function readMemories(db) {
  const { results } = await db
    .prepare("SELECT id, name, message, mood, created_at FROM memories ORDER BY created_at DESC, id DESC LIMIT ?")
    .bind(MEMORY_LIMIT)
    .all();

  return (results || []).map(formatMemory).filter((memory) => memory.message);
}

async function readMemoryById(db, id) {
  const row = await db
    .prepare("SELECT id, name, message, mood, created_at FROM memories WHERE id = ?")
    .bind(id)
    .first();

  return row ? formatMemory(row) : null;
}

async function createMemory(db, input) {
  const name = sanitizeText(input?.name, 28) || "Khách ghé qua";
  const message = sanitizeText(input?.message, 160);
  const mood = normalizeMood(input?.mood);

  if (!message) {
    return { error: "message_required" };
  }

  const result = await db
    .prepare("INSERT INTO memories (name, message, mood) VALUES (?, ?, ?)")
    .bind(name, message, mood)
    .run();
  const memory = await readMemoryById(db, result?.meta?.last_row_id);

  return { memory };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return emptyResponse(request);
    }

    if (!env?.DB) {
      return jsonResponse(request, { error: "database_unavailable" }, 500);
    }

    try {
      if (url.pathname === "/count") {
        if (request.method === "GET") {
          return jsonResponse(request, { count: await readCount(env.DB) });
        }

        if (request.method === "POST") {
          return jsonResponse(request, { count: await incrementCount(env.DB) });
        }

        return jsonResponse(request, { error: "method_not_allowed" }, 405);
      }

      if (url.pathname === "/memories") {
        if (request.method === "GET") {
          return jsonResponse(request, { memories: await readMemories(env.DB) });
        }

        if (request.method === "POST") {
          const payload = await request.json().catch(() => ({}));
          const result = await createMemory(env.DB, payload);

          if (result.error) {
            return jsonResponse(request, { error: result.error }, 400);
          }

          return jsonResponse(request, { memory: result.memory }, 201);
        }

        return jsonResponse(request, { error: "method_not_allowed" }, 405);
      }

      return jsonResponse(request, { error: "not_found" }, 404);
    } catch {
      return jsonResponse(request, { error: "counter_error" }, 500);
    }
  }
};
