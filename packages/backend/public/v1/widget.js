(function(p,m){typeof exports=="object"&&typeof module<"u"?m(exports):typeof define=="function"&&define.amd?define(["exports"],m):(p=typeof globalThis<"u"?globalThis:p||self,m(p.TwoCents={}))})(this,function(p){"use strict";const m={mode:"float",position:"bottom-right",delay:3e3,screenshot:!0,respectDNT:!0,apiUrl:"https://api.twocents.dev",theme:{accentColor:"#4F46E5",textColor:"#1a1a1a",backgroundColor:"#ffffff",fontFamily:"system-ui, sans-serif",radius:"8px"}};function g(e){if(!e.key)throw new Error("key is required");return{...m,...e,theme:{...m.theme,...e.theme}}}const w=["--primary","--accent","--brand","--theme-color","--color-primary"],C="#4F46E5";function v(){const e=window.getComputedStyle(document.body),t=window.getComputedStyle(document.documentElement),n=k(t)??C;return{fontFamily:e.fontFamily||"system-ui, sans-serif",textColor:e.color||"#1a1a1a",backgroundColor:e.backgroundColor||"#ffffff",accentColor:n,radius:"8px"}}function k(e){for(const t of w){const n=e.getPropertyValue(t).trim();if(n)return n}return null}const E="twocents-widget-host";let r=null,y=null;function S(){return r?{host:r,shadowRoot:y}:(r=document.createElement("div"),r.id=E,r.style.position="fixed",r.style.zIndex="2147483647",r.style.top="0",r.style.left="0",r.style.width="0",r.style.height="0",r.style.overflow="visible",y=r.attachShadow({mode:"open"}),document.body.appendChild(r),{host:r,shadowRoot:y})}function T(){r&&document.body.contains(r)&&document.body.removeChild(r),r=null,y=null}function L(e){return`
    * { box-sizing: border-box; margin: 0; padding: 0; }
    .tc-trigger {
      position: fixed;
      width: 44px; height: 44px;
      border-radius: 50%;
      background: ${e.accentColor};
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
  `}function U(e,t,n){if(t.mode==="manual")return;if(t.mode==="tab"){const i=document.createElement("button");i.className="tc-tab",i.textContent="Feedback",i.style.position="fixed",i.style[t.position==="bottom-right"?"right":"left"]="0",i.style.bottom="50%",i.addEventListener("click",n),e.appendChild(i);return}const o=document.createElement("button");o.className="tc-trigger",o.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',o.style.position="fixed",o.style.bottom="20px",o.style[t.position==="bottom-right"?"right":"left"]="20px",o.addEventListener("click",n),e.appendChild(o),setTimeout(()=>o.classList.add("visible"),t.delay)}const N=["😤","😕","😐","🙂","😍"],h=["Frustrated","Disappointed","Meh","Happy","Love it"];function $(e,t){const n=document.createElement("div");n.className="tc-sentiments";const o=document.createElement("div");o.className="tc-sentiment-label",N.forEach((i,a)=>{const s=document.createElement("button");s.className="tc-sentiment-btn",s.textContent=i,s.setAttribute("aria-label",h[a]),s.addEventListener("mouseenter",()=>{n.querySelector(".tc-sentiment-btn.selected")||(o.textContent=h[a])}),s.addEventListener("mouseleave",()=>{n.querySelector(".tc-sentiment-btn.selected")||(o.textContent="")}),s.addEventListener("click",()=>{n.querySelectorAll(".tc-sentiment-btn").forEach(c=>c.classList.remove("selected")),s.classList.add("selected"),o.textContent=h[a],t(a+1)}),n.appendChild(s)}),e.appendChild(n),e.appendChild(o)}function F(e){return e<=2?{primary:"What went wrong?",secondary:"What were you trying to do?"}:e>=4?{primary:"What did you enjoy?"}:{primary:"What's on your mind?"}}function A(e,t){e.innerHTML="";const n=document.createElement("textarea");if(n.className="tc-textarea",n.placeholder=t.primary,n.dataset.field="primary",e.appendChild(n),t.secondary){const o=document.createElement("textarea");o.className="tc-textarea",o.placeholder=t.secondary,o.dataset.field="secondary",o.style.marginTop="8px",e.appendChild(o)}}function z(e,t,n){const o=document.createElement("div");o.className="tc-panel",o.style[t.position==="bottom-right"?"right":"left"]="20px",o.style.bottom="72px";const i=document.createElement("div");i.className="tc-heading",i.textContent="Give your 2 cents",o.appendChild(i);let a=0;const s=document.createElement("div"),c=document.createElement("button");return c.className="tc-submit",c.textContent="Send",c.style.display="none",$(o,d=>{a=d;const l=F(d);A(s,l),c.style.display="block"}),o.appendChild(s),o.appendChild(c),c.addEventListener("click",()=>{var f,u;const d=s.querySelectorAll("textarea"),l=((f=d[0])==null?void 0:f.value)||"",b=(u=d[1])==null?void 0:u.value;n({sentiment:a,responses:{primary:l,secondary:b}})}),e.appendChild(o),{open:()=>o.classList.add("open"),close:()=>o.classList.remove("open")}}function D(e){const t={url:window.location.href,timestamp:new Date().toISOString()};return e||(t.viewport=`${window.innerWidth}x${window.innerHeight}`,t.userAgent=navigator.userAgent,t.sessionId=I()),t}function I(){const e="__tc_sid";let t=null;try{t=sessionStorage.getItem(e)}catch{}if(!t){t=typeof crypto<"u"&&typeof crypto.randomUUID=="function"?crypto.randomUUID():`${Date.now()}-${Math.random().toString(36).slice(2,10)}`;try{sessionStorage.setItem(e,t)}catch{}}return t}async function M(e,t,n){await fetch(`${e}/api/v1/feedback`,{method:"POST",headers:{"Content-Type":"application/json","x-api-key":t,"x-idempotency-key":n.idempotencyKey},body:JSON.stringify(n)})}function x(e){const t=v(),n=g({...e,theme:{...t,...e.theme}}),{shadowRoot:o}=S(),i=document.createElement("style");i.textContent=L(n.theme),o.appendChild(i);const a=document.createElement("div");o.appendChild(a);let s={};const c=n.respectDNT&&navigator.doNotTrack==="1",d=z(a,n,async l=>{var u;const b=D(c),f=crypto.randomUUID();await M(n.apiUrl,n.key,{sentiment:l.sentiment,responses:l.responses,metadata:{...b,...s},idempotencyKey:f,customMetadata:n.metadata}),(u=n.onSubmit)==null||u.call(n,l),d.close(),H(a)});return U(a,n,()=>d.open()),{open:()=>d.open(),close:()=>d.close(),destroy:()=>T(),setUser:l=>{s={...s,...l}}}}function H(e){const t=e.querySelector(".tc-panel");t&&(t.innerHTML='<div class="tc-thank-you">Thanks for your feedback!</div>',setTimeout(()=>t.classList.remove("open"),2e3))}if(typeof document<"u"){const e=document.currentScript;if(e!=null&&e.dataset.key){const n=new URL(e.src).origin;x({key:e.dataset.key,apiUrl:n})}}p.init=x,Object.defineProperty(p,Symbol.toStringTag,{value:"Module"})});
