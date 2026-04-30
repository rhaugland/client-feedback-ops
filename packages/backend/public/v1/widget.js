(function(w,E){typeof exports=="object"&&typeof module<"u"?E(exports):typeof define=="function"&&define.amd?define(["exports"],E):(w=typeof globalThis<"u"?globalThis:w||self,E(w.TwoCents={}))})(this,function(w){"use strict";const E={mode:"float",position:"bottom-right",delay:3e3,screenshot:!0,respectDNT:!0,triggerShape:"pill",modes:{feedback:!0,support:!0},apiUrl:"https://api.twocents.dev",theme:{accentColor:"#4F46E5",textColor:"#1a1a1a",backgroundColor:"#ffffff",fontFamily:"system-ui, sans-serif",radius:"8px"}};function U(e){if(!e.key)throw new Error("key is required");return{...E,...e,theme:{...E.theme,...e.theme},modes:{...E.modes,...e.modes}}}const j=["--primary","--accent","--brand","--theme-color","--color-primary"],H="#4F46E5";function W(){const e=window.getComputedStyle(document.body),n=window.getComputedStyle(document.documentElement),o=A(n)??H;return{fontFamily:e.fontFamily||"system-ui, sans-serif",textColor:e.color||"#1a1a1a",backgroundColor:e.backgroundColor||"#ffffff",accentColor:o,radius:"8px"}}function A(e){for(const n of j){const o=e.getPropertyValue(n).trim();if(o)return o}return null}const O="twocents-widget-host";let f=null,S=null;function D(){return f?{host:f,shadowRoot:S}:(f=document.createElement("div"),f.id=O,f.style.position="fixed",f.style.zIndex="2147483647",f.style.top="0",f.style.left="0",f.style.width="0",f.style.height="0",f.style.overflow="visible",S=f.attachShadow({mode:"open"}),document.body.appendChild(f),{host:f,shadowRoot:S})}function B(){f&&document.body.contains(f)&&document.body.removeChild(f),f=null,S=null}function q(e){return`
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
  `}function R(e,n,o){if(n.mode==="manual")return;if(n.mode==="tab"){const r=document.createElement("button");r.className="tc-tab",r.textContent="Feedback",r.style.position="fixed",r.style[n.position==="bottom-right"?"right":"left"]="0",r.style.bottom="50%",r.addEventListener("click",o),e.appendChild(r);return}const t=document.createElement("button"),s=n.triggerShape||"pill";s==="pill"?(t.className="tc-trigger tc-trigger-pill",t.textContent="Two Cents"):s==="coin"?(t.className="tc-trigger tc-trigger-coin",t.textContent="2C"):(t.className="tc-trigger tc-trigger-square",t.textContent="2C"),t.style.position="fixed",t.style.bottom="20px",t.style[n.position==="bottom-right"?"right":"left"]="20px",t.addEventListener("click",o),e.appendChild(t),setTimeout(()=>t.classList.add("visible"),n.delay)}const _=["😤","😕","😐","🙂","😍"],N=["Frustrated","Disappointed","Meh","Happy","Love it"];function G(e,n){const o=document.createElement("div");o.className="tc-sentiments";const t=document.createElement("div");t.className="tc-sentiment-label",_.forEach((s,r)=>{const a=document.createElement("button");a.className="tc-sentiment-btn",a.textContent=s,a.setAttribute("aria-label",N[r]),a.addEventListener("mouseenter",()=>{o.querySelector(".tc-sentiment-btn.selected")||(t.textContent=N[r])}),a.addEventListener("mouseleave",()=>{o.querySelector(".tc-sentiment-btn.selected")||(t.textContent="")}),a.addEventListener("click",()=>{o.querySelectorAll(".tc-sentiment-btn").forEach(u=>u.classList.remove("selected")),a.classList.add("selected"),t.textContent=N[r],n(r+1)}),o.appendChild(a)}),e.appendChild(o),e.appendChild(t)}function P(e){return e<=2?{primary:"What went wrong?",secondary:"What were you trying to do?"}:e===5?{primary:"What did you love?"}:e===4?{primary:"What did you enjoy?"}:{primary:"What's on your mind?"}}function K(e,n){e.innerHTML="";const o=document.createElement("textarea");if(o.className="tc-textarea",o.placeholder=n.primary,o.dataset.field="primary",e.appendChild(o),n.secondary){const t=document.createElement("textarea");t.className="tc-textarea",t.placeholder=n.secondary,t.dataset.field="secondary",t.style.marginTop="8px",e.appendChild(t)}}const Y=[{key:"who",emoji:"🤷",label:"Who",starter:"Who can help me with..."},{key:"what",emoji:"🧐",label:"What",starter:"What is..."},{key:"where",emoji:"🔍",label:"Where",starter:"Where do I find..."},{key:"when",emoji:"⏰",label:"When",starter:"When will..."},{key:"why",emoji:"🤔",label:"Why",starter:"Why does..."},{key:"how",emoji:"🛠️",label:"How",starter:"How do I..."}];function z(e,n){e.innerHTML="";const o=document.createElement("div");o.className="tc-categories";for(const t of Y){const s=document.createElement("button");s.className="tc-category-card",s.type="button";const r=document.createElement("span");r.className="tc-category-emoji",r.textContent=t.emoji;const a=document.createElement("span");a.className="tc-category-label",a.textContent=t.label,s.appendChild(r),s.appendChild(a),s.addEventListener("click",()=>{J(e,t,n)}),o.appendChild(s)}e.appendChild(o)}function J(e,n,o){e.innerHTML="";const t=document.createElement("button");t.className="tc-back-btn",t.type="button",t.textContent="← Back",t.addEventListener("click",()=>{z(e,o)}),e.appendChild(t);const s=document.createElement("div");s.className="tc-support-label",s.textContent=`${n.emoji} ${n.label}`,e.appendChild(s);const r=document.createElement("textarea");r.className="tc-textarea",r.value=n.starter,r.placeholder="Describe your question...",e.appendChild(r);const a=document.createElement("button");a.className="tc-submit",a.type="button",a.textContent="Send",a.addEventListener("click",()=>{o({category:n.key,message:r.value})}),e.appendChild(a),setTimeout(()=>{r.focus(),r.selectionStart=r.selectionEnd=r.value.length},50)}function Q(e){const n=`tc_onboard_${e}`;let o=localStorage.getItem(n);return o||(o=crypto.randomUUID(),localStorage.setItem(n,o)),o}function V(e){const n=`tc_onboard_first_${e}`;let o=localStorage.getItem(n);return o||(o=String(Date.now()),localStorage.setItem(n,o)),Number(o)}async function X(e){const n=Q(e.key);try{const o=await fetch(`${e.apiUrl}/api/v1/onboarding?key=${encodeURIComponent(e.key)}&session=${encodeURIComponent(n)}`);if(!o.ok)return null;const t=await o.json();return!t.stages||t.stages.length===0?null:{stages:t.stages,completed:t.completed,sessionId:n}}catch{return null}}async function L(e,n,o,t){await fetch(`${e.apiUrl}/api/v1/onboarding`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({key:e.key,sessionId:n,stageId:o,answer:t})})}function F(e,n){const o=(Date.now()-V(n))/864e5,t=new Set(e.completed);for(const s of e.stages)if(!t.has(s.id)&&s.triggerDay<=o)return s;return null}function Z(e,n,o,t,s){e.innerHTML="";const r=o.stages.length,a=o.completed.length,u=document.createElement("div");u.style.cssText="display:flex;gap:4px;margin-bottom:16px;";for(let l=0;l<r;l++){const d=document.createElement("div");d.style.cssText=`flex:1;height:3px;border-radius:2px;background:${l<=a?n.theme.accentColor:"#e0e0e0"};transition:background 0.2s;`,u.appendChild(d)}e.appendChild(u);const i=document.createElement("div");i.style.cssText=`font-size:11px;color:${n.theme.accentColor};font-weight:600;margin-bottom:4px;text-transform:uppercase;letter-spacing:0.5px;`,i.textContent=`Step ${a+1} of ${r}`,e.appendChild(i);const m=document.createElement("div");m.style.cssText="font-size:15px;font-weight:600;margin-bottom:16px;",m.textContent=t.question,e.appendChild(m),t.type==="goal"||t.type==="checkin"&&t.options.length>0?ee(e,n,o,t,s):t.type==="rating"?te(e,n,o,t,s):ne(e,n,o,t,s)}function ee(e,n,o,t,s){const r=t.options,a=document.createElement("div");a.style.cssText="display:flex;flex-direction:column;gap:8px;";for(const l of r){const d=document.createElement("button");d.type="button",d.textContent=l,d.style.cssText=`padding:10px 14px;border:2px solid #e0e0e0;border-radius:8px;background:none;cursor:pointer;font-size:13px;font-weight:500;text-align:left;font-family:${n.theme.fontFamily};color:${n.theme.textColor};transition:border-color 0.15s,background 0.15s;`,d.addEventListener("mouseenter",()=>{d.style.borderColor=n.theme.accentColor,d.style.background="rgba(0,0,0,0.02)"}),d.addEventListener("mouseleave",()=>{d.style.borderColor="#e0e0e0",d.style.background="none"}),d.addEventListener("click",async()=>{d.style.borderColor=n.theme.accentColor,d.style.background=n.theme.accentColor+"15",await L(n,o.sessionId,t.id,{selected:l}),o.completed.push(t.id),s()}),a.appendChild(d)}const u=document.createElement("div");u.style.cssText="display:flex;gap:8px;margin-top:4px;";const i=document.createElement("input");i.type="text",i.placeholder="Other...",i.style.cssText=`flex:1;padding:10px 14px;border:2px solid #e0e0e0;border-radius:8px;font-size:13px;font-family:${n.theme.fontFamily};color:${n.theme.textColor};outline:none;`,i.addEventListener("focus",()=>{i.style.borderColor=n.theme.accentColor}),i.addEventListener("blur",()=>{i.style.borderColor="#e0e0e0"});const m=document.createElement("button");m.type="button",m.textContent="→",m.style.cssText=`padding:10px 14px;border:none;border-radius:8px;background:${n.theme.accentColor};color:#fff;cursor:pointer;font-size:14px;`,m.addEventListener("click",async()=>{i.value.trim()&&(await L(n,o.sessionId,t.id,{selected:i.value.trim()}),o.completed.push(t.id),s())}),u.appendChild(i),u.appendChild(m),a.appendChild(u),e.appendChild(a)}function te(e,n,o,t,s){const r=["😤","😕","😐","🙂","😍"],a=["Awful","Poor","Okay","Good","Great"],u=document.createElement("div");u.style.cssText="display:flex;justify-content:center;gap:8px;margin-bottom:12px;";let i=0;const m=document.createElement("div");m.style.cssText=`text-align:center;font-size:12px;font-weight:500;color:${n.theme.accentColor};min-height:18px;margin-bottom:12px;`;for(let b=0;b<5;b++){const v=document.createElement("button");v.type="button",v.textContent=r[b],v.style.cssText="width:40px;height:40px;border-radius:50%;border:2px solid transparent;background:none;font-size:24px;cursor:pointer;transition:border-color 0.15s;",v.addEventListener("click",()=>{i=b+1,m.textContent=a[b],u.querySelectorAll("button").forEach((g,y)=>{g.style.borderColor=y===b?n.theme.accentColor:"transparent"}),d.style.display="block"}),u.appendChild(v)}e.appendChild(u),e.appendChild(m);const l=document.createElement("textarea");l.className="tc-textarea",l.placeholder="Any thoughts on the onboarding? (optional)",l.style.cssText+=`font-family:${n.theme.fontFamily};`;const d=document.createElement("div");d.style.display="none",d.appendChild(l);const C=document.createElement("button");C.type="button",C.textContent="Submit",C.style.cssText=`width:100%;padding:10px;margin-top:12px;background:${n.theme.accentColor};color:#fff;border:none;border-radius:6px;font-size:14px;cursor:pointer;font-weight:500;`,C.addEventListener("click",async()=>{await L(n,o.sessionId,t.id,{rating:i,comment:l.value||void 0}),o.completed.push(t.id),s()}),d.appendChild(C),e.appendChild(d)}function ne(e,n,o,t,s){const r=document.createElement("textarea");r.className="tc-textarea",r.placeholder="Type your answer...",r.style.cssText+=`font-family:${n.theme.fontFamily};`,e.appendChild(r);const a=document.createElement("button");a.type="button",a.textContent="Continue",a.style.cssText=`width:100%;padding:10px;margin-top:12px;background:${n.theme.accentColor};color:#fff;border:none;border-radius:6px;font-size:14px;cursor:pointer;font-weight:500;`,a.addEventListener("click",async()=>{r.value.trim()&&(await L(n,o.sessionId,t.id,{text:r.value.trim()}),o.completed.push(t.id),s())}),e.appendChild(a)}function oe(e,n,o){var C,b,v;const t=document.createElement("div");t.className="tc-panel",t.style[n.position==="bottom-right"?"right":"left"]="20px",t.style.bottom="72px";const s=((C=n.modes)==null?void 0:C.feedback)!==!1,r=((b=n.modes)==null?void 0:b.support)!==!1,a=((v=n.modes)==null?void 0:v.onboarding)===!0,u=[s,r,a].filter(Boolean).length;function i(){if(u===1){if(s){m(!1);return}if(r){l(!1);return}if(a){d(!1);return}}t.innerHTML="";const g=document.createElement("div");g.className="tc-heading",g.textContent="Give your 2 cents",t.appendChild(g);const y=document.createElement("div");if(y.className="tc-mode-selector",s){const c=document.createElement("button");c.className="tc-mode-card",c.type="button",c.innerHTML=`
        <span class="tc-mode-icon">💬</span>
        <span class="tc-mode-label">Feedback</span>
        <span class="tc-mode-desc">Share your thoughts</span>
      `,c.addEventListener("click",()=>m()),y.appendChild(c)}if(r){const c=document.createElement("button");c.className="tc-mode-card",c.type="button",c.innerHTML=`
        <span class="tc-mode-icon">🙋</span>
        <span class="tc-mode-label">Support</span>
        <span class="tc-mode-desc">Get help</span>
      `,c.addEventListener("click",()=>l()),y.appendChild(c)}if(a){const c=document.createElement("button");c.className="tc-mode-card",c.type="button",c.innerHTML=`
        <span class="tc-mode-icon">🚀</span>
        <span class="tc-mode-label">Get Started</span>
        <span class="tc-mode-desc">Quick setup guide</span>
      `,c.addEventListener("click",()=>d()),y.appendChild(c)}t.appendChild(y)}function m(g=!0){if(t.innerHTML="",g){const x=document.createElement("button");x.className="tc-back-btn",x.type="button",x.textContent="← Back",x.addEventListener("click",()=>i()),t.appendChild(x)}const y=document.createElement("div");y.className="tc-heading",y.textContent="Give your 2 cents",t.appendChild(y);let c=0;const p=document.createElement("div"),k=document.createElement("button");k.className="tc-submit",k.type="button",k.textContent="Send",k.style.display="none",G(t,x=>{c=x;const T=P(x);K(p,T),k.style.display="block"}),t.appendChild(p),t.appendChild(k),k.addEventListener("click",()=>{var $,M;const x=p.querySelectorAll("textarea"),T=(($=x[0])==null?void 0:$.value)||"",h=(M=x[1])==null?void 0:M.value;o({type:"feedback",sentiment:c,responses:{primary:T,secondary:h}})})}function l(g=!0){if(t.innerHTML="",g){const p=document.createElement("button");p.className="tc-back-btn",p.type="button",p.textContent="← Back",p.addEventListener("click",()=>i()),t.appendChild(p)}const y=document.createElement("div");y.className="tc-heading",y.textContent="How can we help?",t.appendChild(y);const c=document.createElement("div");t.appendChild(c),z(c,p=>{o({type:"support",sentiment:0,responses:{primary:p.message},supportCategory:p.category})})}function d(g=!0){if(t.innerHTML="",g){const p=document.createElement("button");p.className="tc-back-btn",p.type="button",p.textContent="← Back",p.addEventListener("click",()=>i()),t.appendChild(p)}const y=document.createElement("div");y.className="tc-heading",y.textContent="Quick setup",t.appendChild(y);const c=document.createElement("div");c.style.cssText="text-align:center;font-size:13px;color:#888;padding:20px 0;",c.textContent="Loading...",t.appendChild(c),X(n).then(p=>{if(c.remove(),!p){const h=document.createElement("div");h.style.cssText="text-align:center;font-size:13px;color:#888;padding:20px 0;",h.textContent="Onboarding not configured yet.",t.appendChild(h);return}const k=F(p,n.key);if(!k){const h=document.createElement("div");h.style.cssText="text-align:center;padding:20px 0;",h.innerHTML='<div style="font-size:32px;margin-bottom:8px;">✅</div><div style="font-size:14px;font-weight:500;">All done! Thanks for completing the setup.</div>',t.appendChild(h);return}const x=document.createElement("div");t.appendChild(x);function T(h){if(!h){x.innerHTML=`<div style="text-align:center;padding:20px 0;"><div style="font-size:32px;margin-bottom:8px;">🎉</div><div style="font-size:14px;font-weight:500;">You're all set! Thanks for the input.</div></div>`,setTimeout(()=>t.classList.remove("open"),2500);return}Z(x,n,p,h,()=>{const $=F(p,n.key);T($)})}T(k)})}return i(),e.appendChild(t),{open:()=>{i(),t.classList.add("open")},close:()=>t.classList.remove("open")}}function re(e){const n={url:window.location.href,timestamp:new Date().toISOString()};return e||(n.viewport=`${window.innerWidth}x${window.innerHeight}`,n.userAgent=navigator.userAgent,n.sessionId=ae()),n}function ae(){const e="__tc_sid";let n=null;try{n=sessionStorage.getItem(e)}catch{}if(!n){n=typeof crypto<"u"&&typeof crypto.randomUUID=="function"?crypto.randomUUID():`${Date.now()}-${Math.random().toString(36).slice(2,10)}`;try{sessionStorage.setItem(e,n)}catch{}}return n}async function se(e,n,o){await fetch(`${e}/api/v1/feedback`,{method:"POST",headers:{"Content-Type":"application/json","x-api-key":n,"x-idempotency-key":o.idempotencyKey},body:JSON.stringify(o)})}function I(e){const n=W(),o=U({...e,theme:{...n,...e.theme}}),{shadowRoot:t}=D(),s=document.createElement("style");s.textContent=q(o.theme),t.appendChild(s);const r=document.createElement("div");t.appendChild(r);let a={};const u=o.respectDNT&&navigator.doNotTrack==="1",i=oe(r,o,async l=>{var b;const d=re(u),C=crypto.randomUUID();await se(o.apiUrl,o.key,{type:l.type,supportCategory:l.supportCategory,sentiment:l.sentiment,responses:l.responses,metadata:{...d,...a},idempotencyKey:C,customMetadata:o.metadata}),(b=o.onSubmit)==null||b.call(o,l),i.close(),m=!1,ie(r)});let m=!1;return R(r,o,()=>{m?(i.close(),m=!1):(i.open(),m=!0)}),{open:()=>i.open(),close:()=>i.close(),destroy:()=>B(),setUser:l=>{a={...a,...l}}}}function ie(e){const n=e.querySelector(".tc-panel");n&&(n.innerHTML=`<div class="tc-thank-you">Thanks! We'll get back to you.</div>`,setTimeout(()=>n.classList.remove("open"),2e3))}if(typeof document<"u"){const e=document.currentScript;if(e!=null&&e.dataset.key){const o=new URL(e.src).origin;I({key:e.dataset.key,apiUrl:o})}}w.init=I,Object.defineProperty(w,Symbol.toStringTag,{value:"Module"})});
