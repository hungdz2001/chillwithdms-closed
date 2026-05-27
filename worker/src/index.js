const COUNTER_NAME = "farewell_clicks";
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return emptyResponse(request);
    }

    if (url.pathname !== "/count") {
      return jsonResponse(request, { error: "not_found" }, 404);
    }

    if (!env?.DB) {
      return jsonResponse(request, { error: "database_unavailable" }, 500);
    }

    try {
      if (request.method === "GET") {
        return jsonResponse(request, { count: await readCount(env.DB) });
      }

      if (request.method === "POST") {
        return jsonResponse(request, { count: await incrementCount(env.DB) });
      }

      return jsonResponse(request, { error: "method_not_allowed" }, 405);
    } catch {
      return jsonResponse(request, { error: "counter_error" }, 500);
    }
  }
};
