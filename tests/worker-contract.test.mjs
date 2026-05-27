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
  }

  bind() {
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

    return { success: true };
  }

  async first() {
    this.db.ensureCounter();
    return { value: this.db.value };
  }
}

class MockD1 {
  constructor(value = 0) {
    this.value = value;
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
