const z = {
  mode: "float",
  position: "bottom-right",
  delay: 3e3,
  screenshot: !0,
  respectDNT: !0,
  triggerShape: "pill",
  modes: { feedback: !0, support: !0, fanmail: !0 },
  apiUrl: "https://api.twocents.dev",
  theme: {
    accentColor: "#4F46E5",
    textColor: "#1a1a1a",
    backgroundColor: "#ffffff",
    fontFamily: "system-ui, sans-serif",
    radius: "8px"
  }
};
function U(t) {
  if (!t.key) throw new Error("key is required");
  return {
    ...z,
    ...t,
    theme: { ...z.theme, ...t.theme },
    modes: { ...z.modes, ...t.modes }
  };
}
const I = ["--primary", "--accent", "--brand", "--theme-color", "--color-primary"], q = "#4F46E5";
function M() {
  const t = window.getComputedStyle(document.body), e = window.getComputedStyle(document.documentElement), n = D(e) ?? q;
  return {
    fontFamily: t.fontFamily || "system-ui, sans-serif",
    textColor: t.color || "#1a1a1a",
    backgroundColor: t.backgroundColor || "#ffffff",
    accentColor: n,
    radius: "8px"
  };
}
function D(t) {
  for (const e of I) {
    const n = t.getPropertyValue(e).trim();
    if (n) return n;
  }
  return null;
}
const A = "twocents-widget-host";
let i = null, S = null;
function H() {
  return i ? { host: i, shadowRoot: S } : (i = document.createElement("div"), i.id = A, i.style.position = "fixed", i.style.zIndex = "2147483647", i.style.top = "0", i.style.left = "0", i.style.width = "0", i.style.height = "0", i.style.overflow = "visible", S = i.attachShadow({ mode: "open" }), document.body.appendChild(i), { host: i, shadowRoot: S });
}
function j() {
  i && document.body.contains(i) && document.body.removeChild(i), i = null, S = null;
}
function O(t) {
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
function P(t, e, n) {
  if (e.mode === "manual") return;
  if (e.mode === "tab") {
    const r = document.createElement("button");
    r.className = "tc-tab", r.textContent = "Feedback", r.style.position = "fixed", r.style[e.position === "bottom-right" ? "right" : "left"] = "0", r.style.bottom = "50%", r.addEventListener("click", n), t.appendChild(r);
    return;
  }
  const o = document.createElement("button"), s = e.triggerShape || "pill";
  s === "pill" ? (o.className = "tc-trigger tc-trigger-pill", o.textContent = "Two Cents") : s === "coin" ? (o.className = "tc-trigger tc-trigger-coin", o.textContent = "2C") : (o.className = "tc-trigger tc-trigger-square", o.textContent = "2C"), o.style.position = "fixed", o.style.bottom = "20px", o.style[e.position === "bottom-right" ? "right" : "left"] = "20px", o.addEventListener("click", n), t.appendChild(o), setTimeout(() => o.classList.add("visible"), e.delay);
}
const R = ["😤", "😕", "😐", "🙂", "😍"], T = ["Frustrated", "Disappointed", "Meh", "Happy", "Love it"];
function W(t, e) {
  const n = document.createElement("div");
  n.className = "tc-sentiments";
  const o = document.createElement("div");
  o.className = "tc-sentiment-label", R.forEach((s, r) => {
    const a = document.createElement("button");
    a.className = "tc-sentiment-btn", a.textContent = s, a.setAttribute("aria-label", T[r]), a.addEventListener("mouseenter", () => {
      n.querySelector(".tc-sentiment-btn.selected") || (o.textContent = T[r]);
    }), a.addEventListener("mouseleave", () => {
      n.querySelector(".tc-sentiment-btn.selected") || (o.textContent = "");
    }), a.addEventListener("click", () => {
      n.querySelectorAll(".tc-sentiment-btn").forEach((f) => f.classList.remove("selected")), a.classList.add("selected"), o.textContent = T[r], e(r + 1);
    }), n.appendChild(a);
  }), t.appendChild(n), t.appendChild(o);
}
function B(t, e, n) {
  var k, g, L, N;
  const o = document.createElement("div");
  o.className = "tc-panel", o.style[e.position === "bottom-right" ? "right" : "left"] = "20px", o.style.bottom = "72px";
  const s = ((k = e.modes) == null ? void 0 : k.feedback) !== !1, r = ((g = e.modes) == null ? void 0 : g.support) !== !1, a = ((L = e.modes) == null ? void 0 : L.fanmail) !== !1, f = ((N = e.modes) == null ? void 0 : N.client) === !0, p = `${e.apiUrl}/my/${e.key}`, d = [
    { key: "feedback", label: "Feedback", question: "What's broken?", enabled: s },
    { key: "support", label: "Support", question: "What do you need help understanding?", enabled: r },
    { key: "fanmail", label: "Fan Mail", question: "Send us some love", enabled: a }
  ], c = d.filter((x) => x.enabled);
  function C() {
    o.innerHTML = "";
    const x = document.createElement("div");
    x.className = "tc-heading", x.textContent = "Give your 2 cents", o.appendChild(x);
    let _ = 0;
    if (W(o, (l) => {
      _ = l;
    }), c.length > 0) {
      let l = function(m) {
        const u = d.find((v) => v.key === m);
        b.innerHTML = "";
        const $ = document.createElement("div");
        $.className = "tc-tab-question", $.textContent = u.question, b.appendChild($);
        const y = document.createElement("textarea");
        y.className = "tc-textarea", y.placeholder = "Type here...", b.appendChild(y);
        const h = document.createElement("button");
        h.className = "tc-submit", h.type = "button", h.textContent = "Send", h.addEventListener("click", () => {
          const v = y.value.trim();
          v && n({
            type: m,
            sentiment: _,
            responses: { primary: v }
          });
        }), b.appendChild(h), setTimeout(() => y.focus(), 50);
      }, F = function() {
        w.innerHTML = "";
        for (const m of c) {
          const u = document.createElement("button");
          u.className = "tc-tab-btn" + (m.key === E ? " active" : ""), u.type = "button", u.textContent = m.label, u.addEventListener("click", () => {
            E = m.key, F(), l(m.key);
          }), w.appendChild(u);
        }
      };
      const w = document.createElement("div");
      w.className = "tc-tab-bar";
      const b = document.createElement("div");
      b.className = "tc-tab-content";
      let E = c[0].key;
      F(), l(E), o.appendChild(w), o.appendChild(b);
    }
    if (f) {
      const l = document.createElement("a");
      l.href = p, l.target = "_blank", l.rel = "noopener", l.style.cssText = `display:block;width:100%;text-align:center;margin-top:14px;padding:8px 0;font-size:11px;color:${e.theme.accentColor};background:none;border:none;border-top:1px solid #eee;cursor:pointer;font-family:inherit;text-decoration:none;`, l.textContent = "See what’s up →", o.appendChild(l);
    }
  }
  return C(), t.appendChild(o), {
    open: () => {
      (!o.hasChildNodes() || o.querySelector(".tc-thank-you")) && C(), o.classList.add("open");
    },
    close: () => o.classList.remove("open")
  };
}
function Y(t) {
  const e = {
    url: window.location.href,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  };
  return t || (e.viewport = `${window.innerWidth}x${window.innerHeight}`, e.userAgent = navigator.userAgent, e.sessionId = J()), e;
}
function J() {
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
async function K(t, e, n) {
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
function V(t) {
  const e = M(), n = U({
    ...t,
    theme: { ...e, ...t.theme }
  }), { shadowRoot: o } = H(), s = document.createElement("style");
  s.textContent = O(n.theme), o.appendChild(s);
  const r = document.createElement("div");
  o.appendChild(r);
  let a = {};
  const f = n.respectDNT && navigator.doNotTrack === "1", p = B(r, n, async (c) => {
    var g;
    const C = Y(f), k = crypto.randomUUID();
    await K(n.apiUrl, n.key, {
      type: c.type,
      supportCategory: c.supportCategory,
      sentiment: c.sentiment,
      responses: c.responses,
      metadata: { ...C, ...a },
      idempotencyKey: k,
      customMetadata: n.metadata
    }), (g = n.onSubmit) == null || g.call(n, c), p.close(), d = !1, sessionStorage.removeItem("tc_widget_open"), G(r);
  });
  let d = !1;
  return P(r, n, () => {
    d ? (p.close(), d = !1, sessionStorage.removeItem("tc_widget_open")) : (p.open(), d = !0, sessionStorage.setItem("tc_widget_open", "1"));
  }), sessionStorage.getItem("tc_widget_open") === "1" && (p.open(), d = !0), {
    open: () => {
      p.open(), d = !0, sessionStorage.setItem("tc_widget_open", "1");
    },
    close: () => {
      p.close(), d = !1, sessionStorage.removeItem("tc_widget_open");
    },
    destroy: () => {
      j(), sessionStorage.removeItem("tc_widget_open");
    },
    setUser: (c) => {
      a = { ...a, ...c };
    }
  };
}
function G(t) {
  const e = t.querySelector(".tc-panel");
  e && (e.innerHTML = `<div class="tc-thank-you">Thanks! We'll get back to you.</div>`, setTimeout(() => e.classList.remove("open"), 2e3));
}
function Q(t, e) {
  import("./client-portal-DMxuJnDG.js").then(({ renderClientPortal: n }) => {
    const o = U({
      key: e.key,
      apiUrl: e.apiUrl,
      theme: e.theme
    }), s = document.createElement("style");
    s.textContent = `
      * { box-sizing: border-box; }
      body { font-family: 'DM Sans', system-ui, sans-serif; }
      .tc-back-btn { background:none;border:none;cursor:pointer;font-size:12px;color:#888;padding:4px 0;margin-bottom:8px;font-family:inherit; }
      .tc-heading { font-size:16px;font-weight:600;text-align:center;margin-bottom:8px; }
    `, document.head.appendChild(s), n(t, o, () => {
    });
  });
}
if (typeof document < "u") {
  const t = document.currentScript;
  if (t != null && t.dataset.key) {
    const n = new URL(t.src).origin;
    V({ key: t.dataset.key, apiUrl: n });
  }
}
export {
  Q as _renderClientPortal,
  V as init
};
