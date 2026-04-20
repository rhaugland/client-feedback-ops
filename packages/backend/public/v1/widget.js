(function(p,m){typeof exports=="object"&&typeof module<"u"?m(exports):typeof define=="function"&&define.amd?define(["exports"],m):(p=typeof globalThis<"u"?globalThis:p||self,m(p.TwoCents={}))})(this,function(p){"use strict";const m={mode:"float",position:"bottom-right",delay:3e3,screenshot:!0,respectDNT:!0,apiUrl:"https://api.twocents.dev",theme:{accentColor:"#4F46E5",textColor:"#1a1a1a",backgroundColor:"#ffffff",fontFamily:"system-ui, sans-serif",radius:"8px"}};function g(t){if(!t.key)throw new Error("key is required");return{...m,...t,theme:{...m.theme,...t.theme}}}const C=["--primary","--accent","--brand","--theme-color","--color-primary"],w="#4F46E5";function v(){const t=window.getComputedStyle(document.body),e=window.getComputedStyle(document.documentElement),n=k(e)??w;return{fontFamily:t.fontFamily||"system-ui, sans-serif",textColor:t.color||"#1a1a1a",backgroundColor:t.backgroundColor||"#ffffff",accentColor:n,radius:"8px"}}function k(t){for(const e of C){const n=t.getPropertyValue(e).trim();if(n)return n}return null}const E="twocents-widget-host";let r=null,f=null;function S(){return r?{host:r,shadowRoot:f}:(r=document.createElement("div"),r.id=E,r.style.position="fixed",r.style.zIndex="2147483647",r.style.top="0",r.style.left="0",r.style.width="0",r.style.height="0",r.style.overflow="visible",f=r.attachShadow({mode:"open"}),document.body.appendChild(r),{host:r,shadowRoot:f})}function T(){r&&document.body.contains(r)&&document.body.removeChild(r),r=null,f=null}function L(t){return`
    * { box-sizing: border-box; margin: 0; padding: 0; }
    .tc-trigger {
      position: fixed;
      padding: 8px 16px;
      border-radius: 20px;
      background: ${t.accentColor};
      color: #fff;
      font-family: ${t.fontFamily};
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
  `}function U(t,e,n){if(e.mode==="manual")return;if(e.mode==="tab"){const i=document.createElement("button");i.className="tc-tab",i.textContent="Feedback",i.style.position="fixed",i.style[e.position==="bottom-right"?"right":"left"]="0",i.style.bottom="50%",i.addEventListener("click",n),t.appendChild(i);return}const o=document.createElement("button");o.className="tc-trigger",o.textContent="Two Cents",o.style.position="fixed",o.style.bottom="20px",o.style[e.position==="bottom-right"?"right":"left"]="20px",o.addEventListener("click",n),t.appendChild(o),setTimeout(()=>o.classList.add("visible"),e.delay)}const N=["😤","😕","😐","🙂","😍"],h=["Frustrated","Disappointed","Meh","Happy","Love it"];function $(t,e){const n=document.createElement("div");n.className="tc-sentiments";const o=document.createElement("div");o.className="tc-sentiment-label",N.forEach((i,a)=>{const s=document.createElement("button");s.className="tc-sentiment-btn",s.textContent=i,s.setAttribute("aria-label",h[a]),s.addEventListener("mouseenter",()=>{n.querySelector(".tc-sentiment-btn.selected")||(o.textContent=h[a])}),s.addEventListener("mouseleave",()=>{n.querySelector(".tc-sentiment-btn.selected")||(o.textContent="")}),s.addEventListener("click",()=>{n.querySelectorAll(".tc-sentiment-btn").forEach(c=>c.classList.remove("selected")),s.classList.add("selected"),o.textContent=h[a],e(a+1)}),n.appendChild(s)}),t.appendChild(n),t.appendChild(o)}function F(t){return t<=2?{primary:"What went wrong?",secondary:"What were you trying to do?"}:t>=4?{primary:"What did you enjoy?"}:{primary:"What's on your mind?"}}function A(t,e){t.innerHTML="";const n=document.createElement("textarea");if(n.className="tc-textarea",n.placeholder=e.primary,n.dataset.field="primary",t.appendChild(n),e.secondary){const o=document.createElement("textarea");o.className="tc-textarea",o.placeholder=e.secondary,o.dataset.field="secondary",o.style.marginTop="8px",t.appendChild(o)}}function z(t,e,n){const o=document.createElement("div");o.className="tc-panel",o.style[e.position==="bottom-right"?"right":"left"]="20px",o.style.bottom="72px";const i=document.createElement("div");i.className="tc-heading",i.textContent="Give your 2 cents",o.appendChild(i);let a=0;const s=document.createElement("div"),c=document.createElement("button");return c.className="tc-submit",c.textContent="Send",c.style.display="none",$(o,d=>{a=d;const l=F(d);A(s,l),c.style.display="block"}),o.appendChild(s),o.appendChild(c),c.addEventListener("click",()=>{var y,u;const d=s.querySelectorAll("textarea"),l=((y=d[0])==null?void 0:y.value)||"",x=(u=d[1])==null?void 0:u.value;n({sentiment:a,responses:{primary:l,secondary:x}})}),t.appendChild(o),{open:()=>o.classList.add("open"),close:()=>o.classList.remove("open")}}function D(t){const e={url:window.location.href,timestamp:new Date().toISOString()};return t||(e.viewport=`${window.innerWidth}x${window.innerHeight}`,e.userAgent=navigator.userAgent,e.sessionId=I()),e}function I(){const t="__tc_sid";let e=null;try{e=sessionStorage.getItem(t)}catch{}if(!e){e=typeof crypto<"u"&&typeof crypto.randomUUID=="function"?crypto.randomUUID():`${Date.now()}-${Math.random().toString(36).slice(2,10)}`;try{sessionStorage.setItem(t,e)}catch{}}return e}async function M(t,e,n){await fetch(`${t}/api/v1/feedback`,{method:"POST",headers:{"Content-Type":"application/json","x-api-key":e,"x-idempotency-key":n.idempotencyKey},body:JSON.stringify(n)})}function b(t){const e=v(),n=g({...t,theme:{...e,...t.theme}}),{shadowRoot:o}=S(),i=document.createElement("style");i.textContent=L(n.theme),o.appendChild(i);const a=document.createElement("div");o.appendChild(a);let s={};const c=n.respectDNT&&navigator.doNotTrack==="1",d=z(a,n,async l=>{var u;const x=D(c),y=crypto.randomUUID();await M(n.apiUrl,n.key,{sentiment:l.sentiment,responses:l.responses,metadata:{...x,...s},idempotencyKey:y,customMetadata:n.metadata}),(u=n.onSubmit)==null||u.call(n,l),d.close(),j(a)});return U(a,n,()=>d.open()),{open:()=>d.open(),close:()=>d.close(),destroy:()=>T(),setUser:l=>{s={...s,...l}}}}function j(t){const e=t.querySelector(".tc-panel");e&&(e.innerHTML='<div class="tc-thank-you">Thanks for your feedback!</div>',setTimeout(()=>e.classList.remove("open"),2e3))}if(typeof document<"u"){const t=document.currentScript;if(t!=null&&t.dataset.key){const n=new URL(t.src).origin;b({key:t.dataset.key,apiUrl:n})}}p.init=b,Object.defineProperty(p,Symbol.toStringTag,{value:"Module"})});
