(function () {
  const SESSION_KEY = "khoj_sb_session_v1";
  const ADMIN_EMAIL = String(window.KHOJ_ADMIN_EMAIL || "rifathasan76768@gmail.com").toLowerCase();

  if (!document.getElementById("khojPatchStyle")) {
    const style = document.createElement("style");
    style.id = "khojPatchStyle";
    style.textContent = `
      .khoj-dots-btn {
        border: 1px solid #dadde1;
        background: #f0f2f5;
        color: #050505;
        border-radius: 999px;
        width: 30px;
        height: 30px;
        font-size: 18px;
        line-height: 1;
        cursor: pointer;
        margin-left: 6px;
      }
      .khoj-menu-pop {
        display: none;
        position: absolute;
        right: 12px;
        top: 44px;
        z-index: 120;
        background: #fff;
        border: 1px solid #dadde1;
        border-radius: 10px;
        box-shadow: 0 8px 24px rgba(0,0,0,0.14);
        overflow: hidden;
      }
      .khoj-menu-pop.open { display: block; }
      .khoj-menu-del {
        display: block;
        width: 100%;
        border: none;
        background: #fff;
        color: #c62828;
        padding: 10px 14px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        text-align: left;
      }
      .khoj-menu-del:hover { background: #fff5f5; }
      #khojPatchAuthModal {
        position: fixed;
        inset: 0;
        z-index: 9999;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 16px;
        background: rgba(15, 23, 42, 0.6);
      }
      #khojPatchAuthModal.open { display: flex; }
      #khojPatchAuthModal .box {
        width: 100%;
        max-width: 400px;
        background: #fff;
        border-radius: 14px;
        padding: 16px;
        box-shadow: 0 18px 40px rgba(0,0,0,0.25);
      }
      #khojPatchAuthModal input {
        width: 100%;
        box-sizing: border-box;
        border: 1px solid #dadde1;
        border-radius: 10px;
        padding: 10px 12px;
        margin: 6px 0 12px;
        font-size: 14px;
      }
      #khojPatchAuthModal .row {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
      }
    `;
    document.head.appendChild(style);
  }

  function getSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); } catch { return null; }
  }
  function setSession(s) {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else localStorage.removeItem(SESSION_KEY);
    syncAuthButton();
    injectMenus();
  }
  function isAdmin() {
    const s = getSession();
    return Boolean(s?.access_token && String(s?.user?.email || "").toLowerCase() === ADMIN_EMAIL);
  }

  const modal = document.createElement("div");
  modal.id = "khojPatchAuthModal";
  modal.innerHTML = `
    <div class="box">
      <h3 style="margin:0 0 6px;">অ্যাডমিন লগইন</h3>
      <p id="khojAuthInfo" style="margin:0 0 10px;font-size:13px;color:#65676b;">Supabase Auth ইমেইল ও পাসওয়ার্ড দিন।</p>
      <form id="khojAuthForm">
        <label style="font-size:12.5px;font-weight:600;">ইমেইল</label>
        <input id="khojAuthEmail" type="email" required value="${ADMIN_EMAIL}" />
        <label style="font-size:12.5px;font-weight:600;">পাসওয়ার্ড</label>
        <input id="khojAuthPass" type="password" required placeholder="Supabase ইউজারের পাসওয়ার্ড" />
        <div class="row">
          <button type="button" id="khojAuthLogout" style="display:none;border:none;background:#c62828;color:#fff;border-radius:10px;padding:9px 12px;font-weight:600;cursor:pointer;">লগআউট</button>
          <button type="button" id="khojAuthClose" style="border:1px solid #dadde1;background:#fff;border-radius:10px;padding:9px 12px;font-weight:600;cursor:pointer;">বন্ধ</button>
          <button type="submit" style="border:none;background:#0866ff;color:#fff;border-radius:10px;padding:9px 14px;font-weight:600;cursor:pointer;">লগইন</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(modal);

  function syncAuthButton() {
    const btn = Array.from(document.querySelectorAll("button")).find((b) =>
      /লগইন|অ্যাডমিন/.test(b.textContent || "")
    );
    if (!btn) return;
    btn.textContent = isAdmin() ? "অ্যাডমিন ✓" : "লগইন / অ্যাডমিন";
    btn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      modal.classList.add("open");
    };
    const info = document.getElementById("khojAuthInfo");
    const logout = document.getElementById("khojAuthLogout");
    if (isAdmin()) {
      info.textContent = `লগইন আছে: ${getSession().user.email}`;
      logout.style.display = "inline-block";
    } else {
      info.textContent = "Supabase Auth ইমেইল ও পাসওয়ার্ড দিন।";
      logout.style.display = "none";
    }
  }

  document.getElementById("khojAuthClose").onclick = () => modal.classList.remove("open");
  modal.onclick = (e) => { if (e.target === modal) modal.classList.remove("open"); };
  document.getElementById("khojAuthLogout").onclick = () => {
    setSession(null);
    modal.classList.remove("open");
  };

  document.getElementById("khojAuthForm").onsubmit = async (e) => {
    e.preventDefault();
    const email = document.getElementById("khojAuthEmail").value.trim();
    const password = document.getElementById("khojAuthPass").value;
    try {
      const res = await fetch(`${window.SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: {
          apikey: window.SUPABASE_ANON_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.msg || data.error_description || `HTTP ${res.status}`);
      setSession(data);
      modal.classList.remove("open");
      alert("অ্যাডমিন লগইন সফল হয়েছে। এখন কার্ডের ⋮ মেনু থেকে ডিলিট করতে পারবেন।");
    } catch (err) {
      alert(`লগইন ব্যর্থ: ${err.message}`);
    }
  };

  async function deleteCardFromDb(card) {
    const s = getSession();
    if (!isAdmin() || !s?.access_token) {
      modal.classList.add("open");
      return;
    }
    const idAttr = card.getAttribute("data-id") || card.dataset.id;
    const table = window.KHOJ_REPORTS_TABLE || "reports";
    if (!idAttr) {
      alert("এই কার্ডের ID পাওয়া যায়নি; Supabase Table Editor থেকে ডিলিট করুন।");
      return;
    }
    if (!confirm("এই পোস্টটি স্থায়ীভাবে ডিলিট করবেন?")) return;

    const res = await fetch(
      `${window.SUPABASE_URL}/rest/v1/${table}?id=eq.${encodeURIComponent(idAttr)}`,
      {
        method: "DELETE",
        headers: {
          apikey: window.SUPABASE_ANON_KEY,
          Authorization: `Bearer ${s.access_token}`
        }
      }
    );
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      alert(`ডিলিট ব্যর্থ (${res.status}): ${txt.slice(0, 120)}`);
      return;
    }
    card.remove();
  }

  function injectMenus() {
    const admin = isAdmin();
    document.querySelectorAll(".report-card, article").forEach((card) => {
      if (!card.querySelector(".report-meta") && !card.textContent.includes("নিখোঁজ")) return;
      card.style.position = "relative";
      let dots = card.querySelector(".khoj-dots-btn");
      let pop = card.querySelector(".khoj-menu-pop");
      if (!admin) {
        if (dots) dots.remove();
        if (pop) pop.remove();
        return;
      }
      if (!dots) {
        dots = document.createElement("button");
        dots.type = "button";
        dots.className = "khoj-dots-btn";
        dots.textContent = "⋮";
        dots.style.position = "absolute";
        dots.style.top = "10px";
        dots.style.right = "10px";

        pop = document.createElement("div");
        pop.className = "khoj-menu-pop";
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "khoj-menu-del";
        delBtn.textContent = "ডিলিট করুন";
        delBtn.onclick = () => deleteCardFromDb(card);
        pop.appendChild(delBtn);

        dots.onclick = (e) => {
          e.stopPropagation();
          document.querySelectorAll(".khoj-menu-pop.open").forEach((p) => {
            if (p !== pop) p.classList.remove("open");
          });
          pop.classList.toggle("open");
        };

        card.appendChild(dots);
        card.appendChild(pop);
      }
    });
  }

  document.addEventListener("click", () => {
    document.querySelectorAll(".khoj-menu-pop.open").forEach((p) => p.classList.remove("open"));
  });

  const observer = new MutationObserver(() => {
    syncAuthButton();
    injectMenus();
  });
  observer.observe(document.body, { childList: true, subtree: true });

  syncAuthButton();
  injectMenus();
})();
