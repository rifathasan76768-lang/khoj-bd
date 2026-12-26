(function () {
  const STORAGE_KEY = "khoj_bd_reactions_v2";
  const REACTIONS = [
    { id: "like", emoji: "👍", label: "লাইক", bg: "#dbeafe", color: "#1d4ed8", border: "#60a5fa" },
    { id: "love", emoji: "❤️", label: "ভালোবাসা", bg: "#ffe4e6", color: "#be123c", border: "#fb7185" },
    { id: "sad", emoji: "😢", label: "কান্না", bg: "#fef3c7", color: "#b45309", border: "#fbbf24" },
    { id: "angry", emoji: "😡", label: "রাগ", bg: "#fee2e2", color: "#b91c1c", border: "#f87171" },
  ];

  let activePicker = null;

  function closePicker() {
    if (activePicker) {
      activePicker.remove();
      activePicker = null;
    }
  }

  document.addEventListener("click", (e) => {
    if (activePicker && !activePicker.contains(e.target) && !e.target.closest("[data-khoj-react-btn]")) {
      closePicker();
    }
  });

  function loadState() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch {
      return {};
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }

  function getCardKey(card, idx) {
    return (
      card.getAttribute("data-report-id") ||
      (card.querySelector("h2, h3, h4, strong") || {}).textContent?.trim() ||
      `card_${idx}`
    );
  }

  function getTotalCount(entry) {
    return REACTIONS.reduce((sum, r) => sum + (entry.counts[r.id] || 0), 0);
  }

  function getSiteUrl() {
    return window.location.href.split("#")[0];
  }

  function openPicker(anchorBtn, entry, onSelect) {
    closePicker();

    const popup = document.createElement("div");
    popup.setAttribute("data-khoj-picker", "1");
    popup.style.cssText =
      "position:fixed;z-index:99999;display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:999px;background:#ffffff;border:1px solid #cbd5e1;box-shadow:0 10px 25px rgba(15,23,42,0.18);user-select:none;-webkit-user-select:none;";

    REACTIONS.forEach((r) => {
      const item = document.createElement("button");
      item.type = "button";
      item.textContent = r.emoji;
      item.title = r.label;
      item.style.cssText =
        "width:38px;height:38px;border:none;border-radius:999px;background:" +
        (entry.picked === r.id ? r.bg : "transparent") +
        ";font-size:21px;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:transform .14s ease;";

      item.addEventListener("pointerenter", () => {
        item.style.transform = "scale(1.28) translateY(-3px)";
      });
      item.addEventListener("pointerleave", () => {
        item.style.transform = "scale(1)";
      });

      const pick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        onSelect(r.id);
        closePicker();
      };
      item.addEventListener("click", pick);
      item.addEventListener("touchend", pick, { passive: false });
      popup.appendChild(item);
    });

    document.body.appendChild(popup);
    activePicker = popup;

    const rect = anchorBtn.getBoundingClientRect();
    const popRect = popup.getBoundingClientRect();
    const left = Math.max(10, Math.min(window.innerWidth - popRect.width - 10, rect.left));
    const top = Math.max(10, rect.top - popRect.height - 8);
    popup.style.left = `${left}px`;
    popup.style.top = `${top}px`;
  }

  function renderBar(card, idx, state) {
    if (card.querySelector("[data-khoj-fb-bar]")) return;
    const text = (card.textContent || "").trim();
    if (text.length < 25) return;

    const key = getCardKey(card, idx);
    if (!state[key]) {
      state[key] = { counts: { like: 0, love: 0, sad: 0, angry: 0 }, picked: null };
    }

    const titleLine =
      (card.querySelector("h2, h3, h4, strong") || {}).textContent?.trim() ||
      `রিপোর্ট #${idx + 1}`;
    const shareText = `Khoj BD: ${titleLine} — ${getSiteUrl()}`;

    const bar = document.createElement("div");
    bar.setAttribute("data-khoj-fb-bar", "1");
    bar.style.cssText =
      "display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:10px;padding-top:8px;border-top:1px solid #e2e8f0;";

    const reactBtn = document.createElement("button");
    reactBtn.type = "button";
    reactBtn.setAttribute("data-khoj-react-btn", "1");
    reactBtn.style.cssText =
      "display:inline-flex;align-items:center;gap:6px;padding:6px 12px;font-size:13px;border-radius:999px;border:1px solid #cbd5e1;background:#f8fafc;color:#334155;cursor:pointer;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:manipulation;";

    function paintReactBtn() {
      const entry = state[key];
      const total = getTotalCount(entry);
      const current = REACTIONS.find((r) => r.id === entry.picked) || REACTIONS[0];
      const labelText = entry.picked ? current.label : "রিঅ্যাকশন";
      reactBtn.textContent = total > 0 ? `${current.emoji} ${labelText} · ${total}` : `${current.emoji} ${labelText}`;

      if (entry.picked) {
        reactBtn.style.background = current.bg;
        reactBtn.style.color = current.color;
        reactBtn.style.borderColor = current.border;
        reactBtn.style.fontWeight = "700";
      } else {
        reactBtn.style.background = "#f8fafc";
        reactBtn.style.color = "#334155";
        reactBtn.style.borderColor = "#cbd5e1";
        reactBtn.style.fontWeight = "600";
      }
    }

    function applyReaction(id) {
      const entry = state[key];
      if (entry.picked === id) {
        entry.counts[id] = Math.max(0, (entry.counts[id] || 0) - 1);
        entry.picked = null;
      } else {
        if (entry.picked) {
          entry.counts[entry.picked] = Math.max(0, (entry.counts[entry.picked] || 0) - 1);
        }
        entry.counts[id] = (entry.counts[id] || 0) + 1;
        entry.picked = id;
      }
      saveState(state);
      paintReactBtn();
    }

    let pressTimer = null;
    let longPressed = false;

    reactBtn.addEventListener("pointerdown", (e) => {
      if (e.button === 2) return;
      longPressed = false;
      pressTimer = setTimeout(() => {
        longPressed = true;
        openPicker(reactBtn, state[key], applyReaction);
      }, 420);
    });

    const clearTimer = () => {
      if (pressTimer) {
        clearTimeout(pressTimer);
        pressTimer = null;
      }
    };

    reactBtn.addEventListener("pointerup", clearTimer);
    reactBtn.addEventListener("pointercancel", clearTimer);
    reactBtn.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      clearTimer();
      longPressed = true;
      openPicker(reactBtn, state[key], applyReaction);
    });

    reactBtn.addEventListener("click", (e) => {
      e.preventDefault();
      if (longPressed) {
        longPressed = false;
        return;
      }
      applyReaction(state[key].picked || "like");
    });

    const right = document.createElement("div");
    right.style.cssText = "display:flex;align-items:center;gap:6px;flex-wrap:wrap;";

    const wa = document.createElement("a");
    wa.href = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    wa.target = "_blank";
    wa.rel = "noopener noreferrer";
    wa.textContent = "WhatsApp";
    wa.style.cssText =
      "padding:6px 10px;font-size:12px;border-radius:8px;border:1px solid #86efac;background:#f0fdf4;color:#166534;text-decoration:none;font-weight:600;";

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.textContent = "শেয়ার/কপি";
    copyBtn.style.cssText =
      "padding:6px 10px;font-size:12px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;cursor:pointer;font-weight:600;";
    copyBtn.addEventListener("click", async () => {
      try {
        if (navigator.share) {
          await navigator.share({ title: "Khoj BD", text: shareText, url: getSiteUrl() });
        } else {
          await navigator.clipboard.writeText(shareText);
        }
        copyBtn.textContent = "হয়েছে";
      } catch {
        try {
          await navigator.clipboard.writeText(shareText);
          copyBtn.textContent = "কপি হয়েছে";
        } catch {
          copyBtn.textContent = "লিংক প্রস্তুত";
        }
      }
    });

    right.append(wa, copyBtn);
    paintReactBtn();
    bar.append(reactBtn, right);
    card.appendChild(bar);
  }

  function run() {
    const state = loadState();
    const cards = document.querySelectorAll("article, .card, .report-card, [data-report-id]");
    cards.forEach((card, idx) => renderBar(card, idx, state));
  }

  document.addEventListener("DOMContentLoaded", () => {
    run();
    const obs = new MutationObserver(() => run());
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();
