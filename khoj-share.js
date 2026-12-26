(function () {
  function getSiteUrl() {
    return window.location.href.split("#")[0];
  }

  function addShareButtons(root) {
    const cards = root.querySelectorAll("article, .card, .report-card, [data-report-id]");
    cards.forEach((card, idx) => {
      if (card.querySelector("[data-khoj-share-box]")) return;
      const text = (card.textContent || "").trim();
      if (text.length < 25) return;

      const titleLine = (card.querySelector("h2, h3, h4, strong") || {}).textContent || `রিপোর্ট #${idx + 1}`;
      const shareText = `Khoj BD: ${titleLine.trim()} — ${getSiteUrl()}`;

      const box = document.createElement("div");
      box.setAttribute("data-khoj-share-box", "1");
      box.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;";

      const wa = document.createElement("a");
      wa.href = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
      wa.target = "_blank";
      wa.rel = "noopener noreferrer";
      wa.textContent = "WhatsApp শেয়ার";
      wa.style.cssText =
        "padding:4px 10px;font-size:12px;border-radius:6px;border:1px solid #bbf7d0;background:#f0fdf4;color:#166534;text-decoration:none;";

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.textContent = "লিংক কপি";
      copyBtn.style.cssText =
        "padding:4px 10px;font-size:12px;border-radius:6px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;cursor:pointer;";
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(shareText);
          copyBtn.textContent = "কপি হয়েছে";
        } catch {
          copyBtn.textContent = getSiteUrl();
        }
      });

      box.append(wa, copyBtn);
      card.appendChild(box);
    });
  }

  function addQuickFilter() {
    if (document.getElementById("khoj-slot-2-filter")) return;
    const anchor = document.getElementById("khoj-slot-1-banner") || document.body.firstElementChild;
    if (!anchor) return;

    const bar = document.createElement("div");
    bar.id = "khoj-slot-2-filter";
    bar.style.cssText = "display:flex;gap:6px;flex-wrap:wrap;margin:8px 0;";

    const filters = [
      { label: "সব পোস্ট", key: "" },
      { label: "নিখোঁজ", key: "নিখোঁজ" },
      { label: "খুঁজে পাওয়া", key: "খুঁজে পাওয়া" },
    ];

    filters.forEach((f) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = f.label;
      btn.style.cssText =
        "padding:4px 10px;font-size:12px;border-radius:999px;border:1px solid #bfdbfe;background:#eff6ff;color:#1d4ed8;cursor:pointer;";
      btn.addEventListener("click", () => {
        const cards = document.querySelectorAll("article, .card, .report-card, [data-report-id]");
        cards.forEach((card) => {
          if (card.id === "khoj-slot-1-banner" || card.id === "khoj-slot-2-filter") return;
          const t = card.textContent || "";
          if (t.length < 25) return;
          card.style.display = !f.key || t.includes(f.key) ? "" : "none";
        });
      });
      bar.appendChild(btn);
    });

    anchor.insertAdjacentElement("afterend", bar);
  }

  function runSlot2() {
    addQuickFilter();
    addShareButtons(document.body);
  }

  document.addEventListener("DOMContentLoaded", () => {
    runSlot2();
    const obs = new MutationObserver(() => runSlot2());
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();
