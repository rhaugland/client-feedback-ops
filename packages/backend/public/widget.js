(function(p,u){typeof exports=="object"&&typeof module<"u"?u(exports):typeof define=="function"&&define.amd?define(["exports"],u):(p=typeof globalThis<"u"?globalThis:p||self,u(p.TwoCents={}))})(this,function(p){"use strict";const u={mode:"float",position:"bottom-right",delay:3e3,screenshot:!0,respectDNT:!0,apiUrl:"https://api.twocents.dev",theme:{accentColor:"#4F46E5",textColor:"#1a1a1a",backgroundColor:"#ffffff",fontFamily:"system-ui, sans-serif",radius:"8px"}};function x(t){if(!t.key)throw new Error("key is required");return{...u,...t,theme:{...u.theme,...t.theme}}}const g=["--primary","--accent","--brand","--theme-color","--color-primary"],w="#4F46E5";function C(){const t=window.getComputedStyle(document.body),e=window.getComputedStyle(document.documentElement),n=v(e)??w;return{fontFamily:t.fontFamily||"system-ui, sans-serif",textColor:t.color||"#1a1a1a",backgroundColor:t.backgroundColor||"#ffffff",accentColor:n,radius:"8px"}}function v(t){for(const e of g){const n=t.getPropertyValue(e).trim();if(n)return n}return null}const k="twocents-widget-host";let r=null,m=null;function E(){return r?{host:r,shadowRoot:m}:(r=document.createElement("div"),r.id=k,r.style.position="fixed",r.style.zIndex="2147483647",r.style.top="0",r.style.left="0",r.style.width="0",r.style.height="0",r.style.overflow="visible",m=r.attachShadow({mode:"open"}),document.body.appendChild(r),{host:r,shadowRoot:m})}function S(){r&&document.body.contains(r)&&document.body.removeChild(r),r=null,m=null}function T(t){return`
    * { box-sizing: border-box; margin: 0; padding: 0; }
    .tc-trigger {
      position: fixed;
      width: 44px; height: 44px;
      border-radius: 50%;
      background: ${t.accentColor};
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
    .tc-sentiments { display: flex; gap: 8px; justify-content: center; margin: 16px 0; }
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
  `}function U(t,e,n){if(e.mode==="manual")return;if(e.mode==="tab"){const i=document.createElement("button");i.className="tc-tab",i.textContent="Feedback",i.style.position="fixed",i.style[e.position==="bottom-right"?"right":"left"]="0",i.style.bottom="50%",i.addEventListener("click",n),t.appendChild(i);return}const o=document.createElement("button");o.className="tc-trigger",o.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',o.style.position="fixed",o.style.bottom="20px",o.style[e.position==="bottom-right"?"right":"left"]="20px",o.addEventListener("click",n),t.appendChild(o),setTimeout(()=>o.classList.add("visible"),e.delay)}const L=["😤","😕","😐","🙂","😍"];function $(t,e){const n=document.createElement("div");n.className="tc-sentiments",L.forEach((o,i)=>{const s=document.createElement("button");s.className="tc-sentiment-btn",s.textContent=o,s.setAttribute("aria-label",`Sentiment ${i+1} of 5`),s.addEventListener("click",()=>{n.querySelectorAll(".tc-sentiment-btn").forEach(a=>a.classList.remove("selected")),s.classList.add("selected"),e(i+1)}),n.appendChild(s)}),t.appendChild(n)}function N(t){return t<=2?{primary:"What went wrong?",secondary:"What were you trying to do?"}:t>=4?{primary:"What did you enjoy?"}:{primary:"What's on your mind?"}}function F(t,e){t.innerHTML="";const n=document.createElement("textarea");if(n.className="tc-textarea",n.placeholder=e.primary,n.dataset.field="primary",t.appendChild(n),e.secondary){const o=document.createElement("textarea");o.className="tc-textarea",o.placeholder=e.secondary,o.dataset.field="secondary",o.style.marginTop="8px",t.appendChild(o)}}function A(t,e,n){const o=document.createElement("div");o.className="tc-panel",o.style[e.position==="bottom-right"?"right":"left"]="20px",o.style.bottom="72px";let i=0;const s=document.createElement("div"),a=document.createElement("button");return a.className="tc-submit",a.textContent="Send",a.style.display="none",$(o,d=>{i=d;const c=N(d);F(s,c),a.style.display="block"}),o.appendChild(s),o.appendChild(a),a.addEventListener("click",()=>{var y,f;const d=s.querySelectorAll("textarea"),c=((y=d[0])==null?void 0:y.value)||"",l=(f=d[1])==null?void 0:f.value;n({sentiment:i,responses:{primary:c,secondary:l}})}),t.appendChild(o),{open:()=>o.classList.add("open"),close:()=>o.classList.remove("open")}}function I(t){const e={url:window.location.href,timestamp:new Date().toISOString()};return t||(e.viewport=`${window.innerWidth}x${window.innerHeight}`,e.userAgent=navigator.userAgent,e.sessionId=D()),e}function D(){const t="__tc_sid";let e=null;try{e=sessionStorage.getItem(t)}catch{}if(!e){e=typeof crypto<"u"&&typeof crypto.randomUUID=="function"?crypto.randomUUID():`${Date.now()}-${Math.random().toString(36).slice(2,10)}`;try{sessionStorage.setItem(t,e)}catch{}}return e}async function M(t,e,n){await fetch(`${t}/api/v1/feedback`,{method:"POST",headers:{"Content-Type":"application/json","x-api-key":e,"x-idempotency-key":n.idempotencyKey},body:JSON.stringify(n)})}function h(t){const e=C(),n=x({...t,theme:{...e,...t.theme}}),{shadowRoot:o}=E(),i=document.createElement("style");i.textContent=T(n.theme),o.appendChild(i);const s=document.createElement("div");o.appendChild(s);let a={};const d=n.respectDNT&&navigator.doNotTrack==="1",c=A(s,n,async l=>{var b;const y=I(d),f=crypto.randomUUID();await M(n.apiUrl,n.key,{sentiment:l.sentiment,responses:l.responses,metadata:{...y,...a},idempotencyKey:f,customMetadata:n.metadata}),(b=n.onSubmit)==null||b.call(n,l),c.close(),z(s)});return U(s,n,()=>c.open()),{open:()=>c.open(),close:()=>c.close(),destroy:()=>S(),setUser:l=>{a={...a,...l}}}}function z(t){const e=t.querySelector(".tc-panel");e&&(e.innerHTML='<div class="tc-thank-you">Thanks for your feedback!</div>',setTimeout(()=>e.classList.remove("open"),2e3))}if(typeof document<"u"){const t=document.currentScript;if(t!=null&&t.dataset.key){const n=new URL(t.src).origin;h({key:t.dataset.key,apiUrl:n})}}p.init=h,Object.defineProperty(p,Symbol.toStringTag,{value:"Module"})});
