import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(".");

function readProjectFile(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

test("closed page includes the required public message and deployable assets", () => {
  const html = readProjectFile("index.html");

  assert.match(html, /Trang này đã dừng hoạt động/);
  assert.match(html, /chillwithdms\.io\.vn/);
  assert.match(html, /Bật đèn kỷ niệm/);
  assert.match(html, /Thả lời chào cuối/);
  assert.match(html, /assets\/memory-lights\.png/);
  assert.equal(fs.existsSync(path.join(root, "assets", "memory-lights.png")), true);
});

test("interaction helpers sanitize visitor text and create local memory entries", () => {
  const script = readProjectFile("script.js");
  const sandbox = {
    window: {},
    document: { addEventListener() {} },
    localStorage: {
      getItem() { return null; },
      setItem() {}
    },
    navigator: {},
    setTimeout() {},
    clearTimeout() {}
  };

  vm.createContext(sandbox);
  vm.runInContext(script, sandbox);

  const api = sandbox.window.DMSClosedPage;
  assert.equal(typeof api.sanitizeText, "function");
  assert.equal(api.sanitizeText("<script>alert(1)</script>"), "alert(1)");

  const entry = api.createMemoryEntry({
    name: "<b>Khách</b>",
    message: "Cảm ơn DMS <3",
    mood: "smile"
  });

  assert.equal(entry.name, "Khách");
  assert.equal(entry.message, "Cảm ơn DMS <3");
  assert.equal(entry.moodLabel, "Mỉm cười");
  assert.ok(entry.id.startsWith("memory-"));
});

test("confetti data is bounded and deterministic enough for rendering", () => {
  const script = readProjectFile("script.js");
  const sandbox = {
    window: {},
    document: { addEventListener() {} },
    localStorage: {
      getItem() { return null; },
      setItem() {}
    },
    navigator: {},
    setTimeout() {},
    clearTimeout() {}
  };

  vm.createContext(sandbox);
  vm.runInContext(script, sandbox);

  const pieces = sandbox.window.DMSClosedPage.generateConfettiPieces(12);
  assert.equal(pieces.length, 12);
  for (const piece of pieces) {
    assert.ok(piece.left >= 0 && piece.left <= 100);
    assert.ok(piece.duration >= 900 && piece.duration <= 1800);
    assert.ok(piece.delay >= 0 && piece.delay <= 350);
  }
});

test("light toggle has a visible lit-state treatment on the hero", () => {
  const css = readProjectFile("styles.css");

  assert.match(css, /body\.is-lit\s+\.hero__media/);
  assert.match(css, /body\.is-lit\s+\.hero__overlay/);
  assert.match(css, /body\.is-lit\s+\.ambient/);
});
