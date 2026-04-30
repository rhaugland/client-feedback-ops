(function(w,T){typeof exports=="object"&&typeof module<"u"?T(exports):typeof define=="function"&&define.amd?define(["exports"],T):(w=typeof globalThis<"u"?globalThis:w||self,T(w.TwoCents={}))})(this,function(w){"use strict";const T={mode:"float",position:"bottom-right",delay:3e3,screenshot:!0,respectDNT:!0,triggerShape:"pill",modes:{feedback:!0,support:!0},apiUrl:"https://api.twocents.dev",theme:{accentColor:"#4F46E5",textColor:"#1a1a1a",backgroundColor:"#ffffff",fontFamily:"system-ui, sans-serif",radius:"8px"}};function j(e){if(!e.key)throw new Error("key is required");return{...T,...e,theme:{...T.theme,...e.theme},modes:{...T.modes,...e.modes}}}const W=["--primary","--accent","--brand","--theme-color","--color-primary"],q="#4F46E5";function P(){const e=window.getComputedStyle(document.body),n=window.getComputedStyle(document.documentElement),o=R(n)??q;return{fontFamily:e.fontFamily||"system-ui, sans-serif",textColor:e.color||"#1a1a1a",backgroundColor:e.backgroundColor||"#ffffff",accentColor:o,radius:"8px"}}function R(e){for(const n of W){const o=e.getPropertyValue(n).trim();if(o)return o}return null}const G="twocents-widget-host";let b=null,L=null;function Y(){return b?{host:b,shadowRoot:L}:(b=document.createElement("div"),b.id=G,b.style.position="fixed",b.style.zIndex="2147483647",b.style.top="0",b.style.left="0",b.style.width="0",b.style.height="0",b.style.overflow="visible",L=b.attachShadow({mode:"open"}),document.body.appendChild(b),{host:b,shadowRoot:L})}function K(){b&&document.body.contains(b)&&document.body.removeChild(b),b=null,L=null}function J(e){return`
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
      display: flex; gap: 12px; margin-top: 12px;
    }
    .tc-mode-card {
      flex: 1; display: flex; flex-direction: column;
      align-items: center; justify-content: center;
      gap: 6px; padding: 16px 8px;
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
  `}function Q(e,n,o){if(n.mode==="manual")return;if(n.mode==="tab"){const a=document.createElement("button");a.className="tc-tab",a.textContent="Feedback",a.style.position="fixed",a.style[n.position==="bottom-right"?"right":"left"]="0",a.style.bottom="50%",a.addEventListener("click",o),e.appendChild(a);return}const t=document.createElement("button"),r=n.triggerShape||"pill";r==="pill"?(t.className="tc-trigger tc-trigger-pill",t.textContent="Two Cents"):r==="coin"?(t.className="tc-trigger tc-trigger-coin",t.textContent="2C"):(t.className="tc-trigger tc-trigger-square",t.textContent="2C"),t.style.position="fixed",t.style.bottom="20px",t.style[n.position==="bottom-right"?"right":"left"]="20px",t.addEventListener("click",o),e.appendChild(t),setTimeout(()=>t.classList.add("visible"),n.delay)}const V=["😤","😕","😐","🙂","😍"],M=["Frustrated","Disappointed","Meh","Happy","Love it"];function X(e,n){const o=document.createElement("div");o.className="tc-sentiments";const t=document.createElement("div");t.className="tc-sentiment-label",V.forEach((r,a)=>{const s=document.createElement("button");s.className="tc-sentiment-btn",s.textContent=r,s.setAttribute("aria-label",M[a]),s.addEventListener("mouseenter",()=>{o.querySelector(".tc-sentiment-btn.selected")||(t.textContent=M[a])}),s.addEventListener("mouseleave",()=>{o.querySelector(".tc-sentiment-btn.selected")||(t.textContent="")}),s.addEventListener("click",()=>{o.querySelectorAll(".tc-sentiment-btn").forEach(i=>i.classList.remove("selected")),s.classList.add("selected"),t.textContent=M[a],n(a+1)}),o.appendChild(s)}),e.appendChild(o),e.appendChild(t)}function Z(e){return e<=2?{primary:"What went wrong?",secondary:"What were you trying to do?"}:e===5?{primary:"What did you love?"}:e===4?{primary:"What did you enjoy?"}:{primary:"What's on your mind?"}}function ee(e,n){e.innerHTML="";const o=document.createElement("textarea");if(o.className="tc-textarea",o.placeholder=n.primary,o.dataset.field="primary",e.appendChild(o),n.secondary){const t=document.createElement("textarea");t.className="tc-textarea",t.placeholder=n.secondary,t.dataset.field="secondary",t.style.marginTop="8px",e.appendChild(t)}}const te=[{key:"who",emoji:"🤷",label:"Who",starter:"Who can help me with..."},{key:"what",emoji:"🧐",label:"What",starter:"What is..."},{key:"where",emoji:"🔍",label:"Where",starter:"Where do I find..."},{key:"when",emoji:"⏰",label:"When",starter:"When will..."},{key:"why",emoji:"🤔",label:"Why",starter:"Why does..."},{key:"how",emoji:"🛠️",label:"How",starter:"How do I..."}];function F(e,n){e.innerHTML="";const o=document.createElement("div");o.className="tc-categories";for(const t of te){const r=document.createElement("button");r.className="tc-category-card",r.type="button";const a=document.createElement("span");a.className="tc-category-emoji",a.textContent=t.emoji;const s=document.createElement("span");s.className="tc-category-label",s.textContent=t.label,r.appendChild(a),r.appendChild(s),r.addEventListener("click",()=>{ne(e,t,n)}),o.appendChild(r)}e.appendChild(o)}function ne(e,n,o){e.innerHTML="";const t=document.createElement("button");t.className="tc-back-btn",t.type="button",t.textContent="← Back",t.addEventListener("click",()=>{F(e,o)}),e.appendChild(t);const r=document.createElement("div");r.className="tc-support-label",r.textContent=`${n.emoji} ${n.label}`,e.appendChild(r);const a=document.createElement("textarea");a.className="tc-textarea",a.value=n.starter,a.placeholder="Describe your question...",e.appendChild(a);const s=document.createElement("button");s.className="tc-submit",s.type="button",s.textContent="Send",s.addEventListener("click",()=>{o({category:n.key,message:a.value})}),e.appendChild(s),setTimeout(()=>{a.focus(),a.selectionStart=a.selectionEnd=a.value.length},50)}function oe(e){const n=`tc_onboard_${e}`;let o=localStorage.getItem(n);return o||(o=crypto.randomUUID(),localStorage.setItem(n,o)),o}function re(e){const n=`tc_onboard_first_${e}`;let o=localStorage.getItem(n);return o||(o=String(Date.now()),localStorage.setItem(n,o)),Number(o)}async function ae(e){const n=oe(e.key);try{const o=await fetch(`${e.apiUrl}/api/v1/onboarding?key=${encodeURIComponent(e.key)}&session=${encodeURIComponent(n)}`);if(!o.ok)return null;const t=await o.json();return!t.stages||t.stages.length===0?null:{stages:t.stages,completed:t.completed,sessionId:n}}catch{return null}}async function S(e,n,o,t){await fetch(`${e.apiUrl}/api/v1/onboarding`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({key:e.key,sessionId:n,stageId:o,answer:t})})}function U(e,n){const o=(Date.now()-re(n))/864e5,t=new Set(e.completed);for(const r of e.stages)if(!t.has(r.id)&&r.triggerDay<=o)return r;return null}function se(e,n,o,t,r){e.innerHTML="";const a=o.stages.length,s=o.completed.length,i=document.createElement("div");i.style.cssText="display:flex;gap:4px;margin-bottom:16px;";for(let d=0;d<a;d++){const p=document.createElement("div");p.style.cssText=`flex:1;height:3px;border-radius:2px;background:${d<=s?n.theme.accentColor:"#e0e0e0"};transition:background 0.2s;`,i.appendChild(p)}e.appendChild(i);const l=document.createElement("div");l.style.cssText=`font-size:11px;color:${n.theme.accentColor};font-weight:600;margin-bottom:4px;text-transform:uppercase;letter-spacing:0.5px;`,l.textContent=`Step ${s+1} of ${a}`,e.appendChild(l);const c=document.createElement("div");c.style.cssText="font-size:15px;font-weight:600;margin-bottom:16px;",c.textContent=t.question,e.appendChild(c),t.type==="goal"||t.type==="checkin"&&t.options.length>0?ie(e,n,o,t,r):t.type==="rating"?ce(e,n,o,t,r):le(e,n,o,t,r)}function ie(e,n,o,t,r){const a=t.options,s=document.createElement("div");s.style.cssText="display:flex;flex-direction:column;gap:8px;";for(const d of a){const p=document.createElement("button");p.type="button",p.textContent=d,p.style.cssText=`padding:10px 14px;border:2px solid #e0e0e0;border-radius:8px;background:none;cursor:pointer;font-size:13px;font-weight:500;text-align:left;font-family:${n.theme.fontFamily};color:${n.theme.textColor};transition:border-color 0.15s,background 0.15s;`,p.addEventListener("mouseenter",()=>{p.style.borderColor=n.theme.accentColor,p.style.background="rgba(0,0,0,0.02)"}),p.addEventListener("mouseleave",()=>{p.style.borderColor="#e0e0e0",p.style.background="none"}),p.addEventListener("click",async()=>{p.style.borderColor=n.theme.accentColor,p.style.background=n.theme.accentColor+"15",await S(n,o.sessionId,t.id,{selected:d}),o.completed.push(t.id),r()}),s.appendChild(p)}const i=document.createElement("div");i.style.cssText="display:flex;gap:8px;margin-top:4px;";const l=document.createElement("input");l.type="text",l.placeholder="Other...",l.style.cssText=`flex:1;padding:10px 14px;border:2px solid #e0e0e0;border-radius:8px;font-size:13px;font-family:${n.theme.fontFamily};color:${n.theme.textColor};outline:none;`,l.addEventListener("focus",()=>{l.style.borderColor=n.theme.accentColor}),l.addEventListener("blur",()=>{l.style.borderColor="#e0e0e0"});const c=document.createElement("button");c.type="button",c.textContent="→",c.style.cssText=`padding:10px 14px;border:none;border-radius:8px;background:${n.theme.accentColor};color:#fff;cursor:pointer;font-size:14px;`,c.addEventListener("click",async()=>{l.value.trim()&&(await S(n,o.sessionId,t.id,{selected:l.value.trim()}),o.completed.push(t.id),r())}),i.appendChild(l),i.appendChild(c),s.appendChild(i),e.appendChild(s)}function ce(e,n,o,t,r){const a=["😤","😕","😐","🙂","😍"],s=["Awful","Poor","Okay","Good","Great"],i=document.createElement("div");i.style.cssText="display:flex;justify-content:center;gap:8px;margin-bottom:12px;";let l=0;const c=document.createElement("div");c.style.cssText=`text-align:center;font-size:12px;font-weight:500;color:${n.theme.accentColor};min-height:18px;margin-bottom:12px;`;for(let u=0;u<5;u++){const f=document.createElement("button");f.type="button",f.textContent=a[u],f.style.cssText="width:40px;height:40px;border-radius:50%;border:2px solid transparent;background:none;font-size:24px;cursor:pointer;transition:border-color 0.15s;",f.addEventListener("click",()=>{l=u+1,c.textContent=s[u],i.querySelectorAll("button").forEach((E,z)=>{E.style.borderColor=z===u?n.theme.accentColor:"transparent"}),p.style.display="block"}),i.appendChild(f)}e.appendChild(i),e.appendChild(c);const d=document.createElement("textarea");d.className="tc-textarea",d.placeholder="Any thoughts on the onboarding? (optional)",d.style.cssText+=`font-family:${n.theme.fontFamily};`;const p=document.createElement("div");p.style.display="none",p.appendChild(d);const g=document.createElement("button");g.type="button",g.textContent="Submit",g.style.cssText=`width:100%;padding:10px;margin-top:12px;background:${n.theme.accentColor};color:#fff;border:none;border-radius:6px;font-size:14px;cursor:pointer;font-weight:500;`,g.addEventListener("click",async()=>{await S(n,o.sessionId,t.id,{rating:l,comment:d.value||void 0}),o.completed.push(t.id),r()}),p.appendChild(g),e.appendChild(p)}function le(e,n,o,t,r){const a=document.createElement("textarea");a.className="tc-textarea",a.placeholder="Type your answer...",a.style.cssText+=`font-family:${n.theme.fontFamily};`,e.appendChild(a);const s=document.createElement("button");s.type="button",s.textContent="Continue",s.style.cssText=`width:100%;padding:10px;margin-top:12px;background:${n.theme.accentColor};color:#fff;border:none;border-radius:6px;font-size:14px;cursor:pointer;font-weight:500;`,s.addEventListener("click",async()=>{a.value.trim()&&(await S(n,o.sessionId,t.id,{text:a.value.trim()}),o.completed.push(t.id),r())}),e.appendChild(s)}const de={bug:{emoji:"🐛",label:"Bug Fix"},ux_issue:{emoji:"🎨",label:"UX Improvement"},feature_request:{emoji:"✨",label:"New Feature"},question:{emoji:"📝",label:"Update"}},H={open:{emoji:"🟡",label:"Open",color:"#B8860B"},in_progress:{emoji:"🔵",label:"In Progress",color:"#4338CA"},resolved:{emoji:"✅",label:"Resolved",color:"#1A7F6D"}};function _(e){const n=Math.floor((Date.now()-new Date(e).getTime())/1e3);if(n<60)return"just now";const o=Math.floor(n/60);if(o<60)return`${o}m ago`;const t=Math.floor(o/60);if(t<24)return`${t}h ago`;const r=Math.floor(t/24);return r<30?`${r}d ago`:new Date(e).toLocaleDateString()}async function A(e){const n=localStorage.getItem(`tc_client_email_${e.key}`)||"",o=localStorage.getItem(`tc_onboard_${e.key}`)||"",t=new URLSearchParams({key:e.key});n&&t.set("email",n),o&&t.set("sessionId",o);try{const r=await fetch(`${e.apiUrl}/api/v1/client?${t}`);return r.ok?r.json():null}catch{return null}}function I(e,n,o){e.innerHTML="";const t=document.createElement("button");t.className="tc-back-btn",t.type="button",t.textContent="← Back",t.addEventListener("click",o),e.appendChild(t);const r=document.createElement("div");r.className="tc-heading",r.textContent="Your Dashboard",e.appendChild(r);const a=document.createElement("div");a.style.cssText="text-align:center;font-size:11px;color:#888;margin-bottom:12px;",a.textContent="See what we've been working on",e.appendChild(a);const s=localStorage.getItem(`tc_client_email_${n.key}`)||"",i=document.createElement("div");i.style.cssText="text-align:center;font-size:13px;color:#888;padding:16px 0;",i.textContent="Loading...",e.appendChild(i),A(n).then(l=>{if(i.remove(),!l){const c=document.createElement("div");c.style.cssText="text-align:center;font-size:13px;color:#888;padding:16px 0;",c.textContent="Could not load data.",e.appendChild(c);return}pe(e,n,l,s)})}function pe(e,n,o,t){const r=document.createElement("div");r.style.cssText="margin-bottom:14px;";const a=document.createElement("div");a.style.cssText="display:flex;gap:6px;";const s=document.createElement("input");s.type="email",s.placeholder="your@email.com",s.value=t,s.style.cssText="flex:1;font-size:12px;padding:6px 10px;border:1px solid #ddd;border-radius:6px;outline:none;font-family:inherit;";const i=document.createElement("button");i.type="button",i.textContent="Look up",i.style.cssText=`font-size:11px;padding:6px 12px;border:none;border-radius:6px;background:${n.theme.accentColor};color:#fff;cursor:pointer;font-family:inherit;font-weight:500;`,i.addEventListener("click",()=>{const u=s.value.trim();if(u&&u.includes("@")){localStorage.setItem(`tc_client_email_${n.key}`,u);const f=e.parentElement;I(f,n,()=>{})}}),a.appendChild(s),a.appendChild(i),r.appendChild(a);const l=document.createElement("div");l.style.cssText="font-size:10px;color:#aaa;margin-top:4px;",l.textContent="Enter your email to see your support tickets",r.appendChild(l),e.appendChild(r);const c=document.createElement("div");c.style.cssText="display:flex;gap:0;border-bottom:1px solid #eee;margin-bottom:12px;";const d=document.createElement("div"),p=[{key:"updates",label:"✨ Updates",count:o.changelog.length},{key:"tickets",label:"🎫 Tickets",count:o.tickets.length}];o.onboarding&&p.push({key:"progress",label:"🚀 Setup",count:o.onboarding.completed});function g(u){c.querySelectorAll("button").forEach(f=>{const E=f.getAttribute("data-tab")===u;f.style.color=E?n.theme.accentColor:"#888",f.style.borderBottom=E?`2px solid ${n.theme.accentColor}`:"2px solid transparent",f.style.fontWeight=E?"600":"400"}),d.innerHTML="",u==="updates"&&me(d,o.changelog,n),u==="tickets"&&ue(d,o.tickets),u==="progress"&&o.onboarding&&xe(d,o.onboarding,n)}p.forEach(u=>{const f=document.createElement("button");f.type="button",f.setAttribute("data-tab",u.key),f.style.cssText="flex:1;padding:8px 4px;font-size:11px;border:none;background:none;cursor:pointer;font-family:inherit;margin-bottom:-1px;transition:all 0.15s;",f.textContent=`${u.label} (${u.count})`,f.addEventListener("click",()=>g(u.key)),c.appendChild(f)}),e.appendChild(c),e.appendChild(d),g("updates")}function me(e,n,o){if(n.length===0){e.innerHTML='<div style="text-align:center;padding:20px 0;font-size:13px;color:#888;">No updates yet. Check back soon!</div>';return}n.forEach(t=>{const r=document.createElement("div");r.style.cssText="padding:10px;border-radius:8px;background:#f8f8f6;margin-bottom:8px;";const a=de[t.category||""]||{emoji:"📝",label:"Update"},s=document.createElement("div");s.style.cssText="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;",s.innerHTML=`
      <span style="font-size:11px;font-weight:600;color:${o.theme.accentColor};">
        ${a.emoji} ${a.label}
      </span>
      <span style="font-size:10px;color:#aaa;">${_(t.date)}</span>
    `;const i=document.createElement("div");i.style.cssText="font-size:12px;line-height:1.5;color:#333;",i.textContent=t.text.length>120?t.text.slice(0,120)+"...":t.text,r.appendChild(s),r.appendChild(i),e.appendChild(r)})}function ue(e,n,o){if(n.length===0){e.innerHTML='<div style="text-align:center;padding:20px 0;font-size:13px;color:#888;">No tickets found. Enter your email above to look up your support requests.</div>';return}n.forEach(t=>{const r=document.createElement("div");r.style.cssText="padding:10px;border-radius:8px;border:1px solid #eee;margin-bottom:8px;";const a=H[t.status]||H.open,s=document.createElement("div");s.style.cssText="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;",s.innerHTML=`
      <span style="font-size:11px;font-weight:600;color:${a.color};">
        ${a.emoji} ${a.label}
      </span>
      <span style="font-size:10px;color:#aaa;">${_(t.date)}</span>
    `;const i=document.createElement("div");if(i.style.cssText="font-size:12px;line-height:1.5;color:#333;margin-bottom:6px;",i.textContent=t.text.length>100?t.text.slice(0,100)+"...":t.text,r.appendChild(s),r.appendChild(i),t.queuePosition&&t.status!=="resolved"){const l=document.createElement("div");l.style.cssText="font-size:11px;padding:4px 8px;border-radius:6px;background:#FEF3E2;color:#B8860B;display:inline-block;margin-bottom:6px;",l.textContent=`#${t.queuePosition} in queue`,r.appendChild(l)}if(t.replies.length>0){const l=document.createElement("div");l.style.cssText="border-top:1px solid #eee;padding-top:6px;margin-top:4px;";const c=document.createElement("div");c.style.cssText="font-size:10px;font-weight:600;color:#888;margin-bottom:4px;text-transform:uppercase;letter-spacing:0.5px;",c.textContent="Team Reply",l.appendChild(c),t.replies.slice(0,2).forEach(d=>{const p=document.createElement("div");p.style.cssText="font-size:11px;line-height:1.5;color:#555;padding:4px 0;",p.innerHTML=`<strong>${d.author}</strong>: ${d.body.length>80?d.body.slice(0,80)+"...":d.body}`,l.appendChild(p)}),r.appendChild(l)}e.appendChild(r)})}function xe(e,n,o){const t=Math.round(n.completed/n.total*100),r=document.createElement("div");r.style.cssText="height:8px;border-radius:4px;background:#eee;margin-bottom:8px;overflow:hidden;";const a=document.createElement("div");a.style.cssText=`height:100%;border-radius:4px;background:${o.theme.accentColor};width:${t}%;transition:width 0.3s;`,r.appendChild(a),e.appendChild(r);const s=document.createElement("div");s.style.cssText="text-align:center;font-size:12px;margin-bottom:12px;",s.innerHTML=t===100?`<span style="color:${o.theme.accentColor};font-weight:600;">✅ All done!</span>`:`<span style="font-weight:600;">${n.completed}/${n.total}</span> <span style="color:#888;">steps completed (${t}%)</span>`,e.appendChild(s),n.stages.forEach((i,l)=>{const c=document.createElement("div");c.style.cssText="display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;margin-bottom:4px;background:#f8f8f6;";const d=document.createElement("span");d.style.cssText="font-size:14px;flex-shrink:0;",d.textContent=i.completed?"✅":"○";const p=document.createElement("span");p.style.cssText=`font-size:12px;${i.completed?"color:#888;text-decoration:line-through;":"color:#333;"}`,p.textContent=i.question,c.appendChild(d),c.appendChild(p),e.appendChild(c)})}const fe=Object.freeze(Object.defineProperty({__proto__:null,fetchClientData:A,renderClientPortal:I},Symbol.toStringTag,{value:"Module"}));function be(e,n,o){var f,E,z,B;const t=document.createElement("div");t.className="tc-panel",t.style[n.position==="bottom-right"?"right":"left"]="20px",t.style.bottom="72px";const r=((f=n.modes)==null?void 0:f.feedback)!==!1,a=((E=n.modes)==null?void 0:E.support)!==!1,s=((z=n.modes)==null?void 0:z.onboarding)===!0,i=((B=n.modes)==null?void 0:B.client)===!0,l=[r,a,s,i].filter(Boolean).length;function c(){if(l===1){if(r){d(!1);return}if(a){p(!1);return}if(s){g(!1);return}if(i){u(!1);return}}t.innerHTML="";const v=document.createElement("div");v.className="tc-heading",v.textContent="Give your 2 cents",t.appendChild(v);const h=document.createElement("div");if(h.className="tc-mode-selector",r){const m=document.createElement("button");m.className="tc-mode-card",m.type="button",m.innerHTML=`
        <span class="tc-mode-icon">💬</span>
        <span class="tc-mode-label">Feedback</span>
        <span class="tc-mode-desc">Share your thoughts</span>
      `,m.addEventListener("click",()=>d()),h.appendChild(m)}if(a){const m=document.createElement("button");m.className="tc-mode-card",m.type="button",m.innerHTML=`
        <span class="tc-mode-icon">🙋</span>
        <span class="tc-mode-label">Support</span>
        <span class="tc-mode-desc">Get help</span>
      `,m.addEventListener("click",()=>p()),h.appendChild(m)}if(s){const m=document.createElement("button");m.className="tc-mode-card",m.type="button",m.innerHTML=`
        <span class="tc-mode-icon">🚀</span>
        <span class="tc-mode-label">Get Started</span>
        <span class="tc-mode-desc">Quick setup guide</span>
      `,m.addEventListener("click",()=>g()),h.appendChild(m)}if(i){const m=document.createElement("button");m.className="tc-mode-card",m.type="button",m.innerHTML=`
        <span class="tc-mode-icon">📋</span>
        <span class="tc-mode-label">Your Dashboard</span>
        <span class="tc-mode-desc">Updates & ticket status</span>
      `,m.addEventListener("click",()=>u()),h.appendChild(m)}t.appendChild(h)}function d(v=!0){if(t.innerHTML="",v){const y=document.createElement("button");y.className="tc-back-btn",y.type="button",y.textContent="← Back",y.addEventListener("click",()=>c()),t.appendChild(y)}const h=document.createElement("div");h.className="tc-heading",h.textContent="Give your 2 cents",t.appendChild(h);let m=0;const x=document.createElement("div"),k=document.createElement("button");k.className="tc-submit",k.type="button",k.textContent="Send",k.style.display="none",X(t,y=>{m=y;const $=Z(y);ee(x,$),k.style.display="block"}),t.appendChild(x),t.appendChild(k),k.addEventListener("click",()=>{var N,O;const y=x.querySelectorAll("textarea"),$=((N=y[0])==null?void 0:N.value)||"",C=(O=y[1])==null?void 0:O.value;o({type:"feedback",sentiment:m,responses:{primary:$,secondary:C}})})}function p(v=!0){if(t.innerHTML="",v){const x=document.createElement("button");x.className="tc-back-btn",x.type="button",x.textContent="← Back",x.addEventListener("click",()=>c()),t.appendChild(x)}const h=document.createElement("div");h.className="tc-heading",h.textContent="How can we help?",t.appendChild(h);const m=document.createElement("div");t.appendChild(m),F(m,x=>{o({type:"support",sentiment:0,responses:{primary:x.message},supportCategory:x.category})})}function g(v=!0){if(t.innerHTML="",v){const x=document.createElement("button");x.className="tc-back-btn",x.type="button",x.textContent="← Back",x.addEventListener("click",()=>c()),t.appendChild(x)}const h=document.createElement("div");h.className="tc-heading",h.textContent="Quick setup",t.appendChild(h);const m=document.createElement("div");m.style.cssText="text-align:center;font-size:13px;color:#888;padding:20px 0;",m.textContent="Loading...",t.appendChild(m),ae(n).then(x=>{if(m.remove(),!x){const C=document.createElement("div");C.style.cssText="text-align:center;font-size:13px;color:#888;padding:20px 0;",C.textContent="Onboarding not configured yet.",t.appendChild(C);return}const k=U(x,n.key);if(!k){const C=document.createElement("div");C.style.cssText="text-align:center;padding:20px 0;",C.innerHTML='<div style="font-size:32px;margin-bottom:8px;">✅</div><div style="font-size:14px;font-weight:500;">All done! Thanks for completing the setup.</div>',t.appendChild(C);return}const y=document.createElement("div");t.appendChild(y);function $(C){if(!C){y.innerHTML=`<div style="text-align:center;padding:20px 0;"><div style="font-size:32px;margin-bottom:8px;">🎉</div><div style="font-size:14px;font-weight:500;">You're all set! Thanks for the input.</div></div>`,setTimeout(()=>t.classList.remove("open"),2500);return}se(y,n,x,C,()=>{const N=U(x,n.key);$(N)})}$(k)})}function u(v=!0){t.innerHTML="",I(t,n,()=>c())}return c(),e.appendChild(t),{open:()=>{c(),t.classList.add("open")},close:()=>t.classList.remove("open")}}function he(e){const n={url:window.location.href,timestamp:new Date().toISOString()};return e||(n.viewport=`${window.innerWidth}x${window.innerHeight}`,n.userAgent=navigator.userAgent,n.sessionId=ye()),n}function ye(){const e="__tc_sid";let n=null;try{n=sessionStorage.getItem(e)}catch{}if(!n){n=typeof crypto<"u"&&typeof crypto.randomUUID=="function"?crypto.randomUUID():`${Date.now()}-${Math.random().toString(36).slice(2,10)}`;try{sessionStorage.setItem(e,n)}catch{}}return n}async function ge(e,n,o){await fetch(`${e}/api/v1/feedback`,{method:"POST",headers:{"Content-Type":"application/json","x-api-key":n,"x-idempotency-key":o.idempotencyKey},body:JSON.stringify(o)})}function D(e){const n=P(),o=j({...e,theme:{...n,...e.theme}}),{shadowRoot:t}=Y(),r=document.createElement("style");r.textContent=J(o.theme),t.appendChild(r);const a=document.createElement("div");t.appendChild(a);let s={};const i=o.respectDNT&&navigator.doNotTrack==="1",l=be(a,o,async d=>{var u;const p=he(i),g=crypto.randomUUID();await ge(o.apiUrl,o.key,{type:d.type,supportCategory:d.supportCategory,sentiment:d.sentiment,responses:d.responses,metadata:{...p,...s},idempotencyKey:g,customMetadata:o.metadata}),(u=o.onSubmit)==null||u.call(o,d),l.close(),c=!1,Ce(a)});let c=!1;return Q(a,o,()=>{c?(l.close(),c=!1):(l.open(),c=!0)}),{open:()=>l.open(),close:()=>l.close(),destroy:()=>K(),setUser:d=>{s={...s,...d}}}}function Ce(e){const n=e.querySelector(".tc-panel");n&&(n.innerHTML=`<div class="tc-thank-you">Thanks! We'll get back to you.</div>`,setTimeout(()=>n.classList.remove("open"),2e3))}function ve(e,n){Promise.resolve().then(()=>fe).then(({renderClientPortal:o})=>{const t=j({key:n.key,apiUrl:n.apiUrl,theme:n.theme}),r=document.createElement("style");r.textContent=`
      * { box-sizing: border-box; }
      body { font-family: 'DM Sans', system-ui, sans-serif; }
      .tc-back-btn { background:none;border:none;cursor:pointer;font-size:12px;color:#888;padding:4px 0;margin-bottom:8px;font-family:inherit; }
      .tc-heading { font-size:16px;font-weight:600;text-align:center;margin-bottom:8px; }
    `,document.head.appendChild(r),o(e,t,()=>{})})}if(typeof document<"u"){const e=document.currentScript;if(e!=null&&e.dataset.key){const o=new URL(e.src).origin;D({key:e.dataset.key,apiUrl:o})}}w._renderClientPortal=ve,w.init=D,Object.defineProperty(w,Symbol.toStringTag,{value:"Module"})});
