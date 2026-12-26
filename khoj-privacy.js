(function () {
  const HELPLINE_TEXT =
    "জরুরি সহায়তা: ৯৯৯ | সতর্কতা: এটি একটি কমিউনিটি তথ্য প্ল্যাটফর্ম—যোগাযোগের আগে তথ্য যাচাই করুন।";

  const STORAGE_KEY_FLAGS = "khoj_bd_flagged_v1";

  function getFlaggedIds() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY_FLAGS) || "[]");
    } catch {
      return [];
    }
  }

  function saveFlaggedId(id) {
    const list = new Set(getFlaggedIds());
    list.add(String(id));
    localStorage.setItem(STORAGE_KEY_FLAGS, JSON.stringify([...list]));
  }

  function maskPhone(raw) {
    const digits = String(raw || "").replace(/\D/g, "");
    if (digits.length < 7) return raw;
    return digits.slice(0, 4) + "****" + digits.slice(-3);
  }

  function mountBanner() {
    if (document.getElementById("khoj-slot-1-banner")) return;
    const host = document.getElementById("slot-privacy") || document.body;
    const bar = document.createElement("div");
    bar.id = "khoj-slot-1-banner";
    bar.style.cssText =
      "margin:10px 0;padding:10px 12px;border-radius:10px;background:#fff8e6;border:1px solid #f0d58c;color:#4a3500;font-size:13px;line-height:1.5;";
    bar.textContent = HELPLINE_TEXT;

    if (host === document.body) {
      document.body.prepend(bar);
    } else {
      host.appendChild(bar);
    }
  }

  function enhancePhones(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const phoneRegex = /(\+?880\s?1\d{9}|01\d{9})/;
    const targets = [];

    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.parentElement) continue;
      if (node.parentElement.closest("[data-khoj-phone-ready]")) continue;
      if (phoneRegex.test(node.nodeValue)) {
        targets.push(node);
      }
    }

    targets.forEach((node) => {
      const match = node.nodeValue.match(phoneRegex);
      if (!match) return;
      const fullPhone = match[0];
      const parts = node.nodeValue.split(fullPhone);

      const wrap = document.createElement("span");
      wrap.setAttribute("data-khoj-phone-ready", "1");

      if (parts[0]) wrap.append(parts[0]);

      const span = document.createElement("span");
      span.textContent = maskPhone(fullPhone);
      span.style.fontWeight = "600";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "নম্বর দেখুন";
      btn.style.cssText =
        "margin-left:6px;padding:2px 8px;font-size:12px;border-radius:6px;border:1px solid #cbd5e1;background:#f8fafc;cursor:pointer;";

      let revealed = false;
      btn.addEventListener("click", async () => {
        if (!revealed) {
          span.textContent = fullPhone;
          btn.textContent = "কপি";
          revealed = true;
        } else {
          try {
            await navigator.clipboard.writeText(fullPhone);
            btn.textContent = "কপি হয়েছে";
          } catch {
            btn.textContent = fullPhone;
          }
        }
      });

      wrap.append(span, btn);
      if (parts.slice(1).join(fullPhone)) {
        wrap.append(parts.slice(1).join(fullPhone));
      }
      node.replaceWith(wrap);
    });
  }

  function enhanceCards(root) {
    const flagged = new Set(getFlaggedIds());
    const cards = root.querySelectorAll("article, .card, .report-card, [data-report-id]");

    cards.forEach((card, idx) => {
      if (card.querySelector("[data-khoj-flag-btn]")) return;
      if (!card.textContent || card.textContent.trim().length < 25) return;

      const reportId = card.getAttribute("data-report-id") || `card-${idx}`;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("data-khoj-flag-btn", "1");
      btn.textContent = flagged.has(String(reportId))
        ? "রিপোর্ট ফ্ল্যাগ করা হয়েছে"
        : "ভুল/স্প্যাম রিপোর্ট";
      btn.style.cssText =
        "margin-top:8px;padding:4px 10px;font-size:12px;border-radius:6px;border:1px solid #fecaca;background:#fef2f2;color:#991b1b;cursor:pointer;";

      btn.addEventListener("click", () => {
        const reason = prompt("কী সমস্যা? (যেমন: ভুয়া তথ্য, পুরনো ছবি, ভুল নম্বর)");
        if (!reason) return;
        saveFlaggedId(reportId);
        btn.textContent = "রিপোর্ট ফ্ল্যাগ করা হয়েছে";

        // ঐচ্ছিক: আগে থেকে window.khojSupabase থাকলে লগ পাঠাবে
        if (window.khojSupabase && typeof window.khojSupabase.from === "function") {
          window.khojSupabase
            .from("report_flags")
            .insert({ report_id: String(reportId), reason: reason.slice(0, 300) })
            .then(() => {});
        }
      });

      card.appendChild(btn);
    });
  }

  function runSlot1() {
    mountBanner();
    enhancePhones(document.body);
    enhanceCards(document.body);
  }

  document.addEventListener("DOMContentLoaded", () => {
    runSlot1();
    const observer = new MutationObserver(() => runSlot1());
    observer.observe(document.body, { childList: true, subtree: true });
  });
})();
