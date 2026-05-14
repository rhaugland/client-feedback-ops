(function(w,T){typeof exports=="object"&&typeof module<"u"?T(exports):typeof define=="function"&&define.amd?define(["exports"],T):(w=typeof globalThis<"u"?globalThis:w||self,T(w.TwoCents={}))})(this,function(w){"use strict";const T={mode:"float",position:"bottom-right",delay:3e3,screenshot:!0,respectDNT:!0,triggerShape:"pill",modes:{feedback:!0,support:!0},apiUrl:"https://api.twocents.dev",theme:{accentColor:"#4F46E5",textColor:"#1a1a1a",backgroundColor:"#ffffff",fontFamily:"system-ui, sans-serif",radius:"8px"}};function M(t){if(!t.key)throw new Error("key is required");return{...T,...t,theme:{...T.theme,...t.theme},modes:{...T.modes,...t.modes}}}const O=["--primary","--accent","--brand","--theme-color","--color-primary"],P="#4F46E5";function R(){const t=window.getComputedStyle(document.body),n=window.getComputedStyle(document.documentElement),o=Y(n)??P;return{fontFamily:t.fontFamily||"system-ui, sans-serif",textColor:t.color||"#1a1a1a",backgroundColor:t.backgroundColor||"#ffffff",accentColor:o,radius:"8px"}}function Y(t){for(const n of O){const o=t.getPropertyValue(n).trim();if(o)return o}return null}const G="twocents-widget-host";let g=null,$=null;function Q(){return g?{host:g,shadowRoot:$}:(g=document.createElement("div"),g.id=G,g.style.position="fixed",g.style.zIndex="2147483647",g.style.top="0",g.style.left="0",g.style.width="0",g.style.height="0",g.style.overflow="visible",$=g.attachShadow({mode:"open"}),document.body.appendChild(g),{host:g,shadowRoot:$})}function J(){g&&document.body.contains(g)&&document.body.removeChild(g),g=null,$=null}function K(t){return`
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
  `}function V(t,n,o){if(n.mode==="manual")return;if(n.mode==="tab"){const a=document.createElement("button");a.className="tc-tab",a.textContent="Feedback",a.style.position="fixed",a.style[n.position==="bottom-right"?"right":"left"]="0",a.style.bottom="50%",a.addEventListener("click",o),t.appendChild(a);return}const e=document.createElement("button"),r=n.triggerShape||"pill";r==="pill"?(e.className="tc-trigger tc-trigger-pill",e.textContent="Two Cents"):r==="coin"?(e.className="tc-trigger tc-trigger-coin",e.textContent="2C"):(e.className="tc-trigger tc-trigger-square",e.textContent="2C"),e.style.position="fixed",e.style.bottom="20px",e.style[n.position==="bottom-right"?"right":"left"]="20px",e.addEventListener("click",o),t.appendChild(e),setTimeout(()=>e.classList.add("visible"),n.delay)}const X=["😤","😕","😐","🙂","😍"],_=["Frustrated","Disappointed","Meh","Happy","Love it"];function Z(t,n){const o=document.createElement("div");o.className="tc-sentiments";const e=document.createElement("div");e.className="tc-sentiment-label",X.forEach((r,a)=>{const s=document.createElement("button");s.className="tc-sentiment-btn",s.textContent=r,s.setAttribute("aria-label",_[a]),s.addEventListener("mouseenter",()=>{o.querySelector(".tc-sentiment-btn.selected")||(e.textContent=_[a])}),s.addEventListener("mouseleave",()=>{o.querySelector(".tc-sentiment-btn.selected")||(e.textContent="")}),s.addEventListener("click",()=>{o.querySelectorAll(".tc-sentiment-btn").forEach(i=>i.classList.remove("selected")),s.classList.add("selected"),e.textContent=_[a],n(a+1)}),o.appendChild(s)}),t.appendChild(o),t.appendChild(e)}function ee(t){return t<=2?{primary:"What went wrong?",secondary:"What were you trying to do?"}:t===5?{primary:"What did you love?"}:t===4?{primary:"What did you enjoy?"}:{primary:"What's on your mind?"}}function te(t,n){t.innerHTML="";const o=document.createElement("textarea");if(o.className="tc-textarea",o.placeholder=n.primary,o.dataset.field="primary",t.appendChild(o),n.secondary){const e=document.createElement("textarea");e.className="tc-textarea",e.placeholder=n.secondary,e.dataset.field="secondary",e.style.marginTop="8px",t.appendChild(e)}}const ne=[{key:"who",emoji:"🤷",label:"Who",starter:"Who can help me with..."},{key:"what",emoji:"🧐",label:"What",starter:"What is..."},{key:"where",emoji:"🔍",label:"Where",starter:"Where do I find..."},{key:"when",emoji:"⏰",label:"When",starter:"When will..."},{key:"why",emoji:"🤔",label:"Why",starter:"Why does..."},{key:"how",emoji:"🛠️",label:"How",starter:"How do I..."}];function F(t,n){t.innerHTML="";const o=document.createElement("div");o.className="tc-categories";for(const e of ne){const r=document.createElement("button");r.className="tc-category-card",r.type="button",r.title=e.starter;const a=document.createElement("span");a.className="tc-category-emoji",a.textContent=e.emoji;const s=document.createElement("span");s.className="tc-category-label",s.textContent=e.label;const i=document.createElement("span");i.className="tc-category-hint",i.textContent=e.starter,r.appendChild(a),r.appendChild(s),r.appendChild(i),r.addEventListener("click",()=>{oe(t,e,n)}),o.appendChild(r)}t.appendChild(o)}function oe(t,n,o){t.innerHTML="";const e=document.createElement("button");e.className="tc-back-btn",e.type="button",e.textContent="← Back",e.addEventListener("click",()=>{F(t,o)}),t.appendChild(e);const r=document.createElement("div");r.className="tc-support-label",r.textContent=`${n.emoji} ${n.label}`,t.appendChild(r);const a=document.createElement("textarea");a.className="tc-textarea",a.value=n.starter,a.placeholder="Describe your question...",t.appendChild(a);const s=document.createElement("button");s.className="tc-submit",s.type="button",s.textContent="Send",s.addEventListener("click",()=>{o({category:n.key,message:a.value})}),t.appendChild(s),setTimeout(()=>{a.focus(),a.selectionStart=a.selectionEnd=a.value.length},50)}function re(t){const n=`tc_onboard_${t}`;let o=localStorage.getItem(n);return o||(o=crypto.randomUUID(),localStorage.setItem(n,o)),o}function ae(t){const n=`tc_onboard_first_${t}`;let o=localStorage.getItem(n);return o||(o=String(Date.now()),localStorage.setItem(n,o)),Number(o)}async function se(t){const n=re(t.key);try{const o=await fetch(`${t.apiUrl}/api/v1/onboarding?key=${encodeURIComponent(t.key)}&session=${encodeURIComponent(n)}`);if(!o.ok)return null;const e=await o.json();return!e.stages||e.stages.length===0?null:{stages:e.stages,completed:e.completed,sessionId:n}}catch{return null}}async function L(t,n,o,e){await fetch(`${t.apiUrl}/api/v1/onboarding`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({key:t.key,sessionId:n,stageId:o,answer:e})})}function j(t,n){const o=(Date.now()-ae(n))/864e5,e=new Set(t.completed);for(const r of t.stages)if(!e.has(r.id)&&r.triggerDay<=o)return r;return null}function ie(t,n,o,e,r){t.innerHTML="";const a=o.stages.length,s=o.completed.length,i=document.createElement("div");i.style.cssText="display:flex;gap:4px;margin-bottom:16px;";for(let l=0;l<a;l++){const p=document.createElement("div");p.style.cssText=`flex:1;height:3px;border-radius:2px;background:${l<=s?n.theme.accentColor:"#e0e0e0"};transition:background 0.2s;`,i.appendChild(p)}t.appendChild(i);const d=document.createElement("div");d.style.cssText=`font-size:11px;color:${n.theme.accentColor};font-weight:600;margin-bottom:4px;text-transform:uppercase;letter-spacing:0.5px;`,d.textContent=`Step ${s+1} of ${a}`,t.appendChild(d);const c=document.createElement("div");c.style.cssText="font-size:15px;font-weight:600;margin-bottom:16px;",c.textContent=e.question,t.appendChild(c),e.type==="goal"||e.type==="checkin"&&e.options.length>0?ce(t,n,o,e,r):e.type==="rating"?le(t,n,o,e,r):de(t,n,o,e,r)}function ce(t,n,o,e,r){const a=e.options,s=document.createElement("div");s.style.cssText="display:flex;flex-direction:column;gap:8px;";for(const l of a){const p=document.createElement("button");p.type="button",p.textContent=l,p.style.cssText=`padding:10px 14px;border:2px solid #e0e0e0;border-radius:8px;background:none;cursor:pointer;font-size:13px;font-weight:500;text-align:left;font-family:${n.theme.fontFamily};color:${n.theme.textColor};transition:border-color 0.15s,background 0.15s;`,p.addEventListener("mouseenter",()=>{p.style.borderColor=n.theme.accentColor,p.style.background="rgba(0,0,0,0.02)"}),p.addEventListener("mouseleave",()=>{p.style.borderColor="#e0e0e0",p.style.background="none"}),p.addEventListener("click",async()=>{p.style.borderColor=n.theme.accentColor,p.style.background=n.theme.accentColor+"15",await L(n,o.sessionId,e.id,{selected:l}),o.completed.push(e.id),r()}),s.appendChild(p)}const i=document.createElement("div");i.style.cssText="display:flex;gap:8px;margin-top:4px;";const d=document.createElement("input");d.type="text",d.placeholder="Other...",d.style.cssText=`flex:1;padding:10px 14px;border:2px solid #e0e0e0;border-radius:8px;font-size:13px;font-family:${n.theme.fontFamily};color:${n.theme.textColor};outline:none;`,d.addEventListener("focus",()=>{d.style.borderColor=n.theme.accentColor}),d.addEventListener("blur",()=>{d.style.borderColor="#e0e0e0"});const c=document.createElement("button");c.type="button",c.textContent="→",c.style.cssText=`padding:10px 14px;border:none;border-radius:8px;background:${n.theme.accentColor};color:#fff;cursor:pointer;font-size:14px;`,c.addEventListener("click",async()=>{d.value.trim()&&(await L(n,o.sessionId,e.id,{selected:d.value.trim()}),o.completed.push(e.id),r())}),i.appendChild(d),i.appendChild(c),s.appendChild(i),t.appendChild(s)}function le(t,n,o,e,r){const a=["😤","😕","😐","🙂","😍"],s=["Awful","Poor","Okay","Good","Great"],i=document.createElement("div");i.style.cssText="display:flex;justify-content:center;gap:8px;margin-bottom:12px;";let d=0;const c=document.createElement("div");c.style.cssText=`text-align:center;font-size:12px;font-weight:500;color:${n.theme.accentColor};min-height:18px;margin-bottom:12px;`;for(let u=0;u<5;u++){const f=document.createElement("button");f.type="button",f.textContent=a[u],f.style.cssText="width:40px;height:40px;border-radius:50%;border:2px solid transparent;background:none;font-size:24px;cursor:pointer;transition:border-color 0.15s;",f.addEventListener("click",()=>{d=u+1,c.textContent=s[u],i.querySelectorAll("button").forEach((E,z)=>{E.style.borderColor=z===u?n.theme.accentColor:"transparent"}),p.style.display="block"}),i.appendChild(f)}t.appendChild(i),t.appendChild(c);const l=document.createElement("textarea");l.className="tc-textarea",l.placeholder="Any thoughts on the onboarding? (optional)",l.style.cssText+=`font-family:${n.theme.fontFamily};`;const p=document.createElement("div");p.style.display="none",p.appendChild(l);const y=document.createElement("button");y.type="button",y.textContent="Submit",y.style.cssText=`width:100%;padding:10px;margin-top:12px;background:${n.theme.accentColor};color:#fff;border:none;border-radius:6px;font-size:14px;cursor:pointer;font-weight:500;`,y.addEventListener("click",async()=>{await L(n,o.sessionId,e.id,{rating:d,comment:l.value||void 0}),o.completed.push(e.id),r()}),p.appendChild(y),t.appendChild(p)}function de(t,n,o,e,r){const a=document.createElement("textarea");a.className="tc-textarea",a.placeholder="Type your answer...",a.style.cssText+=`font-family:${n.theme.fontFamily};`,t.appendChild(a);const s=document.createElement("button");s.type="button",s.textContent="Continue",s.style.cssText=`width:100%;padding:10px;margin-top:12px;background:${n.theme.accentColor};color:#fff;border:none;border-radius:6px;font-size:14px;cursor:pointer;font-weight:500;`,s.addEventListener("click",async()=>{a.value.trim()&&(await L(n,o.sessionId,e.id,{text:a.value.trim()}),o.completed.push(e.id),r())}),t.appendChild(s)}function pe(t,n,o){var E,z,W,q;const e=document.createElement("div");e.className="tc-panel",e.style[n.position==="bottom-right"?"right":"left"]="20px",e.style.bottom="72px";const r=((E=n.modes)==null?void 0:E.feedback)!==!1,a=((z=n.modes)==null?void 0:z.support)!==!1,s=((W=n.modes)==null?void 0:W.onboarding)===!0,i=((q=n.modes)==null?void 0:q.client)===!0,d=[r,a,s,i].filter(Boolean).length;function c(){if(d===1){if(r){y(!1);return}if(a){u(!1);return}if(s){f(!1);return}if(i){window.open(l,"_blank","noopener");return}}e.innerHTML="";const v=document.createElement("div");v.className="tc-heading",v.textContent="Give your 2 cents",e.appendChild(v);const x=document.createElement("div");if(x.className="tc-mode-selector",r){const m=document.createElement("button");m.className="tc-mode-card",m.type="button",m.innerHTML=`
        <span class="tc-mode-icon">💬</span>
        <span class="tc-mode-label">Feedback</span>
        <span class="tc-mode-desc">Share your thoughts</span>
      `,m.addEventListener("click",()=>y()),x.appendChild(m)}if(a){const m=document.createElement("button");m.className="tc-mode-card",m.type="button",m.innerHTML=`
        <span class="tc-mode-icon">🙋</span>
        <span class="tc-mode-label">Support</span>
        <span class="tc-mode-desc">Get help</span>
      `,m.addEventListener("click",()=>u()),x.appendChild(m)}if(s){const m=document.createElement("button");m.className="tc-mode-card",m.type="button",m.innerHTML=`
        <span class="tc-mode-icon">🚀</span>
        <span class="tc-mode-label">Get Started</span>
        <span class="tc-mode-desc">Quick setup guide</span>
      `,m.addEventListener("click",()=>f()),x.appendChild(m)}if(i){const m=document.createElement("a");m.className="tc-mode-card",m.href=l,m.target="_blank",m.rel="noopener",m.style.textDecoration="none",m.innerHTML=`
        <span class="tc-mode-icon">📋</span>
        <span class="tc-mode-label">Your Dashboard</span>
        <span class="tc-mode-desc">Updates & ticket status</span>
      `,x.appendChild(m)}e.appendChild(x)}const l=`${n.apiUrl}/my/${n.key}`;function p(v){if(!i)return;const x=document.createElement("a");x.href=l,x.target="_blank",x.rel="noopener",x.style.cssText=`display:block;width:100%;text-align:center;margin-top:14px;padding:8px 0;font-size:11px;color:${n.theme.accentColor};background:none;border:none;border-top:1px solid #eee;cursor:pointer;font-family:inherit;text-decoration:none;`,x.textContent="See what’s up →",v.appendChild(x)}function y(v=!0){if(e.innerHTML="",v){const b=document.createElement("button");b.className="tc-back-btn",b.type="button",b.textContent="← Back",b.addEventListener("click",()=>c()),e.appendChild(b)}const x=document.createElement("div");x.className="tc-heading",x.textContent="Give your 2 cents",e.appendChild(x);let m=0;const h=document.createElement("div"),k=document.createElement("button");k.className="tc-submit",k.type="button",k.textContent="Send",k.style.display="none",Z(e,b=>{m=b;const S=ee(b);te(h,S),k.style.display="block"}),e.appendChild(h),e.appendChild(k),k.addEventListener("click",()=>{var N,B;const b=h.querySelectorAll("textarea"),S=((N=b[0])==null?void 0:N.value)||"",C=(B=b[1])==null?void 0:B.value;o({type:"feedback",sentiment:m,responses:{primary:S,secondary:C}})}),p(e)}function u(v=!0){if(e.innerHTML="",v){const h=document.createElement("button");h.className="tc-back-btn",h.type="button",h.textContent="← Back",h.addEventListener("click",()=>c()),e.appendChild(h)}const x=document.createElement("div");x.className="tc-heading",x.textContent="How can we help?",e.appendChild(x);const m=document.createElement("div");e.appendChild(m),F(m,h=>{o({type:"support",sentiment:0,responses:{primary:h.message},supportCategory:h.category})}),p(e)}function f(v=!0){if(e.innerHTML="",v){const h=document.createElement("button");h.className="tc-back-btn",h.type="button",h.textContent="← Back",h.addEventListener("click",()=>c()),e.appendChild(h)}const x=document.createElement("div");x.className="tc-heading",x.textContent="Quick setup",e.appendChild(x);const m=document.createElement("div");m.style.cssText="text-align:center;font-size:13px;color:#888;padding:20px 0;",m.textContent="Loading...",e.appendChild(m),se(n).then(h=>{if(m.remove(),!h){const C=document.createElement("div");C.style.cssText="text-align:center;font-size:13px;color:#888;padding:20px 0;",C.textContent="Onboarding not configured yet.",e.appendChild(C);return}const k=j(h,n.key);if(!k){const C=document.createElement("div");C.style.cssText="text-align:center;padding:20px 0;",C.innerHTML='<div style="font-size:32px;margin-bottom:8px;">✅</div><div style="font-size:14px;font-weight:500;">All done! Thanks for completing the setup.</div>',e.appendChild(C);return}const b=document.createElement("div");e.appendChild(b);function S(C){if(!C){b.innerHTML=`<div style="text-align:center;padding:20px 0;"><div style="font-size:32px;margin-bottom:8px;">🎉</div><div style="font-size:14px;font-weight:500;">You're all set! Thanks for the input.</div></div>`,setTimeout(()=>e.classList.remove("open"),2500);return}ie(b,n,h,C,()=>{const N=j(h,n.key);S(N)})}S(k),p(e)})}return c(),t.appendChild(e),{open:()=>{(!e.hasChildNodes()||e.querySelector(".tc-thank-you"))&&c(),e.classList.add("open")},close:()=>e.classList.remove("open")}}function me(t){const n={url:window.location.href,timestamp:new Date().toISOString()};return t||(n.viewport=`${window.innerWidth}x${window.innerHeight}`,n.userAgent=navigator.userAgent,n.sessionId=ue()),n}function ue(){const t="__tc_sid";let n=null;try{n=sessionStorage.getItem(t)}catch{}if(!n){n=typeof crypto<"u"&&typeof crypto.randomUUID=="function"?crypto.randomUUID():`${Date.now()}-${Math.random().toString(36).slice(2,10)}`;try{sessionStorage.setItem(t,n)}catch{}}return n}async function xe(t,n,o){await fetch(`${t}/api/v1/feedback`,{method:"POST",headers:{"Content-Type":"application/json","x-api-key":n,"x-idempotency-key":o.idempotencyKey},body:JSON.stringify(o)})}function U(t){const n=R(),o=M({...t,theme:{...n,...t.theme}}),{shadowRoot:e}=Q(),r=document.createElement("style");r.textContent=K(o.theme),e.appendChild(r);const a=document.createElement("div");e.appendChild(a);let s={};const i=o.respectDNT&&navigator.doNotTrack==="1",d=pe(a,o,async l=>{var u;const p=me(i),y=crypto.randomUUID();await xe(o.apiUrl,o.key,{type:l.type,supportCategory:l.supportCategory,sentiment:l.sentiment,responses:l.responses,metadata:{...p,...s},idempotencyKey:y,customMetadata:o.metadata}),(u=o.onSubmit)==null||u.call(o,l),d.close(),c=!1,sessionStorage.removeItem("tc_widget_open"),he(a)});let c=!1;return V(a,o,()=>{c?(d.close(),c=!1,sessionStorage.removeItem("tc_widget_open")):(d.open(),c=!0,sessionStorage.setItem("tc_widget_open","1"))}),sessionStorage.getItem("tc_widget_open")==="1"&&(d.open(),c=!0),{open:()=>{d.open(),c=!0,sessionStorage.setItem("tc_widget_open","1")},close:()=>{d.close(),c=!1,sessionStorage.removeItem("tc_widget_open")},destroy:()=>{J(),sessionStorage.removeItem("tc_widget_open")},setUser:l=>{s={...s,...l}}}}function he(t){const n=t.querySelector(".tc-panel");n&&(n.innerHTML=`<div class="tc-thank-you">Thanks! We'll get back to you.</div>`,setTimeout(()=>n.classList.remove("open"),2e3))}function fe(t,n){Promise.resolve().then(()=>ke).then(({renderClientPortal:o})=>{const e=M({key:n.key,apiUrl:n.apiUrl,theme:n.theme}),r=document.createElement("style");r.textContent=`
      * { box-sizing: border-box; }
      body { font-family: 'DM Sans', system-ui, sans-serif; }
      .tc-back-btn { background:none;border:none;cursor:pointer;font-size:12px;color:#888;padding:4px 0;margin-bottom:8px;font-family:inherit; }
      .tc-heading { font-size:16px;font-weight:600;text-align:center;margin-bottom:8px; }
    `,document.head.appendChild(r),o(t,e,()=>{})})}if(typeof document<"u"){const t=document.currentScript;if(t!=null&&t.dataset.key){const o=new URL(t.src).origin;U({key:t.dataset.key,apiUrl:o})}}const ge={bug:{emoji:"🔧",label:"We fixed something"},ux_issue:{emoji:"✨",label:"We made it better"},feature_request:{emoji:"🎁",label:"Something new"},question:{emoji:"📣",label:"Quick update"}},H={open:{emoji:"📩",label:"Received",color:"#B8860B",bg:"#FEF3E2"},in_progress:{emoji:"🔨",label:"Working on it",color:"#4338CA",bg:"#E0E7FF"},resolved:{emoji:"✅",label:"All done!",color:"#1A7F6D",bg:"#E8F5F2"}};function I(t){const n=Math.floor((Date.now()-new Date(t).getTime())/1e3);if(n<60)return"just now";const o=Math.floor(n/60);if(o<60)return`${o}m ago`;const e=Math.floor(o/60);if(e<24)return`${e}h ago`;const r=Math.floor(e/24);return r===1?"yesterday":r<7?`${r} days ago`:r<30?`${Math.floor(r/7)} weeks ago`:new Date(t).toLocaleDateString()}async function D(t){const n=localStorage.getItem(`tc_client_email_${t.key}`)||"",o=localStorage.getItem(`tc_onboard_${t.key}`)||"",e=new URLSearchParams({key:t.key});n&&e.set("email",n),o&&e.set("sessionId",o);try{const r=await fetch(`${t.apiUrl}/api/v1/client?${e}`);return r.ok?r.json():null}catch{return null}}function A(t,n,o){t.innerHTML="";const e=document.createElement("button");e.className="tc-back-btn",e.type="button",e.textContent="← Back",e.addEventListener("click",o),t.appendChild(e);const r=document.createElement("div");r.className="tc-heading",r.textContent="Hi there 👋",t.appendChild(r);const a=document.createElement("div");a.style.cssText="text-align:center;font-size:11px;color:#888;margin-bottom:12px;",a.textContent="Here's what's happening with your requests",t.appendChild(a);const s=localStorage.getItem(`tc_client_email_${n.key}`)||"",i=document.createElement("div");i.style.cssText="text-align:center;font-size:13px;color:#888;padding:16px 0;",i.textContent="Loading...",t.appendChild(i),D(n).then(d=>{if(i.remove(),!d){const c=document.createElement("div");c.style.cssText="text-align:center;font-size:13px;color:#888;padding:16px 0;",c.textContent="Something went wrong. Try again in a moment.",t.appendChild(c);return}ye(t,n,d,s)})}function ye(t,n,o,e){const r=document.createElement("div");r.style.cssText="margin-bottom:14px;";const a=document.createElement("div");a.style.cssText="display:flex;gap:6px;";const s=document.createElement("input");s.type="email",s.placeholder="your@email.com",s.value=e,s.style.cssText="flex:1;font-size:12px;padding:6px 10px;border:1px solid #ddd;border-radius:6px;outline:none;font-family:inherit;";const i=document.createElement("button");i.type="button",i.textContent="Find my stuff",i.style.cssText=`font-size:11px;padding:6px 12px;border:none;border-radius:6px;background:${n.theme.accentColor};color:#fff;cursor:pointer;font-family:inherit;font-weight:500;`,i.addEventListener("click",()=>{const u=s.value.trim();if(u&&u.includes("@")){localStorage.setItem(`tc_client_email_${n.key}`,u);const f=t.parentElement;A(f,n,()=>{})}}),a.appendChild(s),a.appendChild(i),r.appendChild(a);const d=document.createElement("div");d.style.cssText="font-size:10px;color:#aaa;margin-top:4px;",d.textContent="Pop in your email to check on your requests",r.appendChild(d),t.appendChild(r);const c=document.createElement("div");c.style.cssText="display:flex;gap:0;border-bottom:1px solid #eee;margin-bottom:12px;";const l=document.createElement("div"),p=[{key:"updates",label:"What's New",count:o.changelog.length},{key:"tickets",label:"Your Requests",count:o.tickets.length}];o.onboarding&&p.push({key:"progress",label:"Getting Started",count:o.onboarding.completed});function y(u){c.querySelectorAll("button").forEach(f=>{const E=f.getAttribute("data-tab")===u;f.style.color=E?n.theme.accentColor:"#888",f.style.borderBottom=E?`2px solid ${n.theme.accentColor}`:"2px solid transparent",f.style.fontWeight=E?"600":"400"}),l.innerHTML="",u==="updates"&&be(l,o.changelog,n),u==="tickets"&&Ce(l,o.tickets),u==="progress"&&o.onboarding&&ve(l,o.onboarding,n)}p.forEach(u=>{const f=document.createElement("button");f.type="button",f.setAttribute("data-tab",u.key),f.style.cssText="flex:1;padding:8px 4px;font-size:11px;border:none;background:none;cursor:pointer;font-family:inherit;margin-bottom:-1px;transition:all 0.15s;",f.textContent=`${u.label} (${u.count})`,f.addEventListener("click",()=>y(u.key)),c.appendChild(f)}),t.appendChild(c),t.appendChild(l),y("updates")}function be(t,n,o){if(n.length===0){t.innerHTML='<div style="text-align:center;padding:20px 0;font-size:13px;color:#888;">Nothing new yet — check back soon!</div>';return}n.forEach(e=>{const r=document.createElement("div");r.style.cssText="padding:10px;border-radius:8px;background:#f8f8f6;margin-bottom:8px;";const a=ge[e.category||""]||{emoji:"📣",label:"Quick update"},s=document.createElement("div");s.style.cssText="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;",s.innerHTML=`
      <span style="font-size:11px;font-weight:600;color:${o.theme.accentColor};">
        ${a.emoji} ${a.label}
      </span>
      <span style="font-size:10px;color:#aaa;">${I(e.date)}</span>
    `;const i=document.createElement("div");i.style.cssText="font-size:12px;line-height:1.5;color:#333;",i.textContent=e.text.length>120?e.text.slice(0,120)+"...":e.text,r.appendChild(s),r.appendChild(i),t.appendChild(r)})}function Ce(t,n,o){if(n.length===0){t.innerHTML=`<div style="text-align:center;padding:20px 0;font-size:13px;color:#888;">No requests yet. Enter your email above to check on anything you've sent us.</div>`;return}n.forEach(e=>{const r=document.createElement("div");r.style.cssText="padding:10px;border-radius:8px;border:1px solid #eee;margin-bottom:8px;";const a=H[e.status]||H.open,s=document.createElement("div");s.style.cssText=`display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:600;padding:3px 8px;border-radius:10px;background:${a.bg};color:${a.color};margin-bottom:6px;`,s.textContent=`${a.emoji} ${a.label}`,r.appendChild(s);const i=document.createElement("span");i.style.cssText="font-size:10px;color:#aaa;float:right;margin-top:4px;",i.textContent=I(e.date),r.appendChild(i);const d=document.createElement("div");if(d.style.cssText="font-size:12px;line-height:1.5;color:#333;margin-bottom:6px;clear:both;",d.textContent=e.text.length>100?e.text.slice(0,100)+"...":e.text,r.appendChild(d),e.queuePosition&&e.status!=="resolved"){const c=document.createElement("div");c.style.cssText="font-size:11px;padding:6px 10px;border-radius:8px;background:#FEF3E2;color:#B8860B;margin-bottom:6px;display:flex;align-items:center;gap:6px;";const l=e.queuePosition===1?"☕ You're up next!":`☕ You're #${e.queuePosition} in line`;c.textContent=l,r.appendChild(c)}if(e.replies.length>0){const c=document.createElement("div");c.style.cssText="border-top:1px solid #eee;padding-top:6px;margin-top:4px;",e.replies.slice(0,2).forEach(l=>{const p=document.createElement("div");p.style.cssText="font-size:11px;line-height:1.5;color:#555;padding:6px 8px;background:#f8f8f6;border-radius:8px;margin-top:4px;";const y=document.createElement("div");y.style.cssText="font-size:10px;font-weight:600;color:#888;margin-bottom:2px;",y.textContent=`${l.author} replied · ${I(l.date)}`,p.appendChild(y);const u=document.createElement("div");u.textContent=l.body.length>100?l.body.slice(0,100)+"...":l.body,p.appendChild(u),c.appendChild(p)}),r.appendChild(c)}t.appendChild(r)})}function ve(t,n,o){const e=Math.round(n.completed/n.total*100),r=document.createElement("div");r.style.cssText="font-size:12px;color:#555;text-align:center;margin-bottom:10px;",e===100?r.textContent="You're all set! Nothing left to do.":e>=50?r.textContent="You're almost there! Just a few more steps.":r.textContent="Let's get you set up — here's what's left:",t.appendChild(r);const a=document.createElement("div");a.style.cssText="height:8px;border-radius:4px;background:#eee;margin-bottom:8px;overflow:hidden;";const s=document.createElement("div");s.style.cssText=`height:100%;border-radius:4px;background:${o.theme.accentColor};width:${e}%;transition:width 0.3s;`,a.appendChild(s),t.appendChild(a);const i=document.createElement("div");i.style.cssText="text-align:center;font-size:12px;margin-bottom:12px;",i.innerHTML=e===100?`<span style="color:${o.theme.accentColor};font-weight:600;">🎉 All done!</span>`:`<span style="font-weight:600;">${n.completed} of ${n.total}</span> <span style="color:#888;">steps done</span>`,t.appendChild(i),n.stages.forEach(d=>{const c=document.createElement("div");c.style.cssText="display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;margin-bottom:4px;background:#f8f8f6;";const l=document.createElement("span");l.style.cssText="font-size:14px;flex-shrink:0;",l.textContent=d.completed?"✅":"○";const p=document.createElement("span");p.style.cssText=`font-size:12px;${d.completed?"color:#888;text-decoration:line-through;":"color:#333;"}`,p.textContent=d.question,c.appendChild(l),c.appendChild(p),t.appendChild(c)})}const ke=Object.freeze(Object.defineProperty({__proto__:null,fetchClientData:D,renderClientPortal:A},Symbol.toStringTag,{value:"Module"}));w._renderClientPortal=fe,w.init=U,Object.defineProperty(w,Symbol.toStringTag,{value:"Module"})});
