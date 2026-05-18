const $ = {
  mode: "float",
  position: "bottom-right",
  delay: 3e3,
  screenshot: !0,
  respectDNT: !0,
  triggerShape: "pill",
  modes: { feedback: !0, support: !0, fanmail: !0 },
  apiUrl: "https://api.twocents.dev",
  theme: {
    accentColor: "#9B7ED8",
    textColor: "#1a1a1a",
    backgroundColor: "#ffffff",
    fontFamily: "system-ui, sans-serif",
    radius: "8px"
  }
};
function I(e) {
  if (!e.key) throw new Error("key is required");
  return {
    ...$,
    ...e,
    theme: { ...$.theme, ...e.theme },
    modes: { ...$.modes, ...e.modes }
  };
}
const U = "twocents-widget-host";
let i = null, v = null;
function F() {
  return i ? { host: i, shadowRoot: v } : (i = document.createElement("div"), i.id = U, i.style.position = "fixed", i.style.zIndex = "2147483647", i.style.top = "0", i.style.left = "0", i.style.width = "0", i.style.height = "0", i.style.overflow = "visible", v = i.attachShadow({ mode: "open" }), document.body.appendChild(i), { host: i, shadowRoot: v });
}
function q() {
  i && document.body.contains(i) && document.body.removeChild(i), i = null, v = null;
}
function M(e) {
  return `
    * { box-sizing: border-box; margin: 0; padding: 0; }
    .tc-trigger {
      position: fixed;
      background: ${e.accentColor};
      color: #fff;
      font-family: ${e.fontFamily};
      font-weight: 600;
      border: none;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 8px rgba(0,0,0,0.15);
      transition: opacity 0.3s ease, transform 0.2s ease;
      opacity: 0;
    }
    .tc-trigger.visible { opacity: 1; }
    .tc-trigger:hover { transform: scale(1.05); }
    .tc-trigger-pill {
      padding: 8px 16px;
      border-radius: 20px;
      font-size: 13px;
      letter-spacing: 0.2px;
    }
    .tc-trigger-coin {
      width: 48px;
      height: 48px;
      border-radius: 50%;
      font-size: 14px;
      letter-spacing: -0.5px;
    }
    .tc-trigger-square {
      width: 48px;
      height: 48px;
      border-radius: 10px;
      font-size: 14px;
      letter-spacing: -0.5px;
    }
    .tc-panel {
      position: fixed;
      width: 320px;
      background: ${e.backgroundColor};
      border-radius: ${e.radius};
      box-shadow: 0 4px 24px rgba(0,0,0,0.12);
      font-family: ${e.fontFamily};
      color: ${e.textColor};
      padding: 20px;
      transform: translateY(8px);
      opacity: 0;
      transition: transform 0.2s ease, opacity 0.2s ease;
      pointer-events: none;
    }
    .tc-panel.open { transform: translateY(0); opacity: 1; pointer-events: auto; }
    .tc-heading {
      font-size: 15px; font-weight: 600; text-align: center;
      margin-bottom: 4px;
    }
    .tc-sentiment-label {
      text-align: center; font-size: 12px; font-weight: 500;
      color: ${e.accentColor}; min-height: 18px;
      transition: opacity 0.15s;
    }
    .tc-sentiments { display: flex; gap: 8px; justify-content: center; margin: 16px 0 4px; }
    .tc-sentiment-btn {
      width: 40px; height: 40px; border-radius: 50%;
      border: 2px solid transparent; background: none;
      font-size: 24px; cursor: pointer; transition: border-color 0.15s;
    }
    .tc-sentiment-btn:hover, .tc-sentiment-btn.selected {
      border-color: ${e.accentColor};
    }
    .tc-textarea {
      width: 100%; min-height: 80px; padding: 10px;
      border: 1px solid #ddd; border-radius: 6px;
      font-family: ${e.fontFamily}; font-size: 14px;
      resize: vertical;
    }
    .tc-textarea:focus { outline: none; border-color: ${e.accentColor}; }
    .tc-submit {
      width: 100%; padding: 10px; margin-top: 12px;
      background: ${e.accentColor}; color: #fff;
      border: none; border-radius: 6px; font-size: 14px;
      cursor: pointer; font-weight: 500;
    }
    .tc-submit:hover { opacity: 0.9; }
    .tc-screenshot-link {
      display: inline-block; margin-top: 8px;
      font-size: 12px; color: ${e.accentColor};
      cursor: pointer; border: none; background: none;
    }
    .tc-thank-you { text-align: center; padding: 20px 0; font-size: 14px; }
    .tc-mode-selector {
      display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 12px;
    }
    .tc-mode-card {
      display: flex; flex-direction: column;
      align-items: center; justify-content: center;
      gap: 4px; padding: 14px 8px;
      border: 2px solid #e0e0e0; border-radius: 10px;
      background: none; cursor: pointer;
      font-family: ${e.fontFamily}; font-size: 13px;
      color: ${e.textColor}; transition: border-color 0.15s, background 0.15s;
    }
    .tc-mode-card:hover {
      border-color: ${e.accentColor};
      background: rgba(0,0,0,0.02);
    }
    .tc-mode-icon { font-size: 24px; }
    .tc-mode-label { font-weight: 600; font-size: 14px; }
    .tc-mode-desc { font-size: 11px; opacity: 0.7; }
    .tc-categories {
      display: grid; grid-template-columns: 1fr 1fr; gap: 10px;
      margin-top: 12px;
    }
    .tc-category-card {
      display: flex; flex-direction: column;
      align-items: center; justify-content: center;
      gap: 4px; padding: 14px 8px;
      border: 2px solid #e0e0e0; border-radius: 10px;
      background: none; cursor: pointer;
      font-family: ${e.fontFamily};
      color: ${e.textColor}; transition: border-color 0.15s, background 0.15s;
    }
    .tc-category-card:hover {
      border-color: ${e.accentColor};
      background: rgba(0,0,0,0.02);
    }
    .tc-category-emoji { font-size: 24px; }
    .tc-category-label { font-size: 13px; font-weight: 600; }
    .tc-category-hint {
      font-size: 10px; color: #999; font-weight: 400;
      max-height: 0; overflow: hidden; opacity: 0;
      transition: max-height 0.2s, opacity 0.15s;
    }
    .tc-category-card:hover .tc-category-hint {
      max-height: 30px; opacity: 1;
    }
    .tc-back-btn {
      background: none; border: none; cursor: pointer;
      font-size: 12px; color: ${e.accentColor};
      font-family: ${e.fontFamily}; padding: 0;
      margin-bottom: 8px;
    }
    .tc-back-btn:hover { text-decoration: underline; }
    .tc-support-label {
      font-size: 15px; font-weight: 600; text-align: center;
      margin-bottom: 10px;
    }
    .tc-tab-bar {
      display: flex; gap: 0; margin-top: 14px;
      border-bottom: 2px solid #eee;
    }
    .tc-tab-btn {
      flex: 1; padding: 8px 4px; font-size: 12px; font-weight: 600;
      background: none; border: none; cursor: pointer;
      font-family: ${e.fontFamily}; color: #999;
      border-bottom: 2px solid transparent; margin-bottom: -2px;
      transition: color 0.15s, border-color 0.15s;
    }
    .tc-tab-btn:hover { color: ${e.textColor}; }
    .tc-tab-btn.active {
      color: ${e.accentColor};
      border-bottom-color: ${e.accentColor};
    }
    .tc-tab-content { margin-top: 12px; }
    .tc-tab-question {
      font-size: 13px; font-weight: 500; color: ${e.textColor};
      margin-bottom: 8px;
    }
  `;
}
function D(e, t, n) {
  if (t.mode === "manual") return;
  if (t.mode === "tab") {
    const r = document.createElement("button");
    r.className = "tc-tab", r.textContent = "Feedback", r.style.position = "fixed", r.style[t.position === "bottom-right" ? "right" : "left"] = "0", r.style.bottom = "50%", r.addEventListener("click", n), e.appendChild(r);
    return;
  }
  const o = document.createElement("button"), a = t.triggerShape || "pill";
  a === "pill" ? (o.className = "tc-trigger tc-trigger-pill", o.textContent = "Too Cents") : a === "coin" ? (o.className = "tc-trigger tc-trigger-coin", o.textContent = "2C") : (o.className = "tc-trigger tc-trigger-square", o.textContent = "2C"), o.style.position = "fixed", o.style.bottom = "20px", o.style[t.position === "bottom-right" ? "right" : "left"] = "20px", o.addEventListener("click", n), e.appendChild(o), setTimeout(() => o.classList.add("visible"), t.delay);
}
const H = ["😤", "😕", "😐", "🙂", "😍"], z = ["Frustrated", "Disappointed", "Meh", "Happy", "Love it"];
function j(e, t) {
  const n = document.createElement("div");
  n.className = "tc-sentiments";
  const o = document.createElement("div");
  o.className = "tc-sentiment-label", H.forEach((a, r) => {
    const s = document.createElement("button");
    s.className = "tc-sentiment-btn", s.textContent = a, s.setAttribute("aria-label", z[r]), s.addEventListener("mouseenter", () => {
      n.querySelector(".tc-sentiment-btn.selected") || (o.textContent = z[r]);
    }), s.addEventListener("mouseleave", () => {
      n.querySelector(".tc-sentiment-btn.selected") || (o.textContent = "");
    }), s.addEventListener("click", () => {
      n.querySelectorAll(".tc-sentiment-btn").forEach((c) => c.classList.remove("selected")), s.classList.add("selected"), o.textContent = z[r], t(r + 1);
    }), n.appendChild(s);
  }), e.appendChild(n), e.appendChild(o);
}
function A(e, t, n) {
  var k, f, T, L;
  const o = document.createElement("div");
  o.className = "tc-panel", o.style[t.position === "bottom-right" ? "right" : "left"] = "20px", o.style.bottom = "72px";
  const a = ((k = t.modes) == null ? void 0 : k.feedback) !== !1, r = ((f = t.modes) == null ? void 0 : f.support) !== !1, s = ((T = t.modes) == null ? void 0 : T.fanmail) !== !1;
  (L = t.modes) == null || L.client;
  const c = `${t.apiUrl}/my/${t.key}`, p = [
    { key: "feedback", label: "Feedback", question: t.feedbackQuestion || "What's broken?", enabled: a },
    { key: "support", label: "Support", question: "What do you need help understanding?", enabled: r },
    { key: "fanmail", label: "Fan Mail", question: "Send us some love", enabled: s }
  ], l = p.filter((g) => g.enabled);
  function h() {
    o.innerHTML = "";
    const g = document.createElement("div");
    g.className = "tc-heading", g.textContent = "Give your 2 cents", o.appendChild(g);
    let N = 0;
    if (j(o, (d) => {
      N = d;
    }), l.length > 0) {
      let d = function(m) {
        const u = p.find((w) => w.key === m);
        b.innerHTML = "";
        const E = document.createElement("div");
        E.className = "tc-tab-question", E.textContent = u.question, b.appendChild(E);
        const x = document.createElement("textarea");
        x.className = "tc-textarea", x.placeholder = "Type here...", b.appendChild(x);
        const y = document.createElement("button");
        y.className = "tc-submit", y.type = "button", y.textContent = "Send", y.addEventListener("click", () => {
          const w = x.value.trim();
          w && n({
            type: m,
            sentiment: N,
            responses: { primary: w }
          });
        }), b.appendChild(y), setTimeout(() => x.focus(), 50);
      }, _ = function() {
        C.innerHTML = "";
        for (const m of l) {
          const u = document.createElement("button");
          u.className = "tc-tab-btn" + (m.key === S ? " active" : ""), u.type = "button", u.textContent = m.label, u.addEventListener("click", () => {
            S = m.key, _(), d(m.key);
          }), C.appendChild(u);
        }
      };
      const C = document.createElement("div");
      C.className = "tc-tab-bar";
      const b = document.createElement("div");
      b.className = "tc-tab-content";
      let S = l[0].key;
      _(), d(S), o.appendChild(C), o.appendChild(b);
    }
    {
      const d = document.createElement("a");
      d.href = c, d.target = "_blank", d.rel = "noopener", d.style.cssText = `display:block;width:100%;text-align:center;margin-top:14px;padding:8px 0;font-size:11px;color:${t.theme.accentColor};background:none;border:none;border-top:1px solid #eee;cursor:pointer;font-family:inherit;text-decoration:none;`, d.textContent = "See what we’re working on →", o.appendChild(d);
    }
  }
  return h(), e.appendChild(o), {
    open: () => {
      (!o.hasChildNodes() || o.querySelector(".tc-thank-you")) && h(), o.classList.add("open");
    },
    close: () => o.classList.remove("open")
  };
}
function O(e) {
  const t = {
    url: window.location.href,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  };
  return e || (t.viewport = `${window.innerWidth}x${window.innerHeight}`, t.userAgent = navigator.userAgent, t.sessionId = B()), t;
}
function B() {
  const e = "__tc_sid";
  let t = null;
  try {
    t = sessionStorage.getItem(e);
  } catch {
  }
  if (!t) {
    t = typeof crypto < "u" && typeof crypto.randomUUID == "function" ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    try {
      sessionStorage.setItem(e, t);
    } catch {
    }
  }
  return t;
}
async function P(e, t, n) {
  await fetch(`${e}/api/v1/feedback`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": t,
      "x-idempotency-key": n.idempotencyKey
    },
    body: JSON.stringify(n)
  });
}
function R(e) {
  const t = I(e), { shadowRoot: n } = F(), o = document.createElement("style");
  o.textContent = M(t.theme), n.appendChild(o);
  const a = document.createElement("div");
  n.appendChild(a);
  let r = {};
  const s = t.respectDNT && navigator.doNotTrack === "1", c = A(a, t, async (l) => {
    var f;
    const h = O(s), k = crypto.randomUUID();
    await P(t.apiUrl, t.key, {
      type: l.type,
      supportCategory: l.supportCategory,
      sentiment: l.sentiment,
      responses: l.responses,
      metadata: { ...h, ...r },
      idempotencyKey: k,
      customMetadata: t.metadata
    }), (f = t.onSubmit) == null || f.call(t, l), c.close(), p = !1, sessionStorage.removeItem("tc_widget_open"), W(a);
  });
  let p = !1;
  return D(a, t, () => {
    p ? (c.close(), p = !1, sessionStorage.removeItem("tc_widget_open")) : (c.open(), p = !0, sessionStorage.setItem("tc_widget_open", "1"));
  }), sessionStorage.getItem("tc_widget_open") === "1" && (c.open(), p = !0), {
    open: () => {
      c.open(), p = !0, sessionStorage.setItem("tc_widget_open", "1");
    },
    close: () => {
      c.close(), p = !1, sessionStorage.removeItem("tc_widget_open");
    },
    destroy: () => {
      q(), sessionStorage.removeItem("tc_widget_open");
    },
    setUser: (l) => {
      r = { ...r, ...l };
    }
  };
}
function W(e) {
  const t = e.querySelector(".tc-panel");
  t && (t.innerHTML = `<div class="tc-thank-you">Thanks! We'll get back to you.</div>`, setTimeout(() => t.classList.remove("open"), 2e3));
}
function Y(e, t) {
  import("./client-portal-DMxuJnDG.js").then(({ renderClientPortal: n }) => {
    const o = I({
      key: t.key,
      apiUrl: t.apiUrl,
      theme: t.theme
    }), a = document.createElement("style");
    a.textContent = `
      * { box-sizing: border-box; }
      body { font-family: 'DM Sans', system-ui, sans-serif; }
      .tc-back-btn { background:none;border:none;cursor:pointer;font-size:12px;color:#888;padding:4px 0;margin-bottom:8px;font-family:inherit; }
      .tc-heading { font-size:16px;font-weight:600;text-align:center;margin-bottom:8px; }
    `, document.head.appendChild(a), n(e, o, () => {
    });
  });
}
if (typeof document < "u") {
  const e = document.currentScript;
  if (e != null && e.dataset.key) {
    const n = new URL(e.src).origin;
    R({ key: e.dataset.key, apiUrl: n });
  }
}
export {
  Y as _renderClientPortal,
  R as init
};
