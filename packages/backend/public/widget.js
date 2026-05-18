(function(u,m){typeof exports=="object"&&typeof module<"u"?m(exports):typeof define=="function"&&define.amd?define(["exports"],m):(u=typeof globalThis<"u"?globalThis:u||self,m(u.TwoCents={}))})(this,function(u){"use strict";const m={mode:"float",position:"bottom-right",delay:3e3,screenshot:!0,respectDNT:!0,apiUrl:"https://api.twocents.dev",theme:{accentColor:"#4F46E5",textColor:"#1a1a1a",backgroundColor:"#ffffff",fontFamily:"system-ui, sans-serif",radius:"8px"}};function C(e){if(!e.key)throw new Error("key is required");return{...m,...e,theme:{...m.theme,...e.theme}}}const w=["--primary","--accent","--brand","--theme-color","--color-primary"],v="#4F46E5";function k(){const e=window.getComputedStyle(document.body),t=window.getComputedStyle(document.documentElement),n=E(t)??v;return{fontFamily:e.fontFamily||"system-ui, sans-serif",textColor:e.color||"#1a1a1a",backgroundColor:e.backgroundColor||"#ffffff",accentColor:n,radius:"8px"}}function E(e){for(const t of w){const n=e.getPropertyValue(t).trim();if(n)return n}return null}const S="twocents-widget-host";let r=null,f=null;function T(){return r?{host:r,shadowRoot:f}:(r=document.createElement("div"),r.id=S,r.style.position="fixed",r.style.zIndex="2147483647",r.style.top="0",r.style.left="0",r.style.width="0",r.style.height="0",r.style.overflow="visible",f=r.attachShadow({mode:"open"}),document.body.appendChild(r),{host:r,shadowRoot:f})}function L(){r&&document.body.contains(r)&&document.body.removeChild(r),r=null,f=null}function U(e){return`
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
  `}function N(e,t,n){if(t.mode==="manual")return;if(t.mode==="tab"){const i=document.createElement("button");i.className="tc-tab",i.textContent="Feedback",i.style.position="fixed",i.style[t.position==="bottom-right"?"right":"left"]="0",i.style.bottom="50%",i.addEventListener("click",n),e.appendChild(i);return}const o=document.createElement("button");o.className="tc-trigger",o.textContent="Too Cents",o.style.position="fixed",o.style.bottom="20px",o.style[t.position==="bottom-right"?"right":"left"]="20px",o.addEventListener("click",n),e.appendChild(o),setTimeout(()=>o.classList.add("visible"),t.delay)}const $=["😤","😕","😐","🙂","😍"],x=["Frustrated","Disappointed","Meh","Happy","Love it"];function F(e,t){const n=document.createElement("div");n.className="tc-sentiments";const o=document.createElement("div");o.className="tc-sentiment-label",$.forEach((i,a)=>{const s=document.createElement("button");s.className="tc-sentiment-btn",s.textContent=i,s.setAttribute("aria-label",x[a]),s.addEventListener("mouseenter",()=>{n.querySelector(".tc-sentiment-btn.selected")||(o.textContent=x[a])}),s.addEventListener("mouseleave",()=>{n.querySelector(".tc-sentiment-btn.selected")||(o.textContent="")}),s.addEventListener("click",()=>{n.querySelectorAll(".tc-sentiment-btn").forEach(c=>c.classList.remove("selected")),s.classList.add("selected"),o.textContent=x[a],t(a+1)}),n.appendChild(s)}),e.appendChild(n),e.appendChild(o)}function A(e){return e<=2?{primary:"What went wrong?",secondary:"What were you trying to do?"}:e===5?{primary:"What did you love?"}:e===4?{primary:"What did you enjoy?"}:{primary:"What's on your mind?"}}function z(e,t){e.innerHTML="";const n=document.createElement("textarea");if(n.className="tc-textarea",n.placeholder=t.primary,n.dataset.field="primary",e.appendChild(n),t.secondary){const o=document.createElement("textarea");o.className="tc-textarea",o.placeholder=t.secondary,o.dataset.field="secondary",o.style.marginTop="8px",e.appendChild(o)}}function D(e,t,n){const o=document.createElement("div");o.className="tc-panel",o.style[t.position==="bottom-right"?"right":"left"]="20px",o.style.bottom="72px";const i=document.createElement("div");i.className="tc-heading",i.textContent="Give your 2 cents",o.appendChild(i);let a=0;const s=document.createElement("div"),c=document.createElement("button");return c.className="tc-submit",c.textContent="Send",c.style.display="none",F(o,d=>{a=d;const l=A(d);z(s,l),c.style.display="block"}),o.appendChild(s),o.appendChild(c),c.addEventListener("click",()=>{var y,h;const d=s.querySelectorAll("textarea"),l=((y=d[0])==null?void 0:y.value)||"",p=(h=d[1])==null?void 0:h.value;n({sentiment:a,responses:{primary:l,secondary:p}})}),e.appendChild(o),{open:()=>o.classList.add("open"),close:()=>o.classList.remove("open")}}function I(e){const t={url:window.location.href,timestamp:new Date().toISOString()};return e||(t.viewport=`${window.innerWidth}x${window.innerHeight}`,t.userAgent=navigator.userAgent,t.sessionId=M()),t}function M(){const e="__tc_sid";let t=null;try{t=sessionStorage.getItem(e)}catch{}if(!t){t=typeof crypto<"u"&&typeof crypto.randomUUID=="function"?crypto.randomUUID():`${Date.now()}-${Math.random().toString(36).slice(2,10)}`;try{sessionStorage.setItem(e,t)}catch{}}return t}async function j(e,t,n){await fetch(`${e}/api/v1/feedback`,{method:"POST",headers:{"Content-Type":"application/json","x-api-key":t,"x-idempotency-key":n.idempotencyKey},body:JSON.stringify(n)})}function b(e){const t=k(),n=C({...e,theme:{...t,...e.theme}}),{shadowRoot:o}=T(),i=document.createElement("style");i.textContent=U(n.theme),o.appendChild(i);const a=document.createElement("div");o.appendChild(a);let s={};const c=n.respectDNT&&navigator.doNotTrack==="1",d=D(a,n,async p=>{var g;const y=I(c),h=crypto.randomUUID();await j(n.apiUrl,n.key,{sentiment:p.sentiment,responses:p.responses,metadata:{...y,...s},idempotencyKey:h,customMetadata:n.metadata}),(g=n.onSubmit)==null||g.call(n,p),d.close(),l=!1,H(a)});let l=!1;return N(a,n,()=>{l?(d.close(),l=!1):(d.open(),l=!0)}),{open:()=>d.open(),close:()=>d.close(),destroy:()=>L(),setUser:p=>{s={...s,...p}}}}function H(e){const t=e.querySelector(".tc-panel");t&&(t.innerHTML='<div class="tc-thank-you">Thanks for your feedback!</div>',setTimeout(()=>t.classList.remove("open"),2e3))}if(typeof document<"u"){const e=document.currentScript;if(e!=null&&e.dataset.key){const n=new URL(e.src).origin;b({key:e.dataset.key,apiUrl:n})}}u.init=b,Object.defineProperty(u,Symbol.toStringTag,{value:"Module"})});
