const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./pdf-DJyHodY8.js","./index-DG4MJVEo.js","./index-DMuFwGQx.css","./pdf.worker-C11hzkIa.js"])))=>i.map(i=>d[i]);
import{t as e}from"./index-DG4MJVEo.js";var t=Uint8Array,n=Uint16Array,r=Int32Array,i=new t([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),a=new t([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]);new t([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]);var o=function(e,t){for(var i=new n(31),a=0;a<31;++a)i[a]=t+=1<<e[a-1];for(var o=new r(i[30]),a=1;a<30;++a)for(var s=i[a];s<i[a+1];++s)o[s]=s-i[a]<<5|a;return{b:i,r:o}},s=o(i,2),c=s.b,l=s.r;c[28]=258,l[258]=28;var u=o(a,0);u.b,u.r;for(var d=new n(32768),f=0;f<32768;++f){var p=(f&43690)>>1|(f&21845)<<1;p=(p&52428)>>2|(p&13107)<<2,p=(p&61680)>>4|(p&3855)<<4,d[f]=((p&65280)>>8|(p&255)<<8)>>1}for(var m=new t(288),f=0;f<144;++f)m[f]=8;for(var f=144;f<256;++f)m[f]=9;for(var f=256;f<280;++f)m[f]=7;for(var f=280;f<288;++f)m[f]=8;for(var h=new t(32),f=0;f<32;++f)h[f]=5;var g=function(e,n,r){return(n==null||n<0)&&(n=0),(r==null||r>e.length)&&(r=e.length),new t(e.subarray(n,r))},_=[`unexpected EOF`,`invalid block type`,`invalid length/literal`,`invalid distance`,`stream finished`,`no stream handler`,,`no callback`,`invalid UTF-8 data`,`invalid extra field`,`date not in range 1980-2099`,`filename too long`,`stream finishing`,`invalid zip data`,`comment too long`],v=function(e,t,n){var r=Error(t||_[e]);if(r.code=e,Error.captureStackTrace&&Error.captureStackTrace(r,v),!n)throw r;return r},y=new t(0),b=(function(){for(var e=new Int32Array(256),t=0;t<256;++t){for(var n=t,r=9;--r;)n=(n&1&&-306674912)^n>>>1;e[t]=n}return e})(),x=function(){var e=-1;return{p:function(t){for(var n=e,r=0;r<t.length;++r)n=b[n&255^t[r]]^n>>>8;e=n},d:function(){return~e}}},S=function(e,t){var n={};for(var r in e)n[r]=e[r];for(var r in t)n[r]=t[r];return n},C=function(e,t,n){for(;n;++t)e[t]=n,n>>>=8},w=function(e,t,n){for(;n;++t)n-=e[t]=n%256,n/=256},T=typeof TextEncoder<`u`&&new TextEncoder,E=typeof TextDecoder<`u`&&new TextDecoder;try{E.decode(y,{stream:!0})}catch{}function D(e,n){if(n){for(var r=new t(e.length),i=0;i<e.length;++i)r[i]=e.charCodeAt(i);return r}if(T)return T.encode(e);for(var a=e.length,o=new t(e.length+(e.length>>1)),s=0,c=function(e){o[s++]=e},i=0;i<a;++i){if(s+5>o.length){var l=new t(s+8+(a-i<<1));l.set(o),o=l}var u=e.charCodeAt(i);u<128||n?c(u):u<2048?(c(192|u>>6),c(128|u&63)):u>55295&&u<57344?(u=65536+((u&1023)<<10)|e.charCodeAt(++i)&1023,c(240|u>>18),c(128|u>>12&63),c(128|u>>6&63),c(128|u&63)):(c(224|u>>12),c(128|u>>6&63),c(128|u&63))}return g(o,0,s)}var O=function(e){var t=0;if(e)for(var n in e){var r=e[n].length;t+=r+4}return t>65535&&v(9),t},k=function(e,t,n){return Math.max(e,t,n)>4294967295?n<0?20:28:0},A=function(e,n,r,i,a,o,s,c){var l=i.length,u=c&&c.length,d=r.extra,f=r.size;d&&d[1]&&v(9),C(e,n,s>=0?33639248:67324752),n+=4,s>=0&&(e[n++]=20,e[n++]=r.os),e[n]=20,n+=2,e[n++]=r.flag<<1|(o<0&&8),e[n++]=a&&8,e[n++]=r.compression,e[n++]=r.compression>>8;var p=new Date(r.mtime==null?Date.now():r.mtime),m=p.getFullYear()-1980;if((m<0||m>119)&&v(10),C(e,n,m<<25|p.getMonth()+1<<21|p.getDate()<<16|p.getHours()<<11|p.getMinutes()<<5|p.getSeconds()>>1),n+=4,o>=0){var h=k(f,o,s);if(h){var g=new t(h-4);d=S(d||{},{1:g}),w(g,0,f),w(g,8,o),s>=0&&(w(g,16,s),s=4294967295),f=o=4294967295}C(e,n,r.crc),C(e,n+4,o),C(e,n+8,f)}for(var _ in C(e,n+12,l),C(e,n+14,O(d)),n+=16,s>=0&&(C(e,n,u),C(e,n+6,r.attrs),C(e,n+10,s),n+=14),e.set(i,n),n+=l,d){var y=d[_],b=y.length;C(e,n,+_),C(e,n+2,b),e.set(y,n+4),n+=4+b}return u&&(e.set(c,n),n+=u),n},j=function(e,t){return e>65535||t>4294967295?98:22},M=function(e,t,n,r,i,a){(r>65535||a>4294967295)&&(C(e,t,101075792),e[t+4]=44,e[t+12]=e[t+14]=45,w(e,t+24,r),w(e,t+32,r),w(e,t+40,i),w(e,t+48,a),C(e,t+56,117853008),w(e,t+64,t+n),e[t+72]=1,r=65535,i=a=4294967295,t+=76),C(e,t,101010256),C(e,t+8,r),C(e,t+10,r),C(e,t+12,i),C(e,t+16,a)},N=function(){function e(e){this.filename=e,this.c=x(),this.size=0,this.compression=0}return e.prototype.process=function(e,t){this.ondata(null,e,t)},e.prototype.push=function(e,t){this.ondata||v(5),this.c.p(e),this.size+=e.length,t&&(this.crc=this.c.d()),this.process(e,t||!1)},e}(),P=function(){function e(e){this.ondata=e,this.u=[],this.d=1}return e.prototype.add=function(e){var n=this;this.ondata||v(5);try{this.d&2&&v(4+(this.d&1)*8);var r=D(e.filename),i=r.length,a=e.comment,o=a&&D(a),s=o?o.length:0,c=i!=e.filename.length||o&&a.length!=s,l=i+O(e.extra)+30;i>65535&&v(11),s>65535&&v(15);var u=new t(l);A(u,0,e,r,c,-1,-1);var d=[u],f=function(){for(var e=0,t=d;e<t.length;e++){var r=t[e];n.ondata(null,r,!1)}d=[]},p=this.d;this.d=0;var m=this.u.length,h=S(e,{f:r,u:c,o,t:function(){e.terminate&&e.terminate()},r:function(){if(f(),p){var e=n.u[m+1];e?F(e.r):n.d=1}p=1}}),g=0;e.ondata=function(r,i,a){if(r)n.ondata(r,i,a),n.terminate();else if(g+=i.length,d.push(i),a){var o=Math.max(g,e.size)>4294967295,s=new t(o?24:16);C(s,0,134695760),C(s,4,e.crc),w(s,8,g),w(s,o?16:12,e.size),d.push(s),h.c=g,h.b=l+g+s.length,h.crc=e.crc,h.size=e.size,p&&h.r(),p=1}else p&&f()},this.u.push(h)}catch(e){this.ondata(e,null,null)}},e.prototype.end=function(){var e=this;if(this.d&2){this.ondata(v(4+(this.d&1)*8,0,1),null,null);return}this.d?this.e():this.u.push({r:function(){e.d&1&&(e.u.splice(-1,1),e.e())},t:function(){}}),this.d=3},e.prototype.e=function(){for(var e=0,n=0,r=0,i=0,a=0,o=this.u;a<o.length;a++){var s=o[a];r+=46+s.f.length+O(s.extra)+k(s.size,s.c,i)+(s.o?s.o.length:0),i+=s.b}for(var c=new t(r+j(this.u.length,i)),l=0,u=this.u;l<u.length;l++){var s=u[l];e=A(c,e,s,s.f,s.u,s.c,n,s.o),n+=s.b}M(c,e,i,this.u.length,r,n),this.ondata(null,c,!0),this.d=2},e.prototype.terminate=function(){for(var e=0,t=this.u;e<t.length;e++)t[e].t();this.d=2},e}(),F=typeof queueMicrotask==`function`?queueMicrotask:typeof setTimeout==`function`?setTimeout:function(e){e()},I=String.raw`(() => {
  const bar = document.getElementById("reader-tools");
  const form = document.getElementById("reader-jump");
  const size = document.getElementById("reader-size");
  const input = document.getElementById("reader-page");
  const pages = document.getElementById("reader-pages").children;
  const toc = document.getElementById("toc");
  const tocOpen = document.getElementById("toc-open");
  const tocCollapse = document.getElementById("toc-collapse");
  const backdrop = document.getElementById("toc-backdrop");
  // The export ID distinguishes replacements at the same path; the path distinguishes copies.
  // Do not include URL fragments: a bookmark still belongs to the same file.
  const key = "reflowpdf-reader-page:" + form.dataset.book + ":" + location.protocol + "//" + location.host + location.pathname;
  const top = () => bar.getBoundingClientRect().height + 16;
  const inOutline = () => toc && pages.length && toc.getBoundingClientRect().bottom <= pages[0].getBoundingClientRect().top && toc.getBoundingClientRect().bottom > top();
  const showBar = () => bar.classList?.remove("is-hidden");
  let page = 0, saved = 0, timer, directed, lastY = 0, tocLinks = [], activeToc = null;
  const numbered = value => Number.isInteger(value) && value >= 1 && value <= pages.length;
  function current() {
    const line = top() + 2;
    let low = 0, high = pages.length - 1;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (pages[mid].getBoundingClientRect().top <= line) low = mid;
      else high = mid - 1;
    }
    if (window.scrollY > 0 && window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2) return pages.length;
    return low + 1;
  }
  function mark(next) {
    page = next;
    input.placeholder = String(next);
    if (tocLinks.length) {
      let best = null;
      for (const item of tocLinks) {
        if (item.page <= next && (!best || item.page >= best.page)) best = item;
      }
      const hit = best ? best.link : null;
      if (activeToc !== hit) {
        activeToc?.removeAttribute?.("aria-current");
        activeToc = hit;
        activeToc?.setAttribute?.("aria-current", "location");
      }
    }
  }
  function save() {
    if (saved === page) return;
    saved = page;
    try { localStorage.setItem(key, String(page)); } catch {}
  }
  function track() {
    if (!pages.length || inOutline()) return;
    if (window.scrollY !== directed) {
      directed = undefined;
      mark(current());
    }
    save();
  }
  function jump(next) {
    if (!numbered(next)) return;
    const dest = pages[next - 1];
    showBar();
    window.scrollTo(0, window.scrollY + dest.getBoundingClientRect().top - top());
    directed = window.scrollY;
    lastY = window.scrollY;
    mark(next);
    save();
  }
  document.addEventListener("DOMContentLoaded", () => {
    if (!pages.length) return;
    if (toc) document.documentElement.classList?.add("drawer-ready");
    form.hidden = false;
    tocLinks = toc?.querySelectorAll
      ? Array.from(toc.querySelectorAll("a[href^='#p']")).map(link => {
          const m = /^#p([1-9][0-9]*)$/.exec(link.getAttribute?.("href") || "");
          return m ? { link, page: Number(m[1]) } : null;
        }).filter(Boolean)
      : [];
    const measure = () => document.documentElement.style.setProperty("--reader-offset", top() + "px");
    measure();
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(measure).observe(bar);
    let remembered;
    try { remembered = Number(localStorage.getItem(key)); } catch {}
    const anchor = /^#p([1-9][0-9]*)$/.exec(location.hash);
    const explicit = anchor ? Number(anchor[1]) : 0;
    const reloading = performance.getEntriesByType?.("navigation")[0]?.type === "reload";
    if (numbered(explicit) && !reloading) jump(explicit);
    else if (numbered(remembered)) {
      try { history.scrollRestoration = "manual"; } catch {}
      // Native fragment scrolling can run after DOMContentLoaded and undo the jump.
      if (location.hash === "#reader-top" || numbered(explicit)) {
        try { history.replaceState(history.state, "", location.href.split("#")[0]); } catch {}
      }
      jump(remembered);
    } else if (numbered(explicit)) jump(explicit);
    else { mark(current()); saved = page; }
    form.addEventListener("submit", event => {
      event.preventDefault();
      const next = input.valueAsNumber;
      if (!numbered(next)) return;
      jump(next);
      input.value = "";
    });
    const realign = () => {
      if (!inOutline()) jump(page);
    };
    size.addEventListener("change", realign);
    tocCollapse?.addEventListener?.("change", realign);
    // Mobile browser controls can change the viewport height while scrolling.
    let width = window.innerWidth;
    window.addEventListener("resize", () => {
      if (width === window.innerWidth) return;
      width = window.innerWidth;
      realign();
    });
    window.addEventListener("scroll", () => {
      const maxY = Math.max(0, document.documentElement.scrollHeight - innerHeight);
      const y = Math.max(0, Math.min(window.scrollY, maxY));
      if (y <= top() || tocOpen?.checked) {
        showBar();
        lastY = y;
      } else if (Math.abs(y - lastY) >= 8) {
        bar.classList?.toggle("is-hidden", y > lastY);
        lastY = y;
      }
      if (timer !== undefined) return;
      timer = setTimeout(() => { timer = undefined; track(); }, 120);
    }, { passive: true });
    window.addEventListener("pagehide", track);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") track();
    });
    if (toc) {
      toc.addEventListener("click", event => {
        const link = event.target?.closest?.("a[href]");
        if (!link) return;
        if (tocOpen) tocOpen.checked = false;
        const m = /^#p([1-9][0-9]*)$/.exec(link.getAttribute?.("href") || "");
        if (m) {
          event.preventDefault?.();
          jump(Number(m[1]));
        }
      });
    }
    if (backdrop && tocOpen) {
      backdrop.addEventListener("wheel", event => {
        if (tocOpen.checked) event.preventDefault();
      }, { passive: false });
    }
    if (toc && tocOpen) {
      document.addEventListener("keydown", event => {
        if (event.key === "Escape" && tocOpen.checked) {
          tocOpen.checked = false;
          tocOpen.focus?.();
        }
      });
    }
  });
})();`,L=`sha256-xNulRwOPXve8q6iJgwF3zE4nFQgITmKwPuZ7QSa+zHg=`;function R(e){return e.replaceAll(`&`,`&amp;`).replaceAll(`<`,`&lt;`).replaceAll(`>`,`&gt;`).replaceAll(`"`,`&quot;`)}async function z(e){async function t(n){let r=``;for(let i of n??[]){let n=-1;try{let t=typeof i.dest==`string`?await e.getDestination(i.dest):i.dest;t?.length&&(n=Number.isInteger(t[0])?t[0]:await e.getPageIndex(t[0]))}catch{}let a=R(i.title),o=await t(i.items);if(n>=0&&n<e.numPages){let e=n+1;r+=`<li><a href="#p${e}"><bdi>${a}</bdi> <span>${e}</span></a>${o}</li>`}else o&&(r+=`<li>${a}${o}</li>`)}return r?`<ul>${r}</ul>`:``}return t(await e.getOutline())}function B(e){return new Promise((t,n)=>{let r=new FileReader;r.onload=()=>t(String(r.result)),r.onerror=()=>n(r.error),r.readAsDataURL(e)})}var V={label:`Display`,original:`Original`,dark:`Dark`,grayscale:`Dark grayscale`},H={page:`Page`,go:`Go`,size:`Page size`,fit:`Fit width`,actual:`Original size`},U=`(()=>{const group=document.getElementById('display-mode'),modes=Array.from(group.querySelectorAll('input')),key='reflowpdf-reader-display';try{const mode=modes.find(input=>input.value===localStorage.getItem(key));if(mode)mode.checked=true}catch{}group.addEventListener('change',event=>{const mode=event.target;if(!modes.includes(mode)||!mode.checked)return;try{localStorage.setItem(key,mode.value)}catch{}})})();`;function W(e,t,n,r,i=V,a){let o=i.navigation??H,s=[`'sha256-s2Bz0eyUmJQyhKYlgH8O3QO8X/Iztn6mL3BQEFCt59E='`,...a?[`'`+L+`'`]:[]].join(` `),c=[],l=e.zip?new P((e,t)=>{if(e)throw e;c.push(t)}):null;function u(e,t){let n=new N(e);l.add(n),n.push(t,!0)}let d=l?[]:c;return d.push(`<!doctype html><html dir="auto"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data: file:; style-src 'unsafe-inline'; script-src ${s}">
<title>${R(t)}</title><style>
html{background:var(--reader-bg,#f0f3f7)}
body{container:reader-page/inline-size;margin:0 auto;max-width:${e.width}px;background:var(--reader-bg,#f0f3f7);color:var(--reader-text,#111820);font:16px/1.6 system-ui,-apple-system,sans-serif;-webkit-font-smoothing:antialiased}
main{overflow-x:auto;padding-bottom:2.5rem}
img{display:block;width:100%;height:auto;margin:0 auto 12px;background:#fff;box-shadow:0 1px 4px rgba(17,24,32,.08)}
@media(min-width:480px){main>img{border-radius:4px}}
nav{margin:0 0 12px;padding:0;background:var(--reader-surface,#fff);border:1px solid var(--reader-frame,#dce3ea);border-radius:.85rem;box-shadow:0 1px 3px rgba(17,24,32,.05);overflow-wrap:anywhere}
.toc-head{position:sticky;top:0;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:.5rem;padding:.85rem 1rem;background:var(--reader-surface,#fff);border-bottom:1px solid var(--reader-frame,#dce3ea)}
.toc-head strong{font-size:.9375rem;font-weight:700;color:var(--reader-text,#111820)}
.toc-close{display:grid;place-items:center;min-width:34px;min-height:34px;border-radius:.45rem;color:var(--reader-muted,#55626e);font-size:1.25rem;line-height:1;cursor:pointer}
.toc-close:hover{background:var(--reader-hover,#e5ecf4);color:var(--reader-text,#111820)}
#toc>ul{padding:.5rem .75rem 1rem}
nav ul{list-style:none;margin:0;padding-inline-start:0}
nav ul ul{margin-top:.15rem;padding-inline-start:.85rem;border-inline-start:1px solid var(--reader-frame,#dce3ea)}
nav li{margin:.1rem 0}
nav a{display:flex;justify-content:space-between;align-items:baseline;gap:1em;padding:.35rem .5rem;border-radius:.45rem;color:var(--reader-link,#1664c0);text-decoration:none}
nav a:hover{background:var(--reader-hover,#e5ecf4)}
nav a:focus-visible{outline:2px solid var(--reader-link,#1664c0);outline-offset:-2px}
nav a[aria-current="location"]{background:var(--reader-active,#ebf3fc);color:var(--reader-active-text,#12519c);font-weight:600}
nav a[aria-current="location"] span{color:var(--reader-active-text,#12519c)}
@media(forced-colors:active){nav a[aria-current="location"]{outline:2px solid Highlight;outline-offset:-2px}}
nav span{color:var(--reader-muted,#55626e);font-size:.875rem;font-variant-numeric:tabular-nums;flex:none}
.toc-toggle,.toc-wide-toggle{position:relative;display:flex;align-self:flex-end;margin-inline-end:auto}
.toc-toggle input,.toc-wide-toggle input{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.toc-toggle>span,.toc-wide-toggle>span{box-sizing:border-box;display:inline-flex;align-items:center;gap:.4rem;min-height:40px;padding:.25rem .7rem;border:1px solid var(--reader-frame,#dce3ea);border-radius:.6rem;background:var(--reader-track,#eef2f6);color:var(--reader-text,#111820);font-size:.8125rem;font-weight:600;cursor:pointer;white-space:nowrap}
.toc-toggle:hover>span,.toc-wide-toggle input:checked:hover+span{background:var(--reader-hover,#e5ecf4)}
.toc-wide-toggle:hover>span{filter:brightness(.96)}
.toc-toggle input:checked+span{color:var(--reader-active-text,#12519c);background:var(--reader-active,#ebf3fc);border-color:var(--reader-active,#ebf3fc)}
.toc-toggle input:focus-visible+span,.toc-wide-toggle input:focus-visible+span{outline:2px solid var(--reader-link,#1664c0);outline-offset:-2px}
@media(forced-colors:active){.toc-toggle input:checked+span,.toc-wide-toggle input:not(:checked)+span{border-color:Highlight;color:HighlightText;background:Highlight;forced-color-adjust:none}}
@media(min-width:1080px){
  body.has-toc{display:grid;grid-template-columns:clamp(232px,22vw,280px) minmax(0,1fr);column-gap:18px;align-items:start;max-width:calc(${e.width}px + clamp(232px,22vw,280px) + 50px);padding-inline:16px;box-sizing:border-box}
  body.has-toc #toc{grid-column:1;grid-row:1/3;position:sticky;top:.75rem;max-height:calc(100dvh - 1.5rem);overflow-y:auto;overscroll-behavior:contain;margin:.5rem 0 1.5rem;padding:0;border-radius:.85rem}
  body.has-toc .reader-tools{grid-column:2;grid-row:1;margin-inline:auto 0;max-width:100%}
  body.has-toc main{grid-column:2;grid-row:2;min-width:0}
  .toc-toggle,.toc-close,.toc-backdrop{display:none}
  .toc-wide-toggle>span{color:var(--reader-active-text,#12519c);background:var(--reader-active,#ebf3fc);border-color:var(--reader-active,#ebf3fc)}
  .toc-wide-toggle input:checked+span{color:var(--reader-text,#111820);background:var(--reader-track,#eef2f6);border-color:var(--reader-frame,#dce3ea)}
  html:has(#toc-collapse:checked) body.has-toc{display:block;max-width:${e.width}px;padding-inline:0}
  html:has(#toc-collapse:checked) body.has-toc #toc{display:none}
  html:has(#toc-collapse:checked) body.has-toc .reader-tools{margin-inline:auto .5rem;max-width:calc(100% - 1rem)}
}
@media(max-width:1079px){
  /* Without the navigation script, keep bookmarks in flow and use native links. */
  html:not(.drawer-ready) .toc-head{position:static}
  .toc-wide-toggle,.toc-toggle,.toc-close,.toc-backdrop{display:none}
  html.drawer-ready .toc-toggle{display:flex}
  html.drawer-ready .toc-close{display:grid}
  html:has(body.has-toc){scrollbar-gutter:stable}
  html.drawer-ready body .toc-backdrop{display:block;position:fixed;inset:0;z-index:19;background:rgba(17,24,32,.45);opacity:0;pointer-events:none;overscroll-behavior:none;touch-action:none}
  html.drawer-ready body #toc{position:fixed;inset-block:0;inset-inline-start:0;z-index:20;width:min(300px,84vw);max-width:100%;margin:0;padding:0;border:0;border-inline-end:1px solid var(--reader-frame,#dce3ea);border-radius:0 .9rem .9rem 0;box-shadow:0 12px 32px rgba(17,24,32,.25);overflow-y:auto;overscroll-behavior:contain;transform:translateX(-105%);visibility:hidden}
  html.drawer-ready body:dir(rtl) #toc{border-radius:.9rem 0 0 .9rem;transform:translateX(105%)}
  html.drawer-ready:has(#toc-open:checked),html.drawer-ready:has(#toc-open:checked) body{overflow:hidden}
  html.drawer-ready:has(#toc-open:checked) body.has-toc .toc-backdrop{opacity:1;pointer-events:auto}
  html.drawer-ready:has(#toc-open:checked) body.has-toc #toc{transform:translateX(0);visibility:visible}
  @media(prefers-reduced-motion:no-preference){
    body.has-toc .toc-backdrop{transition:opacity .22s ease}
    body.has-toc #toc{transition:transform .22s ease,visibility .22s ease}
  }
}
.top{position:fixed;bottom:max(1rem,env(safe-area-inset-bottom,1rem));inset-inline-end:1rem;z-index:2;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--reader-fab,#1664c0);color:#fff;font-size:1.125rem;line-height:1;text-decoration:none;box-shadow:0 4px 14px rgba(17,24,32,.22);border:1px solid transparent}
.top:hover{filter:brightness(1.08)}
.top:focus-visible{outline:2px solid var(--reader-link,#1664c0);outline-offset:3px}
@media(forced-colors:active){.top{border-color:CanvasText}}
.reader-tools{position:sticky;top:.5rem;z-index:1;display:flex;column-gap:.625rem;row-gap:.5rem;justify-content:flex-end;flex-wrap:wrap;align-items:flex-end;box-sizing:border-box;width:max-content;max-width:calc(100% - 1rem);min-width:0;margin-block:.5rem .75rem;margin-inline:auto .5rem;padding:7px 10px;border:1px solid var(--reader-frame,#dce3ea);border-radius:.9rem;background:var(--reader-surface,#fff);background:color-mix(in srgb,var(--reader-surface,#fff) 92%,transparent);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 1px 2px rgba(17,24,32,.05),0 8px 24px -10px rgba(17,24,32,.14)}
.reader-tools.is-hidden:not(:focus-within){transform:translateY(calc(-100% - 1rem))}
html.drawer-ready:has(#toc-open:checked) .reader-tools{transform:none}
.display,.reader-jump{min-width:0;max-width:100%;margin:0;padding:0;border:0}
.display input{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.reader-group-heading{display:block;max-width:100%;box-sizing:border-box;margin-block:0 5px;padding-inline:.4rem;color:var(--reader-muted,#55626e);font-size:.6875rem;font-weight:650;line-height:1.2;overflow-wrap:anywhere}
.display-options{display:flex;gap:2px;padding:3px;border-radius:.6rem;background:var(--reader-track,#eef2f6);font-size:.8125rem;line-height:1.25}
@container reader-page (min-width:44rem){
  #reader-size,.reader-jump{border-inline-start:1px solid var(--reader-frame,#dce3ea);padding-inline-start:.625rem}
}
@container reader-page (max-width:43.99rem){
  .reader-group-heading{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
  .reader-tools{width:calc(100% - 1rem);margin-inline:auto;align-items:center;justify-content:space-between;padding:6px 8px;column-gap:.35rem;row-gap:.35rem}
  .display-options,.reader-jump-controls{font-size:.75rem}
  .display label span{padding:.2rem .42rem}
  .toc-toggle{align-self:center;margin-inline-end:0}
  .toc-toggle>span{min-height:34px;padding:.2rem .5rem;font-size:.75rem;gap:.25rem}
}
.display label{position:relative;min-width:0;display:flex}
.display label span{box-sizing:border-box;display:grid;place-items:center;min-height:34px;min-width:min(36px,100%);padding:.25rem .6rem;text-align:center;overflow-wrap:anywhere;border:1px solid transparent;border-radius:.45rem;cursor:pointer;color:var(--reader-text,#111820)}
.display label:hover span{background:var(--reader-hover,#e5ecf4)}
.display input:checked+span{color:var(--reader-active-text,#12519c);background:var(--reader-active,#ebf3fc);font-weight:650;box-shadow:0 1px 2px rgba(17,24,32,.08)}
.display input:focus-visible+span,.reader-jump :focus-visible{outline:2px solid var(--reader-link,#1664c0);outline-offset:-2px}
@media(forced-colors:active){.display input:checked+span{border-color:Highlight;color:HighlightText;background:Highlight;forced-color-adjust:none}}
.reader-jump:not([hidden]){display:grid}
.reader-jump-controls{display:flex;align-items:center;gap:.35rem;font-size:.8125rem;white-space:nowrap;min-height:40px}
.reader-jump input,.reader-jump button{box-sizing:border-box;min-height:34px;border-radius:.45rem;font:inherit;color:inherit}
.reader-jump input{appearance:textfield;width:calc(max(2ch,var(--reader-digits,2ch)) + 1.1rem);border:1px solid var(--reader-frame,#dce3ea);padding-inline:.3rem;text-align:center;background:var(--reader-surface,#fff);color:var(--reader-text,#111820)}
.reader-jump input::-webkit-inner-spin-button,.reader-jump input::-webkit-outer-spin-button{appearance:none;margin:0}
.reader-jump input::placeholder{color:var(--reader-muted,#55626e);opacity:1}
.reader-jump input:focus-visible{border-color:var(--reader-link,#1664c0)}
.reader-jump button{min-width:40px;border:1px solid transparent;cursor:pointer;padding-inline:.65rem;background:var(--reader-active,#ebf3fc);color:var(--reader-active-text,#12519c);font-weight:650}
.reader-jump button:hover{filter:brightness(.96)}
.reader-jump [dir=ltr]{font-variant-numeric:tabular-nums;color:var(--reader-muted,#55626e)}
@media(pointer:coarse){
  .display label span,.reader-jump input,.reader-jump button,.toc-close{min-height:44px}
  .toc-close{min-width:44px}
  .toc-toggle>span,.toc-wide-toggle>span{min-height:50px}
  .reader-jump-controls{min-height:50px}
  .reader-jump button{min-width:44px}
}
@media(prefers-reduced-motion:no-preference){
  .reader-tools{transition:transform .2s ease}
  .display label span,.reader-jump button,nav a,.top,.toc-toggle>span,.toc-wide-toggle>span,.toc-close{transition:background-color .15s ease,color .15s ease,filter .15s ease}
}
@media(max-width:380px){
  .reader-tools{column-gap:.35rem;padding:6px 8px}
  #reader-size .display-options,.reader-jump-controls{font-size:.75rem}
  #reader-size label span,.reader-jump button{padding-inline:.35rem}
}
@media screen{
  img,nav{scroll-margin-top:var(--reader-offset,9rem)}
  html:has(#reader-size input[value=actual]:checked) main>img{width:var(--reader-original-width)}
  html:has(#reader-size input[value=actual]:checked) main{direction:ltr}

  html:has(#display-mode input:is([value=dark],[value=gray]):checked){color-scheme:dark;--reader-bg:#14171a;--reader-surface:#1e2328;--reader-track:#15191d;--reader-text:#eef2f6;--reader-link:#78b9ff;--reader-frame:#36404a;--reader-muted:#a4b2c0;--reader-hover:#2a333c;--reader-active:#1f3a56;--reader-active-text:#d6ebff;--reader-fab:#2b74c9}
  html:has(#display-mode input[value=dark]:checked) main>img{filter:invert(.9) hue-rotate(180deg)}
  html:has(#display-mode input[value=gray]:checked) main>img{filter:grayscale(1) invert(.9)}
  html:has(#display-mode input:is([value=dark],[value=gray]):checked) .display input:checked+span{box-shadow:none}
  html:has(#display-mode input:is([value=dark],[value=gray]):checked) .reader-jump button:hover,html:has(#display-mode input:is([value=dark],[value=gray]):checked) .toc-wide-toggle:hover>span{filter:brightness(1.12)}
}
@media print{html,body,body.has-toc{display:block;max-width:none;padding:0;background:white}main{padding:0;overflow:visible}nav,.top,.reader-tools,.toc-backdrop{display:none}img{margin:0;border-radius:0;box-shadow:none;break-after:page}}
</style></head><body id="reader-top"${n?` class="has-toc"`:``} style="--reader-original-width:${e.width}px">
<div class="reader-tools" id="reader-tools">
${n?`<label class="toc-toggle"><input type="checkbox" id="toc-open"><span><svg aria-hidden="true" viewBox="0 0 16 16" width="15" height="15"><path d="M2.5 4h11M2.5 8h11M2.5 12h7.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><span>${R(r)}</span></span></label>
<label class="toc-wide-toggle"><input type="checkbox" id="toc-collapse"><span><svg aria-hidden="true" viewBox="0 0 16 16" width="15" height="15"><rect x="2" y="2.5" width="12" height="11" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M6 2.5v11" fill="none" stroke="currentColor" stroke-width="1.5"/></svg><span>${R(r)}</span></span></label>`:``}
<fieldset class="display" id="display-mode" dir="auto"><legend class="reader-group-heading">${R(i.label)}</legend><div class="display-options">
<label><input type="radio" name="display-mode" value="original" checked><span>${R(i.original)}</span></label>
<label><input type="radio" name="display-mode" value="dark"><span>${R(i.dark)}</span></label>
<label><input type="radio" name="display-mode" value="gray"><span>${R(i.grayscale)}</span></label>
</div></fieldset>
${a?`<fieldset class="display" id="reader-size" dir="auto"><legend class="reader-group-heading">${R(o.size)}</legend><div class="display-options">
<label><input type="radio" name="reader-size" value="fit" checked><span>${R(o.fit)}</span></label>
<label><input type="radio" name="reader-size" value="actual"><span>${R(o.actual)}</span></label>
</div></fieldset>
<form class="reader-jump" id="reader-jump" data-book="${R(a.id)}" style="--reader-digits:${String(a.pageCount).length}ch" hidden dir="auto">
<label class="reader-group-heading" for="reader-page">${R(o.page)}</label><div class="reader-jump-controls"><input id="reader-page" type="number" inputmode="numeric" min="1" max="${a.pageCount}" required placeholder="1" dir="ltr">
<span dir="ltr">/ ${a.pageCount}</span><button>${R(o.go)}</button></div></form>`:``}
</div><script>${U}<\/script>`),n&&d.push(`<label id="toc-backdrop" class="toc-backdrop" for="toc-open" aria-hidden="true"></label>
<nav id="toc" aria-label="${R(r)}"><div class="toc-head"><strong>${R(r)}</strong><label class="toc-close" for="toc-open" aria-label="×">×</label></div>${n}</nav>
<a class="top" href="#reader-top" aria-label="${R(o.page)} 1">↑</a>`),d.push(`<main id="reader-pages">`),{async page(t,n,r){let i=`images/${t}.${e.format}`;l?u(i,new Uint8Array(r)):i=await B(new Blob([r],{type:`image/`+e.format}));let a=`<img id="p${t}" width="${e.width}" height="${n}" alt="${t}" loading="lazy" src="${i}">\n`;d.push(l?a:new Blob([a]))},finish(){return d.push(`</main>`,a?`<script>${I}<\/script>`:``,`</body></html>`),l&&(u(`index.html`,D(d.join(``))),l.end()),new Blob(c,{type:l?`application/zip`:`text/html;charset=utf-8`})}}}async function G(t,n,r,i,a,o,s){let[c,l]=await Promise.all([e(()=>import(`./pdf-DJyHodY8.js`),__vite__mapDeps([0,1,2]),import.meta.url),e(()=>import(`./pdf.worker-C11hzkIa.js`),__vite__mapDeps([3,1,2]),import.meta.url)]);a.throwIfAborted(),globalThis.pdfjsWorker=l;let u=new URL(`../pdfjs/`,import.meta.url).href,d=c.getDocument({data:t,cMapUrl:u+`cmaps/`,standardFontDataUrl:u+`standard_fonts/`,iccUrl:u+`iccs/`,wasmUrl:u+`wasm/`,useSystemFonts:!1}),f=document.createElement(`canvas`),p=[],m=new Set,h=navigator.deviceMemory,g=n.format===`avif`&&navigator.hardwareConcurrency>=4&&(h===void 0||h>=4)&&matchMedia(`(pointer: fine)`).matches,_=[],v,y=()=>{v?.();for(let e of m)e(a.reason);d.destroy()};a.addEventListener(`abort`,y);try{let e=await d.promise,t=n.bookmarks?await z(e):``,c=Array.from(crypto.getRandomValues(new Uint32Array(4)),e=>e.toString(16).padStart(8,`0`)).join(``),l=W(n,r,t,i,s,{pageCount:e.numPages,id:c}),u=0;async function h(){a.throwIfAborted();let t=await Promise.all(_.map((e,t)=>{let r=p[t]??=new Worker(new URL(new URL(`imageEncoder.worker-D5CYZ7ef.js`,import.meta.url).href,``+import.meta.url),{type:`module`});return new Promise((t,i)=>{m.add(i),r.onmessage=({data:e})=>typeof e==`string`?i(Error(e)):t(e),r.onerror=e=>i(Error(e.message)),r.postMessage({image:e,format:n.format,quality:n.quality},[e.data.buffer])})}));m.clear();for(let[n,r]of t.entries())a.throwIfAborted(),await l.page(++u,_[n].height,r),a.throwIfAborted(),o(u,e.numPages);_.length=0}for(let t=1;t<=e.numPages;t++){a.throwIfAborted();let r=await e.getPage(t),i=r.getViewport({scale:n.width/r.getViewport({scale:1}).width}),o=Math.max(1,Math.ceil(i.height));if(o>16383||o*n.width>16e6)throw Error(`Page too large`);let s=g&&o*n.width<=4e6;!s&&_.length&&await h(),a.throwIfAborted(),f.width=n.width,f.height=o;let c=f.getContext(`2d`,{alpha:!1,willReadFrequently:!0}),l=r.render({canvas:f,canvasContext:c,viewport:i});v=()=>l.cancel(),await l.promise,v=void 0;let u=c.getImageData(0,0,f.width,o);f.width=0,r.cleanup(),a.throwIfAborted(),_.push(u),(!s||_.length===2||t===e.numPages)&&await h()}return l.finish()}finally{a.removeEventListener(`abort`,y);for(let e of p)e.terminate();f.width=0,a.aborted||await d.destroy()}}export{G as pdfToHtml};