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
  assert.match(html, /name="dms-count-api"/);
  assert.match(html, /data-total-count/);
  assert.match(html, /data-count-status/);
  assert.doesNotMatch(html, /Lời nhắn chỉ nằm trong trình duyệt hiện tại/);
  assert.match(html, /mọi người cùng thấy/);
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

test("shared memory helpers normalize API entries and expose request methods", () => {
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
  assert.equal(typeof api.requestSharedMemories, "function");
  assert.equal(typeof api.submitSharedMemory, "function");

  const entries = api.normalizeMemoryEntries([
    {
      id: 2,
      name: "<b>Hưng</b>",
      message: "  YÊU QUÁ  ",
      mood: "unknown",
      createdAt: "2026-05-28T08:00:00.000Z"
    },
    {
      id: 1,
      name: "Bạn cũ",
      message: "Cảm ơn",
      mood: "thanks",
      createdAt: "2026-05-28T07:00:00.000Z"
    }
  ]);

  assert.equal(entries[0].name, "Hưng");
  assert.equal(entries[0].message, "YÊU QUÁ");
  assert.equal(entries[0].mood, "smile");
  assert.equal(entries[0].moodLabel, "Mỉm cười");
  assert.equal(entries[1].moodLabel, "Biết ơn");
});

test("farewell effect data is bounded and includes a readable count label", () => {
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
  assert.equal(api.formatGlobalCount(1234), "1.234");

  const burst = api.createFarewellBurst(1234);
  assert.equal(burst.label, "Đã gửi lời chào #1.234");

  const pieces = api.generateFarewellPieces(12);
  assert.equal(pieces.length, 12);
  for (const piece of pieces) {
    assert.ok(["note", "ribbon", "ring"].includes(piece.type));
    assert.ok(piece.left >= 0 && piece.left <= 100);
    assert.ok(piece.duration >= 1200 && piece.duration <= 2600);
    assert.ok(piece.delay >= 0 && piece.delay <= 320);
  }
});

test("light toggle has a visible lit-state treatment on the hero", () => {
  const css = readProjectFile("styles.css");

  assert.match(css, /body\.is-lit\s+\.hero__media/);
  assert.match(css, /body\.is-lit\s+\.hero__overlay/);
  assert.match(css, /body\.is-lit\s+\.ambient/);
});

test("farewell effect has polished non-confetti visual layers", () => {
  const css = readProjectFile("styles.css");

  assert.match(css, /\.farewell-layer/);
  assert.match(css, /\.farewell-note/);
  assert.match(css, /\.farewell-ribbon/);
  assert.match(css, /\.farewell-ring/);
  assert.match(css, /@keyframes\s+farewell-rise/);
});
