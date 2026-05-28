(function () {
  const STORAGE_KEY = "chillwithdms.localMemories";
  const COUNT_PATH = "/count";
  const MEMORY_PATH = "/memories";
  const MEMORY_LIMIT = 20;
  const moods = {
    smile: "Mỉm cười",
    thanks: "Biết ơn",
    quiet: "Lặng lẽ"
  };

  function sanitizeText(value, maxLength = 180) {
    return String(value ?? "")
      .replace(/<[^>]*>/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, maxLength);
  }

  function normalizeCount(value) {
    const number = Number(value);
    if (!Number.isFinite(number) || number < 0) {
      return 0;
    }

    return Math.floor(number);
  }

  function formatGlobalCount(value) {
    return new Intl.NumberFormat("vi-VN").format(normalizeCount(value));
  }

  function createMemoryEntry(input) {
    const name = sanitizeText(input?.name, 28) || "Khách ghé qua";
    const message = sanitizeText(input?.message, 160);
    const mood = Object.prototype.hasOwnProperty.call(moods, input?.mood) ? input.mood : "smile";

    return {
      id: `memory-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
      name,
      message,
      mood,
      moodLabel: moods[mood],
      createdAt: new Date().toISOString()
    };
  }

  function normalizeMood(value) {
    return Object.prototype.hasOwnProperty.call(moods, value) ? value : "smile";
  }

  function normalizeMemoryEntries(entries) {
    if (!Array.isArray(entries)) {
      return [];
    }

    return entries
      .map((entry) => {
        const mood = normalizeMood(entry?.mood);
        return {
          id: entry?.id ?? `memory-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
          name: sanitizeText(entry?.name, 28) || "Khách ghé qua",
          message: sanitizeText(entry?.message, 160),
          mood,
          moodLabel: moods[mood],
          createdAt: entry?.createdAt || entry?.created_at || new Date().toISOString()
        };
      })
      .filter((entry) => entry.message)
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .slice(0, MEMORY_LIMIT);
  }

  function generateFarewellPieces(count = 26) {
    const types = ["note", "ribbon", "ring"];
    const texts = ["Cảm ơn", "DMS", "Tạm biệt nhé", "Nhớ mãi"];
    const colors = ["#ffe0a0", "#f2b750", "#43a07f", "#c4453f"];

    return Array.from({ length: count }, (_, index) => ({
      id: `farewell-${Date.now()}-${index}`,
      type: types[index % types.length],
      text: texts[index % texts.length],
      color: colors[index % colors.length],
      left: Math.round(Math.random() * 100),
      bottom: 8 + Math.round(Math.random() * 18),
      drift: Math.round((Math.random() * 170) - 85),
      lift: 180 + Math.round(Math.random() * 170),
      delay: Math.round(Math.random() * 320),
      duration: 1200 + Math.round(Math.random() * 1400),
      rotation: Math.round((Math.random() * 34) - 17),
      scale: 82 + Math.round(Math.random() * 42)
    }));
  }

  function createFarewellBurst(count) {
    const hasCount = count !== null && count !== undefined && count !== "";
    const normalized = hasCount ? normalizeCount(count) : null;

    return {
      label: normalized === null
        ? "Lời chào đã bay lên"
        : `Đã gửi lời chào #${formatGlobalCount(normalized)}`,
      pieces: generateFarewellPieces()
    };
  }

  function getCountApiBase() {
    const explicit = sanitizeText(window.DMS_COUNT_API_URL || "", 240);
    if (explicit) {
      return explicit.replace(/\/+$/, "");
    }

    const meta = document.querySelector("meta[name='dms-count-api']");
    return sanitizeText(meta?.content || "", 240).replace(/\/+$/, "");
  }

  function getFetch() {
    if (typeof window.fetch === "function") {
      return window.fetch.bind(window);
    }

    if (typeof fetch === "function") {
      return fetch;
    }

    return null;
  }

  async function requestGlobalCount(method = "GET") {
    const baseUrl = getCountApiBase();
    const fetcher = getFetch();

    if (!baseUrl || !fetcher) {
      throw new Error("count_api_unavailable");
    }

    const response = await fetcher(`${baseUrl}${COUNT_PATH}`, {
      method,
      headers: { Accept: "application/json" }
    });

    if (!response.ok) {
      throw new Error(`count_api_${response.status}`);
    }

    const data = await response.json();
    return normalizeCount(data?.count);
  }

  async function requestSharedMemories() {
    const baseUrl = getCountApiBase();
    const fetcher = getFetch();

    if (!baseUrl || !fetcher) {
      throw new Error("memory_api_unavailable");
    }

    const response = await fetcher(`${baseUrl}${MEMORY_PATH}`, {
      method: "GET",
      headers: { Accept: "application/json" }
    });

    if (!response.ok) {
      throw new Error(`memory_api_${response.status}`);
    }

    const data = await response.json();
    return normalizeMemoryEntries(data?.memories);
  }

  async function submitSharedMemory(input) {
    const baseUrl = getCountApiBase();
    const fetcher = getFetch();
    const entry = createMemoryEntry(input);

    if (!entry.message) {
      throw new Error("message_required");
    }

    if (!baseUrl || !fetcher) {
      throw new Error("memory_api_unavailable");
    }

    const response = await fetcher(`${baseUrl}${MEMORY_PATH}`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        name: entry.name,
        message: entry.message,
        mood: entry.mood
      })
    });

    if (!response.ok) {
      throw new Error(`memory_api_${response.status}`);
    }

    const data = await response.json();
    return normalizeMemoryEntries([data?.memory])[0];
  }

  function readMemories() {
    try {
      return normalizeMemoryEntries(JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"));
    } catch {
      return [];
    }
  }

  function saveMemories(entries) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MEMORY_LIMIT)));
  }

  function renderMemory(entry) {
    const article = document.createElement("article");
    article.className = "memory-card";
    article.dataset.memoryId = entry.id;

    const meta = document.createElement("div");
    meta.className = "memory-card__meta";

    const name = document.createElement("span");
    name.textContent = entry.name;

    const mood = document.createElement("span");
    mood.textContent = entry.moodLabel;

    const message = document.createElement("p");
    message.textContent = entry.message;

    meta.append(name, mood);
    article.append(meta, message);
    return article;
  }

  function renderMemories(list, entries) {
    list.replaceChildren();
    for (const entry of entries) {
      list.append(renderMemory(entry));
    }
  }

  function renderCount(elements, count, status, state = "ready") {
    if (!elements.total || !elements.status || !elements.panel) {
      return;
    }

    if (count !== null && count !== undefined) {
      elements.total.textContent = formatGlobalCount(count);
    }

    elements.status.textContent = status;
    elements.panel.dataset.state = state;
  }

  async function refreshGlobalCount(elements) {
    renderCount(elements, null, "Đang kết nối bộ đếm", "loading");

    try {
      const count = await requestGlobalCount("GET");
      renderCount(elements, count, "Đã kết nối bộ đếm", "ready");
      return count;
    } catch {
      renderCount(elements, null, "Đang chờ kết nối bộ đếm", "offline");
      return null;
    }
  }

  async function incrementGlobalCount(elements) {
    renderCount(elements, null, "Đang gửi lời chào", "loading");

    try {
      const count = await requestGlobalCount("POST");
      renderCount(elements, count, "Cảm ơn bạn đã gửi lời chào", "ready");
      return count;
    } catch {
      renderCount(elements, null, "Đã thả lời chào trên máy này", "offline");
      return null;
    }
  }

  function launchFarewell(layer, burst = createFarewellBurst(null)) {
    const toast = document.createElement("strong");
    toast.className = "farewell-toast";
    toast.textContent = burst.label;
    layer.append(toast);
    setTimeout(() => toast.remove(), 2200);

    for (const piece of burst.pieces) {
      const node = document.createElement("span");
      node.className = `farewell-piece farewell-${piece.type}`;
      node.style.left = `${piece.left}%`;
      node.style.bottom = `${piece.bottom}%`;
      node.style.color = piece.color;
      node.style.animationDelay = `${piece.delay}ms`;
      node.style.animationDuration = `${piece.duration}ms`;
      node.style.setProperty("--drift", `${piece.drift}px`);
      node.style.setProperty("--lift", `-${piece.lift}px`);
      node.style.setProperty("--turn", `${piece.rotation}deg`);
      node.style.setProperty("--scale", `${piece.scale / 100}`);

      if (piece.type === "note") {
        node.textContent = piece.text;
      }

      layer.append(node);
      setTimeout(() => node.remove(), piece.duration + piece.delay + 120);
    }
  }

  function init() {
    const form = document.querySelector("[data-memory-form]");
    const list = document.querySelector("[data-memory-list]");
    const farewellLayer = document.querySelector("[data-farewell-layer]");
    const lightsButton = document.querySelector("[data-action='toggle-lights']");
    const farewellButton = document.querySelector("[data-action='send-farewell']");
    const brandMark = document.querySelector(".brand-mark");
    const easterEgg = document.querySelector("[data-easter-egg]");
    const countElements = {
      panel: document.querySelector("[data-count-panel]"),
      total: document.querySelector("[data-total-count]"),
      status: document.querySelector("[data-count-status]")
    };

    if (!form || !list || !farewellLayer || !lightsButton || !farewellButton || !brandMark || !easterEgg) {
      return;
    }

    let entries = readMemories();
    let logoClicks = 0;
    renderMemories(list, entries);
    refreshGlobalCount(countElements);
    requestSharedMemories()
      .then((sharedEntries) => {
        entries = sharedEntries;
        renderMemories(list, entries);
      })
      .catch(() => {
        renderMemories(list, entries);
      });

    lightsButton.addEventListener("click", () => {
      const lit = document.body.classList.toggle("is-lit");
      lightsButton.setAttribute("aria-pressed", String(lit));
      lightsButton.querySelector("span:last-child").textContent = lit ? "Tắt bớt ánh đèn" : "Bật đèn kỷ niệm";
    });

    farewellButton.addEventListener("click", async () => {
      const count = await incrementGlobalCount(countElements);
      launchFarewell(farewellLayer, createFarewellBurst(count));
    });

    brandMark.addEventListener("click", () => {
      logoClicks += 1;
      if (logoClicks >= 5) {
        easterEgg.hidden = false;
      }
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const formData = new FormData(form);
      const input = {
        name: formData.get("name"),
        message: formData.get("message"),
        mood: formData.get("mood")
      };
      const entry = createMemoryEntry(input);

      if (!entry.message) {
        form.querySelector("textarea").focus();
        return;
      }

      try {
        const sharedEntry = await submitSharedMemory(input);
        entries = normalizeMemoryEntries([sharedEntry, ...entries]);
      } catch {
        entries = normalizeMemoryEntries([entry, ...entries]);
        saveMemories(entries);
      }

      renderMemories(list, entries);
      form.reset();
      launchFarewell(farewellLayer, createFarewellBurst(null));
    });
  }

  window.DMSClosedPage = {
    sanitizeText,
    createMemoryEntry,
    normalizeMemoryEntries,
    formatGlobalCount,
    generateFarewellPieces,
    createFarewellBurst,
    requestGlobalCount,
    requestSharedMemories,
    submitSharedMemory
  };

  document.addEventListener("DOMContentLoaded", init);
})();
