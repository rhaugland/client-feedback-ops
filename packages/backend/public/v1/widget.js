(function(w,T){typeof exports=="object"&&typeof module<"u"?T(exports):typeof define=="function"&&define.amd?define(["exports"],T):(w=typeof globalThis<"u"?globalThis:w||self,T(w.TwoCents={}))})(this,function(w){"use strict";const T={mode:"float",position:"bottom-right",delay:3e3,screenshot:!0,respectDNT:!0,triggerShape:"pill",modes:{feedback:!0,support:!0},apiUrl:"https://api.twocents.dev",theme:{accentColor:"#4F46E5",textColor:"#1a1a1a",backgroundColor:"#ffffff",fontFamily:"system-ui, sans-serif",radius:"8px"}};function I(e){if(!e.key)throw new Error("key is required");return{...T,...e,theme:{...T.theme,...e.theme},modes:{...T.modes,...e.modes}}}const O=["--primary","--accent","--brand","--theme-color","--color-primary"],P="#4F46E5";function R(){const e=window.getComputedStyle(document.body),n=window.getComputedStyle(document.documentElement),o=Y(n)??P;return{fontFamily:e.fontFamily||"system-ui, sans-serif",textColor:e.color||"#1a1a1a",backgroundColor:e.backgroundColor||"#ffffff",accentColor:o,radius:"8px"}}function Y(e){for(const n of O){const o=e.getPropertyValue(n).trim();if(o)return o}return null}const G="twocents-widget-host";let b=null,L=null;function Q(){return b?{host:b,shadowRoot:L}:(b=document.createElement("div"),b.id=G,b.style.position="fixed",b.style.zIndex="2147483647",b.style.top="0",b.style.left="0",b.style.width="0",b.style.height="0",b.style.overflow="visible",L=b.attachShadow({mode:"open"}),document.body.appendChild(b),{host:b,shadowRoot:L})}function J(){b&&document.body.contains(b)&&document.body.removeChild(b),b=null,L=null}function K(e){return`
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
  `}function V(e,n,o){if(n.mode==="manual")return;if(n.mode==="tab"){const a=document.createElement("button");a.className="tc-tab",a.textContent="Feedback",a.style.position="fixed",a.style[n.position==="bottom-right"?"right":"left"]="0",a.style.bottom="50%",a.addEventListener("click",o),e.appendChild(a);return}const t=document.createElement("button"),r=n.triggerShape||"pill";r==="pill"?(t.className="tc-trigger tc-trigger-pill",t.textContent="Two Cents"):r==="coin"?(t.className="tc-trigger tc-trigger-coin",t.textContent="2C"):(t.className="tc-trigger tc-trigger-square",t.textContent="2C"),t.style.position="fixed",t.style.bottom="20px",t.style[n.position==="bottom-right"?"right":"left"]="20px",t.addEventListener("click",o),e.appendChild(t),setTimeout(()=>t.classList.add("visible"),n.delay)}const X=["😤","😕","😐","🙂","😍"],M=["Frustrated","Disappointed","Meh","Happy","Love it"];function Z(e,n){const o=document.createElement("div");o.className="tc-sentiments";const t=document.createElement("div");t.className="tc-sentiment-label",X.forEach((r,a)=>{const s=document.createElement("button");s.className="tc-sentiment-btn",s.textContent=r,s.setAttribute("aria-label",M[a]),s.addEventListener("mouseenter",()=>{o.querySelector(".tc-sentiment-btn.selected")||(t.textContent=M[a])}),s.addEventListener("mouseleave",()=>{o.querySelector(".tc-sentiment-btn.selected")||(t.textContent="")}),s.addEventListener("click",()=>{o.querySelectorAll(".tc-sentiment-btn").forEach(c=>c.classList.remove("selected")),s.classList.add("selected"),t.textContent=M[a],n(a+1)}),o.appendChild(s)}),e.appendChild(o),e.appendChild(t)}function ee(e){return e<=2?{primary:"What went wrong?",secondary:"What were you trying to do?"}:e===5?{primary:"What did you love?"}:e===4?{primary:"What did you enjoy?"}:{primary:"What's on your mind?"}}function te(e,n){e.innerHTML="";const o=document.createElement("textarea");if(o.className="tc-textarea",o.placeholder=n.primary,o.dataset.field="primary",e.appendChild(o),n.secondary){const t=document.createElement("textarea");t.className="tc-textarea",t.placeholder=n.secondary,t.dataset.field="secondary",t.style.marginTop="8px",e.appendChild(t)}}const ne=[{key:"who",emoji:"🤷",label:"Who",starter:"Who can help me with..."},{key:"what",emoji:"🧐",label:"What",starter:"What is..."},{key:"where",emoji:"🔍",label:"Where",starter:"Where do I find..."},{key:"when",emoji:"⏰",label:"When",starter:"When will..."},{key:"why",emoji:"🤔",label:"Why",starter:"Why does..."},{key:"how",emoji:"🛠️",label:"How",starter:"How do I..."}];function H(e,n){e.innerHTML="";const o=document.createElement("div");o.className="tc-categories";for(const t of ne){const r=document.createElement("button");r.className="tc-category-card",r.type="button";const a=document.createElement("span");a.className="tc-category-emoji",a.textContent=t.emoji;const s=document.createElement("span");s.className="tc-category-label",s.textContent=t.label,r.appendChild(a),r.appendChild(s),r.addEventListener("click",()=>{oe(e,t,n)}),o.appendChild(r)}e.appendChild(o)}function oe(e,n,o){e.innerHTML="";const t=document.createElement("button");t.className="tc-back-btn",t.type="button",t.textContent="← Back",t.addEventListener("click",()=>{H(e,o)}),e.appendChild(t);const r=document.createElement("div");r.className="tc-support-label",r.textContent=`${n.emoji} ${n.label}`,e.appendChild(r);const a=document.createElement("textarea");a.className="tc-textarea",a.value=n.starter,a.placeholder="Describe your question...",e.appendChild(a);const s=document.createElement("button");s.className="tc-submit",s.type="button",s.textContent="Send",s.addEventListener("click",()=>{o({category:n.key,message:a.value})}),e.appendChild(s),setTimeout(()=>{a.focus(),a.selectionStart=a.selectionEnd=a.value.length},50)}function re(e){const n=`tc_onboard_${e}`;let o=localStorage.getItem(n);return o||(o=crypto.randomUUID(),localStorage.setItem(n,o)),o}function ae(e){const n=`tc_onboard_first_${e}`;let o=localStorage.getItem(n);return o||(o=String(Date.now()),localStorage.setItem(n,o)),Number(o)}async function se(e){const n=re(e.key);try{const o=await fetch(`${e.apiUrl}/api/v1/onboarding?key=${encodeURIComponent(e.key)}&session=${encodeURIComponent(n)}`);if(!o.ok)return null;const t=await o.json();return!t.stages||t.stages.length===0?null:{stages:t.stages,completed:t.completed,sessionId:n}}catch{return null}}async function S(e,n,o,t){await fetch(`${e.apiUrl}/api/v1/onboarding`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({key:e.key,sessionId:n,stageId:o,answer:t})})}function _(e,n){const o=(Date.now()-ae(n))/864e5,t=new Set(e.completed);for(const r of e.stages)if(!t.has(r.id)&&r.triggerDay<=o)return r;return null}function ie(e,n,o,t,r){e.innerHTML="";const a=o.stages.length,s=o.completed.length,c=document.createElement("div");c.style.cssText="display:flex;gap:4px;margin-bottom:16px;";for(let l=0;l<a;l++){const p=document.createElement("div");p.style.cssText=`flex:1;height:3px;border-radius:2px;background:${l<=s?n.theme.accentColor:"#e0e0e0"};transition:background 0.2s;`,c.appendChild(p)}e.appendChild(c);const d=document.createElement("div");d.style.cssText=`font-size:11px;color:${n.theme.accentColor};font-weight:600;margin-bottom:4px;text-transform:uppercase;letter-spacing:0.5px;`,d.textContent=`Step ${s+1} of ${a}`,e.appendChild(d);const i=document.createElement("div");i.style.cssText="font-size:15px;font-weight:600;margin-bottom:16px;",i.textContent=t.question,e.appendChild(i),t.type==="goal"||t.type==="checkin"&&t.options.length>0?ce(e,n,o,t,r):t.type==="rating"?le(e,n,o,t,r):de(e,n,o,t,r)}function ce(e,n,o,t,r){const a=t.options,s=document.createElement("div");s.style.cssText="display:flex;flex-direction:column;gap:8px;";for(const l of a){const p=document.createElement("button");p.type="button",p.textContent=l,p.style.cssText=`padding:10px 14px;border:2px solid #e0e0e0;border-radius:8px;background:none;cursor:pointer;font-size:13px;font-weight:500;text-align:left;font-family:${n.theme.fontFamily};color:${n.theme.textColor};transition:border-color 0.15s,background 0.15s;`,p.addEventListener("mouseenter",()=>{p.style.borderColor=n.theme.accentColor,p.style.background="rgba(0,0,0,0.02)"}),p.addEventListener("mouseleave",()=>{p.style.borderColor="#e0e0e0",p.style.background="none"}),p.addEventListener("click",async()=>{p.style.borderColor=n.theme.accentColor,p.style.background=n.theme.accentColor+"15",await S(n,o.sessionId,t.id,{selected:l}),o.completed.push(t.id),r()}),s.appendChild(p)}const c=document.createElement("div");c.style.cssText="display:flex;gap:8px;margin-top:4px;";const d=document.createElement("input");d.type="text",d.placeholder="Other...",d.style.cssText=`flex:1;padding:10px 14px;border:2px solid #e0e0e0;border-radius:8px;font-size:13px;font-family:${n.theme.fontFamily};color:${n.theme.textColor};outline:none;`,d.addEventListener("focus",()=>{d.style.borderColor=n.theme.accentColor}),d.addEventListener("blur",()=>{d.style.borderColor="#e0e0e0"});const i=document.createElement("button");i.type="button",i.textContent="→",i.style.cssText=`padding:10px 14px;border:none;border-radius:8px;background:${n.theme.accentColor};color:#fff;cursor:pointer;font-size:14px;`,i.addEventListener("click",async()=>{d.value.trim()&&(await S(n,o.sessionId,t.id,{selected:d.value.trim()}),o.completed.push(t.id),r())}),c.appendChild(d),c.appendChild(i),s.appendChild(c),e.appendChild(s)}function le(e,n,o,t,r){const a=["😤","😕","😐","🙂","😍"],s=["Awful","Poor","Okay","Good","Great"],c=document.createElement("div");c.style.cssText="display:flex;justify-content:center;gap:8px;margin-bottom:12px;";let d=0;const i=document.createElement("div");i.style.cssText=`text-align:center;font-size:12px;font-weight:500;color:${n.theme.accentColor};min-height:18px;margin-bottom:12px;`;for(let u=0;u<5;u++){const h=document.createElement("button");h.type="button",h.textContent=a[u],h.style.cssText="width:40px;height:40px;border-radius:50%;border:2px solid transparent;background:none;font-size:24px;cursor:pointer;transition:border-color 0.15s;",h.addEventListener("click",()=>{d=u+1,i.textContent=s[u],c.querySelectorAll("button").forEach((k,z)=>{k.style.borderColor=z===u?n.theme.accentColor:"transparent"}),p.style.display="block"}),c.appendChild(h)}e.appendChild(c),e.appendChild(i);const l=document.createElement("textarea");l.className="tc-textarea",l.placeholder="Any thoughts on the onboarding? (optional)",l.style.cssText+=`font-family:${n.theme.fontFamily};`;const p=document.createElement("div");p.style.display="none",p.appendChild(l);const y=document.createElement("button");y.type="button",y.textContent="Submit",y.style.cssText=`width:100%;padding:10px;margin-top:12px;background:${n.theme.accentColor};color:#fff;border:none;border-radius:6px;font-size:14px;cursor:pointer;font-weight:500;`,y.addEventListener("click",async()=>{await S(n,o.sessionId,t.id,{rating:d,comment:l.value||void 0}),o.completed.push(t.id),r()}),p.appendChild(y),e.appendChild(p)}function de(e,n,o,t,r){const a=document.createElement("textarea");a.className="tc-textarea",a.placeholder="Type your answer...",a.style.cssText+=`font-family:${n.theme.fontFamily};`,e.appendChild(a);const s=document.createElement("button");s.type="button",s.textContent="Continue",s.style.cssText=`width:100%;padding:10px;margin-top:12px;background:${n.theme.accentColor};color:#fff;border:none;border-radius:6px;font-size:14px;cursor:pointer;font-weight:500;`,s.addEventListener("click",async()=>{a.value.trim()&&(await S(n,o.sessionId,t.id,{text:a.value.trim()}),o.completed.push(t.id),r())}),e.appendChild(s)}const pe={bug:{emoji:"🔧",label:"We fixed something"},ux_issue:{emoji:"✨",label:"We made it better"},feature_request:{emoji:"🎁",label:"Something new"},question:{emoji:"📣",label:"Quick update"}},U={open:{emoji:"📩",label:"Received",color:"#B8860B",bg:"#FEF3E2"},in_progress:{emoji:"🔨",label:"Working on it",color:"#4338CA",bg:"#E0E7FF"},resolved:{emoji:"✅",label:"All done!",color:"#1A7F6D",bg:"#E8F5F2"}};function F(e){const n=Math.floor((Date.now()-new Date(e).getTime())/1e3);if(n<60)return"just now";const o=Math.floor(n/60);if(o<60)return`${o}m ago`;const t=Math.floor(o/60);if(t<24)return`${t}h ago`;const r=Math.floor(t/24);return r===1?"yesterday":r<7?`${r} days ago`:r<30?`${Math.floor(r/7)} weeks ago`:new Date(e).toLocaleDateString()}async function A(e){const n=localStorage.getItem(`tc_client_email_${e.key}`)||"",o=localStorage.getItem(`tc_onboard_${e.key}`)||"",t=new URLSearchParams({key:e.key});n&&t.set("email",n),o&&t.set("sessionId",o);try{const r=await fetch(`${e.apiUrl}/api/v1/client?${t}`);return r.ok?r.json():null}catch{return null}}function j(e,n,o){e.innerHTML="";const t=document.createElement("button");t.className="tc-back-btn",t.type="button",t.textContent="← Back",t.addEventListener("click",o),e.appendChild(t);const r=document.createElement("div");r.className="tc-heading",r.textContent="Hi there 👋",e.appendChild(r);const a=document.createElement("div");a.style.cssText="text-align:center;font-size:11px;color:#888;margin-bottom:12px;",a.textContent="Here's what's happening with your requests",e.appendChild(a);const s=localStorage.getItem(`tc_client_email_${n.key}`)||"",c=document.createElement("div");c.style.cssText="text-align:center;font-size:13px;color:#888;padding:16px 0;",c.textContent="Loading...",e.appendChild(c),A(n).then(d=>{if(c.remove(),!d){const i=document.createElement("div");i.style.cssText="text-align:center;font-size:13px;color:#888;padding:16px 0;",i.textContent="Something went wrong. Try again in a moment.",e.appendChild(i);return}me(e,n,d,s)})}function me(e,n,o,t){const r=document.createElement("div");r.style.cssText="margin-bottom:14px;";const a=document.createElement("div");a.style.cssText="display:flex;gap:6px;";const s=document.createElement("input");s.type="email",s.placeholder="your@email.com",s.value=t,s.style.cssText="flex:1;font-size:12px;padding:6px 10px;border:1px solid #ddd;border-radius:6px;outline:none;font-family:inherit;";const c=document.createElement("button");c.type="button",c.textContent="Find my stuff",c.style.cssText=`font-size:11px;padding:6px 12px;border:none;border-radius:6px;background:${n.theme.accentColor};color:#fff;cursor:pointer;font-family:inherit;font-weight:500;`,c.addEventListener("click",()=>{const u=s.value.trim();if(u&&u.includes("@")){localStorage.setItem(`tc_client_email_${n.key}`,u);const h=e.parentElement;j(h,n,()=>{})}}),a.appendChild(s),a.appendChild(c),r.appendChild(a);const d=document.createElement("div");d.style.cssText="font-size:10px;color:#aaa;margin-top:4px;",d.textContent="Pop in your email to check on your requests",r.appendChild(d),e.appendChild(r);const i=document.createElement("div");i.style.cssText="display:flex;gap:0;border-bottom:1px solid #eee;margin-bottom:12px;";const l=document.createElement("div"),p=[{key:"updates",label:"What's New",count:o.changelog.length},{key:"tickets",label:"Your Requests",count:o.tickets.length}];o.onboarding&&p.push({key:"progress",label:"Getting Started",count:o.onboarding.completed});function y(u){i.querySelectorAll("button").forEach(h=>{const k=h.getAttribute("data-tab")===u;h.style.color=k?n.theme.accentColor:"#888",h.style.borderBottom=k?`2px solid ${n.theme.accentColor}`:"2px solid transparent",h.style.fontWeight=k?"600":"400"}),l.innerHTML="",u==="updates"&&ue(l,o.changelog,n),u==="tickets"&&xe(l,o.tickets),u==="progress"&&o.onboarding&&he(l,o.onboarding,n)}p.forEach(u=>{const h=document.createElement("button");h.type="button",h.setAttribute("data-tab",u.key),h.style.cssText="flex:1;padding:8px 4px;font-size:11px;border:none;background:none;cursor:pointer;font-family:inherit;margin-bottom:-1px;transition:all 0.15s;",h.textContent=`${u.label} (${u.count})`,h.addEventListener("click",()=>y(u.key)),i.appendChild(h)}),e.appendChild(i),e.appendChild(l),y("updates")}function ue(e,n,o){if(n.length===0){e.innerHTML='<div style="text-align:center;padding:20px 0;font-size:13px;color:#888;">Nothing new yet — check back soon!</div>';return}n.forEach(t=>{const r=document.createElement("div");r.style.cssText="padding:10px;border-radius:8px;background:#f8f8f6;margin-bottom:8px;";const a=pe[t.category||""]||{emoji:"📣",label:"Quick update"},s=document.createElement("div");s.style.cssText="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;",s.innerHTML=`
      <span style="font-size:11px;font-weight:600;color:${o.theme.accentColor};">
        ${a.emoji} ${a.label}
      </span>
      <span style="font-size:10px;color:#aaa;">${F(t.date)}</span>
    `;const c=document.createElement("div");c.style.cssText="font-size:12px;line-height:1.5;color:#333;",c.textContent=t.text.length>120?t.text.slice(0,120)+"...":t.text,r.appendChild(s),r.appendChild(c),e.appendChild(r)})}function xe(e,n,o){if(n.length===0){e.innerHTML=`<div style="text-align:center;padding:20px 0;font-size:13px;color:#888;">No requests yet. Enter your email above to check on anything you've sent us.</div>`;return}n.forEach(t=>{const r=document.createElement("div");r.style.cssText="padding:10px;border-radius:8px;border:1px solid #eee;margin-bottom:8px;";const a=U[t.status]||U.open,s=document.createElement("div");s.style.cssText=`display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:600;padding:3px 8px;border-radius:10px;background:${a.bg};color:${a.color};margin-bottom:6px;`,s.textContent=`${a.emoji} ${a.label}`,r.appendChild(s);const c=document.createElement("span");c.style.cssText="font-size:10px;color:#aaa;float:right;margin-top:4px;",c.textContent=F(t.date),r.appendChild(c);const d=document.createElement("div");if(d.style.cssText="font-size:12px;line-height:1.5;color:#333;margin-bottom:6px;clear:both;",d.textContent=t.text.length>100?t.text.slice(0,100)+"...":t.text,r.appendChild(d),t.queuePosition&&t.status!=="resolved"){const i=document.createElement("div");i.style.cssText="font-size:11px;padding:6px 10px;border-radius:8px;background:#FEF3E2;color:#B8860B;margin-bottom:6px;display:flex;align-items:center;gap:6px;";const l=t.queuePosition===1?"☕ You're up next!":`☕ You're #${t.queuePosition} in line`;i.textContent=l,r.appendChild(i)}if(t.replies.length>0){const i=document.createElement("div");i.style.cssText="border-top:1px solid #eee;padding-top:6px;margin-top:4px;",t.replies.slice(0,2).forEach(l=>{const p=document.createElement("div");p.style.cssText="font-size:11px;line-height:1.5;color:#555;padding:6px 8px;background:#f8f8f6;border-radius:8px;margin-top:4px;";const y=document.createElement("div");y.style.cssText="font-size:10px;font-weight:600;color:#888;margin-bottom:2px;",y.textContent=`${l.author} replied · ${F(l.date)}`,p.appendChild(y);const u=document.createElement("div");u.textContent=l.body.length>100?l.body.slice(0,100)+"...":l.body,p.appendChild(u),i.appendChild(p)}),r.appendChild(i)}e.appendChild(r)})}function he(e,n,o){const t=Math.round(n.completed/n.total*100),r=document.createElement("div");r.style.cssText="font-size:12px;color:#555;text-align:center;margin-bottom:10px;",t===100?r.textContent="You're all set! Nothing left to do.":t>=50?r.textContent="You're almost there! Just a few more steps.":r.textContent="Let's get you set up — here's what's left:",e.appendChild(r);const a=document.createElement("div");a.style.cssText="height:8px;border-radius:4px;background:#eee;margin-bottom:8px;overflow:hidden;";const s=document.createElement("div");s.style.cssText=`height:100%;border-radius:4px;background:${o.theme.accentColor};width:${t}%;transition:width 0.3s;`,a.appendChild(s),e.appendChild(a);const c=document.createElement("div");c.style.cssText="text-align:center;font-size:12px;margin-bottom:12px;",c.innerHTML=t===100?`<span style="color:${o.theme.accentColor};font-weight:600;">🎉 All done!</span>`:`<span style="font-weight:600;">${n.completed} of ${n.total}</span> <span style="color:#888;">steps done</span>`,e.appendChild(c),n.stages.forEach(d=>{const i=document.createElement("div");i.style.cssText="display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;margin-bottom:4px;background:#f8f8f6;";const l=document.createElement("span");l.style.cssText="font-size:14px;flex-shrink:0;",l.textContent=d.completed?"✅":"○";const p=document.createElement("span");p.style.cssText=`font-size:12px;${d.completed?"color:#888;text-decoration:line-through;":"color:#333;"}`,p.textContent=d.question,i.appendChild(l),i.appendChild(p),e.appendChild(i)})}const fe=Object.freeze(Object.defineProperty({__proto__:null,fetchClientData:A,renderClientPortal:j},Symbol.toStringTag,{value:"Module"}));function be(e,n,o){var k,z,W,B;const t=document.createElement("div");t.className="tc-panel",t.style[n.position==="bottom-right"?"right":"left"]="20px",t.style.bottom="72px";const r=((k=n.modes)==null?void 0:k.feedback)!==!1,a=((z=n.modes)==null?void 0:z.support)!==!1,s=((W=n.modes)==null?void 0:W.onboarding)===!0,c=((B=n.modes)==null?void 0:B.client)===!0,d=[r,a,s,c].filter(Boolean).length;function i(){if(d===1){if(r){p(!1);return}if(a){y(!1);return}if(s){u(!1);return}if(c){h(!1);return}}t.innerHTML="";const C=document.createElement("div");C.className="tc-heading",C.textContent="Give your 2 cents",t.appendChild(C);const x=document.createElement("div");if(x.className="tc-mode-selector",r){const m=document.createElement("button");m.className="tc-mode-card",m.type="button",m.innerHTML=`
        <span class="tc-mode-icon">💬</span>
        <span class="tc-mode-label">Feedback</span>
        <span class="tc-mode-desc">Share your thoughts</span>
      `,m.addEventListener("click",()=>p()),x.appendChild(m)}if(a){const m=document.createElement("button");m.className="tc-mode-card",m.type="button",m.innerHTML=`
        <span class="tc-mode-icon">🙋</span>
        <span class="tc-mode-label">Support</span>
        <span class="tc-mode-desc">Get help</span>
      `,m.addEventListener("click",()=>y()),x.appendChild(m)}if(s){const m=document.createElement("button");m.className="tc-mode-card",m.type="button",m.innerHTML=`
        <span class="tc-mode-icon">🚀</span>
        <span class="tc-mode-label">Get Started</span>
        <span class="tc-mode-desc">Quick setup guide</span>
      `,m.addEventListener("click",()=>u()),x.appendChild(m)}if(c){const m=document.createElement("button");m.className="tc-mode-card",m.type="button",m.innerHTML=`
        <span class="tc-mode-icon">📋</span>
        <span class="tc-mode-label">Your Dashboard</span>
        <span class="tc-mode-desc">Updates & ticket status</span>
      `,m.addEventListener("click",()=>h()),x.appendChild(m)}t.appendChild(x)}function l(C){if(!c)return;const x=document.createElement("button");x.type="button",x.style.cssText=`display:block;width:100%;text-align:center;margin-top:14px;padding:8px 0;font-size:11px;color:${n.theme.accentColor};background:none;border:none;border-top:1px solid #eee;cursor:pointer;font-family:inherit;`,x.textContent="See what’s up →",x.addEventListener("click",()=>h()),C.appendChild(x)}function p(C=!0){if(t.innerHTML="",C){const g=document.createElement("button");g.className="tc-back-btn",g.type="button",g.textContent="← Back",g.addEventListener("click",()=>i()),t.appendChild(g)}const x=document.createElement("div");x.className="tc-heading",x.textContent="Give your 2 cents",t.appendChild(x);let m=0;const f=document.createElement("div"),E=document.createElement("button");E.className="tc-submit",E.type="button",E.textContent="Send",E.style.display="none",Z(t,g=>{m=g;const $=ee(g);te(f,$),E.style.display="block"}),t.appendChild(f),t.appendChild(E),E.addEventListener("click",()=>{var N,q;const g=f.querySelectorAll("textarea"),$=((N=g[0])==null?void 0:N.value)||"",v=(q=g[1])==null?void 0:q.value;o({type:"feedback",sentiment:m,responses:{primary:$,secondary:v}})}),l(t)}function y(C=!0){if(t.innerHTML="",C){const f=document.createElement("button");f.className="tc-back-btn",f.type="button",f.textContent="← Back",f.addEventListener("click",()=>i()),t.appendChild(f)}const x=document.createElement("div");x.className="tc-heading",x.textContent="How can we help?",t.appendChild(x);const m=document.createElement("div");t.appendChild(m),H(m,f=>{o({type:"support",sentiment:0,responses:{primary:f.message},supportCategory:f.category})}),l(t)}function u(C=!0){if(t.innerHTML="",C){const f=document.createElement("button");f.className="tc-back-btn",f.type="button",f.textContent="← Back",f.addEventListener("click",()=>i()),t.appendChild(f)}const x=document.createElement("div");x.className="tc-heading",x.textContent="Quick setup",t.appendChild(x);const m=document.createElement("div");m.style.cssText="text-align:center;font-size:13px;color:#888;padding:20px 0;",m.textContent="Loading...",t.appendChild(m),se(n).then(f=>{if(m.remove(),!f){const v=document.createElement("div");v.style.cssText="text-align:center;font-size:13px;color:#888;padding:20px 0;",v.textContent="Onboarding not configured yet.",t.appendChild(v);return}const E=_(f,n.key);if(!E){const v=document.createElement("div");v.style.cssText="text-align:center;padding:20px 0;",v.innerHTML='<div style="font-size:32px;margin-bottom:8px;">✅</div><div style="font-size:14px;font-weight:500;">All done! Thanks for completing the setup.</div>',t.appendChild(v);return}const g=document.createElement("div");t.appendChild(g);function $(v){if(!v){g.innerHTML=`<div style="text-align:center;padding:20px 0;"><div style="font-size:32px;margin-bottom:8px;">🎉</div><div style="font-size:14px;font-weight:500;">You're all set! Thanks for the input.</div></div>`,setTimeout(()=>t.classList.remove("open"),2500);return}ie(g,n,f,v,()=>{const N=_(f,n.key);$(N)})}$(E),l(t)})}function h(C=!0){t.innerHTML="",j(t,n,()=>i())}return i(),e.appendChild(t),{open:()=>{i(),t.classList.add("open")},close:()=>t.classList.remove("open")}}function ye(e){const n={url:window.location.href,timestamp:new Date().toISOString()};return e||(n.viewport=`${window.innerWidth}x${window.innerHeight}`,n.userAgent=navigator.userAgent,n.sessionId=ge()),n}function ge(){const e="__tc_sid";let n=null;try{n=sessionStorage.getItem(e)}catch{}if(!n){n=typeof crypto<"u"&&typeof crypto.randomUUID=="function"?crypto.randomUUID():`${Date.now()}-${Math.random().toString(36).slice(2,10)}`;try{sessionStorage.setItem(e,n)}catch{}}return n}async function Ce(e,n,o){await fetch(`${e}/api/v1/feedback`,{method:"POST",headers:{"Content-Type":"application/json","x-api-key":n,"x-idempotency-key":o.idempotencyKey},body:JSON.stringify(o)})}function D(e){const n=R(),o=I({...e,theme:{...n,...e.theme}}),{shadowRoot:t}=Q(),r=document.createElement("style");r.textContent=K(o.theme),t.appendChild(r);const a=document.createElement("div");t.appendChild(a);let s={};const c=o.respectDNT&&navigator.doNotTrack==="1",d=be(a,o,async l=>{var u;const p=ye(c),y=crypto.randomUUID();await Ce(o.apiUrl,o.key,{type:l.type,supportCategory:l.supportCategory,sentiment:l.sentiment,responses:l.responses,metadata:{...p,...s},idempotencyKey:y,customMetadata:o.metadata}),(u=o.onSubmit)==null||u.call(o,l),d.close(),i=!1,ve(a)});let i=!1;return V(a,o,()=>{i?(d.close(),i=!1):(d.open(),i=!0)}),{open:()=>d.open(),close:()=>d.close(),destroy:()=>J(),setUser:l=>{s={...s,...l}}}}function ve(e){const n=e.querySelector(".tc-panel");n&&(n.innerHTML=`<div class="tc-thank-you">Thanks! We'll get back to you.</div>`,setTimeout(()=>n.classList.remove("open"),2e3))}function Ee(e,n){Promise.resolve().then(()=>fe).then(({renderClientPortal:o})=>{const t=I({key:n.key,apiUrl:n.apiUrl,theme:n.theme}),r=document.createElement("style");r.textContent=`
      * { box-sizing: border-box; }
      body { font-family: 'DM Sans', system-ui, sans-serif; }
      .tc-back-btn { background:none;border:none;cursor:pointer;font-size:12px;color:#888;padding:4px 0;margin-bottom:8px;font-family:inherit; }
      .tc-heading { font-size:16px;font-weight:600;text-align:center;margin-bottom:8px; }
    `,document.head.appendChild(r),o(e,t,()=>{})})}if(typeof document<"u"){const e=document.currentScript;if(e!=null&&e.dataset.key){const o=new URL(e.src).origin;D({key:e.dataset.key,apiUrl:o})}}w._renderClientPortal=Ee,w.init=D,Object.defineProperty(w,Symbol.toStringTag,{value:"Module"})});
