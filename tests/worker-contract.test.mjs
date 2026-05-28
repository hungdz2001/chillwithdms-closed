import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(".");

function loadWorker() {
  const source = fs
    .readFileSync(path.join(root, "worker", "src", "index.js"), "utf8")
    .replace("export default", "globalThis.worker =");
  const sandbox = { URL, Request, Response, Set, Number, JSON };

  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { filename: "worker/src/index.js" });
  return sandbox.worker;
}

const worker = loadWorker();

class MockStatement {
  constructor(db, sql) {
    this.db = db;
    this.sql = sql;
    this.params = [];
  }

  bind(...params) {
    this.params = params;
    return this;
  }

  async run() {
    if (/INSERT OR IGNORE/i.test(this.sql)) {
      this.db.ensureCounter();
    }

    if (/UPDATE counters/i.test(this.sql)) {
      this.db.ensureCounter();
      this.db.value += 1;
    }

    if (/INSERT INTO memories/i.test(this.sql)) {
      const [name, message, mood] = this.params;
      const id = this.db.nextMemoryId++;
      const createdAt = new Date(Date.UTC(2026, 4, 28, 8, id, 0)).toISOString();
      this.db.memories.push({
        id,
        name,
        message,
        mood,
        created_at: createdAt
      });
      this.db.lastMemoryId = id;
      return { success: true, meta: { last_row_id: id } };
    }

    return { success: true };
  }

  async first() {
    if (/SELECT id, name, message, mood, created_at FROM memories WHERE id/i.test(this.sql)) {
      return this.db.memories.find((memory) => memory.id === this.db.lastMemoryId) || null;
    }

    this.db.ensureCounter();
    return { value: this.db.value };
  }

  async all() {
    if (/FROM memories/i.test(this.sql)) {
      return {
        results: [...this.db.memories]
          .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
          .slice(0, 20)
      };
    }

    return { results: [] };
  }
}

class MockD1 {
  constructor(value = 0, memories = []) {
    this.value = value;
    this.memories = memories;
    this.nextMemoryId = memories.length + 1;
    this.lastMemoryId = null;
  }

  ensureCounter() {
    if (!Number.isFinite(this.value)) {
      this.value = 0;
    }
  }

  prepare(sql) {
    return new MockStatement(this, sql);
  }
}

async function readJson(response) {
  return JSON.parse(await response.text());
}

test("GET /count returns the current total with CORS", async () => {
  const env = { DB: new MockD1(7) };
  const response = await worker.fetch(new Request("https://counter.example/count", {
    headers: { Origin: "https://chillwithdms.io.vn" }
  }), env);

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("access-control-allow-origin"), "https://chillwithdms.io.vn");
  assert.deepEqual(await readJson(response), { count: 7 });
});

test("POST /count increments and returns the new total", async () => {
  const env = { DB: new MockD1(7) };
  const response = await worker.fetch(new Request("https://counter.example/count", {
    method: "POST",
    headers: { Origin: "https://chillwithdms.io.vn" }
  }), env);

  assert.equal(response.status, 200);
  assert.deepEqual(await readJson(response), { count: 8 });
});

test("OPTIONS /count returns preflight headers", async () => {
  const env = { DB: new MockD1(0) };
  const response = await worker.fetch(new Request("https://counter.example/count", {
    method: "OPTIONS",
    headers: { Origin: "https://chillwithdms.io.vn" }
  }), env);

  assert.equal(response.status, 204);
  assert.equal(response.headers.get("access-control-allow-methods"), "GET, POST, OPTIONS");
});

test("unknown routes and unsupported methods return JSON errors", async () => {
  const env = { DB: new MockD1(0) };
  const missing = await worker.fetch(new Request("https://counter.example/missing"), env);
  const method = await worker.fetch(new Request("https://counter.example/count", { method: "PUT" }), env);

  assert.equal(missing.status, 404);
  assert.equal((await readJson(missing)).error, "not_found");
  assert.equal(method.status, 405);
  assert.equal((await readJson(method)).error, "method_not_allowed");
});

test("GET /memories returns newest shared memories with mood labels", async () => {
  const env = {
    DB: new MockD1(0, [
      {
        id: 1,
        name: "Anh cũ",
        message: "Tin cũ",
        mood: "quiet",
        created_at: "2026-05-28T07:00:00.000Z"
      },
      {
        id: 2,
        name: "Hưng Trần Chân",
        message: "YÊU QUÁ",
        mood: "smile",
        created_at: "2026-05-28T08:00:00.000Z"
      }
    ])
  };
  const response = await worker.fetch(new Request("https://counter.example/memories", {
    headers: { Origin: "https://chillwithdms.io.vn" }
  }), env);

  assert.equal(response.status, 200);
  assert.deepEqual(await readJson(response), {
    memories: [
      {
        id: 2,
        name: "Hưng Trần Chân",
        message: "YÊU QUÁ",
        mood: "smile",
        moodLabel: "Mỉm cười",
        createdAt: "2026-05-28T08:00:00.000Z"
      },
      {
        id: 1,
        name: "Anh cũ",
        message: "Tin cũ",
        mood: "quiet",
        moodLabel: "Lặng lẽ",
        createdAt: "2026-05-28T07:00:00.000Z"
      }
    ]
  });
});

test("POST /memories sanitizes and stores a shared memory", async () => {
  const env = { DB: new MockD1(0) };
  const response = await worker.fetch(new Request("https://counter.example/memories", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "https://chillwithdms.io.vn"
    },
    body: JSON.stringify({
      name: "<b>Hưng Trần Chân</b>",
      message: "  <script>YÊU QUÁ</script>  ",
      mood: "thanks"
    })
  }), env);

  const body = await readJson(response);
  assert.equal(response.status, 201);
  assert.equal(body.memory.name, "Hưng Trần Chân");
  assert.equal(body.memory.message, "YÊU QUÁ");
  assert.equal(body.memory.mood, "thanks");
  assert.equal(body.memory.moodLabel, "Biết ơn");
});

test("POST /memories rejects an empty message", async () => {
  const env = { DB: new MockD1(0) };
  const response = await worker.fetch(new Request("https://counter.example/memories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Khách", message: "   ", mood: "smile" })
  }), env);

  assert.equal(response.status, 400);
  assert.equal((await readJson(response)).error, "message_required");
});
