(function () {
  const SUPABASE_URL = window.SUPABASE_URL || "https://fjmpvnzhtysaszeoqlgp.supabase.co";
  const SUPABASE_ANON_KEY = window.SUPABASE_ANON_KEY || "YOUR_SUPABASE_ANON_KEY";
  const REPORTS_TABLE = window.KHOJ_REPORTS_TABLE || "reports";
  const STORAGE_BUCKET = window.KHOJ_STORAGE_BUCKET || "report-images";

  const BANNER_QUOTE = "দূরত্ব ঘুচে যাক, সত্য হোক প্রতিটি মায়ের প্রার্থনা—ফিরে আসুক আপনজন।";
  const SHARE_QUOTE = "আপনার একটুখানি নজর আর একটি শেয়ারই ফিরিয়ে দিতে পারে হারানো সন্তানকে।";

  const STORE_KEY = "khoj_bd_all_in_one_v1";
  const COMMENT_CACHE_KEY = "khoj_bd_all_in_one_comments_v1";

  const REACTIONS = [
    { id: "like", emoji: "👍", label: "লাইক", color: "#0866ff", bg: "#e7f3ff" },
    { id: "love", emoji: "❤️", label: "ভালোবাসা", color: "#e41e3f", bg: "#ffeef2" },
    { id: "sad", emoji: "😢", label: "কান্না", color: "#f7b928", bg: "#fff9e6" },
    { id: "angry", emoji: "😡", label: "রাগ", color: "#e9710f", bg: "#fff2e8" },
  ];

  let activePicker = null;
  let activeShare = null;
  let activeMenu = null;
  let authState = { user: null, accessToken: null, isAdmin: false, loaded: false };

  function hasKey() {
    return SUPABASE_ANON_KEY && SUPABASE_ANON_KEY !== "YOUR_SUPABASE_ANON_KEY";
  }

  function readJson(key) {
    try { return JSON.parse(localStorage.getItem(key) || "{}"); } catch { return {}; }
  }
  function writeJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function toast(msg) {
    const old = document.querySelector(".kaio-toast");
    if (old) old.remove();
    const el = document.createElement("div");
    el.className = "kaio-toast";
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2000);
  }

  function closeAllPopups(except) {
    if (except !== "picker" && activePicker) { activePicker.remove(); activePicker = null; }
    if (except !== "share" && activeShare) { activeShare.remove(); activeShare = null; }
    if (except !== "menu" && activeMenu) { activeMenu.remove(); activeMenu = null; }
  }

  function injectStyles() {
    if (document.getElementById("khoj-all-in-one-style")) return;
    const style = document.createElement("style");
    style.id = "khoj-all-in-one-style";
    style.textContent = `
      [data-khoj-fb-bar], .kfb-wrap, .kc-trigger { display: none !important; }
      .kaio-quote-banner {
        margin: 10px 0;
        padding: 12px 14px;
        border-radius: 12px;
        background: #eaf1f8;
        color: #1e293b;
        font-size: 14px;
        font-weight: 500;
        line-height: 1.5;
        border: 1px solid #d5e2f0;
      }
      .kaio-card-rel { position: relative; }
      .kaio-dots {
        position: absolute; top: 10px; right: 10px; z-index: 25;
        width: 34px; height: 34px; border: none; border-radius: 999px;
        background: rgba(255,255,255,0.92); color: #050505;
        font-size: 18px; font-weight: 700; cursor: pointer;
        display: flex; align-items: center; justify-content: center;
        box-shadow: 0 2px 8px rgba(0,0,0,.16);
      }
      .kaio-bar {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        margin-top: 10px; padding: 8px 4px; border-top: 1px solid #e4e6eb;
        font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      }
      .kaio-left { display: flex; align-items: center; gap: 10px; flex-wrap: nowrap; min-width: 0; }
      .kaio-btn {
        appearance: none; border: none; background: transparent; color: #65676b;
        font-size: 13px; font-weight: 600; padding: 6px 7px; border-radius: 8px;
        display: inline-flex; align-items: center; gap: 5px; cursor: pointer; white-space: nowrap;
        user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; touch-action: manipulation;
      }
      .kaio-btn:hover { background: #f0f2f5; }
      .kaio-cluster { display: inline-flex; align-items: center; flex-shrink: 0; }
      .kaio-badge {
        width: 20px; height: 20px; border-radius: 999px; font-size: 12px;
        display: inline-flex; align-items: center; justify-content: center;
        margin-left: -5px; border: 2px solid #fff; box-shadow: 0 1px 2px rgba(0,0,0,.15);
      }
      .kaio-badge:first-child { margin-left: 0; }
      .kaio-picker {
        position: fixed; z-index: 99999; display: flex; align-items: center; gap: 6px;
        padding: 6px 10px; background: #fff; border: 1px solid #dadde1; border-radius: 999px;
        box-shadow: 0 12px 28px rgba(0,0,0,.2);
      }
      .kaio-pick {
        width: 40px; height: 40px; border: none; background: transparent; border-radius: 999px;
        font-size: 22px; cursor: pointer; transition: transform .14s ease;
      }
      .kaio-pick:hover, .kaio-pick.active { transform: scale(1.25) translateY(-3px); background: #f0f2f5; }
      .kaio-backdrop {
        position: fixed; inset: 0; z-index: 100000; background: rgba(15,23,42,.42);
        display: flex; align-items: flex-end; justify-content: center; padding: 12px;
      }
      .kaio-sheet {
        width: 100%; max-width: 430px; background: #fff; border-radius: 18px; padding: 14px;
        box-shadow: 0 18px 42px rgba(0,0,0,.28); font-family: system-ui, -apple-system, sans-serif;
      }
      .kaio-sheet-head { font-size: 15px; font-weight: 700; color: #0f172a; margin-bottom: 6px; }
      .kaio-sheet-quote {
        background: #f1f5f9; border-radius: 10px; padding: 9px 11px; font-size: 12.5px;
        color: #334155; margin-bottom: 10px; line-height: 1.45;
      }
      .kaio-sheet-item {
        width: 100%; border: none; background: #f8fafc; color: #0f172a; border-radius: 12px;
        padding: 11px 12px; font-size: 14px; font-weight: 600; margin-bottom: 7px;
        display: flex; justify-content: space-between; align-items: center; cursor: pointer;
      }
      .kaio-sheet-item:hover { background: #e7f3ff; }
      .kaio-sheet-cancel {
        width: 100%; border: 1px solid #cbd5e1; background: #fff; color: #475569;
        border-radius: 12px; padding: 10px; font-size: 13px; font-weight: 600; cursor: pointer;
      }
      .kaio-menu {
        position: fixed; z-index: 100001; min-width: 185px; background: #fff;
        border: 1px solid #dadde1; border-radius: 12px; padding: 6px;
        box-shadow: 0 12px 28px rgba(0,0,0,.2);
      }
      .kaio-menu-item {
        width: 100%; border: none; background: transparent; color: #050505;
        font-size: 13.5px; font-weight: 600; padding: 9px 10px; border-radius: 8px;
        text-align: left; cursor: pointer; display: block;
      }
      .kaio-menu-item:hover { background: #f0f2f5; }
      .kaio-menu-item.danger { color: #dc2626; }
      .kaio-menu-item.danger:hover { background: #fef2f2; }
      .kaio-modal-bg {
        position: fixed; inset: 0; z-index: 100002; background: rgba(15,23,42,.5);
        display: flex; align-items: center; justify-content: center; padding: 14px;
      }
      .kaio-modal {
        width: 100%; max-width: 410px; background: #fff; border-radius: 14px; padding: 14px;
        box-shadow: 0 20px 44px rgba(0,0,0,.3);
      }
      .kaio-modal h4 { margin: 0 0 10px; font-size: 15px; color: #0f172a; }
      .kaio-modal label { display: block; font-size: 12px; font-weight: 600; color: #475569; margin: 8px 0 4px; }
      .kaio-modal textarea, .kaio-modal input {
        width: 100%; box-sizing: border-box; border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px 10px; font-size: 13px;
      }
      .kaio-modal-foot { display: flex; justify-content: flex-end; gap: 8px; margin-top: 12px; }
      .kaio-comments {
        margin-top: 8px; padding: 10px; border-radius: 10px; background: #f0f2f5;
      }
      .kaio-clist { display: flex; flex-direction: column; gap: 6px; max-height: 210px; overflow-y: auto; margin-bottom: 8px; }
      .kaio-citem { background: #fff; border-radius: 10px; padding: 7px 10px; }
      .kaio-cmeta { font-size: 11px; color: #65676b; margin-bottom: 2px; }
      .kaio-cbody { font-size: 13px; color: #050505; white-space: pre-wrap; word-break: break-word; }
      .kaio-cform { display: flex; flex-direction: column; gap: 6px; }
      .kaio-cinput, .kaio-ctext {
        width: 100%; box-sizing: border-box; border: 1px solid #ccd0d5; border-radius: 8px;
        padding: 7px 10px; font-size: 13px; background: #fff;
      }
      .kaio-cfoot { display: flex; justify-content: space-between; align-items: center; }
      .kaio-cbtn {
        border: none; background: #0866ff; color: #fff; border-radius: 8px;
        padding: 6px 12px; font-size: 12px; font-weight: 600; cursor: pointer;
      }
      .kaio-toast {
        position: fixed; left: 50%; bottom: 20px; transform: translateX(-50%);
        z-index: 100003; background: #1c1e21; color: #fff; padding: 8px 14px;
        border-radius: 999px; font-size: 13px;
      }
    `;
    document.head.appendChild(style);
  }

  function ensureQuoteBanner() {
    if (document.querySelector("[data-kaio-quote-banner]")) return;
    const firstCard = document.querySelector("article, .card, .report-card, [data-report-id]");
    if (!firstCard || !firstCard.parentNode) return;
    const banner = document.createElement("div");
    banner.className = "kaio-quote-banner";
    banner.setAttribute("data-kaio-quote-banner", "1");
    banner.textContent = BANNER_QUOTE;
    firstCard.parentNode.insertBefore(banner, firstCard);
  }

  async function loadAuth() {
    if (authState.loaded) return authState;
    authState.loaded = true;
    try {
      const raw = localStorage.getItem("khoj_sb_session") || localStorage.getItem("supabase.auth.token");
      const parsed = raw ? JSON.parse(raw) : null;
      const session = parsed?.currentSession || parsed?.session || parsed;
      const user = session?.user || null;
      const accessToken = session?.access_token || null;
      if (!user?.id || !accessToken || !hasKey()) return authState;

      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/app_admins?user_id=eq.${encodeURIComponent(user.id)}&select=user_id`,
        { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${accessToken}` } }
      );
      const rows = res.ok ? await res.json() : [];
      authState = { user, accessToken, isAdmin: Array.isArray(rows) && rows.length > 0, loaded: true };
    } catch {}
    return authState;
  }

  function canManageCard(card) {
    if (!authState.user) return false;
    if (authState.isAdmin) return true;
    const ownerId = card.getAttribute("data-owner-id") || card.getAttribute("data-user-id");
    return Boolean(ownerId && ownerId === authState.user.id);
  }

  function getReportKey(card, idx) {
    return card.getAttribute("data-report-id") ||
      (card.querySelector("h2, h3, h4, strong") || {}).textContent?.trim() ||
      `post_${idx}`;
  }

  function getShareUrl(card, idx) {
    const base = window.location.href.split("#")[0];
    const id = card.getAttribute("data-report-id");
    return id ? `${base}#report-${encodeURIComponent(id)}` : `${base}#report-${idx + 1}`;
  }

  function getPostDetails(card, idx) {
    const title = (card.querySelector("h2, h3, h4, strong") || {}).textContent?.trim() || `রিপোর্ট #${idx + 1}`;
    const snippet = (card.querySelector("p") || {}).textContent?.trim() || "";
    const url = getShareUrl(card, idx);
    const text =
      `Khoj BD: ${title}\n` +
      (snippet ? `${snippet.slice(0, 140)}\n` : "") +
      `${SHARE_QUOTE}\n` +
      `জরুরি প্রয়োজনে ৯৯৯। লিংক: ${url}`;
    return { title, url, text };
  }

  function openSharePopup(card, idx, onShared) {
    closeAllPopups("share");
    const info = getPostDetails(card, idx);

    const backdrop = document.createElement("div");
    backdrop.className = "kaio-backdrop";

    const sheet = document.createElement("div");
    sheet.className = "kaio-sheet";
    sheet.innerHTML = `
      <div class="kaio-sheet-head">পোস্ট শেয়ার করুন — ${escapeHtml(info.title)}</div>
      <div class="kaio-sheet-quote">${escapeHtml(SHARE_QUOTE)}</div>
    `;

    const addItem = (label, sub, action) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "kaio-sheet-item";
      btn.innerHTML = `<span>${label}</span><span style="font-size:11px;color:#64748b;">${sub}</span>`;
      btn.addEventListener("click", async () => {
        await action();
        closeAllPopups();
      });
      sheet.appendChild(btn);
    };

    addItem("📘 Facebook-এ শেয়ার", "ক্যাপশন কপি + ডায়ালগ", async () => {
      try { await navigator.clipboard.writeText(info.text); } catch {}
      onShared?.();
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(info.url)}`, "_blank", "noopener,noreferrer");
      toast("ক্যাপশন কপি হয়েছে—ফেসবুকে পেস্ট করুন");
    });

    addItem("💬 WhatsApp-এ পাঠান", "তথ্য ও উক্তিসহ", async () => {
      onShared?.();
      window.open(`https://wa.me/?text=${encodeURIComponent(info.text)}`, "_blank", "noopener,noreferrer");
    });

    addItem("🔗 লিংক ও ক্যাপশন কপি", "ক্লিপবোর্ডে সেভ", async () => {
      try { await navigator.clipboard.writeText(info.text); toast("কপি হয়েছে"); } catch { toast(info.url); }
    });

    if (navigator.share) {
      addItem("📤 অন্যান্য অ্যাপ", "ফোনের শেয়ার মেনু", async () => {
        try { await navigator.share({ title: "Khoj BD", text: info.text, url: info.url }); onShared?.(); } catch {}
      });
    }

    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.className = "kaio-sheet-cancel";
    cancel.textContent = "বাতিল";
    cancel.addEventListener("click", () => closeAllPopups());
    sheet.appendChild(cancel);

    backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeAllPopups(); });
    backdrop.appendChild(sheet);
    document.body.appendChild(backdrop);
    activeShare = backdrop;
  }

  function openReactionPicker(anchor, entry, onPick) {
    closeAllPopups("picker");
    const pop = document.createElement("div");
    pop.className = "kaio-picker";
    REACTIONS.forEach((r) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "kaio-pick" + (entry.picked === r.id ? " active" : "");
      b.textContent = r.emoji;
      b.title = r.label;
      const choose = (e) => { e.preventDefault(); e.stopPropagation(); onPick(r.id); closeAllPopups(); };
      b.addEventListener("click", choose);
      b.addEventListener("touchend", choose, { passive: false });
      pop.appendChild(b);
    });
    document.body.appendChild(pop);
    activePicker = pop;
    const rect = anchor.getBoundingClientRect();
    const pRect = pop.getBoundingClientRect();
    pop.style.left = `${Math.max(8, Math.min(window.innerWidth - pRect.width - 8, rect.left))}px`;
    pop.style.top = `${Math.max(8, rect.top - pRect.height - 8)}px`;
  }

  async function loadComments(key) {
    if (!hasKey()) return readJson(COMMENT_CACHE_KEY)[key] || [];
    const url = `${SUPABASE_URL}/rest/v1/report_comments?report_key=eq.${encodeURIComponent(key)}&order=created_at.asc&select=id,author_name,body,created_at`;
    const res = await fetch(url, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } });
    if (!res.ok) throw new Error("load failed");
    const rows = await res.json();
    const cache = readJson(COMMENT_CACHE_KEY);
    cache[key] = rows;
    writeJson(COMMENT_CACHE_KEY, cache);
    return rows;
  }

  async function saveComment(key, authorName, body) {
    const cleanName = (authorName || "অতিথি").trim().slice(0, 40) || "অতিথি";
    const cleanBody = body.trim().slice(0, 1000);
    if (!hasKey()) {
      const cache = readJson(COMMENT_CACHE_KEY);
      cache[key] = [...(cache[key] || []), { id: String(Date.now()), author_name: cleanName, body: cleanBody, created_at: new Date().toISOString() }];
      writeJson(COMMENT_CACHE_KEY, cache);
      return;
    }
    const res = await fetch(`${SUPABASE_URL}/rest/v1/report_comments`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${authState.accessToken || SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({ report_key: key, author_name: cleanName, body: cleanBody }),
    });
    if (!res.ok) throw new Error("save failed");
  }

  async function uploadImageToStorage(file, reportId) {
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `${authState.user.id}/${reportId || Date.now()}_${Date.now()}.${ext}`;
    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${STORAGE_BUCKET}/${path}`, {
      method: "PUT",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${authState.accessToken}`,
        "Content-Type": file.type || "image/jpeg",
        "x-upsert": "true",
      },
      body: file,
    });
    if (!res.ok) throw new Error("upload failed");
    return `${SUPABASE_URL}/storage/v1/object/public/${STORAGE_BUCKET}/${path}`;
  }

  function openEditModal(card) {
    if (!canManageCard(card)) { toast("শুধু পোস্টকারী বা অ্যাডমিন এডিট করতে পারবেন"); return; }
    const reportId = card.getAttribute("data-report-id");
    const textEl = card.querySelector("p, h2, h3, h4");
    const imgEl = card.querySelector("img");

    const bg = document.createElement("div");
    bg.className = "kaio-modal-bg";
    const modal = document.createElement("div");
    modal.className = "kaio-modal";
    modal.innerHTML = `
      <h4>পোস্ট ও ছবি এডিট করুন</h4>
      <label>বিবরণ / লেখা</label>
      <textarea class="kaio-ed-text" rows="3"></textarea>
      <label>নতুন ছবি (ঐচ্ছিক)</label>
      <input class="kaio-ed-file" type="file" accept="image/*" />
      <div class="kaio-modal-foot">
        <button type="button" class="kaio-sheet-cancel kaio-ed-cancel" style="width:auto;padding:7px 12px;">বাতিল</button>
        <button type="button" class="kaio-cbtn kaio-ed-save" style="padding:7px 14px;">সেভ করুন</button>
      </div>
    `;
    const ta = modal.querySelector(".kaio-ed-text");
    const fi = modal.querySelector(".kaio-ed-file");
    ta.value = textEl ? textEl.textContent.trim() : "";

    modal.querySelector(".kaio-ed-cancel").addEventListener("click", () => bg.remove());
    bg.addEventListener("click", (e) => { if (e.target === bg) bg.remove(); });

    modal.querySelector(".kaio-ed-save").addEventListener("click", async () => {
      const saveBtn = modal.querySelector(".kaio-ed-save");
      saveBtn.disabled = true;
      const newText = ta.value.trim();
      let newImgUrl = null;
      try {
        const file = fi.files && fi.files[0];
        if (file) {
          if (hasKey() && authState.accessToken) {
            newImgUrl = await uploadImageToStorage(file, reportId);
          } else {
            newImgUrl = await new Promise((resolve) => {
              const r = new FileReader();
              r.onload = () => resolve(r.result);
              r.readAsDataURL(file);
            });
          }
        }
        if (hasKey() && authState.accessToken && reportId) {
          const patch = { description: newText };
          if (newImgUrl) patch.image_url = newImgUrl;
          const res = await fetch(`${SUPABASE_URL}/rest/v1/${REPORTS_TABLE}?id=eq.${encodeURIComponent(reportId)}`, {
            method: "PATCH",
            headers: {
              apikey: SUPABASE_ANON_KEY,
              Authorization: `Bearer ${authState.accessToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(patch),
          });
          if (!res.ok) throw new Error("patch failed");
        }
        if (textEl && newText) textEl.textContent = newText;
        if (imgEl && newImgUrl) imgEl.src = newImgUrl;
        toast("পোস্ট আপডেট হয়েছে");
        bg.remove();
      } catch {
        toast("আপডেট করা যায়নি");
      } finally {
        saveBtn.disabled = false;
      }
    });

    bg.appendChild(modal);
    document.body.appendChild(bg);
  }

  function attachOwnerAdminMenu(card) {
    if (!canManageCard(card)) return;
    if (card.querySelector(".kaio-dots")) return;
    card.classList.add("kaio-card-rel");
    const reportId = card.getAttribute("data-report-id");

    const dots = document.createElement("button");
    dots.type = "button";
    dots.className = "kaio-dots";
    dots.title = "পোস্ট অপশন";
    dots.textContent = "⋯";

    dots.addEventListener("click", (e) => {
      e.stopPropagation();
      if (activeMenu) { closeAllPopups(); return; }
      closeAllPopups("menu");

      const menu = document.createElement("div");
      menu.className = "kaio-menu";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "kaio-menu-item";
      editBtn.textContent = "✏️ এডিট (লেখা ও ছবি)";
      editBtn.addEventListener("click", () => { closeAllPopups(); openEditModal(card); });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "kaio-menu-item danger";
      delBtn.textContent = "🗑️ ডিলিট করুন";
      delBtn.addEventListener("click", async () => {
        closeAllPopups();
        if (!confirm("এই পোস্টটি ডিলিট করতে চান?")) return;
        try {
          if (hasKey() && authState.accessToken && reportId) {
            const res = await fetch(`${SUPABASE_URL}/rest/v1/${REPORTS_TABLE}?id=eq.${encodeURIComponent(reportId)}`, {
              method: "DELETE",
              headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${authState.accessToken}` },
            });
            if (!res.ok) throw new Error("delete failed");
          }
          card.remove();
          toast("পোস্ট ডিলিট হয়েছে");
        } catch {
          toast("ডিলিট করা যায়নি");
        }
      });

      menu.append(editBtn, delBtn);
      document.body.appendChild(menu);
      activeMenu = menu;
      const r = dots.getBoundingClientRect();
      menu.style.top = `${r.bottom + 4}px`;
      menu.style.left = `${Math.max(8, r.right - menu.offsetWidth)}px`;
    });

    card.appendChild(dots);
  }

  function mountCard(card, idx, state) {
    attachOwnerAdminMenu(card);
    if (card.querySelector("[data-kaio-bar]")) return;
    if ((card.textContent || "").trim().length < 25) return;

    const key = getReportKey(card, idx);
    if (!state[key]) {
      state[key] = { counts: { like: 0, love: 0, sad: 0, angry: 0 }, picked: null, shares: 0, comments: 0, saved: false };
    }
    const entry = state[key];

    const bar = document.createElement("div");
    bar.className = "kaio-bar";
    bar.setAttribute("data-kaio-bar", "1");

    const left = document.createElement("div");
    left.className = "kaio-left";

    const likeBtn = document.createElement("button");
    likeBtn.type = "button";
    likeBtn.className = "kaio-btn";
    likeBtn.setAttribute("data-kaio-like", "1");

    const commentBtn = document.createElement("button");
    commentBtn.type = "button";
    commentBtn.className = "kaio-btn";

    const shareBtn = document.createElement("button");
    shareBtn.type = "button";
    shareBtn.className = "kaio-btn";

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "kaio-btn";

    const cluster = document.createElement("div");
    cluster.className = "kaio-cluster";

    const box = document.createElement("div");
    box.className = "kaio-comments";
    box.style.display = "none";
    box.innerHTML = `
      <div class="kaio-clist"></div>
      <form class="kaio-cform">
        <input class="kaio-cinput" placeholder="আপনার নাম (ঐচ্ছিক)" />
        <textarea class="kaio-ctext" rows="2" placeholder="তথ্য বা কমেন্ট লিখুন..." required></textarea>
        <div class="kaio-cfoot">
          <span style="font-size:11px;color:#65676b;" class="kaio-cstatus"></span>
          <button type="submit" class="kaio-cbtn">পোস্ট</button>
        </div>
      </form>
    `;

    function paint() {
      const pickedObj = REACTIONS.find((r) => r.id === entry.picked);
      likeBtn.innerHTML = pickedObj ? `${pickedObj.emoji} <span>${pickedObj.label}</span>` : `👍 <span>লাইক</span>`;
      likeBtn.style.color = pickedObj ? pickedObj.color : "#65676b";

      const cached = (readJson(COMMENT_CACHE_KEY)[key] || []).length;
      const cCount = Math.max(entry.comments || 0, cached);
      commentBtn.innerHTML = `💬 <span>${cCount > 0 ? cCount : "কমেন্ট"}</span>`;
      shareBtn.innerHTML = `↗ <span>${entry.shares > 0 ? entry.shares : "শেয়ার"}</span>`;
      saveBtn.innerHTML = `${entry.saved ? "🔖" : "📑"} <span>${entry.saved ? "সেভড" : "সেভ"}</span>`;
      saveBtn.style.color = entry.saved ? "#0866ff" : "#65676b";

      cluster.innerHTML = "";
      const active = REACTIONS.filter((r) => (entry.counts[r.id] || 0) > 0).slice(0, 3);
      (active.length ? active : [REACTIONS[0], REACTIONS[1], REACTIONS[2]]).forEach((r) => {
        const b = document.createElement("span");
        b.className = "kaio-badge";
        b.style.background = r.bg;
        b.textContent = r.emoji;
        cluster.appendChild(b);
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
      writeJson(STORE_KEY, state);
      paint();
    }

    let timer = null;
    let longPressed = false;
    likeBtn.addEventListener("pointerdown", (e) => {
      if (e.button === 2) return;
      longPressed = false;
      timer = setTimeout(() => { longPressed = true; openReactionPicker(likeBtn, entry, applyReaction); }, 420);
    });
    const clear = () => { if (timer) { clearTimeout(timer); timer = null; } };
    likeBtn.addEventListener("pointerup", clear);
    likeBtn.addEventListener("pointercancel", clear);
    likeBtn.addEventListener("contextmenu", (e) => { e.preventDefault(); clear(); longPressed = true; openReactionPicker(likeBtn, entry, applyReaction); });
    likeBtn.addEventListener("click", (e) => {
      e.preventDefault();
      if (longPressed) { longPressed = false; return; }
      applyReaction(entry.picked || "like");
    });

    const listEl = box.querySelector(".kaio-clist");
    const formEl = box.querySelector(".kaio-cform");
    const statusEl = box.querySelector(".kaio-cstatus");
    let loaded = false;

    async function refreshComments() {
      const rows = await loadComments(key);
      entry.comments = rows.length;
      writeJson(STORE_KEY, state);
      listEl.innerHTML = rows.length
        ? rows.map((r) => `<div class="kaio-citem"><div class="kaio-cmeta"><strong>${escapeHtml(r.author_name || "অতিথি")}</strong></div><div class="kaio-cbody">${escapeHtml(r.body)}</div></div>`).join("")
        : `<div style="font-size:12px;color:#65676b;">এখনো কোনো কমেন্ট নেই।</div>`;
      paint();
    }

    commentBtn.addEventListener("click", async () => {
      const open = box.style.display === "none";
      box.style.display = open ? "block" : "none";
      if (open && !loaded) {
        statusEl.textContent = "লোড হচ্ছে...";
        try { await refreshComments(); statusEl.textContent = hasKey() ? "সবার জন্য লাইভ" : "লোকাল মোড"; loaded = true; }
        catch { statusEl.textContent = "লোড হয়নি"; }
      }
    });

    formEl.addEventListener("submit", async (e) => {
      e.preventDefault();
      const nameVal = formEl.querySelector(".kaio-cinput").value;
      const bodyVal = formEl.querySelector(".kaio-ctext").value.trim();
      if (!bodyVal) return;
      try {
        await saveComment(key, nameVal, bodyVal);
        formEl.querySelector(".kaio-ctext").value = "";
        await refreshComments();
        toast("কমেন্ট যুক্ত হয়েছে");
      } catch { toast("কমেন্ট সেভ হয়নি"); }
    });

    shareBtn.addEventListener("click", () => {
      openSharePopup(card, idx, () => {
        entry.shares = (entry.shares || 0) + 1;
        writeJson(STORE_KEY, state);
        paint();
      });
    });

    saveBtn.addEventListener("click", async () => {
      entry.saved = !entry.saved;
      writeJson(STORE_KEY, state);
      paint();
      if (entry.saved) {
        try { await navigator.clipboard.writeText(getShareUrl(card, idx)); } catch {}
        toast("সেভ ও লিংক কপি হয়েছে");
      }
    });

    left.append(likeBtn, commentBtn, shareBtn, saveBtn);
    bar.append(left, cluster);
    card.appendChild(bar);
    card.appendChild(box);
    paint();
  }

  document.addEventListener("click", (e) => {
    if (activePicker && !activePicker.contains(e.target) && !e.target.closest("[data-kaio-like]")) closeAllPopups("picker");
    if (activeMenu && !activeMenu.contains(e.target) && !e.target.closest(".kaio-dots")) closeAllPopups("menu");
  });

  async function run() {
    injectStyles();
    ensureQuoteBanner();
    await loadAuth();
    const state = readJson(STORE_KEY);
    document.querySelectorAll("article, .card, .report-card, [data-report-id]").forEach((card, idx) => mountCard(card, idx, state));
  }

  document.addEventListener("DOMContentLoaded", () => {
    run();
    new MutationObserver(run).observe(document.body, { childList: true, subtree: true });
  });
})();
