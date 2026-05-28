const q = {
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
function W(e) {
  if (!e.key) throw new Error("key is required");
  return {
    ...q,
    ...e,
    theme: { ...q.theme, ...e.theme },
    modes: { ...q.modes, ...e.modes }
  };
}
const J = "twocents-widget-host";
let d = null, j = null;
function K() {
  return d ? { host: d, shadowRoot: j } : (d = document.createElement("div"), d.id = J, d.style.position = "fixed", d.style.zIndex = "2147483647", d.style.top = "0", d.style.left = "0", d.style.width = "0", d.style.height = "0", d.style.overflow = "visible", j = d.attachShadow({ mode: "open" }), document.body.appendChild(d), { host: d, shadowRoot: j });
}
function G() {
  d && document.body.contains(d) && document.body.removeChild(d), d = null, j = null;
}
function Q(e) {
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
    .tc-confirm-title {
      font-size: 16px; font-weight: 700; text-align: center;
      margin-bottom: 4px;
    }
    .tc-confirm-position {
      font-size: 13px; text-align: center; margin-bottom: 16px;
      color: ${e.accentColor};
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
      background: #f9f9f9; color: ${e.textColor};
      font-family: ${e.fontFamily};
      overflow: hidden; text-overflow: ellipsis;
    }
    .tc-confirm-copy-btn {
      padding: 8px 12px; border-radius: 6px; border: none;
      background: ${e.accentColor}; color: #fff;
      font-size: 12px; font-weight: 600; cursor: pointer;
      font-family: ${e.fontFamily}; white-space: nowrap;
    }
    .tc-confirm-copy-btn:hover { opacity: 0.9; }
    .tc-confirm-name-input {
      width: 100%; padding: 8px; font-size: 13px;
      border: 1px solid #ddd; border-radius: 6px;
      font-family: ${e.fontFamily}; color: ${e.textColor};
    }
    .tc-confirm-name-input:focus {
      outline: none; border-color: ${e.accentColor};
    }
    .tc-confirm-auto-name {
      font-size: 11px; color: #aaa; margin-top: 4px;
      margin-bottom: 16px; font-style: italic;
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .tc-textarea-wrap {
      position: relative;
    }
    .tc-drop-overlay {
      position: absolute; inset: 0;
      background: rgba(155,126,216,0.08);
      border: 2px dashed ${e.accentColor};
      border-radius: 6px;
      display: flex; flex-direction: column;
      align-items: center; justify-content: center;
      gap: 4px; font-size: 12px; color: ${e.accentColor};
      font-weight: 500; pointer-events: none;
      z-index: 2;
    }
    .tc-drop-icon { font-size: 20px; }
    .tc-image-preview-area {
      display: flex; align-items: center; gap: 8px;
      padding: 8px; margin-top: 8px;
      background: #f9f9f9; border: 1px solid #eee;
      border-radius: 6px;
    }
    .tc-image-thumb {
      width: 40px; height: 40px; border-radius: 4px;
      object-fit: cover; flex-shrink: 0;
    }
    .tc-image-info {
      flex: 1; min-width: 0;
      display: flex; flex-direction: column;
    }
    .tc-image-name {
      font-size: 11px; font-weight: 500; color: ${e.textColor};
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .tc-image-size {
      font-size: 10px; color: #999;
    }
    .tc-image-remove {
      width: 20px; height: 20px; border-radius: 50%;
      border: none; background: #eee; color: #666;
      font-size: 11px; cursor: pointer; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
    }
    .tc-image-remove:hover { background: #ddd; }
    .tc-action-row {
      display: flex; align-items: center; gap: 8px; margin-top: 12px;
    }
    .tc-action-row .tc-submit { flex: 1; margin-top: 0; }
    .tc-attach-btn {
      width: 36px; height: 36px; border-radius: 6px;
      border: 1px solid #ddd; background: none;
      color: #888; cursor: pointer; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
      transition: border-color 0.15s, color 0.15s;
    }
    .tc-attach-btn:hover {
      border-color: ${e.accentColor};
      color: ${e.accentColor};
    }
    .tc-analyzing {
      display: flex; align-items: center; gap: 6px;
      font-size: 11px; color: ${e.accentColor};
      margin-top: 6px;
    }
    .tc-analyzing-dot {
      width: 6px; height: 6px; border-radius: 50%;
      background: ${e.accentColor};
      animation: tc-pulse 1s ease-in-out infinite;
    }
    @keyframes tc-pulse {
      0%, 100% { opacity: 0.3; }
      50% { opacity: 1; }
    }
  `;
}
function V(e, t, i) {
  if (t.mode === "manual") return;
  if (t.mode === "tab") {
    const o = document.createElement("button");
    o.className = "tc-tab", o.textContent = "Feedback", o.style.position = "fixed", o.style[t.position === "bottom-right" ? "right" : "left"] = "0", o.style.bottom = "50%", o.addEventListener("click", i), e.appendChild(o);
    return;
  }
  const n = document.createElement("button"), a = t.triggerShape || "pill";
  a === "pill" ? (n.className = "tc-trigger tc-trigger-pill", n.textContent = "Two Cents") : a === "coin" ? (n.className = "tc-trigger tc-trigger-coin", n.textContent = "2C") : (n.className = "tc-trigger tc-trigger-square", n.textContent = "2C"), n.style.position = "fixed", n.style.bottom = "20px", n.style[t.position === "bottom-right" ? "right" : "left"] = "20px", n.addEventListener("click", i), e.appendChild(n), setTimeout(() => n.classList.add("visible"), t.delay);
}
const X = ["😤", "😕", "😐", "🙂", "😍"], O = ["Frustrated", "Disappointed", "Meh", "Happy", "Love it"];
function Z(e, t) {
  const i = document.createElement("div");
  i.className = "tc-sentiments";
  const n = document.createElement("div");
  n.className = "tc-sentiment-label", X.forEach((a, o) => {
    const p = document.createElement("button");
    p.className = "tc-sentiment-btn", p.textContent = a, p.setAttribute("aria-label", O[o]), p.addEventListener("mouseenter", () => {
      i.querySelector(".tc-sentiment-btn.selected") || (n.textContent = O[o]);
    }), p.addEventListener("mouseleave", () => {
      i.querySelector(".tc-sentiment-btn.selected") || (n.textContent = "");
    }), p.addEventListener("click", () => {
      i.querySelectorAll(".tc-sentiment-btn").forEach((u) => u.classList.remove("selected")), p.classList.add("selected"), n.textContent = O[o], t(o + 1);
    }), i.appendChild(p);
  }), e.appendChild(i), e.appendChild(n);
}
function ee(e, t, i) {
  var C, N, w;
  const n = document.createElement("div");
  n.className = "tc-panel", n.style[t.position === "bottom-right" ? "right" : "left"] = "20px", n.style.bottom = "72px";
  const a = ((C = t.modes) == null ? void 0 : C.feedback) !== !1, o = ((N = t.modes) == null ? void 0 : N.support) !== !1;
  (w = t.modes) == null || w.client;
  const p = `${t.apiUrl}/my/${t.key}`, u = [
    { key: "feedback", label: "Feedback", question: t.feedbackQuestion || "What could we do better?", enabled: a },
    { key: "support", label: "Support", question: "What do you need help understanding?", enabled: o }
  ], f = u.filter((x) => x.enabled);
  function l() {
    n.innerHTML = "";
    const x = document.createElement("div");
    x.className = "tc-heading", x.textContent = "Give your Two Cents", n.appendChild(x);
    let y = 0;
    if (Z(n, (s) => {
      y = s;
    }), f.length > 0) {
      let s = function(h) {
        const $ = u.find((r) => r.key === h);
        g.innerHTML = "";
        const F = document.createElement("div");
        F.className = "tc-tab-question", F.textContent = $.question, g.appendChild(F);
        let c = null;
        const v = document.createElement("div");
        v.className = "tc-textarea-wrap", v.style.position = "relative";
        const I = document.createElement("textarea");
        I.className = "tc-textarea", I.placeholder = "Type here...", v.appendChild(I);
        const S = document.createElement("div");
        S.className = "tc-drop-overlay", S.innerHTML = '<span class="tc-drop-icon">📷</span><span>Drop image here</span>', S.style.display = "none", v.appendChild(S), g.appendChild(v);
        const L = document.createElement("div");
        L.className = "tc-image-preview-area", L.style.display = "none", g.appendChild(L);
        function Y(r) {
          c = r, L.innerHTML = "", L.style.display = "flex";
          const b = document.createElement("img");
          b.className = "tc-image-thumb", b.src = URL.createObjectURL(r);
          const U = document.createElement("div");
          U.className = "tc-image-info", U.innerHTML = `<span class="tc-image-name">${r.name.length > 20 ? r.name.slice(0, 17) + "..." : r.name}</span><span class="tc-image-size">${(r.size / 1024).toFixed(0)}KB</span>`;
          const z = document.createElement("button");
          z.className = "tc-image-remove", z.type = "button", z.textContent = "✕", z.addEventListener("click", () => {
            c = null, L.style.display = "none", L.innerHTML = "";
          }), L.appendChild(b), L.appendChild(U), L.appendChild(z);
        }
        function H(r) {
          if (!r || r.length === 0) return;
          const b = r[0];
          ["image/png", "image/jpeg", "image/webp", "image/gif"].includes(b.type) && (b.size > 5242880 || Y(b));
        }
        v.addEventListener("dragenter", (r) => {
          r.preventDefault(), S.style.display = "flex";
        }), v.addEventListener("dragover", (r) => {
          r.preventDefault();
        }), v.addEventListener("dragleave", (r) => {
          r.preventDefault(), v.contains(r.relatedTarget) || (S.style.display = "none");
        }), v.addEventListener("drop", (r) => {
          var b;
          r.preventDefault(), S.style.display = "none", H(((b = r.dataTransfer) == null ? void 0 : b.files) || null);
        }), I.addEventListener("paste", (r) => {
          var U;
          const b = (U = r.clipboardData) == null ? void 0 : U.items;
          if (b)
            for (let z = 0; z < b.length; z++) {
              const A = b[z];
              if (A.type.startsWith("image/")) {
                const R = A.getAsFile();
                if (R) {
                  const B = new DataTransfer();
                  B.items.add(R), H(B.files);
                  break;
                }
              }
            }
        });
        const M = document.createElement("div");
        M.className = "tc-action-row";
        const D = document.createElement("button");
        D.className = "tc-attach-btn", D.type = "button", D.title = "Attach screenshot", D.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M14 10v2.667A1.334 1.334 0 0112.667 14H3.333A1.334 1.334 0 012 12.667V10M11.333 5.333L8 2M8 2L4.667 5.333M8 2v8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        const T = document.createElement("input");
        T.type = "file", T.accept = "image/png,image/jpeg,image/webp,image/gif", T.style.display = "none", T.addEventListener("change", () => H(T.files)), D.addEventListener("click", () => T.click());
        const _ = document.createElement("button");
        _.className = "tc-submit", _.type = "button", _.textContent = "Send", _.addEventListener("click", () => {
          const r = I.value.trim();
          r && i({
            type: h,
            sentiment: y,
            responses: { primary: r },
            imageFile: c || void 0
          });
        }), M.appendChild(D), M.appendChild(T), M.appendChild(_), g.appendChild(M), setTimeout(() => I.focus(), 50);
      }, m = function() {
        k.innerHTML = "";
        for (const h of f) {
          const $ = document.createElement("button");
          $.className = "tc-tab-btn" + (h.key === E ? " active" : ""), $.type = "button", $.textContent = h.label, $.addEventListener("click", () => {
            E = h.key, m(), s(h.key);
          }), k.appendChild($);
        }
      };
      const k = document.createElement("div");
      k.className = "tc-tab-bar";
      const g = document.createElement("div");
      g.className = "tc-tab-content";
      let E = f[0].key;
      m(), s(E), n.appendChild(k), n.appendChild(g);
    }
    {
      const s = document.createElement("a");
      s.href = p, s.target = "_blank", s.rel = "noopener", s.style.cssText = `display:block;width:100%;text-align:center;margin-top:14px;padding:8px 0;font-size:11px;color:${t.theme.accentColor};background:none;border:none;border-top:1px solid #eee;cursor:pointer;font-family:inherit;text-decoration:none;`, s.textContent = "See what we’re working on →", n.appendChild(s);
    }
  }
  return l(), e.appendChild(n), {
    open: () => {
      (!n.hasChildNodes() || n.querySelector(".tc-thank-you")) && l(), n.classList.add("open");
    },
    close: () => n.classList.remove("open")
  };
}
function te(e) {
  const t = {
    url: window.location.href,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  };
  return e || (t.viewport = `${window.innerWidth}x${window.innerHeight}`, t.userAgent = navigator.userAgent, t.sessionId = ne()), t;
}
function ne() {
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
async function oe(e, t, i) {
  return (await fetch(`${e}/api/v1/feedback`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": t,
      "x-idempotency-key": i.idempotencyKey
    },
    body: JSON.stringify(i)
  })).json();
}
function ie(e, t, i, n, a) {
  const o = e.querySelector(".tc-panel");
  if (!o) return;
  const p = t.apiUrl, u = `${p}/my/${t.key}?track=${encodeURIComponent(i)}&tab=tickets`, f = n.slice(0, 50);
  o.innerHTML = "";
  const l = document.createElement("div");
  l.className = "tc-confirm-title", l.textContent = "Ticket submitted!", o.appendChild(l);
  const C = document.createElement("div");
  C.className = "tc-confirm-position", C.textContent = "Finding your place in line...", o.appendChild(C);
  const N = document.createElement("div");
  N.className = "tc-confirm-label", N.textContent = "Keep track of it here", o.appendChild(N);
  const w = document.createElement("div");
  w.className = "tc-confirm-link-row";
  const x = document.createElement("input");
  x.type = "text", x.readOnly = !0, x.value = u, x.className = "tc-confirm-link-input", w.appendChild(x);
  const y = document.createElement("button");
  y.type = "button", y.className = "tc-confirm-copy-btn", y.textContent = "Copy", y.addEventListener("click", () => {
    navigator.clipboard.writeText(u).then(() => {
      y.textContent = "Copied!", setTimeout(() => {
        y.textContent = "Copy";
      }, 2e3);
    });
  }), w.appendChild(y), o.appendChild(w);
  const s = document.createElement("div");
  s.className = "tc-confirm-label", s.style.marginTop = "16px", s.textContent = "Name your ticket", o.appendChild(s);
  const m = document.createElement("input");
  m.type = "text", m.className = "tc-confirm-name-input", m.placeholder = "e.g. Login button bug", m.maxLength = 100, o.appendChild(m);
  const k = document.createElement("div");
  k.className = "tc-confirm-auto-name", k.textContent = f, o.appendChild(k);
  const g = document.createElement("div");
  g.className = "tc-confirm-label", g.style.marginTop = "12px", g.textContent = "Get notified when it updates", o.appendChild(g);
  const E = document.createElement("input");
  E.type = "email", E.className = "tc-confirm-name-input", E.placeholder = "your@email.com (optional)", E.maxLength = 254, o.appendChild(E);
  const h = document.createElement("button");
  h.type = "button", h.className = "tc-submit", h.textContent = "Done", h.addEventListener("click", () => {
    const c = m.value.trim() || f, v = E.value.trim();
    fetch(`${p}/api/v1/portal/name-ticket`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: i, name: c, ...v ? { email: v } : {} })
    }).catch(() => {
    }), a();
  }), o.appendChild(h);
  let $ = !1;
  function F() {
    const c = m.value.trim();
    !c || $ || ($ = !0, fetch(`${p}/api/v1/portal/name-ticket`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: i, name: c })
    }).catch(() => {
    }));
  }
  m.addEventListener("blur", F), m.addEventListener("keydown", (c) => {
    c.key === "Enter" && (c.preventDefault(), F(), m.blur());
  }), fetch(`${p}/api/v1/portal/ticket-status?token=${encodeURIComponent(i)}`).then((c) => c.ok ? c.json() : null).then((c) => {
    c && c.position > 0 ? C.innerHTML = `Your ticket is <strong>#${c.position}</strong> in line out of ${c.total}` : c && (C.textContent = "Your ticket has been submitted");
  }).catch(() => {
    C.textContent = "Your ticket has been submitted";
  });
}
function P(e) {
  const t = W(e), { shadowRoot: i } = K(), n = document.createElement("style");
  n.textContent = Q(t.theme), i.appendChild(n);
  const a = document.createElement("div");
  i.appendChild(a);
  let o = {};
  const p = t.respectDNT && navigator.doNotTrack === "1", u = ee(a, t, async (l) => {
    var s;
    const C = te(p), N = crypto.randomUUID();
    let w, x;
    if (l.imageFile)
      try {
        const m = new FormData();
        m.append("file", l.imageFile, l.imageFile.name), m.append("analyze", "true");
        const k = await fetch(`${t.apiUrl}/api/v1/feedback/screenshot`, {
          method: "POST",
          headers: { "x-api-key": t.key },
          body: m
        });
        if (k.ok) {
          const g = await k.json();
          w = g.url, x = g.analysis || void 0;
        }
      } catch {
      }
    const y = await oe(t.apiUrl, t.key, {
      type: l.type,
      supportCategory: l.supportCategory,
      sentiment: l.sentiment,
      responses: l.responses,
      metadata: { ...C, ...o },
      idempotencyKey: N,
      screenshotUrl: w,
      imageAnalysis: x,
      customMetadata: t.metadata
    });
    (s = t.onSubmit) == null || s.call(t, l), y.replyToken ? ie(a, t, y.replyToken, l.responses.primary, () => {
      u.close(), f = !1, sessionStorage.removeItem("tc_widget_open");
    }) : (u.close(), f = !1, sessionStorage.removeItem("tc_widget_open"), ae(a));
  });
  let f = !1;
  return V(a, t, () => {
    f ? (u.close(), f = !1, sessionStorage.removeItem("tc_widget_open")) : (u.open(), f = !0, sessionStorage.setItem("tc_widget_open", "1"));
  }), sessionStorage.getItem("tc_widget_open") === "1" && (u.open(), f = !0), {
    open: () => {
      u.open(), f = !0, sessionStorage.setItem("tc_widget_open", "1");
    },
    close: () => {
      u.close(), f = !1, sessionStorage.removeItem("tc_widget_open");
    },
    destroy: () => {
      G(), sessionStorage.removeItem("tc_widget_open");
    },
    setUser: (l) => {
      o = { ...o, ...l };
    }
  };
}
function ae(e) {
  const t = e.querySelector(".tc-panel");
  t && (t.innerHTML = `<div class="tc-thank-you">Thanks! We'll get back to you.</div>`, setTimeout(() => t.classList.remove("open"), 2e3));
}
function re(e, t) {
  import("./client-portal-DMxuJnDG.js").then(({ renderClientPortal: i }) => {
    const n = W({
      key: t.key,
      apiUrl: t.apiUrl,
      theme: t.theme
    }), a = document.createElement("style");
    a.textContent = `
      * { box-sizing: border-box; }
      body { font-family: 'DM Sans', system-ui, sans-serif; }
      .tc-back-btn { background:none;border:none;cursor:pointer;font-size:12px;color:#888;padding:4px 0;margin-bottom:8px;font-family:inherit; }
      .tc-heading { font-size:16px;font-weight:600;text-align:center;margin-bottom:8px; }
    `, document.head.appendChild(a), i(e, n, () => {
    });
  });
}
if (typeof document < "u") {
  const e = document.currentScript;
  if (e != null && e.dataset.key) {
    const i = new URL(e.src).origin, n = e.dataset.key;
    fetch(`${i}/api/v1/widget-config?key=${encodeURIComponent(n)}`).then((a) => a.ok ? a.json() : null).then((a) => {
      P({
        key: n,
        apiUrl: i,
        ...a ? {
          triggerShape: a.shape,
          theme: a.theme,
          modes: a.modes
        } : {}
      }), a != null && a.monitor && import("./monitor-BuphYVG0.js").then(({ startMonitor: o }) => {
        o(i, n);
      });
    }).catch(() => {
      P({ key: n, apiUrl: i });
    });
  }
}
export {
  re as _renderClientPortal,
  P as init
};
