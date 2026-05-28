const z = {
  mode: "float",
  position: "bottom-right",
  delay: 3e3,
  screenshot: !0,
  respectDNT: !0,
  triggerShape: "pill",
  modes: { feedback: !0, support: !1 },
  apiUrl: "https://twocentsbackend-production.up.railway.app",
  theme: {
    accentColor: "#9B7ED8",
    textColor: "#1a1a1a",
    backgroundColor: "#ffffff",
    fontFamily: "system-ui, sans-serif",
    radius: "8px"
  }
};
function I(t) {
  if (!t.key) throw new Error("key is required");
  return {
    ...z,
    ...t,
    theme: { ...z.theme, ...t.theme },
    modes: { ...z.modes, ...t.modes }
  };
}
const U = "twocents-widget-host";
let c = null, S = null;
function _() {
  return c ? { host: c, shadowRoot: S } : (c = document.createElement("div"), c.id = U, c.style.position = "fixed", c.style.zIndex = "2147483647", c.style.top = "0", c.style.left = "0", c.style.width = "0", c.style.height = "0", c.style.overflow = "visible", S = c.attachShadow({ mode: "open" }), document.body.appendChild(c), { host: c, shadowRoot: S });
}
function F() {
  c && document.body.contains(c) && document.body.removeChild(c), c = null, S = null;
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
  const n = document.createElement("button"), i = e.triggerShape || "pill";
  i === "pill" ? (n.className = "tc-trigger tc-trigger-pill", n.textContent = "Two Cents") : i === "coin" ? (n.className = "tc-trigger tc-trigger-coin", n.textContent = "2C") : (n.className = "tc-trigger tc-trigger-square", n.textContent = "2C"), n.style.position = "fixed", n.style.bottom = "20px", n.style[e.position === "bottom-right" ? "right" : "left"] = "20px", n.addEventListener("click", r), t.appendChild(n), setTimeout(() => n.classList.add("visible"), e.delay);
}
const M = ["😤", "😕", "😐", "🙂", "😍"], T = ["Frustrated", "Disappointed", "Meh", "Happy", "Love it"];
function j(t, e) {
  const r = document.createElement("div");
  r.className = "tc-sentiments";
  const n = document.createElement("div");
  n.className = "tc-sentiment-label", M.forEach((i, o) => {
    const s = document.createElement("button");
    s.className = "tc-sentiment-btn", s.textContent = i, s.setAttribute("aria-label", T[o]), s.addEventListener("mouseenter", () => {
      r.querySelector(".tc-sentiment-btn.selected") || (n.textContent = T[o]);
    }), s.addEventListener("mouseleave", () => {
      r.querySelector(".tc-sentiment-btn.selected") || (n.textContent = "");
    }), s.addEventListener("click", () => {
      r.querySelectorAll(".tc-sentiment-btn").forEach((l) => l.classList.remove("selected")), s.classList.add("selected"), n.textContent = T[o], e(o + 1);
    }), r.appendChild(s);
  }), t.appendChild(r), t.appendChild(n);
}
function H(t, e, r) {
  var x, C, g;
  const n = document.createElement("div");
  n.className = "tc-panel", n.style[e.position === "bottom-right" ? "right" : "left"] = "20px", n.style.bottom = "72px";
  const i = ((x = e.modes) == null ? void 0 : x.feedback) !== !1, o = ((C = e.modes) == null ? void 0 : C.support) !== !1;
  (g = e.modes) == null || g.client;
  const s = `${e.apiUrl}/my/${e.key}`, l = [
    { key: "feedback", label: "Feedback", question: e.feedbackQuestion || "What could we do better?", enabled: i },
    { key: "support", label: "Support", question: "What do you need help understanding?", enabled: o }
  ], p = l.filter((u) => u.enabled);
  function m() {
    n.innerHTML = "";
    const u = document.createElement("div");
    u.className = "tc-heading", u.textContent = "Give your Two Cents", n.appendChild(u);
    let y = 0;
    if (j(n, (d) => {
      y = d;
    }), p.length > 0) {
      let d = function(h) {
        const a = l.find((E) => E.key === h);
        b.innerHTML = "";
        const N = document.createElement("div");
        N.className = "tc-tab-question", N.textContent = a.question, b.appendChild(N);
        const v = document.createElement("textarea");
        v.className = "tc-textarea", v.placeholder = "Type here...", b.appendChild(v);
        const $ = document.createElement("button");
        $.className = "tc-submit", $.type = "button", $.textContent = "Send", $.addEventListener("click", () => {
          const E = v.value.trim();
          E && r({
            type: h,
            sentiment: y,
            responses: { primary: E }
          });
        }), b.appendChild($), setTimeout(() => v.focus(), 50);
      }, f = function() {
        k.innerHTML = "";
        for (const h of p) {
          const a = document.createElement("button");
          a.className = "tc-tab-btn" + (h.key === w ? " active" : ""), a.type = "button", a.textContent = h.label, a.addEventListener("click", () => {
            w = h.key, f(), d(h.key);
          }), k.appendChild(a);
        }
      };
      const k = document.createElement("div");
      k.className = "tc-tab-bar";
      const b = document.createElement("div");
      b.className = "tc-tab-content";
      let w = p[0].key;
      f(), d(w), n.appendChild(k), n.appendChild(b);
    }
    {
      const d = document.createElement("a");
      d.href = s, d.target = "_blank", d.rel = "noopener", d.style.cssText = `display:block;width:100%;text-align:center;margin-top:14px;padding:8px 0;font-size:11px;color:${e.theme.accentColor};background:none;border:none;border-top:1px solid #eee;cursor:pointer;font-family:inherit;text-decoration:none;`, d.textContent = "See what we’re working on →", n.appendChild(d);
    }
  }
  return m(), t.appendChild(n), {
    open: () => {
      (!n.hasChildNodes() || n.querySelector(".tc-thank-you")) && m(), n.classList.add("open");
    },
    close: () => n.classList.remove("open")
  };
}
function O(t) {
  const e = {
    url: window.location.href,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  };
  return t || (e.viewport = `${window.innerWidth}x${window.innerHeight}`, e.userAgent = navigator.userAgent, e.sessionId = R()), e;
}
function R() {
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
async function A(t, e, r) {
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
function B(t, e, r, n, i) {
  const o = t.querySelector(".tc-panel");
  if (!o) return;
  const s = e.apiUrl, l = `${s}/my/${e.key}?track=${encodeURIComponent(r)}&tab=tickets`, p = n.slice(0, 50);
  o.innerHTML = "";
  const m = document.createElement("div");
  m.className = "tc-confirm-title", m.textContent = "Ticket submitted!", o.appendChild(m);
  const x = document.createElement("div");
  x.className = "tc-confirm-position", x.textContent = "Finding your place in line...", o.appendChild(x);
  const C = document.createElement("div");
  C.className = "tc-confirm-label", C.textContent = "Keep track of it here", o.appendChild(C);
  const g = document.createElement("div");
  g.className = "tc-confirm-link-row";
  const u = document.createElement("input");
  u.type = "text", u.readOnly = !0, u.value = l, u.className = "tc-confirm-link-input", g.appendChild(u);
  const y = document.createElement("button");
  y.type = "button", y.className = "tc-confirm-copy-btn", y.textContent = "Copy", y.addEventListener("click", () => {
    navigator.clipboard.writeText(l).then(() => {
      y.textContent = "Copied!", setTimeout(() => {
        y.textContent = "Copy";
      }, 2e3);
    });
  }), g.appendChild(y), o.appendChild(g);
  const d = document.createElement("div");
  d.className = "tc-confirm-label", d.style.marginTop = "16px", d.textContent = "Name your ticket", o.appendChild(d);
  const f = document.createElement("input");
  f.type = "text", f.className = "tc-confirm-name-input", f.placeholder = "e.g. Login button bug", f.maxLength = 100, o.appendChild(f);
  const k = document.createElement("div");
  k.className = "tc-confirm-auto-name", k.textContent = p, o.appendChild(k);
  const b = document.createElement("button");
  b.type = "button", b.className = "tc-submit", b.textContent = "Done", b.addEventListener("click", () => {
    const a = f.value.trim() || p;
    fetch(`${s}/api/v1/portal/name-ticket`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: r, name: a })
    }).catch(() => {
    }), i();
  }), o.appendChild(b);
  let w = !1;
  function h() {
    const a = f.value.trim();
    !a || w || (w = !0, fetch(`${s}/api/v1/portal/name-ticket`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: r, name: a })
    }).catch(() => {
    }));
  }
  f.addEventListener("blur", h), f.addEventListener("keydown", (a) => {
    a.key === "Enter" && (a.preventDefault(), h(), f.blur());
  }), fetch(`${s}/api/v1/portal/ticket-status?token=${encodeURIComponent(r)}`).then((a) => a.ok ? a.json() : null).then((a) => {
    a && a.position > 0 ? x.innerHTML = `Your ticket is <strong>#${a.position}</strong> in line out of ${a.total}` : a && (x.textContent = "Your ticket has been submitted");
  }).catch(() => {
    x.textContent = "Your ticket has been submitted";
  });
}
function L(t) {
  const e = I(t), { shadowRoot: r } = _(), n = document.createElement("style");
  n.textContent = q(e.theme), r.appendChild(n);
  const i = document.createElement("div");
  r.appendChild(i);
  let o = {};
  const s = e.respectDNT && navigator.doNotTrack === "1", l = H(i, e, async (m) => {
    var u;
    const x = O(s), C = crypto.randomUUID(), g = await A(e.apiUrl, e.key, {
      type: m.type,
      supportCategory: m.supportCategory,
      sentiment: m.sentiment,
      responses: m.responses,
      metadata: { ...x, ...o },
      idempotencyKey: C,
      customMetadata: e.metadata
    });
    (u = e.onSubmit) == null || u.call(e, m), g.replyToken ? B(i, e, g.replyToken, m.responses.primary, () => {
      l.close(), p = !1, sessionStorage.removeItem("tc_widget_open");
    }) : (l.close(), p = !1, sessionStorage.removeItem("tc_widget_open"), P(i));
  });
  let p = !1;
  return D(i, e, () => {
    p ? (l.close(), p = !1, sessionStorage.removeItem("tc_widget_open")) : (l.open(), p = !0, sessionStorage.setItem("tc_widget_open", "1"));
  }), sessionStorage.getItem("tc_widget_open") === "1" && (l.open(), p = !0), {
    open: () => {
      l.open(), p = !0, sessionStorage.setItem("tc_widget_open", "1");
    },
    close: () => {
      l.close(), p = !1, sessionStorage.removeItem("tc_widget_open");
    },
    destroy: () => {
      F(), sessionStorage.removeItem("tc_widget_open");
    },
    setUser: (m) => {
      o = { ...o, ...m };
    }
  };
}
function P(t) {
  const e = t.querySelector(".tc-panel");
  e && (e.innerHTML = `<div class="tc-thank-you">Thanks! We'll get back to you.</div>`, setTimeout(() => e.classList.remove("open"), 2e3));
}
function Y(t, e) {
  import("./client-portal-DMxuJnDG.js").then(({ renderClientPortal: r }) => {
    const n = I({
      key: e.key,
      apiUrl: e.apiUrl,
      theme: e.theme
    }), i = document.createElement("style");
    i.textContent = `
      * { box-sizing: border-box; }
      body { font-family: 'DM Sans', system-ui, sans-serif; }
      .tc-back-btn { background:none;border:none;cursor:pointer;font-size:12px;color:#888;padding:4px 0;margin-bottom:8px;font-family:inherit; }
      .tc-heading { font-size:16px;font-weight:600;text-align:center;margin-bottom:8px; }
    `, document.head.appendChild(i), r(t, n, () => {
    });
  });
}
if (typeof document < "u") {
  const t = document.currentScript;
  if (t != null && t.dataset.key) {
    const r = new URL(t.src).origin, n = t.dataset.key;
    fetch(`${r}/api/v1/widget-config?key=${encodeURIComponent(n)}`).then((i) => i.ok ? i.json() : null).then((i) => {
      L({
        key: n,
        apiUrl: r,
        ...i ? {
          triggerShape: i.shape,
          theme: i.theme,
          modes: i.modes
        } : {}
      }), i != null && i.monitor && import("./monitor-BuphYVG0.js").then(({ startMonitor: o }) => {
        o(r, n);
      });
    }).catch(() => {
      L({ key: n, apiUrl: r });
    });
  }
}
export {
  Y as _renderClientPortal,
  L as init
};
