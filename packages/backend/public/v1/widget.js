const L = {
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
function U(t) {
  if (!t.key) throw new Error("key is required");
  return {
    ...L,
    ...t,
    theme: { ...L.theme, ...t.theme },
    modes: { ...L.modes, ...t.modes }
  };
}
const _ = "twocents-widget-host";
let a = null, z = null;
function F() {
  return a ? { host: a, shadowRoot: z } : (a = document.createElement("div"), a.id = _, a.style.position = "fixed", a.style.zIndex = "2147483647", a.style.top = "0", a.style.left = "0", a.style.width = "0", a.style.height = "0", a.style.overflow = "visible", z = a.attachShadow({ mode: "open" }), document.body.appendChild(a), { host: a, shadowRoot: z });
}
function q() {
  a && document.body.contains(a) && document.body.removeChild(a), a = null, z = null;
}
function M(t) {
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
    .tc-confirm-title {
      font-size: 16px; font-weight: 700; text-align: center;
      margin-bottom: 4px;
    }
    .tc-confirm-position {
      font-size: 13px; text-align: center; margin-bottom: 16px;
      color: ${t.accentColor};
    }
    .tc-confirm-position strong { font-weight: 700; }
    .tc-confirm-label {
      font-size: 12px; font-weight: 600; color: #888;
      margin-bottom: 6px;
    }
    .tc-confirm-link-row {
      display: flex; gap: 6px; align-items: center;
    }
    .tc-confirm-link-input {
      flex: 1; font-size: 11px; padding: 8px;
      border: 1px solid #ddd; border-radius: 6px;
      background: #f9f9f9; color: ${t.textColor};
      font-family: ${t.fontFamily};
      overflow: hidden; text-overflow: ellipsis;
    }
    .tc-confirm-copy-btn {
      padding: 8px 12px; border-radius: 6px; border: none;
      background: ${t.accentColor}; color: #fff;
      font-size: 12px; font-weight: 600; cursor: pointer;
      font-family: ${t.fontFamily}; white-space: nowrap;
    }
    .tc-confirm-copy-btn:hover { opacity: 0.9; }
    .tc-confirm-name-input {
      width: 100%; padding: 8px; font-size: 13px;
      border: 1px solid #ddd; border-radius: 6px;
      font-family: ${t.fontFamily}; color: ${t.textColor};
    }
    .tc-confirm-name-input:focus {
      outline: none; border-color: ${t.accentColor};
    }
    .tc-confirm-auto-name {
      font-size: 11px; color: #aaa; margin-top: 4px;
      margin-bottom: 16px; font-style: italic;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
  `;
}
function D(t, e, r) {
  if (e.mode === "manual") return;
  if (e.mode === "tab") {
    const o = document.createElement("button");
    o.className = "tc-tab", o.textContent = "Feedback", o.style.position = "fixed", o.style[e.position === "bottom-right" ? "right" : "left"] = "0", o.style.bottom = "50%", o.addEventListener("click", r), t.appendChild(o);
    return;
  }
  const n = document.createElement("button"), c = e.triggerShape || "pill";
  c === "pill" ? (n.className = "tc-trigger tc-trigger-pill", n.textContent = "Two Cents") : c === "coin" ? (n.className = "tc-trigger tc-trigger-coin", n.textContent = "2C") : (n.className = "tc-trigger tc-trigger-square", n.textContent = "2C"), n.style.position = "fixed", n.style.bottom = "20px", n.style[e.position === "bottom-right" ? "right" : "left"] = "20px", n.addEventListener("click", r), t.appendChild(n), setTimeout(() => n.classList.add("visible"), e.delay);
}
const j = ["😤", "😕", "😐", "🙂", "😍"], I = ["Frustrated", "Disappointed", "Meh", "Happy", "Love it"];
function H(t, e) {
  const r = document.createElement("div");
  r.className = "tc-sentiments";
  const n = document.createElement("div");
  n.className = "tc-sentiment-label", j.forEach((c, o) => {
    const s = document.createElement("button");
    s.className = "tc-sentiment-btn", s.textContent = c, s.setAttribute("aria-label", I[o]), s.addEventListener("mouseenter", () => {
      r.querySelector(".tc-sentiment-btn.selected") || (n.textContent = I[o]);
    }), s.addEventListener("mouseleave", () => {
      r.querySelector(".tc-sentiment-btn.selected") || (n.textContent = "");
    }), s.addEventListener("click", () => {
      r.querySelectorAll(".tc-sentiment-btn").forEach((d) => d.classList.remove("selected")), s.classList.add("selected"), n.textContent = I[o], e(o + 1);
    }), r.appendChild(s);
  }), t.appendChild(r), t.appendChild(n);
}
function O(t, e, r) {
  var C, x, b, g;
  const n = document.createElement("div");
  n.className = "tc-panel", n.style[e.position === "bottom-right" ? "right" : "left"] = "20px", n.style.bottom = "72px";
  const c = ((C = e.modes) == null ? void 0 : C.feedback) !== !1, o = ((x = e.modes) == null ? void 0 : x.support) !== !1, s = ((b = e.modes) == null ? void 0 : b.fanmail) !== !1;
  (g = e.modes) == null || g.client;
  const d = `${e.apiUrl}/my/${e.key}`, m = [
    { key: "feedback", label: "Feedback", question: e.feedbackQuestion || "What's broken?", enabled: c },
    { key: "support", label: "Support", question: "What do you need help understanding?", enabled: o },
    { key: "fanmail", label: "Fan Mail", question: "Send us some love", enabled: s }
  ], l = m.filter((y) => y.enabled);
  function f() {
    n.innerHTML = "";
    const y = document.createElement("div");
    y.className = "tc-heading", y.textContent = "Give your 2 cents", n.appendChild(y);
    let u = 0;
    if (H(n, (p) => {
      u = p;
    }), l.length > 0) {
      let p = function(w) {
        const $ = m.find((N) => N.key === w);
        h.innerHTML = "";
        const T = document.createElement("div");
        T.className = "tc-tab-question", T.textContent = $.question, h.appendChild(T);
        const E = document.createElement("textarea");
        E.className = "tc-textarea", E.placeholder = "Type here...", h.appendChild(E);
        const S = document.createElement("button");
        S.className = "tc-submit", S.type = "button", S.textContent = "Send", S.addEventListener("click", () => {
          const N = E.value.trim();
          N && r({
            type: w,
            sentiment: u,
            responses: { primary: N }
          });
        }), h.appendChild(S), setTimeout(() => E.focus(), 50);
      }, k = function() {
        v.innerHTML = "";
        for (const w of l) {
          const $ = document.createElement("button");
          $.className = "tc-tab-btn" + (w.key === i ? " active" : ""), $.type = "button", $.textContent = w.label, $.addEventListener("click", () => {
            i = w.key, k(), p(w.key);
          }), v.appendChild($);
        }
      };
      const v = document.createElement("div");
      v.className = "tc-tab-bar";
      const h = document.createElement("div");
      h.className = "tc-tab-content";
      let i = l[0].key;
      k(), p(i), n.appendChild(v), n.appendChild(h);
    }
    {
      const p = document.createElement("a");
      p.href = d, p.target = "_blank", p.rel = "noopener", p.style.cssText = `display:block;width:100%;text-align:center;margin-top:14px;padding:8px 0;font-size:11px;color:${e.theme.accentColor};background:none;border:none;border-top:1px solid #eee;cursor:pointer;font-family:inherit;text-decoration:none;`, p.textContent = "See what we’re working on →", n.appendChild(p);
    }
  }
  return f(), t.appendChild(n), {
    open: () => {
      (!n.hasChildNodes() || n.querySelector(".tc-thank-you")) && f(), n.classList.add("open");
    },
    close: () => n.classList.remove("open")
  };
}
function R(t) {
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
async function B(t, e, r) {
  return (await fetch(`${t}/api/v1/feedback`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": e,
      "x-idempotency-key": r.idempotencyKey
    },
    body: JSON.stringify(r)
  })).json();
}
function P(t, e, r, n, c) {
  const o = t.querySelector(".tc-panel");
  if (!o) return;
  const s = e.apiUrl, d = `${s}/my/${e.key}?track=${encodeURIComponent(r)}&tab=tickets`, m = n.slice(0, 50);
  o.innerHTML = "";
  const l = document.createElement("div");
  l.className = "tc-confirm-title", l.textContent = "Ticket submitted!", o.appendChild(l);
  const f = document.createElement("div");
  f.className = "tc-confirm-position", f.textContent = "Finding your place in line...", o.appendChild(f);
  const C = document.createElement("div");
  C.className = "tc-confirm-label", C.textContent = "Keep track of it here", o.appendChild(C);
  const x = document.createElement("div");
  x.className = "tc-confirm-link-row";
  const b = document.createElement("input");
  b.type = "text", b.readOnly = !0, b.value = d, b.className = "tc-confirm-link-input", x.appendChild(b);
  const g = document.createElement("button");
  g.type = "button", g.className = "tc-confirm-copy-btn", g.textContent = "Copy", g.addEventListener("click", () => {
    navigator.clipboard.writeText(d).then(() => {
      g.textContent = "Copied!", setTimeout(() => {
        g.textContent = "Copy";
      }, 2e3);
    });
  }), x.appendChild(g), o.appendChild(x);
  const y = document.createElement("div");
  y.className = "tc-confirm-label", y.style.marginTop = "16px", y.textContent = "Name your ticket", o.appendChild(y);
  const u = document.createElement("input");
  u.type = "text", u.className = "tc-confirm-name-input", u.placeholder = "e.g. Login button bug", u.maxLength = 100, o.appendChild(u);
  const p = document.createElement("div");
  p.className = "tc-confirm-auto-name", p.textContent = m, o.appendChild(p);
  const k = document.createElement("button");
  k.type = "button", k.className = "tc-submit", k.textContent = "Done", k.addEventListener("click", () => {
    const i = u.value.trim() || m;
    fetch(`${s}/api/v1/portal/name-ticket`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: r, name: i })
    }).catch(() => {
    }), c();
  }), o.appendChild(k);
  let v = !1;
  function h() {
    const i = u.value.trim();
    !i || v || (v = !0, fetch(`${s}/api/v1/portal/name-ticket`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: r, name: i })
    }).catch(() => {
    }));
  }
  u.addEventListener("blur", h), u.addEventListener("keydown", (i) => {
    i.key === "Enter" && (i.preventDefault(), h(), u.blur());
  }), fetch(`${s}/api/v1/portal/ticket-status?token=${encodeURIComponent(r)}`).then((i) => i.ok ? i.json() : null).then((i) => {
    i && i.position > 0 ? f.innerHTML = `Your ticket is <strong>#${i.position}</strong> in line out of ${i.total}` : i && (f.textContent = "Your ticket has been submitted");
  }).catch(() => {
    f.textContent = "Your ticket has been submitted";
  });
}
function Y(t) {
  const e = U(t), { shadowRoot: r } = F(), n = document.createElement("style");
  n.textContent = M(e.theme), r.appendChild(n);
  const c = document.createElement("div");
  r.appendChild(c);
  let o = {};
  const s = e.respectDNT && navigator.doNotTrack === "1", d = O(c, e, async (l) => {
    var b;
    const f = R(s), C = crypto.randomUUID(), x = await B(e.apiUrl, e.key, {
      type: l.type,
      supportCategory: l.supportCategory,
      sentiment: l.sentiment,
      responses: l.responses,
      metadata: { ...f, ...o },
      idempotencyKey: C,
      customMetadata: e.metadata
    });
    (b = e.onSubmit) == null || b.call(e, l), x.replyToken ? P(c, e, x.replyToken, l.responses.primary, () => {
      d.close(), m = !1, sessionStorage.removeItem("tc_widget_open");
    }) : (d.close(), m = !1, sessionStorage.removeItem("tc_widget_open"), J(c));
  });
  let m = !1;
  return D(c, e, () => {
    m ? (d.close(), m = !1, sessionStorage.removeItem("tc_widget_open")) : (d.open(), m = !0, sessionStorage.setItem("tc_widget_open", "1"));
  }), sessionStorage.getItem("tc_widget_open") === "1" && (d.open(), m = !0), {
    open: () => {
      d.open(), m = !0, sessionStorage.setItem("tc_widget_open", "1");
    },
    close: () => {
      d.close(), m = !1, sessionStorage.removeItem("tc_widget_open");
    },
    destroy: () => {
      q(), sessionStorage.removeItem("tc_widget_open");
    },
    setUser: (l) => {
      o = { ...o, ...l };
    }
  };
}
function J(t) {
  const e = t.querySelector(".tc-panel");
  e && (e.innerHTML = `<div class="tc-thank-you">Thanks! We'll get back to you.</div>`, setTimeout(() => e.classList.remove("open"), 2e3));
}
function W(t, e) {
  import("./client-portal-DMxuJnDG.js").then(({ renderClientPortal: r }) => {
    const n = U({
      key: e.key,
      apiUrl: e.apiUrl,
      theme: e.theme
    }), c = document.createElement("style");
    c.textContent = `
      * { box-sizing: border-box; }
      body { font-family: 'DM Sans', system-ui, sans-serif; }
      .tc-back-btn { background:none;border:none;cursor:pointer;font-size:12px;color:#888;padding:4px 0;margin-bottom:8px;font-family:inherit; }
      .tc-heading { font-size:16px;font-weight:600;text-align:center;margin-bottom:8px; }
    `, document.head.appendChild(c), r(t, n, () => {
    });
  });
}
if (typeof document < "u") {
  const t = document.currentScript;
  if (t != null && t.dataset.key) {
    const r = new URL(t.src).origin;
    Y({ key: t.dataset.key, apiUrl: r });
  }
}
export {
  W as _renderClientPortal,
  Y as init
};
