const $ = {
  mode: "float",
  position: "bottom-right",
  delay: 3e3,
  screenshot: !0,
  respectDNT: !0,
  triggerShape: "pill",
  modes: { feedback: !0, support: !1 },
  apiUrl: "https://api.twocents.dev",
  theme: {
    accentColor: "#9B7ED8",
    textColor: "#1a1a1a",
    backgroundColor: "#ffffff",
    fontFamily: "system-ui, sans-serif",
    radius: "8px"
  }
};
function N(t) {
  if (!t.key) throw new Error("key is required");
  return {
    ...$,
    ...t,
    theme: { ...$.theme, ...t.theme },
    modes: { ...$.modes, ...t.modes }
  };
}
const _ = "twocents-widget-host";
let i = null, v = null;
function I() {
  return i ? { host: i, shadowRoot: v } : (i = document.createElement("div"), i.id = _, i.style.position = "fixed", i.style.zIndex = "2147483647", i.style.top = "0", i.style.left = "0", i.style.width = "0", i.style.height = "0", i.style.overflow = "visible", v = i.attachShadow({ mode: "open" }), document.body.appendChild(i), { host: i, shadowRoot: v });
}
function U() {
  i && document.body.contains(i) && document.body.removeChild(i), i = null, v = null;
}
function q(t) {
  return `
    * { box-sizing: border-box; margin: 0; padding: 0; }
    .tc-trigger {
      position: fixed;
      background: ${t.accentColor};
      color: #fff;
      font-family: ${t.fontFamily};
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
      background: ${t.backgroundColor};
      border-radius: ${t.radius};
      box-shadow: 0 4px 24px rgba(0,0,0,0.12);
      font-family: ${t.fontFamily};
      color: ${t.textColor};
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
      color: ${t.accentColor}; min-height: 18px;
      transition: opacity 0.15s;
    }
    .tc-sentiments { display: flex; gap: 8px; justify-content: center; margin: 16px 0 4px; }
    .tc-sentiment-btn {
      width: 40px; height: 40px; border-radius: 50%;
      border: 2px solid transparent; background: none;
      font-size: 24px; cursor: pointer; transition: border-color 0.15s;
    }
    .tc-sentiment-btn:hover, .tc-sentiment-btn.selected {
      border-color: ${t.accentColor};
    }
    .tc-textarea {
      width: 100%; min-height: 80px; padding: 10px;
      border: 1px solid #ddd; border-radius: 6px;
      font-family: ${t.fontFamily}; font-size: 14px;
      resize: vertical;
    }
    .tc-textarea:focus { outline: none; border-color: ${t.accentColor}; }
    .tc-submit {
      width: 100%; padding: 10px; margin-top: 12px;
      background: ${t.accentColor}; color: #fff;
      border: none; border-radius: 6px; font-size: 14px;
      cursor: pointer; font-weight: 500;
    }
    .tc-submit:hover { opacity: 0.9; }
    .tc-screenshot-link {
      display: inline-block; margin-top: 8px;
      font-size: 12px; color: ${t.accentColor};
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
      font-family: ${t.fontFamily}; font-size: 13px;
      color: ${t.textColor}; transition: border-color 0.15s, background 0.15s;
    }
    .tc-mode-card:hover {
      border-color: ${t.accentColor};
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
      font-family: ${t.fontFamily};
      color: ${t.textColor}; transition: border-color 0.15s, background 0.15s;
    }
    .tc-category-card:hover {
      border-color: ${t.accentColor};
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
      font-size: 12px; color: ${t.accentColor};
      font-family: ${t.fontFamily}; padding: 0;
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
      font-family: ${t.fontFamily}; color: #999;
      border-bottom: 2px solid transparent; margin-bottom: -2px;
      transition: color 0.15s, border-color 0.15s;
    }
    .tc-tab-btn:hover { color: ${t.textColor}; }
    .tc-tab-btn.active {
      color: ${t.accentColor};
      border-bottom-color: ${t.accentColor};
    }
    .tc-tab-content { margin-top: 12px; }
    .tc-tab-question {
      font-size: 13px; font-weight: 500; color: ${t.textColor};
      margin-bottom: 8px;
    }
  `;
}
function F(t, e, n) {
  if (e.mode === "manual") return;
  if (e.mode === "tab") {
    const r = document.createElement("button");
    r.className = "tc-tab", r.textContent = "Feedback", r.style.position = "fixed", r.style[e.position === "bottom-right" ? "right" : "left"] = "0", r.style.bottom = "50%", r.addEventListener("click", n), t.appendChild(r);
    return;
  }
  const o = document.createElement("button"), a = e.triggerShape || "pill";
  a === "pill" ? (o.className = "tc-trigger tc-trigger-pill", o.textContent = "Two Cents") : a === "coin" ? (o.className = "tc-trigger tc-trigger-coin", o.textContent = "2C") : (o.className = "tc-trigger tc-trigger-square", o.textContent = "2C"), o.style.position = "fixed", o.style.bottom = "20px", o.style[e.position === "bottom-right" ? "right" : "left"] = "20px", o.addEventListener("click", n), t.appendChild(o), setTimeout(() => o.classList.add("visible"), e.delay);
}
const D = ["😤", "😕", "😐", "🙂", "😍"], z = ["Frustrated", "Disappointed", "Meh", "Happy", "Love it"];
function M(t, e) {
  const n = document.createElement("div");
  n.className = "tc-sentiments";
  const o = document.createElement("div");
  o.className = "tc-sentiment-label", D.forEach((a, r) => {
    const s = document.createElement("button");
    s.className = "tc-sentiment-btn", s.textContent = a, s.setAttribute("aria-label", z[r]), s.addEventListener("mouseenter", () => {
      n.querySelector(".tc-sentiment-btn.selected") || (o.textContent = z[r]);
    }), s.addEventListener("mouseleave", () => {
      n.querySelector(".tc-sentiment-btn.selected") || (o.textContent = "");
    }), s.addEventListener("click", () => {
      n.querySelectorAll(".tc-sentiment-btn").forEach((c) => c.classList.remove("selected")), s.classList.add("selected"), o.textContent = z[r], e(r + 1);
    }), n.appendChild(s);
  }), t.appendChild(n), t.appendChild(o);
}
function H(t, e, n) {
  var h, C, g;
  const o = document.createElement("div");
  o.className = "tc-panel", o.style[e.position === "bottom-right" ? "right" : "left"] = "20px", o.style.bottom = "72px";
  const a = ((h = e.modes) == null ? void 0 : h.feedback) !== !1, r = ((C = e.modes) == null ? void 0 : C.support) !== !1;
  (g = e.modes) == null || g.client;
  const s = `${e.apiUrl}/my/${e.key}`, c = [
    { key: "feedback", label: "Feedback", question: e.feedbackQuestion || "What could we do better?", enabled: a },
    { key: "support", label: "Support", question: "What do you need help understanding?", enabled: r }
  ], d = c.filter((f) => f.enabled);
  function p() {
    o.innerHTML = "";
    const f = document.createElement("div");
    f.className = "tc-heading", f.textContent = "Give your 2 cents", o.appendChild(f);
    let T = 0;
    if (M(o, (l) => {
      T = l;
    }), d.length > 0) {
      let l = function(m) {
        const u = c.find((w) => w.key === m);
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
            sentiment: T,
            responses: { primary: w }
          });
        }), b.appendChild(y), setTimeout(() => x.focus(), 50);
      }, L = function() {
        k.innerHTML = "";
        for (const m of d) {
          const u = document.createElement("button");
          u.className = "tc-tab-btn" + (m.key === S ? " active" : ""), u.type = "button", u.textContent = m.label, u.addEventListener("click", () => {
            S = m.key, L(), l(m.key);
          }), k.appendChild(u);
        }
      };
      const k = document.createElement("div");
      k.className = "tc-tab-bar";
      const b = document.createElement("div");
      b.className = "tc-tab-content";
      let S = d[0].key;
      L(), l(S), o.appendChild(k), o.appendChild(b);
    }
    {
      const l = document.createElement("a");
      l.href = s, l.target = "_blank", l.rel = "noopener", l.style.cssText = `display:block;width:100%;text-align:center;margin-top:14px;padding:8px 0;font-size:11px;color:${e.theme.accentColor};background:none;border:none;border-top:1px solid #eee;cursor:pointer;font-family:inherit;text-decoration:none;`, l.textContent = "See what we’re working on →", o.appendChild(l);
    }
  }
  return p(), t.appendChild(o), {
    open: () => {
      (!o.hasChildNodes() || o.querySelector(".tc-thank-you")) && p(), o.classList.add("open");
    },
    close: () => o.classList.remove("open")
  };
}
function j(t) {
  const e = {
    url: window.location.href,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  };
  return t || (e.viewport = `${window.innerWidth}x${window.innerHeight}`, e.userAgent = navigator.userAgent, e.sessionId = A()), e;
}
function A() {
  const t = "__tc_sid";
  let e = null;
  try {
    e = sessionStorage.getItem(t);
  } catch {
  }
  if (!e) {
    e = typeof crypto < "u" && typeof crypto.randomUUID == "function" ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    try {
      sessionStorage.setItem(t, e);
    } catch {
    }
  }
  return e;
}
async function O(t, e, n) {
  await fetch(`${t}/api/v1/feedback`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": e,
      "x-idempotency-key": n.idempotencyKey
    },
    body: JSON.stringify(n)
  });
}
function B(t) {
  const e = N(t), { shadowRoot: n } = I(), o = document.createElement("style");
  o.textContent = q(e.theme), n.appendChild(o);
  const a = document.createElement("div");
  n.appendChild(a);
  let r = {};
  const s = e.respectDNT && navigator.doNotTrack === "1", c = H(a, e, async (p) => {
    var g;
    const h = j(s), C = crypto.randomUUID();
    await O(e.apiUrl, e.key, {
      type: p.type,
      supportCategory: p.supportCategory,
      sentiment: p.sentiment,
      responses: p.responses,
      metadata: { ...h, ...r },
      idempotencyKey: C,
      customMetadata: e.metadata
    }), (g = e.onSubmit) == null || g.call(e, p), c.close(), d = !1, sessionStorage.removeItem("tc_widget_open"), P(a);
  });
  let d = !1;
  return F(a, e, () => {
    d ? (c.close(), d = !1, sessionStorage.removeItem("tc_widget_open")) : (c.open(), d = !0, sessionStorage.setItem("tc_widget_open", "1"));
  }), sessionStorage.getItem("tc_widget_open") === "1" && (c.open(), d = !0), {
    open: () => {
      c.open(), d = !0, sessionStorage.setItem("tc_widget_open", "1");
    },
    close: () => {
      c.close(), d = !1, sessionStorage.removeItem("tc_widget_open");
    },
    destroy: () => {
      U(), sessionStorage.removeItem("tc_widget_open");
    },
    setUser: (p) => {
      r = { ...r, ...p };
    }
  };
}
function P(t) {
  const e = t.querySelector(".tc-panel");
  e && (e.innerHTML = `<div class="tc-thank-you">Thanks! We'll get back to you.</div>`, setTimeout(() => e.classList.remove("open"), 2e3));
}
function R(t, e) {
  import("./client-portal-DMxuJnDG.js").then(({ renderClientPortal: n }) => {
    const o = N({
      key: e.key,
      apiUrl: e.apiUrl,
      theme: e.theme
    }), a = document.createElement("style");
    a.textContent = `
      * { box-sizing: border-box; }
      body { font-family: 'DM Sans', system-ui, sans-serif; }
      .tc-back-btn { background:none;border:none;cursor:pointer;font-size:12px;color:#888;padding:4px 0;margin-bottom:8px;font-family:inherit; }
      .tc-heading { font-size:16px;font-weight:600;text-align:center;margin-bottom:8px; }
    `, document.head.appendChild(a), n(t, o, () => {
    });
  });
}
if (typeof document < "u") {
  const t = document.currentScript;
  if (t != null && t.dataset.key) {
    const n = new URL(t.src).origin;
    B({ key: t.dataset.key, apiUrl: n });
  }
}
export {
  R as _renderClientPortal,
  B as init
};
