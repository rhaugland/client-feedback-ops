(function(y,f){typeof exports=="object"&&typeof module<"u"?f(exports):typeof define=="function"&&define.amd?define(["exports"],f):(y=typeof globalThis<"u"?globalThis:y||self,f(y.TwoCents={}))})(this,function(y){"use strict";const f={mode:"float",position:"bottom-right",delay:3e3,screenshot:!0,respectDNT:!0,apiUrl:"https://api.twocents.dev",theme:{accentColor:"#4F46E5",textColor:"#1a1a1a",backgroundColor:"#ffffff",fontFamily:"system-ui, sans-serif",radius:"8px"}};function v(e){if(!e.key)throw new Error("key is required");return{...f,...e,theme:{...f.theme,...e.theme}}}const E=["--primary","--accent","--brand","--theme-color","--color-primary"],S="#4F46E5";function L(){const e=window.getComputedStyle(document.body),o=window.getComputedStyle(document.documentElement),n=T(o)??S;return{fontFamily:e.fontFamily||"system-ui, sans-serif",textColor:e.color||"#1a1a1a",backgroundColor:e.backgroundColor||"#ffffff",accentColor:n,radius:"8px"}}function T(e){for(const o of E){const n=e.getPropertyValue(o).trim();if(n)return n}return null}const N="twocents-widget-host";let d=null,x=null;function $(){return d?{host:d,shadowRoot:x}:(d=document.createElement("div"),d.id=N,d.style.position="fixed",d.style.zIndex="2147483647",d.style.top="0",d.style.left="0",d.style.width="0",d.style.height="0",d.style.overflow="visible",x=d.attachShadow({mode:"open"}),document.body.appendChild(d),{host:d,shadowRoot:x})}function F(){d&&document.body.contains(d)&&document.body.removeChild(d),d=null,x=null}function j(e){return`
    * { box-sizing: border-box; margin: 0; padding: 0; }
    .tc-trigger {
      position: fixed;
      padding: 8px 16px;
      border-radius: 20px;
      background: ${e.accentColor};
      color: #fff;
      font-family: ${e.fontFamily};
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 0.2px;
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
  `}function z(e,o,n){if(o.mode==="manual")return;if(o.mode==="tab"){const a=document.createElement("button");a.className="tc-tab",a.textContent="Feedback",a.style.position="fixed",a.style[o.position==="bottom-right"?"right":"left"]="0",a.style.bottom="50%",a.addEventListener("click",n),e.appendChild(a);return}const t=document.createElement("button");t.className="tc-trigger",t.textContent="Two Cents",t.style.position="fixed",t.style.bottom="20px",t.style[o.position==="bottom-right"?"right":"left"]="20px",t.addEventListener("click",n),e.appendChild(t),setTimeout(()=>t.classList.add("visible"),o.delay)}const M=["😤","😕","😐","🙂","😍"],h=["Frustrated","Disappointed","Meh","Happy","Love it"];function U(e,o){const n=document.createElement("div");n.className="tc-sentiments";const t=document.createElement("div");t.className="tc-sentiment-label",M.forEach((a,r)=>{const c=document.createElement("button");c.className="tc-sentiment-btn",c.textContent=a,c.setAttribute("aria-label",h[r]),c.addEventListener("mouseenter",()=>{n.querySelector(".tc-sentiment-btn.selected")||(t.textContent=h[r])}),c.addEventListener("mouseleave",()=>{n.querySelector(".tc-sentiment-btn.selected")||(t.textContent="")}),c.addEventListener("click",()=>{n.querySelectorAll(".tc-sentiment-btn").forEach(s=>s.classList.remove("selected")),c.classList.add("selected"),t.textContent=h[r],o(r+1)}),n.appendChild(c)}),e.appendChild(n),e.appendChild(t)}function W(e){return e<=2?{primary:"What went wrong?",secondary:"What were you trying to do?"}:e===5?{primary:"What did you love?"}:e===4?{primary:"What did you enjoy?"}:{primary:"What's on your mind?"}}function H(e,o){e.innerHTML="";const n=document.createElement("textarea");if(n.className="tc-textarea",n.placeholder=o.primary,n.dataset.field="primary",e.appendChild(n),o.secondary){const t=document.createElement("textarea");t.className="tc-textarea",t.placeholder=o.secondary,t.dataset.field="secondary",t.style.marginTop="8px",e.appendChild(t)}}const I=[{key:"who",emoji:"🤷",label:"Who",starter:"Who can help me with..."},{key:"what",emoji:"🧐",label:"What",starter:"What is..."},{key:"where",emoji:"🔍",label:"Where",starter:"Where do I find..."},{key:"when",emoji:"⏰",label:"When",starter:"When will..."},{key:"why",emoji:"🤔",label:"Why",starter:"Why does..."},{key:"how",emoji:"🛠️",label:"How",starter:"How do I..."}];function g(e,o){e.innerHTML="";const n=document.createElement("div");n.className="tc-categories";for(const t of I){const a=document.createElement("button");a.className="tc-category-card",a.type="button";const r=document.createElement("span");r.className="tc-category-emoji",r.textContent=t.emoji;const c=document.createElement("span");c.className="tc-category-label",c.textContent=t.label,a.appendChild(r),a.appendChild(c),a.addEventListener("click",()=>{A(e,t,o)}),n.appendChild(a)}e.appendChild(n)}function A(e,o,n){e.innerHTML="";const t=document.createElement("button");t.className="tc-back-btn",t.type="button",t.textContent="← Back",t.addEventListener("click",()=>{g(e,n)}),e.appendChild(t);const a=document.createElement("div");a.className="tc-support-label",a.textContent=`${o.emoji} ${o.label}`,e.appendChild(a);const r=document.createElement("textarea");r.className="tc-textarea",r.value=o.starter,r.placeholder="Describe your question...",e.appendChild(r);const c=document.createElement("button");c.className="tc-submit",c.type="button",c.textContent="Send",c.addEventListener("click",()=>{n({category:o.key,message:r.value})}),e.appendChild(c),setTimeout(()=>{r.focus(),r.selectionStart=r.selectionEnd=r.value.length},50)}function D(e,o,n){const t=document.createElement("div");t.className="tc-panel",t.style[o.position==="bottom-right"?"right":"left"]="20px",t.style.bottom="72px";function a(){t.innerHTML="";const s=document.createElement("div");s.className="tc-heading",s.textContent="Give your 2 cents",t.appendChild(s);const l=document.createElement("div");l.className="tc-mode-selector";const p=document.createElement("button");p.className="tc-mode-card",p.type="button",p.innerHTML=`
      <span class="tc-mode-icon">💬</span>
      <span class="tc-mode-label">Feedback</span>
      <span class="tc-mode-desc">Share your thoughts</span>
    `,p.addEventListener("click",()=>r()),l.appendChild(p);const i=document.createElement("button");i.className="tc-mode-card",i.type="button",i.innerHTML=`
      <span class="tc-mode-icon">🙋</span>
      <span class="tc-mode-label">Support</span>
      <span class="tc-mode-desc">Get help</span>
    `,i.addEventListener("click",()=>c()),l.appendChild(i),t.appendChild(l)}function r(){t.innerHTML="";const s=document.createElement("button");s.className="tc-back-btn",s.type="button",s.textContent="← Back",s.addEventListener("click",()=>a()),t.appendChild(s);const l=document.createElement("div");l.className="tc-heading",l.textContent="Give your 2 cents",t.appendChild(l);let p=0;const i=document.createElement("div"),m=document.createElement("button");m.className="tc-submit",m.type="button",m.textContent="Send",m.style.display="none",U(t,u=>{p=u;const b=W(u);H(i,b),m.style.display="block"}),t.appendChild(i),t.appendChild(m),m.addEventListener("click",()=>{var k,w;const u=i.querySelectorAll("textarea"),b=((k=u[0])==null?void 0:k.value)||"",_=(w=u[1])==null?void 0:w.value;n({type:"feedback",sentiment:p,responses:{primary:b,secondary:_}})})}function c(){t.innerHTML="";const s=document.createElement("button");s.className="tc-back-btn",s.type="button",s.textContent="← Back",s.addEventListener("click",()=>a()),t.appendChild(s);const l=document.createElement("div");l.className="tc-heading",l.textContent="How can we help?",t.appendChild(l);const p=document.createElement("div");t.appendChild(p),g(p,i=>{n({type:"support",sentiment:0,responses:{primary:i.message},supportCategory:i.category})})}return a(),e.appendChild(t),{open:()=>{a(),t.classList.add("open")},close:()=>t.classList.remove("open")}}function B(e){const o={url:window.location.href,timestamp:new Date().toISOString()};return e||(o.viewport=`${window.innerWidth}x${window.innerHeight}`,o.userAgent=navigator.userAgent,o.sessionId=O()),o}function O(){const e="__tc_sid";let o=null;try{o=sessionStorage.getItem(e)}catch{}if(!o){o=typeof crypto<"u"&&typeof crypto.randomUUID=="function"?crypto.randomUUID():`${Date.now()}-${Math.random().toString(36).slice(2,10)}`;try{sessionStorage.setItem(e,o)}catch{}}return o}async function q(e,o,n){await fetch(`${e}/api/v1/feedback`,{method:"POST",headers:{"Content-Type":"application/json","x-api-key":o,"x-idempotency-key":n.idempotencyKey},body:JSON.stringify(n)})}function C(e){const o=L(),n=v({...e,theme:{...o,...e.theme}}),{shadowRoot:t}=$(),a=document.createElement("style");a.textContent=j(n.theme),t.appendChild(a);const r=document.createElement("div");t.appendChild(r);let c={};const s=n.respectDNT&&navigator.doNotTrack==="1",l=D(r,n,async i=>{var b;const m=B(s),u=crypto.randomUUID();await q(n.apiUrl,n.key,{type:i.type,supportCategory:i.supportCategory,sentiment:i.sentiment,responses:i.responses,metadata:{...m,...c},idempotencyKey:u,customMetadata:n.metadata}),(b=n.onSubmit)==null||b.call(n,i),l.close(),p=!1,R(r)});let p=!1;return z(r,n,()=>{p?(l.close(),p=!1):(l.open(),p=!0)}),{open:()=>l.open(),close:()=>l.close(),destroy:()=>F(),setUser:i=>{c={...c,...i}}}}function R(e){const o=e.querySelector(".tc-panel");o&&(o.innerHTML=`<div class="tc-thank-you">Thanks! We'll get back to you.</div>`,setTimeout(()=>o.classList.remove("open"),2e3))}if(typeof document<"u"){const e=document.currentScript;if(e!=null&&e.dataset.key){const n=new URL(e.src).origin;C({key:e.dataset.key,apiUrl:n})}}y.init=C,Object.defineProperty(y,Symbol.toStringTag,{value:"Module"})});
