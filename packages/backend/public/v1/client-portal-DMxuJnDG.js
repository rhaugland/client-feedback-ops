const b = {
  bug: { emoji: "🔧", label: "We fixed something" },
  ux_issue: { emoji: "✨", label: "We made it better" },
  feature_request: { emoji: "🎁", label: "Something new" },
  question: { emoji: "📣", label: "Quick update" }
}, f = {
  open: { emoji: "📩", label: "Received", color: "#B8860B", bg: "#FEF3E2" },
  in_progress: { emoji: "🔨", label: "Working on it", color: "#4338CA", bg: "#E0E7FF" },
  resolved: { emoji: "✅", label: "All done!", color: "#1A7F6D", bg: "#E8F5F2" }
};
function g(n) {
  const o = Math.floor((Date.now() - new Date(n).getTime()) / 1e3);
  if (o < 60) return "just now";
  const s = Math.floor(o / 60);
  if (s < 60) return `${s}m ago`;
  const e = Math.floor(s / 60);
  if (e < 24) return `${e}h ago`;
  const t = Math.floor(e / 24);
  return t === 1 ? "yesterday" : t < 7 ? `${t} days ago` : t < 30 ? `${Math.floor(t / 7)} weeks ago` : new Date(n).toLocaleDateString();
}
async function y(n) {
  const o = localStorage.getItem(`tc_client_email_${n.key}`) || "", s = localStorage.getItem(`tc_onboard_${n.key}`) || "", e = new URLSearchParams({ key: n.key });
  o && e.set("email", o), s && e.set("sessionId", s);
  try {
    const t = await fetch(`${n.apiUrl}/api/v1/client?${e}`);
    return t.ok ? t.json() : null;
  } catch {
    return null;
  }
}
function C(n, o, s) {
  n.innerHTML = "";
  const e = document.createElement("button");
  e.className = "tc-back-btn", e.type = "button", e.textContent = "← Back", e.addEventListener("click", s), n.appendChild(e);
  const t = document.createElement("div");
  t.className = "tc-heading", t.textContent = "Hi there 👋", n.appendChild(t);
  const a = document.createElement("div");
  a.style.cssText = "text-align:center;font-size:11px;color:#888;margin-bottom:12px;", a.textContent = "Here's what's happening with your requests", n.appendChild(a);
  const r = localStorage.getItem(`tc_client_email_${o.key}`) || "", l = document.createElement("div");
  l.style.cssText = "text-align:center;font-size:13px;color:#888;padding:16px 0;", l.textContent = "Loading...", n.appendChild(l), y(o).then((p) => {
    if (l.remove(), !p) {
      const i = document.createElement("div");
      i.style.cssText = "text-align:center;font-size:13px;color:#888;padding:16px 0;", i.textContent = "Something went wrong. Try again in a moment.", n.appendChild(i);
      return;
    }
    E(n, o, p, r);
  });
}
function E(n, o, s, e) {
  const t = document.createElement("div");
  t.style.cssText = "margin-bottom:14px;";
  const a = document.createElement("div");
  a.style.cssText = "display:flex;gap:6px;";
  const r = document.createElement("input");
  r.type = "email", r.placeholder = "your@email.com", r.value = e, r.style.cssText = "flex:1;font-size:12px;padding:6px 10px;border:1px solid #ddd;border-radius:6px;outline:none;font-family:inherit;";
  const l = document.createElement("button");
  l.type = "button", l.textContent = "Find my stuff", l.style.cssText = `font-size:11px;padding:6px 12px;border:none;border-radius:6px;background:${o.theme.accentColor};color:#fff;cursor:pointer;font-family:inherit;font-weight:500;`, l.addEventListener("click", () => {
    const c = r.value.trim();
    if (c && c.includes("@")) {
      localStorage.setItem(`tc_client_email_${o.key}`, c);
      const m = n.parentElement;
      C(m, o, () => {
      });
    }
  }), a.appendChild(r), a.appendChild(l), t.appendChild(a);
  const p = document.createElement("div");
  p.style.cssText = "font-size:10px;color:#aaa;margin-top:4px;", p.textContent = "Pop in your email to check on your requests", t.appendChild(p), n.appendChild(t);
  const i = document.createElement("div");
  i.style.cssText = "display:flex;gap:0;border-bottom:1px solid #eee;margin-bottom:12px;";
  const d = document.createElement("div"), x = [
    { key: "updates", label: "What's New", count: s.changelog.length },
    { key: "tickets", label: "Your Requests", count: s.tickets.length }
  ];
  s.onboarding && x.push({
    key: "progress",
    label: "Getting Started",
    count: s.onboarding.completed
  });
  function u(c) {
    i.querySelectorAll("button").forEach((m) => {
      const h = m.getAttribute("data-tab") === c;
      m.style.color = h ? o.theme.accentColor : "#888", m.style.borderBottom = h ? `2px solid ${o.theme.accentColor}` : "2px solid transparent", m.style.fontWeight = h ? "600" : "400";
    }), d.innerHTML = "", c === "updates" && v(d, s.changelog, o), c === "tickets" && T(d, s.tickets), c === "progress" && s.onboarding && w(d, s.onboarding, o);
  }
  x.forEach((c) => {
    const m = document.createElement("button");
    m.type = "button", m.setAttribute("data-tab", c.key), m.style.cssText = "flex:1;padding:8px 4px;font-size:11px;border:none;background:none;cursor:pointer;font-family:inherit;margin-bottom:-1px;transition:all 0.15s;", m.textContent = `${c.label} (${c.count})`, m.addEventListener("click", () => u(c.key)), i.appendChild(m);
  }), n.appendChild(i), n.appendChild(d), u("updates");
}
function v(n, o, s) {
  if (o.length === 0) {
    n.innerHTML = '<div style="text-align:center;padding:20px 0;font-size:13px;color:#888;">Nothing new yet — check back soon!</div>';
    return;
  }
  o.forEach((e) => {
    const t = document.createElement("div");
    t.style.cssText = "padding:10px;border-radius:8px;background:#f8f8f6;margin-bottom:8px;";
    const a = b[e.category || ""] || { emoji: "📣", label: "Quick update" }, r = document.createElement("div");
    r.style.cssText = "display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;", r.innerHTML = `
      <span style="font-size:11px;font-weight:600;color:${s.theme.accentColor};">
        ${a.emoji} ${a.label}
      </span>
      <span style="font-size:10px;color:#aaa;">${g(e.date)}</span>
    `;
    const l = document.createElement("div");
    l.style.cssText = "font-size:12px;line-height:1.5;color:#333;", l.textContent = e.text.length > 120 ? e.text.slice(0, 120) + "..." : e.text, t.appendChild(r), t.appendChild(l), n.appendChild(t);
  });
}
function T(n, o, s) {
  if (o.length === 0) {
    n.innerHTML = `<div style="text-align:center;padding:20px 0;font-size:13px;color:#888;">No requests yet. Enter your email above to check on anything you've sent us.</div>`;
    return;
  }
  o.forEach((e) => {
    const t = document.createElement("div");
    t.style.cssText = "padding:10px;border-radius:8px;border:1px solid #eee;margin-bottom:8px;";
    const a = f[e.status] || f.open, r = document.createElement("div");
    r.style.cssText = `display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:600;padding:3px 8px;border-radius:10px;background:${a.bg};color:${a.color};margin-bottom:6px;`, r.textContent = `${a.emoji} ${a.label}`, t.appendChild(r);
    const l = document.createElement("span");
    l.style.cssText = "font-size:10px;color:#aaa;float:right;margin-top:4px;", l.textContent = g(e.date), t.appendChild(l);
    const p = document.createElement("div");
    if (p.style.cssText = "font-size:12px;line-height:1.5;color:#333;margin-bottom:6px;clear:both;", p.textContent = e.text.length > 100 ? e.text.slice(0, 100) + "..." : e.text, t.appendChild(p), e.queuePosition && e.status !== "resolved") {
      const i = document.createElement("div");
      i.style.cssText = "font-size:11px;padding:6px 10px;border-radius:8px;background:#FEF3E2;color:#B8860B;margin-bottom:6px;display:flex;align-items:center;gap:6px;";
      const d = e.queuePosition === 1 ? "☕ You're up next!" : `☕ You're #${e.queuePosition} in line`;
      i.textContent = d, t.appendChild(i);
    }
    if (e.replies.length > 0) {
      const i = document.createElement("div");
      i.style.cssText = "border-top:1px solid #eee;padding-top:6px;margin-top:4px;", e.replies.slice(0, 2).forEach((d) => {
        const x = document.createElement("div");
        x.style.cssText = "font-size:11px;line-height:1.5;color:#555;padding:6px 8px;background:#f8f8f6;border-radius:8px;margin-top:4px;";
        const u = document.createElement("div");
        u.style.cssText = "font-size:10px;font-weight:600;color:#888;margin-bottom:2px;", u.textContent = `${d.author} replied · ${g(d.date)}`, x.appendChild(u);
        const c = document.createElement("div");
        c.textContent = d.body.length > 100 ? d.body.slice(0, 100) + "..." : d.body, x.appendChild(c), i.appendChild(x);
      }), t.appendChild(i);
    }
    n.appendChild(t);
  });
}
function w(n, o, s) {
  const e = Math.round(o.completed / o.total * 100), t = document.createElement("div");
  t.style.cssText = "font-size:12px;color:#555;text-align:center;margin-bottom:10px;", e === 100 ? t.textContent = "You're all set! Nothing left to do." : e >= 50 ? t.textContent = "You're almost there! Just a few more steps." : t.textContent = "Let's get you set up — here's what's left:", n.appendChild(t);
  const a = document.createElement("div");
  a.style.cssText = "height:8px;border-radius:4px;background:#eee;margin-bottom:8px;overflow:hidden;";
  const r = document.createElement("div");
  r.style.cssText = `height:100%;border-radius:4px;background:${s.theme.accentColor};width:${e}%;transition:width 0.3s;`, a.appendChild(r), n.appendChild(a);
  const l = document.createElement("div");
  l.style.cssText = "text-align:center;font-size:12px;margin-bottom:12px;", l.innerHTML = e === 100 ? `<span style="color:${s.theme.accentColor};font-weight:600;">🎉 All done!</span>` : `<span style="font-weight:600;">${o.completed} of ${o.total}</span> <span style="color:#888;">steps done</span>`, n.appendChild(l), o.stages.forEach((p) => {
    const i = document.createElement("div");
    i.style.cssText = "display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;margin-bottom:4px;background:#f8f8f6;";
    const d = document.createElement("span");
    d.style.cssText = "font-size:14px;flex-shrink:0;", d.textContent = p.completed ? "✅" : "○";
    const x = document.createElement("span");
    x.style.cssText = `font-size:12px;${p.completed ? "color:#888;text-decoration:line-through;" : "color:#333;"}`, x.textContent = p.question, i.appendChild(d), i.appendChild(x), n.appendChild(i);
  });
}
export {
  y as fetchClientData,
  C as renderClientPortal
};
