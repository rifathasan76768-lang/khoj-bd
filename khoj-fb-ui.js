(function () {
  const SUPABASE_URL = window.SUPABASE_URL || "https://fjmpvnzhtysaszeoqlgp.supabase.co";
  const SUPABASE_ANON_KEY = window.SUPABASE_ANON_KEY || "YOUR_SUPABASE_ANON_KEY";
  const REACTION_KEY = "khoj_bd_fb_ui_reactions_v1";
  const COMMENT_CACHE_KEY = "khoj_bd_fb_ui_comments_v1";

  const REACTIONS = [
    { id: "like", emoji: "👍", label: "লাইক", color: "#0866ff", bg: "#e7f3ff" },
    { id: "love", emoji: "❤️", label: "ভালোবাসা", color: "#e41e3f", bg: "#ffeef2" },
    { id: "sad", emoji: "😢", label: "কান্না", color: "#f7b928", bg: "#fff9e6" },
    { id: "angry", emoji: "😡", label: "রাগ", color: "#e9710f", bg: "#fff2e8" },
  ];

  let activePicker = null;

  function injectStyles() {
    if (document.getElementById("khoj-fb-ui-style")) return;
    const style = document.createElement("style");
    style.id = "khoj-fb-ui-style";
    style.textContent = `
      [data-khoj-fb-bar], .kfb-wrap, .kc-trigger { display: none !important; }
      .kfb-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-top: 10px;
        padding: 8px 4px;
        border-top: 1px solid #e4e6eb;
        font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
        color: #65676b;
      }
      .kfb-left {
        display: flex;
        align-items: center;
        gap: 14px;
        min-width: 0;
        flex-wrap: nowrap;
      }
      .kfb-action {
        appearance: none;
        border: none;
        background: transparent;
        color: #65676b;
        font-size: 13.5px;
        font-weight: 600;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 5px 6px;
        border-radius: 6px;
        cursor: pointer;
        user-select: none;
        -webkit-user-select: none;
        -webkit-touch-callout: none;
        touch-action: manipulation;
        white-space: nowrap;
      }
      .kfb-action:hover { background: #f0f2f5; }
      .kfb-action svg { width: 18px; height: 18px; flex: 0 0 auto; }
      .kfb-cluster {
        display: inline-flex;
        align-items: center;
        flex-shrink: 0;
        padding-left: 4px;
      }
      .kfb-badge {
        width: 20px;
        height: 20px;
        border-radius: 999px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        margin-left: -5px;
        border: 2px solid #ffffff;
        box-shadow: 0 1px 2px rgba(0,0,0,.15);
      }
      .kfb-badge:first-child { margin-left: 0; }
      .kfb-picker {
        position: fixed;
        z-index: 99999;
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 6px 10px;
        background: #ffffff;
        border: 1px solid #dadde1;
        border-radius: 999px;
        box-shadow: 0 12px 28px rgba(0,0,0,.18);
        user-select: none;
        -webkit-user-select: none;
      }
      .kfb-pick {
        width: 38px;
        height: 38px;
        border: none;
        background: transparent;
        border-radius: 999px;
        font-size: 21px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: transform .14s ease, background .14s ease;
      }
      .kfb-pick:hover, .kfb-pick.active {
        transform: scale(1.26) translateY(-3px);
        background: #f0f2f5;
      }
      .kfb-comments {
        margin-top: 8px;
        padding: 10px;
        border-radius: 10px;
        background: #f0f2f5;
        font-family: system-ui, -apple-system, sans-serif;
      }
      .kfb-clist {
        display: flex;
        flex-direction: column;
        gap: 6px;
        max-height: 210px;
        overflow-y: auto;
        margin-bottom: 8px;
      }
      .kfb-citem {
        background: #ffffff;
        border-radius: 12px;
        padding: 7px 10px;
      }
      .kfb-cmeta {
        display: flex;
        justify-content: space-between;
        font-size: 11px;
        color: #65676b;
        margin-bottom: 2px;
      }
      .kfb-cbody {
        font-size: 13px;
        color: #050505;
        white-space: pre-wrap;
        word-break: break-word;
      }
      .kfb-cform {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .kfb-cinput, .kfb-ctext {
        width: 100%;
        box-sizing: border-box;
        border: 1px solid #ccd0d5;
        border-radius: 10px;
        padding: 7px 10px;
        font-size: 13px;
        background: #ffffff;
        color: #050505;
      }
      .kfb-cfoot {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
      }
      .kfb-cstatus { font-size: 11px; color: #65676b; }
      .kfb-cbtn {
        border: none;
        background: #0866ff;
        color: #ffffff;
        font-size: 12px;
        font-weight: 600;
        padding: 6px 12px;
        border-radius: 8px;
        cursor: pointer;
      }
      .kfb-toast {
        position: fixed;
        left: 50%;
        bottom: 20px;
        transform: translateX(-50%);
        z-index: 100000;
        background: #1c1e21;
        color: #fff;
        padding: 8px 14px;
        border-radius: 999px;
        font-size: 13px;
      }
    `;
    document.head.appendChild(style);
  }

  function svgThumb() {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 11v10H4a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1h3zm0 0 3.2-7.2A2 2 0 0 1 12 2.7l.7.3a2 2 0 0 1 1.1 2.2L13 9h6.2a2 2 0 0 1 2 2.3l-1.2 8A2 2 0 0 1 18 21H7"/></svg>`;
  }
  function svgComment() {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.4 8.4 0 0 1-8.4 8.4 8.3 8.3 0 0 1-3.8-.9L3 21l2-5.4a8.4 8.4 0 1 1 16-4.1z"/></svg>`;
  }
  function svgShare() {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 17v-3c-5.5 0-9.2 1.7-12 5 1-6.2 4.8-10 12-10V7l7 5-7 5z"/></svg>`;
  }
  function svgBookmark(saved) {
    return `<svg viewBox="0 0 24 24" fill="${saved ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/></svg>`;
  }

  function closePicker() {
    if (activePicker) {
      activePicker.remove();
      activePicker = null;
    }
  }

  function toast(msg) {
    const old = document.querySelector(".kfb-toast");
    if (old) old.remove();
    const el = document.createElement("div");
    el.className = "kfb-toast";
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1700);
  }

  document.addEventListener("click", (e) => {
    if (activePicker && !activePicker.contains(e.target) && !e.target.closest("[data-kfb-like]")) {
      closePicker();
    }
  });

  function readJson(key) {
    try { return JSON.parse(localStorage.getItem(key) || "{}"); } catch { return {}; }
  }
  function writeJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  function getKey(card, idx) {
    return card.getAttribute("data-report-id") ||
      (card.querySelector("h2, h3, h4, strong") || {}).textContent?.trim() ||
      `post_${idx}`;
  }

  function getUrl(card, idx) {
    const base = window.location.href.split("#")[0];
    const id = card.getAttribute("data-report-id");
    return id ? `${base}#report-${encodeURIComponent(id)}` : `${base}#report-${idx + 1}`;
  }

  function hasKey() {
    return SUPABASE_ANON_KEY && SUPABASE_ANON_KEY !== "YOUR_SUPABASE_ANON_KEY";
  }

  async function loadComments(key) {
    if (!hasKey()) return readJson(COMMENT_CACHE_KEY)[key] || [];
    const url = `${SUPABASE_URL}/rest/v1/report_comments?report_key=eq.${encodeURIComponent(key)}&order=created_at.asc&select=id,author_name,body,created_at`;
    const res = await fetch(url, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    });
    if (!res.ok) throw new Error("load failed");
    const rows = await res.json();
    const cache = readJson(COMMENT_CACHE_KEY);
    cache[key] = rows;
    writeJson(COMMENT_CACHE_KEY, cache);
    return rows;
  }

  async function saveComment(key, name, body) {
    const cleanName = (name || "অতিথি").trim().slice(0, 40) || "অতিথি";
    const cleanBody = body.trim().slice(0, 1000);
    if (!hasKey()) {
      const cache = readJson(COMMENT_CACHE_KEY);
      const row = { id: String(Date.now()), author_name: cleanName, body: cleanBody, created_at: new Date().toISOString() };
      cache[key] = [...(cache[key] || []), row];
      writeJson(COMMENT_CACHE_KEY, cache);
      return row;
    }
    const res = await fetch(`${SUPABASE_URL}/rest/v1/report_comments`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({ report_key: key, author_name: cleanName, body: cleanBody }),
    });
    if (!res.ok) throw new Error("save failed");
    const rows = await res.json();
    return rows[0];
  }

  function openPicker(anchor, entry, onPick) {
    closePicker();
    const pop = document.createElement("div");
    pop.className = "kfb-picker";
    REACTIONS.forEach((r) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "kfb-pick" + (entry.picked === r.id ? " active" : "");
      btn.textContent = r.emoji;
      btn.title = r.label;
      const pick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        onPick(r.id);
        closePicker();
      };
      btn.addEventListener("click", pick);
      btn.addEventListener("touchend", pick, { passive: false });
      pop.appendChild(btn);
    });
    document.body.appendChild(pop);
    activePicker = pop;
    const rect = anchor.getBoundingClientRect();
    const pRect = pop.getBoundingClientRect();
    pop.style.left = `${Math.max(8, Math.min(window.innerWidth - pRect.width - 8, rect.left))}px`;
    pop.style.top = `${Math.max(8, rect.top - pRect.height - 8)}px`;
  }

  function mount(card, idx, state) {
    if (card.querySelector(".kfb-bar")) return;
    if ((card.textContent || "").trim().length < 25) return;

    const key = getKey(card, idx);
    if (!state[key]) {
      state[key] = { counts: { like: 0, love: 0, sad: 0, angry: 0 }, picked: null, shares: 0, comments: 0, saved: false };
    }
    const entry = state[key];
    const title = (card.querySelector("h2, h3, h4, strong") || {}).textContent?.trim() || `রিপোর্ট #${idx + 1}`;
    const url = getUrl(card, idx);

    const bar = document.createElement("div");
    bar.className = "kfb-bar";

    const left = document.createElement("div");
    left.className = "kfb-left";

    const likeBtn = document.createElement("button");
    likeBtn.type = "button";
    likeBtn.className = "kfb-action";
    likeBtn.setAttribute("data-kfb-like", "1");

    const commentBtn = document.createElement("button");
    commentBtn.type = "button";
    commentBtn.className = "kfb-action";

    const shareBtn = document.createElement("button");
    shareBtn.type = "button";
    shareBtn.className = "kfb-action";

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "kfb-action";

    const cluster = document.createElement("div");
    cluster.className = "kfb-cluster";

    const box = document.createElement("div");
    box.className = "kfb-comments";
    box.style.display = "none";
    const list = document.createElement("div");
    list.className = "kfb-clist";
    const form = document.createElement("form");
    form.className = "kfb-cform";
    const nameIn = document.createElement("input");
    nameIn.className = "kfb-cinput";
    nameIn.placeholder = "আপনার নাম (ঐচ্ছিক)";
    const textIn = document.createElement("textarea");
    textIn.className = "kfb-ctext";
    textIn.rows = 2;
    textIn.placeholder = "কমেন্ট বা তথ্য লিখুন...";
    textIn.required = true;
    const foot = document.createElement("div");
    foot.className = "kfb-cfoot";
    const status = document.createElement("span");
    status.className = "kfb-cstatus";
    status.textContent = hasKey() ? "Supabase যুক্ত" : "লোকাল মোড";
    const send = document.createElement("button");
    send.type = "submit";
    send.className = "kfb-cbtn";
    send.textContent = "পোস্ট";
    foot.append(status, send);
    form.append(nameIn, textIn, foot);
    box.append(list, form);

    function paint() {
      const pickedObj = REACTIONS.find((r) => r.id === entry.picked);
      likeBtn.innerHTML = pickedObj
        ? `<span style="font-size:17px">${pickedObj.emoji}</span><span>${pickedObj.label}</span>`
        : `${svgThumb()}<span>লাইক</span>`;
      likeBtn.style.color = pickedObj ? pickedObj.color : "#65676b";

      const cachedComments = (readJson(COMMENT_CACHE_KEY)[key] || []).length;
      const cCount = Math.max(entry.comments || 0, cachedComments);
      commentBtn.innerHTML = `${svgComment()}<span>${cCount > 0 ? cCount : "কমেন্ট"}</span>`;

      shareBtn.innerHTML = `${svgShare()}<span>${entry.shares > 0 ? entry.shares : "শেয়ার"}</span>`;
      saveBtn.innerHTML = svgBookmark(!!entry.saved);
      saveBtn.style.color = entry.saved ? "#0866ff" : "#65676b";

      cluster.innerHTML = "";
      const activeList = REACTIONS.filter((r) => (entry.counts[r.id] || 0) > 0)
        .sort((a, b) => (entry.counts[b.id] || 0) - (entry.counts[a.id] || 0))
        .slice(0, 3);
      const showList = activeList.length ? activeList : [REACTIONS[0], REACTIONS[1], REACTIONS[2]];
      showList.forEach((r) => {
        const badge = document.createElement("span");
        badge.className = "kfb-badge";
        badge.style.background = r.bg;
        badge.textContent = r.emoji;
        cluster.appendChild(badge);
      });
    }

    function applyReaction(id) {
      if (entry.picked === id) {
        entry.counts[id] = Math.max(0, (entry.counts[id] || 0) - 1);
        entry.picked = null;
      } else {
        if (entry.picked) entry.counts[entry.picked] = Math.max(0, (entry.counts[entry.picked] || 0) - 1);
        entry.counts[id] = (entry.counts[id] || 0) + 1;
        entry.picked = id;
      }
      writeJson(REACTION_KEY, state);
      paint();
    }

    let timer = null;
    let longPressed = false;
    likeBtn.addEventListener("pointerdown", (e) => {
      if (e.button === 2) return;
      longPressed = false;
      timer = setTimeout(() => {
        longPressed = true;
        openPicker(likeBtn, entry, applyReaction);
      }, 420);
    });
    const clear = () => { if (timer) { clearTimeout(timer); timer = null; } };
    likeBtn.addEventListener("pointerup", clear);
    likeBtn.addEventListener("pointercancel", clear);
    likeBtn.addEventListener("contextmenu", (e) => { e.preventDefault(); clear(); longPressed = true; openPicker(likeBtn, entry, applyReaction); });
    likeBtn.addEventListener("click", (e) => {
      e.preventDefault();
      if (longPressed) { longPressed = false; return; }
      applyReaction(entry.picked || "like");
    });

    let loaded = false;
    commentBtn.addEventListener("click", async () => {
      const open = box.style.display === "none";
      box.style.display = open ? "block" : "none";
      if (open && !loaded) {
        status.textContent = "লোড হচ্ছে...";
        try {
          const rows = await loadComments(key);
          entry.comments = rows.length;
          writeJson(REACTION_KEY, state);
          list.innerHTML = rows.length
            ? rows.map((r) => `<div class="kfb-citem"><div class="kfb-cmeta"><strong>${r.author_name || "অতিথি"}</strong><span></span></div><div class="kfb-cbody">${r.body}</div></div>`).join("")
            : `<div class="kfb-cstatus">এখনো কোনো কমেন্ট নেই।</div>`;
          status.textContent = hasKey() ? "সবার জন্য লাইভ" : "লোকাল মোড";
          loaded = true;
          paint();
        } catch {
          status.textContent = "লোড হয়নি";
        }
      }
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const body = textIn.value.trim();
      if (!body) return;
      send.disabled = true;
      try {
        await saveComment(key, nameIn.value, body);
        textIn.value = "";
        const rows = await loadComments(key);
        entry.comments = rows.length;
        writeJson(REACTION_KEY, state);
        list.innerHTML = rows.map((r) => `<div class="kfb-citem"><div class="kfb-cmeta"><strong>${r.author_name || "অতিথি"}</strong><span></span></div><div class="kfb-cbody">${r.body}</div></div>`).join("");
        status.textContent = "কমেন্ট যুক্ত হয়েছে";
        paint();
      } catch {
        status.textContent = "সেভ হয়নি";
      } finally {
        send.disabled = false;
      }
    });

    shareBtn.addEventListener("click", async () => {
      const text = `Khoj BD: ${title} — ${url}`;
      entry.shares = (entry.shares || 0) + 1;
      writeJson(REACTION_KEY, state);
      paint();
      if (navigator.share) {
        try { await navigator.share({ title: "Khoj BD", text, url }); return; } catch {}
      }
      try { await navigator.clipboard.writeText(url); toast("লিংক কপি হয়েছে"); } catch {}
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    });

    saveBtn.addEventListener("click", async () => {
      entry.saved = !entry.saved;
      writeJson(REACTION_KEY, state);
      paint();
      if (entry.saved) {
        try { await navigator.clipboard.writeText(url); } catch {}
        toast("সেভ ও লিংক কপি হয়েছে");
      }
    });

    left.append(likeBtn, commentBtn, shareBtn, saveBtn);
    bar.append(left, cluster);
    card.appendChild(bar);
    card.appendChild(box);
    paint();
  }

  function run() {
    injectStyles();
    const state = readJson(REACTION_KEY);
    document.querySelectorAll("article, .card, .report-card, [data-report-id]").forEach((card, idx) => mount(card, idx, state));
  }

  document.addEventListener("DOMContentLoaded", () => {
    run();
    new MutationObserver(run).observe(document.body, { childList: true, subtree: true });
  });
})();
