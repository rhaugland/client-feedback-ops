(function(E,w){typeof exports=="object"&&typeof module<"u"?w(exports):typeof define=="function"&&define.amd?define(["exports"],w):(E=typeof globalThis<"u"?globalThis:E||self,w(E.TwoCents={}))})(this,function(E){"use strict";const w={mode:"float",position:"bottom-right",delay:3e3,screenshot:!0,respectDNT:!0,triggerShape:"pill",modes:{feedback:!0,support:!0},apiUrl:"https://api.twocents.dev",theme:{accentColor:"#4F46E5",textColor:"#1a1a1a",backgroundColor:"#ffffff",fontFamily:"system-ui, sans-serif",radius:"8px"}};function H(e){if(!e.key)throw new Error("key is required");return{...w,...e,theme:{...w.theme,...e.theme},modes:{...w.modes,...e.modes}}}const W=["--primary","--accent","--brand","--theme-color","--color-primary"],A="#4F46E5";function O(){const e=window.getComputedStyle(document.body),n=window.getComputedStyle(document.documentElement),o=D(n)??A;return{fontFamily:e.fontFamily||"system-ui, sans-serif",textColor:e.color||"#1a1a1a",backgroundColor:e.backgroundColor||"#ffffff",accentColor:o,radius:"8px"}}function D(e){for(const n of W){const o=e.getPropertyValue(n).trim();if(o)return o}return null}const B="twocents-widget-host";let f=null,S=null;function q(){return f?{host:f,shadowRoot:S}:(f=document.createElement("div"),f.id=B,f.style.position="fixed",f.style.zIndex="2147483647",f.style.top="0",f.style.left="0",f.style.width="0",f.style.height="0",f.style.overflow="visible",S=f.attachShadow({mode:"open"}),document.body.appendChild(f),{host:f,shadowRoot:S})}function R(){f&&document.body.contains(f)&&document.body.removeChild(f),f=null,S=null}function _(e){return`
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
  `}function P(e,n,o){if(n.mode==="manual")return;if(n.mode==="tab"){const r=document.createElement("button");r.className="tc-tab",r.textContent="Feedback",r.style.position="fixed",r.style[n.position==="bottom-right"?"right":"left"]="0",r.style.bottom="50%",r.addEventListener("click",o),e.appendChild(r);return}const t=document.createElement("button"),s=n.triggerShape||"pill";s==="pill"?(t.className="tc-trigger tc-trigger-pill",t.textContent="Two Cents"):s==="coin"?(t.className="tc-trigger tc-trigger-coin",t.textContent="2C"):(t.className="tc-trigger tc-trigger-square",t.textContent="2C"),t.style.position="fixed",t.style.bottom="20px",t.style[n.position==="bottom-right"?"right":"left"]="20px",t.addEventListener("click",o),e.appendChild(t),setTimeout(()=>t.classList.add("visible"),n.delay)}const G=["😤","😕","😐","🙂","😍"],z=["Frustrated","Disappointed","Meh","Happy","Love it"];function K(e,n){const o=document.createElement("div");o.className="tc-sentiments";const t=document.createElement("div");t.className="tc-sentiment-label",G.forEach((s,r)=>{const a=document.createElement("button");a.className="tc-sentiment-btn",a.textContent=s,a.setAttribute("aria-label",z[r]),a.addEventListener("mouseenter",()=>{o.querySelector(".tc-sentiment-btn.selected")||(t.textContent=z[r])}),a.addEventListener("mouseleave",()=>{o.querySelector(".tc-sentiment-btn.selected")||(t.textContent="")}),a.addEventListener("click",()=>{o.querySelectorAll(".tc-sentiment-btn").forEach(p=>p.classList.remove("selected")),a.classList.add("selected"),t.textContent=z[r],n(r+1)}),o.appendChild(a)}),e.appendChild(o),e.appendChild(t)}function Y(e){return e<=2?{primary:"What went wrong?",secondary:"What were you trying to do?"}:e===5?{primary:"What did you love?"}:e===4?{primary:"What did you enjoy?"}:{primary:"What's on your mind?"}}function J(e,n){e.innerHTML="";const o=document.createElement("textarea");if(o.className="tc-textarea",o.placeholder=n.primary,o.dataset.field="primary",e.appendChild(o),n.secondary){const t=document.createElement("textarea");t.className="tc-textarea",t.placeholder=n.secondary,t.dataset.field="secondary",t.style.marginTop="8px",e.appendChild(t)}}const V=[{key:"who",emoji:"🤷",label:"Who",starter:"Who can help me with..."},{key:"what",emoji:"🧐",label:"What",starter:"What is..."},{key:"where",emoji:"🔍",label:"Where",starter:"Where do I find..."},{key:"when",emoji:"⏰",label:"When",starter:"When will..."},{key:"why",emoji:"🤔",label:"Why",starter:"Why does..."},{key:"how",emoji:"🛠️",label:"How",starter:"How do I..."}];function I(e,n){e.innerHTML="";const o=document.createElement("div");o.className="tc-categories";for(const t of V){const s=document.createElement("button");s.className="tc-category-card",s.type="button";const r=document.createElement("span");r.className="tc-category-emoji",r.textContent=t.emoji;const a=document.createElement("span");a.className="tc-category-label",a.textContent=t.label,s.appendChild(r),s.appendChild(a),s.addEventListener("click",()=>{Q(e,t,n)}),o.appendChild(s)}e.appendChild(o)}function Q(e,n,o){e.innerHTML="";const t=document.createElement("button");t.className="tc-back-btn",t.type="button",t.textContent="← Back",t.addEventListener("click",()=>{I(e,o)}),e.appendChild(t);const s=document.createElement("div");s.className="tc-support-label",s.textContent=`${n.emoji} ${n.label}`,e.appendChild(s);const r=document.createElement("textarea");r.className="tc-textarea",r.value=n.starter,r.placeholder="Describe your question...",e.appendChild(r);const a=document.createElement("button");a.className="tc-submit",a.type="button",a.textContent="Send",a.addEventListener("click",()=>{o({category:n.key,message:r.value})}),e.appendChild(a),setTimeout(()=>{r.focus(),r.selectionStart=r.selectionEnd=r.value.length},50)}function X(e){const n=`tc_onboard_${e}`;let o=localStorage.getItem(n);return o||(o=crypto.randomUUID(),localStorage.setItem(n,o)),o}function Z(e){const n=`tc_onboard_first_${e}`;let o=localStorage.getItem(n);return o||(o=String(Date.now()),localStorage.setItem(n,o)),Number(o)}async function M(e){const n=X(e.key);try{const o=await fetch(`${e.apiUrl}/api/v1/onboarding?key=${encodeURIComponent(e.key)}&session=${encodeURIComponent(n)}`);if(!o.ok)return null;const t=await o.json();return!t.stages||t.stages.length===0?null:{stages:t.stages,completed:t.completed,sessionId:n}}catch{return null}}async function L(e,n,o,t){await fetch(`${e.apiUrl}/api/v1/onboarding`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({key:e.key,sessionId:n,stageId:o,answer:t})})}function F(e,n){const o=(Date.now()-Z(n))/864e5,t=new Set(e.completed);for(const s of e.stages)if(!t.has(s.id)&&s.triggerDay<=o)return s;return null}function ee(e,n,o,t,s){e.innerHTML="";const r=o.stages.length,a=o.completed.length,p=document.createElement("div");p.style.cssText="display:flex;gap:4px;margin-bottom:16px;";for(let d=0;d<r;d++){const c=document.createElement("div");c.style.cssText=`flex:1;height:3px;border-radius:2px;background:${d<=a?n.theme.accentColor:"#e0e0e0"};transition:background 0.2s;`,p.appendChild(c)}e.appendChild(p);const i=document.createElement("div");i.style.cssText=`font-size:11px;color:${n.theme.accentColor};font-weight:600;margin-bottom:4px;text-transform:uppercase;letter-spacing:0.5px;`,i.textContent=`Step ${a+1} of ${r}`,e.appendChild(i);const m=document.createElement("div");m.style.cssText="font-size:15px;font-weight:600;margin-bottom:16px;",m.textContent=t.question,e.appendChild(m),t.type==="goal"||t.type==="checkin"&&t.options.length>0?te(e,n,o,t,s):t.type==="rating"?ne(e,n,o,t,s):oe(e,n,o,t,s)}function te(e,n,o,t,s){const r=t.options,a=document.createElement("div");a.style.cssText="display:flex;flex-direction:column;gap:8px;";for(const d of r){const c=document.createElement("button");c.type="button",c.textContent=d,c.style.cssText=`padding:10px 14px;border:2px solid #e0e0e0;border-radius:8px;background:none;cursor:pointer;font-size:13px;font-weight:500;text-align:left;font-family:${n.theme.fontFamily};color:${n.theme.textColor};transition:border-color 0.15s,background 0.15s;`,c.addEventListener("mouseenter",()=>{c.style.borderColor=n.theme.accentColor,c.style.background="rgba(0,0,0,0.02)"}),c.addEventListener("mouseleave",()=>{c.style.borderColor="#e0e0e0",c.style.background="none"}),c.addEventListener("click",async()=>{c.style.borderColor=n.theme.accentColor,c.style.background=n.theme.accentColor+"15",await L(n,o.sessionId,t.id,{selected:d}),o.completed.push(t.id),s()}),a.appendChild(c)}const p=document.createElement("div");p.style.cssText="display:flex;gap:8px;margin-top:4px;";const i=document.createElement("input");i.type="text",i.placeholder="Other...",i.style.cssText=`flex:1;padding:10px 14px;border:2px solid #e0e0e0;border-radius:8px;font-size:13px;font-family:${n.theme.fontFamily};color:${n.theme.textColor};outline:none;`,i.addEventListener("focus",()=>{i.style.borderColor=n.theme.accentColor}),i.addEventListener("blur",()=>{i.style.borderColor="#e0e0e0"});const m=document.createElement("button");m.type="button",m.textContent="→",m.style.cssText=`padding:10px 14px;border:none;border-radius:8px;background:${n.theme.accentColor};color:#fff;cursor:pointer;font-size:14px;`,m.addEventListener("click",async()=>{i.value.trim()&&(await L(n,o.sessionId,t.id,{selected:i.value.trim()}),o.completed.push(t.id),s())}),p.appendChild(i),p.appendChild(m),a.appendChild(p),e.appendChild(a)}function ne(e,n,o,t,s){const r=["😤","😕","😐","🙂","😍"],a=["Awful","Poor","Okay","Good","Great"],p=document.createElement("div");p.style.cssText="display:flex;justify-content:center;gap:8px;margin-bottom:12px;";let i=0;const m=document.createElement("div");m.style.cssText=`text-align:center;font-size:12px;font-weight:500;color:${n.theme.accentColor};min-height:18px;margin-bottom:12px;`;for(let h=0;h<5;h++){const v=document.createElement("button");v.type="button",v.textContent=r[h],v.style.cssText="width:40px;height:40px;border-radius:50%;border:2px solid transparent;background:none;font-size:24px;cursor:pointer;transition:border-color 0.15s;",v.addEventListener("click",()=>{i=h+1,m.textContent=a[h],p.querySelectorAll("button").forEach(($,x)=>{$.style.borderColor=x===h?n.theme.accentColor:"transparent"}),c.style.display="block"}),p.appendChild(v)}e.appendChild(p),e.appendChild(m);const d=document.createElement("textarea");d.className="tc-textarea",d.placeholder="Any thoughts on the onboarding? (optional)",d.style.cssText+=`font-family:${n.theme.fontFamily};`;const c=document.createElement("div");c.style.display="none",c.appendChild(d);const k=document.createElement("button");k.type="button",k.textContent="Submit",k.style.cssText=`width:100%;padding:10px;margin-top:12px;background:${n.theme.accentColor};color:#fff;border:none;border-radius:6px;font-size:14px;cursor:pointer;font-weight:500;`,k.addEventListener("click",async()=>{await L(n,o.sessionId,t.id,{rating:i,comment:d.value||void 0}),o.completed.push(t.id),s()}),c.appendChild(k),e.appendChild(c)}function oe(e,n,o,t,s){const r=document.createElement("textarea");r.className="tc-textarea",r.placeholder="Type your answer...",r.style.cssText+=`font-family:${n.theme.fontFamily};`,e.appendChild(r);const a=document.createElement("button");a.type="button",a.textContent="Continue",a.style.cssText=`width:100%;padding:10px;margin-top:12px;background:${n.theme.accentColor};color:#fff;border:none;border-radius:6px;font-size:14px;cursor:pointer;font-weight:500;`,a.addEventListener("click",async()=>{r.value.trim()&&(await L(n,o.sessionId,t.id,{text:r.value.trim()}),o.completed.push(t.id),s())}),e.appendChild(a)}function re(e,n,o){var h,v,$;const t=document.createElement("div");t.className="tc-panel",t.style[n.position==="bottom-right"?"right":"left"]="20px",t.style.bottom="72px";const s=((h=n.modes)==null?void 0:h.feedback)!==!1,r=((v=n.modes)==null?void 0:v.support)!==!1,a=(($=n.modes)==null?void 0:$.onboarding)===!0,p=[s,r].filter(Boolean).length;function i(){if(p===1){if(s){m(!1);return}if(r){d(!1);return}}if(p===0&&a){c(!1);return}t.innerHTML="";const x=document.createElement("div");x.className="tc-heading",x.textContent="Give your 2 cents",t.appendChild(x);const y=document.createElement("div");if(y.className="tc-mode-selector",s){const u=document.createElement("button");u.className="tc-mode-card",u.type="button",u.innerHTML=`
        <span class="tc-mode-icon">💬</span>
        <span class="tc-mode-label">Feedback</span>
        <span class="tc-mode-desc">Share your thoughts</span>
      `,u.addEventListener("click",()=>m()),y.appendChild(u)}if(r){const u=document.createElement("button");u.className="tc-mode-card",u.type="button",u.innerHTML=`
        <span class="tc-mode-icon">🙋</span>
        <span class="tc-mode-label">Support</span>
        <span class="tc-mode-desc">Get help</span>
      `,u.addEventListener("click",()=>d()),y.appendChild(u)}t.appendChild(y)}function m(x=!0){if(t.innerHTML="",x){const b=document.createElement("button");b.className="tc-back-btn",b.type="button",b.textContent="← Back",b.addEventListener("click",()=>i()),t.appendChild(b)}const y=document.createElement("div");y.className="tc-heading",y.textContent="Give your 2 cents",t.appendChild(y);let u=0;const l=document.createElement("div"),C=document.createElement("button");C.className="tc-submit",C.type="button",C.textContent="Send",C.style.display="none",K(t,b=>{u=b;const T=Y(b);J(l,T),C.style.display="block"}),t.appendChild(l),t.appendChild(C),C.addEventListener("click",()=>{var N,j;const b=l.querySelectorAll("textarea"),T=((N=b[0])==null?void 0:N.value)||"",g=(j=b[1])==null?void 0:j.value;o({type:"feedback",sentiment:u,responses:{primary:T,secondary:g}})})}function d(x=!0){if(t.innerHTML="",x){const l=document.createElement("button");l.className="tc-back-btn",l.type="button",l.textContent="← Back",l.addEventListener("click",()=>i()),t.appendChild(l)}const y=document.createElement("div");y.className="tc-heading",y.textContent="How can we help?",t.appendChild(y);const u=document.createElement("div");t.appendChild(u),I(u,l=>{o({type:"support",sentiment:0,responses:{primary:l.message},supportCategory:l.category})})}function c(x=!0){if(t.innerHTML="",x){const l=document.createElement("button");l.className="tc-back-btn",l.type="button",l.textContent="← Back",l.addEventListener("click",()=>i()),t.appendChild(l)}const y=document.createElement("div");y.className="tc-heading",y.textContent="Quick setup",t.appendChild(y);const u=document.createElement("div");u.style.cssText="text-align:center;font-size:13px;color:#888;padding:20px 0;",u.textContent="Loading...",t.appendChild(u),M(n).then(l=>{if(u.remove(),!l){const g=document.createElement("div");g.style.cssText="text-align:center;font-size:13px;color:#888;padding:20px 0;",g.textContent="Onboarding not configured yet.",t.appendChild(g);return}const C=F(l,n.key);if(!C){const g=document.createElement("div");g.style.cssText="text-align:center;padding:20px 0;",g.innerHTML='<div style="font-size:32px;margin-bottom:8px;">✅</div><div style="font-size:14px;font-weight:500;">All done! Thanks for completing the setup.</div>',t.appendChild(g);return}const b=document.createElement("div");t.appendChild(b);function T(g){if(!g){b.innerHTML=`<div style="text-align:center;padding:20px 0;"><div style="font-size:32px;margin-bottom:8px;">🎉</div><div style="font-size:14px;font-weight:500;">You're all set! Thanks for the input.</div></div>`,setTimeout(()=>t.classList.remove("open"),2500);return}ee(b,n,l,g,()=>{const N=F(l,n.key);T(N)})}T(C)})}i(),e.appendChild(t);async function k(){if(!a)return!1;const x=await M(n);return x?F(x,n.key)!==null:!1}return{open:()=>{a?k().then(x=>{x?c(p>0):i(),t.classList.add("open")}):(i(),t.classList.add("open"))},close:()=>t.classList.remove("open")}}function ae(e){const n={url:window.location.href,timestamp:new Date().toISOString()};return e||(n.viewport=`${window.innerWidth}x${window.innerHeight}`,n.userAgent=navigator.userAgent,n.sessionId=se()),n}function se(){const e="__tc_sid";let n=null;try{n=sessionStorage.getItem(e)}catch{}if(!n){n=typeof crypto<"u"&&typeof crypto.randomUUID=="function"?crypto.randomUUID():`${Date.now()}-${Math.random().toString(36).slice(2,10)}`;try{sessionStorage.setItem(e,n)}catch{}}return n}async function ie(e,n,o){await fetch(`${e}/api/v1/feedback`,{method:"POST",headers:{"Content-Type":"application/json","x-api-key":n,"x-idempotency-key":o.idempotencyKey},body:JSON.stringify(o)})}function U(e){const n=O(),o=H({...e,theme:{...n,...e.theme}}),{shadowRoot:t}=q(),s=document.createElement("style");s.textContent=_(o.theme),t.appendChild(s);const r=document.createElement("div");t.appendChild(r);let a={};const p=o.respectDNT&&navigator.doNotTrack==="1",i=re(r,o,async d=>{var h;const c=ae(p),k=crypto.randomUUID();await ie(o.apiUrl,o.key,{type:d.type,supportCategory:d.supportCategory,sentiment:d.sentiment,responses:d.responses,metadata:{...c,...a},idempotencyKey:k,customMetadata:o.metadata}),(h=o.onSubmit)==null||h.call(o,d),i.close(),m=!1,ce(r)});let m=!1;return P(r,o,()=>{m?(i.close(),m=!1):(i.open(),m=!0)}),{open:()=>i.open(),close:()=>i.close(),destroy:()=>R(),setUser:d=>{a={...a,...d}}}}function ce(e){const n=e.querySelector(".tc-panel");n&&(n.innerHTML=`<div class="tc-thank-you">Thanks! We'll get back to you.</div>`,setTimeout(()=>n.classList.remove("open"),2e3))}if(typeof document<"u"){const e=document.currentScript;if(e!=null&&e.dataset.key){const o=new URL(e.src).origin;U({key:e.dataset.key,apiUrl:o})}}E.init=U,Object.defineProperty(E,Symbol.toStringTag,{value:"Module"})});
