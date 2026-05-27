(function () {
  const STORAGE_KEY = "chillwithdms.localMemories";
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

  function generateConfettiPieces(count = 34) {
    const palette = ["#f2b750", "#ffe0a0", "#a9322f", "#327a65", "#fffaf1"];
    return Array.from({ length: count }, (_, index) => ({
      id: `confetti-${Date.now()}-${index}`,
      left: Math.round(Math.random() * 100),
      drift: Math.round((Math.random() * 140) - 70),
      delay: Math.round(Math.random() * 350),
      duration: 900 + Math.round(Math.random() * 900),
      color: palette[index % palette.length]
    }));
  }

  function readMemories() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]").slice(0, 8);
    } catch {
      return [];
    }
  }

  function saveMemories(entries) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, 8)));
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

  function launchConfetti(layer) {
    const pieces = generateConfettiPieces();
    for (const piece of pieces) {
      const node = document.createElement("span");
      node.className = "confetti-piece";
      node.style.left = `${piece.left}%`;
      node.style.background = piece.color;
      node.style.animationDelay = `${piece.delay}ms`;
      node.style.animationDuration = `${piece.duration}ms`;
      node.style.setProperty("--drift", `${piece.drift}px`);
      layer.append(node);
      setTimeout(() => node.remove(), piece.duration + piece.delay + 80);
    }
  }

  function init() {
    const form = document.querySelector("[data-memory-form]");
    const list = document.querySelector("[data-memory-list]");
    const confettiLayer = document.querySelector("[data-confetti-layer]");
    const lightsButton = document.querySelector("[data-action='toggle-lights']");
    const confettiButton = document.querySelector("[data-action='send-confetti']");
    const brandMark = document.querySelector(".brand-mark");
    const easterEgg = document.querySelector("[data-easter-egg]");

    if (!form || !list || !confettiLayer || !lightsButton || !confettiButton || !brandMark || !easterEgg) {
      return;
    }

    let entries = readMemories();
    let logoClicks = 0;
    renderMemories(list, entries);

    lightsButton.addEventListener("click", () => {
      const lit = document.body.classList.toggle("is-lit");
      lightsButton.setAttribute("aria-pressed", String(lit));
      lightsButton.querySelector("span:last-child").textContent = lit ? "Tắt bớt ánh đèn" : "Bật đèn kỷ niệm";
    });

    confettiButton.addEventListener("click", () => {
      launchConfetti(confettiLayer);
    });

    brandMark.addEventListener("click", () => {
      logoClicks += 1;
      if (logoClicks >= 5) {
        easterEgg.hidden = false;
      }
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const formData = new FormData(form);
      const entry = createMemoryEntry({
        name: formData.get("name"),
        message: formData.get("message"),
        mood: formData.get("mood")
      });

      if (!entry.message) {
        form.querySelector("textarea").focus();
        return;
      }

      entries = [entry, ...entries].slice(0, 8);
      saveMemories(entries);
      renderMemories(list, entries);
      form.reset();
      launchConfetti(confettiLayer);
    });
  }

  window.DMSClosedPage = {
    sanitizeText,
    createMemoryEntry,
    generateConfettiPieces
  };

  document.addEventListener("DOMContentLoaded", init);
})();
