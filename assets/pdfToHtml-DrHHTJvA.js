const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./pdf-BJ6jG36P.js","./index-CCWOoMd9.js","./index-CSBYa27z.css","./pdf.worker-CTVjJIgS.js"])))=>i.map(i=>d[i]);
import{n as e,t}from"./index-CCWOoMd9.js";var n=Uint8Array,r=Uint16Array,i=Int32Array,a=new n([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),o=new n([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]);new n([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]);var s=function(e,t){for(var n=new r(31),a=0;a<31;++a)n[a]=t+=1<<e[a-1];for(var o=new i(n[30]),a=1;a<30;++a)for(var s=n[a];s<n[a+1];++s)o[s]=s-n[a]<<5|a;return{b:n,r:o}},c=s(a,2),l=c.b,u=c.r;l[28]=258,u[258]=28;var d=s(o,0);d.b,d.r;for(var f=new r(32768),p=0;p<32768;++p){var m=(p&43690)>>1|(p&21845)<<1;m=(m&52428)>>2|(m&13107)<<2,m=(m&61680)>>4|(m&3855)<<4,f[p]=((m&65280)>>8|(m&255)<<8)>>1}for(var h=new n(288),p=0;p<144;++p)h[p]=8;for(var p=144;p<256;++p)h[p]=9;for(var p=256;p<280;++p)h[p]=7;for(var p=280;p<288;++p)h[p]=8;for(var g=new n(32),p=0;p<32;++p)g[p]=5;var _=function(e,t,r){return(t==null||t<0)&&(t=0),(r==null||r>e.length)&&(r=e.length),new n(e.subarray(t,r))},v=[`unexpected EOF`,`invalid block type`,`invalid length/literal`,`invalid distance`,`stream finished`,`no stream handler`,,`no callback`,`invalid UTF-8 data`,`invalid extra field`,`date not in range 1980-2099`,`filename too long`,`stream finishing`,`invalid zip data`,`comment too long`],y=function(e,t,n){var r=Error(t||v[e]);if(r.code=e,Error.captureStackTrace&&Error.captureStackTrace(r,y),!n)throw r;return r},b=new n(0),x=(function(){for(var e=new Int32Array(256),t=0;t<256;++t){for(var n=t,r=9;--r;)n=(n&1&&-306674912)^n>>>1;e[t]=n}return e})(),S=function(){var e=-1;return{p:function(t){for(var n=e,r=0;r<t.length;++r)n=x[n&255^t[r]]^n>>>8;e=n},d:function(){return~e}}},C=function(e,t){var n={};for(var r in e)n[r]=e[r];for(var r in t)n[r]=t[r];return n},w=function(e,t,n){for(;n;++t)e[t]=n,n>>>=8},T=function(e,t,n){for(;n;++t)n-=e[t]=n%256,n/=256},E=typeof TextEncoder<`u`&&new TextEncoder,D=typeof TextDecoder<`u`&&new TextDecoder;try{D.decode(b,{stream:!0})}catch{}function O(e,t){if(t){for(var r=new n(e.length),i=0;i<e.length;++i)r[i]=e.charCodeAt(i);return r}if(E)return E.encode(e);for(var a=e.length,o=new n(e.length+(e.length>>1)),s=0,c=function(e){o[s++]=e},i=0;i<a;++i){if(s+5>o.length){var l=new n(s+8+(a-i<<1));l.set(o),o=l}var u=e.charCodeAt(i);u<128||t?c(u):u<2048?(c(192|u>>6),c(128|u&63)):u>55295&&u<57344?(u=65536+((u&1023)<<10)|e.charCodeAt(++i)&1023,c(240|u>>18),c(128|u>>12&63),c(128|u>>6&63),c(128|u&63)):(c(224|u>>12),c(128|u>>6&63),c(128|u&63))}return _(o,0,s)}var k=function(e){var t=0;if(e)for(var n in e){var r=e[n].length;t+=r+4}return t>65535&&y(9),t},A=function(e,t,n){return Math.max(e,t,n)>4294967295?n<0?20:28:0},j=function(e,t,r,i,a,o,s,c){var l=i.length,u=c&&c.length,d=r.extra,f=r.size;d&&d[1]&&y(9),w(e,t,s>=0?33639248:67324752),t+=4,s>=0&&(e[t++]=20,e[t++]=r.os),e[t]=20,t+=2,e[t++]=r.flag<<1|(o<0&&8),e[t++]=a&&8,e[t++]=r.compression,e[t++]=r.compression>>8;var p=new Date(r.mtime==null?Date.now():r.mtime),m=p.getFullYear()-1980;if((m<0||m>119)&&y(10),w(e,t,m<<25|p.getMonth()+1<<21|p.getDate()<<16|p.getHours()<<11|p.getMinutes()<<5|p.getSeconds()>>1),t+=4,o>=0){var h=A(f,o,s);if(h){var g=new n(h-4);d=C(d||{},{1:g}),T(g,0,f),T(g,8,o),s>=0&&(T(g,16,s),s=4294967295),f=o=4294967295}w(e,t,r.crc),w(e,t+4,o),w(e,t+8,f)}for(var _ in w(e,t+12,l),w(e,t+14,k(d)),t+=16,s>=0&&(w(e,t,u),w(e,t+6,r.attrs),w(e,t+10,s),t+=14),e.set(i,t),t+=l,d){var v=d[_],b=v.length;w(e,t,+_),w(e,t+2,b),e.set(v,t+4),t+=4+b}return u&&(e.set(c,t),t+=u),t},M=function(e,t){return e>65535||t>4294967295?98:22},N=function(e,t,n,r,i,a){(r>65535||a>4294967295)&&(w(e,t,101075792),e[t+4]=44,e[t+12]=e[t+14]=45,T(e,t+24,r),T(e,t+32,r),T(e,t+40,i),T(e,t+48,a),w(e,t+56,117853008),T(e,t+64,t+n),e[t+72]=1,r=65535,i=a=4294967295,t+=76),w(e,t,101010256),w(e,t+8,r),w(e,t+10,r),w(e,t+12,i),w(e,t+16,a)},P=function(){function e(e){this.filename=e,this.c=S(),this.size=0,this.compression=0}return e.prototype.process=function(e,t){this.ondata(null,e,t)},e.prototype.push=function(e,t){this.ondata||y(5),this.c.p(e),this.size+=e.length,t&&(this.crc=this.c.d()),this.process(e,t||!1)},e}(),F=function(){function e(e){this.ondata=e,this.u=[],this.d=1}return e.prototype.add=function(e){var t=this;this.ondata||y(5);try{this.d&2&&y(4+(this.d&1)*8);var r=O(e.filename),i=r.length,a=e.comment,o=a&&O(a),s=o?o.length:0,c=i!=e.filename.length||o&&a.length!=s,l=i+k(e.extra)+30;i>65535&&y(11),s>65535&&y(15);var u=new n(l);j(u,0,e,r,c,-1,-1);var d=[u],f=function(){for(var e=0,n=d;e<n.length;e++){var r=n[e];t.ondata(null,r,!1)}d=[]},p=this.d;this.d=0;var m=this.u.length,h=C(e,{f:r,u:c,o,t:function(){e.terminate&&e.terminate()},r:function(){if(f(),p){var e=t.u[m+1];e?I(e.r):t.d=1}p=1}}),g=0;e.ondata=function(r,i,a){if(r)t.ondata(r,i,a),t.terminate();else if(g+=i.length,d.push(i),a){var o=Math.max(g,e.size)>4294967295,s=new n(o?24:16);w(s,0,134695760),w(s,4,e.crc),T(s,8,g),T(s,o?16:12,e.size),d.push(s),h.c=g,h.b=l+g+s.length,h.crc=e.crc,h.size=e.size,p&&h.r(),p=1}else p&&f()},this.u.push(h)}catch(e){this.ondata(e,null,null)}},e.prototype.end=function(){var e=this;if(this.d&2){this.ondata(y(4+(this.d&1)*8,0,1),null,null);return}this.d?this.e():this.u.push({r:function(){e.d&1&&(e.u.splice(-1,1),e.e())},t:function(){}}),this.d=3},e.prototype.e=function(){for(var e=0,t=0,r=0,i=0,a=0,o=this.u;a<o.length;a++){var s=o[a];r+=46+s.f.length+k(s.extra)+A(s.size,s.c,i)+(s.o?s.o.length:0),i+=s.b}for(var c=new n(r+M(this.u.length,i)),l=0,u=this.u;l<u.length;l++){var s=u[l];e=j(c,e,s,s.f,s.u,s.c,t,s.o),t+=s.b}N(c,e,i,this.u.length,r,t),this.ondata(null,c,!0),this.d=2},e.prototype.terminate=function(){for(var e=0,t=this.u;e<t.length;e++)t[e].t();this.d=2},e}(),I=typeof queueMicrotask==`function`?queueMicrotask:typeof setTimeout==`function`?setTimeout:function(e){e()},L=String.raw`(() => {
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
})();`,R=`sha256-xNulRwOPXve8q6iJgwF3zE4nFQgITmKwPuZ7QSa+zHg=`;function z(e){return e.replaceAll(`&`,`&amp;`).replaceAll(`<`,`&lt;`).replaceAll(`>`,`&gt;`).replaceAll(`"`,`&quot;`)}async function B(e,t){async function n(r){let i=``;for(let a of r??[]){let r=-1;try{let t=typeof a.dest==`string`?await e.getDestination(a.dest):a.dest;t?.length&&(r=Number.isInteger(t[0])?t[0]:await e.getPageIndex(t[0]))}catch{}let o=z(a.title),s=await n(a.items),c=r>=0&&r<e.numPages?t?t(r+1):r+1:void 0;c===void 0?s&&(i+=`<li>${o}${s}</li>`):i+=`<li><a href="#p${c}"><bdi>${o}</bdi> <span>${c}</span></a>${s}</li>`}return i?`<ul>${i}</ul>`:``}return n(await e.getOutline())}function V(e){return new Promise((t,n)=>{let r=new FileReader;r.onload=()=>t(String(r.result)),r.onerror=()=>n(r.error),r.readAsDataURL(e)})}var H={label:`Display`,original:`Original`,dark:`Dark`,grayscale:`Dark grayscale`},U={page:`Page`,go:`Go`,size:`Page size`,fit:`Fit width`,actual:`Original size`},W=`(()=>{const group=document.getElementById('display-mode'),modes=Array.from(group.querySelectorAll('input')),key='reflowpdf-reader-display';try{const mode=modes.find(input=>input.value===localStorage.getItem(key));if(mode)mode.checked=true}catch{}group.addEventListener('change',event=>{const mode=event.target;if(!modes.includes(mode)||!mode.checked)return;try{localStorage.setItem(key,mode.value)}catch{}})})();`,G=`sha256-s2Bz0eyUmJQyhKYlgH8O3QO8X/Iztn6mL3BQEFCt59E=`,K=`(()=>{const select=document.getElementById('reader-language'),data=JSON.parse(select.dataset.readerLanguages),root=document.documentElement,key='reflowpdf-reader-language';root.classList.add('reader-language-ready');function apply(lang){const entry=data.find(item=>item.lang===lang);if(!entry)return false;select.value=entry.lang;root.lang=entry.lang;root.dir=entry.dir;for(const node of document.querySelectorAll('[data-reader-text]'))node.textContent=entry.labels[node.dataset.readerText];for(const node of document.querySelectorAll('[data-reader-label]'))node.setAttribute('aria-label',entry.labels[node.dataset.readerLabel]+(node.dataset.readerLabel==='page'?' 1':''));for(const node of document.querySelectorAll('[data-reader-title]'))node.title=entry.labels[node.dataset.readerTitle];return true;}try{const saved=localStorage.getItem(key);if(saved&&saved!==select.value)apply(saved)}catch{}select.addEventListener('change',()=>{if(apply(select.value))try{localStorage.setItem(key,select.value)}catch{}});})();`,q=`sha256-fYB4ceAYJEygS1MGz0zMFLK2ODDgLZ4o2d2Gj+PNX4o=`;function J(e,t,n,r,i=H,a,o){let s=i.navigation??U,c=o?.options.find(e=>e.lang===o.initial),l=c&&o&&o.options.length>1?o.options:void 0,u=[G,...a?[R]:[],...l?[q]:[]].map(e=>`'`+e+`'`).join(` `),d=[],f=e.zip?new F((e,t)=>{if(e)throw e;d.push(t)}):null;function p(e,t){let n=new P(e);f.add(n),n.push(t,!0)}let m=f?[]:d;return m.push(`<!doctype html><html${c?` lang="${z(c.lang)}" dir="${c.dir===`rtl`?`rtl`:`ltr`}"`:` dir="auto"`}><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data: file:; style-src 'unsafe-inline'; script-src ${u}">
<title>${z(t)}</title><style>
html{background:var(--reader-bg,#f0f3f7)}
body{margin:0 auto;max-width:${e.width}px;background:var(--reader-bg,#f0f3f7);color:var(--reader-text,#111820);font:16px/1.6 system-ui,-apple-system,sans-serif;-webkit-font-smoothing:antialiased}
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
.toc-toggle>span,.toc-wide-toggle>span{position:relative;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:.35rem;min-height:38px;min-width:38px;padding:.2rem .52rem;border:1px solid var(--reader-frame,#dce3ea);border-radius:.6rem;background:var(--reader-track,#eef2f6);color:var(--reader-text,#111820);font-size:.75rem;font-weight:600;cursor:pointer;white-space:nowrap}
@media(hover:hover){.toc-toggle:hover>span,.toc-wide-toggle input:checked:hover+span{background:var(--reader-hover,#e5ecf4)}.toc-wide-toggle:hover>span{filter:brightness(.96)}}
.toc-toggle input:checked+span{color:var(--reader-active-text,#12519c);background:var(--reader-active,#ebf3fc);border-color:var(--reader-active,#ebf3fc)}
.toc-toggle input:focus-visible+span,.toc-wide-toggle input:focus-visible+span{outline:2px solid var(--reader-link,#1664c0);outline-offset:-2px}
@media(forced-colors:active){.toc-toggle input:checked+span,.toc-wide-toggle input:not(:checked)+span{border-color:Highlight;color:HighlightText;background:Highlight;forced-color-adjust:none}}
@media(min-width:1080px){
  body.has-toc{display:grid;grid-template-columns:clamp(232px,22vw,280px) minmax(0,1fr);column-gap:18px;align-items:start;max-width:calc(${e.width}px + clamp(232px,22vw,280px) + 50px);padding-inline:16px;box-sizing:border-box}
  body.has-toc #toc{grid-column:1;grid-row:1/3;position:sticky;top:.75rem;max-height:calc(100dvh - 1.5rem);overflow-y:auto;overscroll-behavior:contain;margin:.5rem 0 1.5rem;padding:0;border-radius:.85rem}
  body.has-toc .reader-bar{grid-column:2;grid-row:1}
  body.has-toc .reader-tools{margin-inline:auto 0;max-width:100%}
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
.reader-bar{container:reader-bar/inline-size;position:sticky;top:0;z-index:1;width:100%;min-width:0;padding-top:.5rem;margin-bottom:.75rem;pointer-events:none}
.reader-tools{display:flex;column-gap:.45rem;row-gap:.4rem;justify-content:flex-end;flex-wrap:wrap;align-items:flex-end;box-sizing:border-box;width:max-content;max-width:calc(100% - 1rem);min-width:0;margin-inline:auto .5rem;padding:6px 9px;border:1px solid var(--reader-frame,#dce3ea);border-radius:.9rem;background:var(--reader-surface,#fff);background:color-mix(in srgb,var(--reader-surface,#fff) 92%,transparent);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 1px 2px rgba(17,24,32,.05),0 8px 24px -10px rgba(17,24,32,.14);pointer-events:auto}
.reader-tools.is-hidden:not(:focus-within){transform:translateY(calc(-100% - 1rem))}
html.drawer-ready:has(#toc-open:checked) .reader-tools{transform:none}
.display,.reader-jump{min-width:0;max-width:100%;margin:0;padding:0;border:0}
.display input{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.reader-group-heading{display:block;max-width:100%;box-sizing:border-box;margin-block:0 4px;padding-inline:.3rem;color:var(--reader-muted,#55626e);font-size:.6875rem;font-weight:650;line-height:1.2;white-space:nowrap;overflow-wrap:anywhere}
.display-options{display:flex;gap:2px;padding:3px;border-radius:.6rem;background:var(--reader-track,#eef2f6);font-size:.75rem;line-height:1.25}
.r-ico{display:none;flex:none}
:dir(rtl) .r-flip{transform:scaleX(-1)}
.display label{position:relative;min-width:0;display:flex}
.display label .r-opt{position:relative;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:.35rem;min-height:32px;min-width:34px;padding:.2rem .42rem;text-align:center;white-space:nowrap;border:1px solid transparent;border-radius:.45rem;cursor:pointer;color:var(--reader-text,#111820)}
@media(hover:hover){.display label:hover .r-opt{background:var(--reader-hover,#e5ecf4)}}
.display input:checked+.r-opt{color:var(--reader-active-text,#12519c);background:var(--reader-active,#ebf3fc);font-weight:650;box-shadow:0 1px 2px rgba(17,24,32,.08)}
.display input:focus-visible+.r-opt,.reader-jump :focus-visible,.reader-language select:focus-visible{outline:2px solid var(--reader-link,#1664c0);outline-offset:-2px}
.reader-language select:focus-visible{border-color:var(--reader-link,#1664c0)}
@media(forced-colors:active){.display input:checked+.r-opt{border-color:Highlight;color:HighlightText;background:Highlight;forced-color-adjust:none}.reader-language select{border-color:ButtonBorder}.reader-language-icon,.reader-language-caret{color:ButtonText}}
.reader-language{min-width:0;max-width:100%;display:none}
html.reader-language-ready .reader-language{display:grid}
.reader-language-controls{display:flex;align-items:center;min-height:38px;max-width:100%}
.reader-language-box{position:relative;display:inline-flex;align-items:center;max-width:100%;min-width:0}
.reader-language-icon,.reader-language-caret{position:absolute;pointer-events:none;color:var(--reader-muted,#55626e)}
.reader-language-icon{inset-inline-start:.45rem}
.reader-language-caret{inset-inline-end:.4rem}
.reader-language select{appearance:none;-webkit-appearance:none;field-sizing:content;box-sizing:border-box;min-height:32px;max-width:min(100%,10rem);border:1px solid var(--reader-frame,#dce3ea);border-radius:.45rem;background:var(--reader-surface,#fff);color:var(--reader-text,#111820);font:inherit;font-size:.75rem;font-weight:500;line-height:1.25;padding:.2rem 1.45rem .2rem 1.6rem;padding-inline:1.6rem 1.45rem;cursor:pointer;text-overflow:ellipsis}
@media(hover:hover){.reader-language select:hover{background:var(--reader-hover,#e5ecf4)}}
.reader-language option{background:var(--reader-surface,#fff);color:var(--reader-text,#111820)}
.reader-jump:not([hidden]){display:grid}
.reader-jump-controls{display:flex;align-items:center;gap:.3rem;font-size:.75rem;white-space:nowrap;min-height:38px}
.reader-jump input,.reader-jump button{box-sizing:border-box;min-height:32px;border-radius:.45rem;font:inherit;color:inherit}
.reader-jump input{appearance:textfield;width:calc(max(2ch,var(--reader-digits,2ch)) + 1.05rem);border:1px solid var(--reader-frame,#dce3ea);padding-inline:.28rem;text-align:center;background:var(--reader-surface,#fff);color:var(--reader-text,#111820)}
.reader-jump input::-webkit-inner-spin-button,.reader-jump input::-webkit-outer-spin-button{appearance:none;margin:0}
.reader-jump input::placeholder{color:var(--reader-muted,#55626e);opacity:1}
.reader-jump input:focus-visible{border-color:var(--reader-link,#1664c0)}
.reader-jump button{position:relative;display:inline-flex;align-items:center;justify-content:center;min-width:36px;border:1px solid transparent;cursor:pointer;padding-inline:.55rem;background:var(--reader-active,#ebf3fc);color:var(--reader-active-text,#12519c);font-weight:650}
@media(hover:hover){.reader-jump button:hover{filter:brightness(.96)}}
.reader-jump [dir=ltr]{font-variant-numeric:tabular-nums;color:var(--reader-muted,#55626e)}
@container reader-bar (min-width:41rem){
  #reader-size,.reader-jump,.reader-language{border-inline-start:1px solid var(--reader-frame,#dce3ea);padding-inline-start:.45rem}
}
@container reader-bar (max-width:67.99rem){
  .r-ico{display:block}
  .r-lbl{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
  .display label .r-opt{padding:.2rem .35rem;min-width:34px}
  .toc-toggle>span,.toc-wide-toggle>span{padding:.2rem .45rem}
  .reader-jump button{padding-inline:.4rem;min-width:34px}
}
@container reader-bar (max-width:40.99rem){
  .reader-group-heading{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
  .reader-tools{width:calc(100% - 1rem);margin-inline:auto;align-items:center;justify-content:space-between;padding:5px 7px;column-gap:.35rem;row-gap:.35rem}
  .reader-language-controls,.reader-jump-controls{min-height:34px}
  .reader-language select{max-width:min(100%,9.5rem);padding-inline:1.5rem 1.35rem}
  .reader-language-icon{inset-inline-start:.4rem}
  .reader-language-caret{inset-inline-end:.35rem}
  .toc-toggle{align-self:center;margin-inline-end:0}
  .toc-toggle>span{min-height:34px;min-width:34px;padding:.2rem .4rem}
}
@media(pointer:coarse){
  .display label .r-opt,.reader-jump input,.reader-jump button,.reader-language select,.toc-close{min-height:44px}
  .display label .r-opt,.reader-jump button,.toc-close{min-width:44px}
  .toc-toggle>span,.toc-wide-toggle>span{min-height:50px;min-width:44px}
  .reader-jump-controls,.reader-language-controls{min-height:50px}
}
@media(prefers-reduced-motion:no-preference){
  .reader-tools{transition:transform .2s ease}
  .display label .r-opt,.reader-jump button,.reader-language select,nav a,.top,.toc-toggle>span,.toc-wide-toggle>span,.toc-close{transition:background-color .15s ease,color .15s ease,filter .15s ease}
}
@media screen{
  img,nav{scroll-margin-top:var(--reader-offset,9rem)}
  html:has(#reader-size input[value=actual]:checked) main>img{width:var(--reader-original-width)}
  html:has(#reader-size input[value=actual]:checked) main{direction:ltr}

  html:has(#display-mode input:is([value=dark],[value=gray]):checked){color-scheme:dark;--reader-bg:#14171a;--reader-surface:#1e2328;--reader-track:#15191d;--reader-text:#eef2f6;--reader-link:#78b9ff;--reader-frame:#36404a;--reader-muted:#a4b2c0;--reader-hover:#2a333c;--reader-active:#1f3a56;--reader-active-text:#d6ebff;--reader-fab:#2b74c9}
  html:has(#display-mode input[value=dark]:checked) main>img{filter:invert(.9) hue-rotate(180deg)}
  html:has(#display-mode input[value=gray]:checked) main>img{filter:grayscale(1) invert(.9)}
  html:has(#display-mode input:is([value=dark],[value=gray]):checked) .display input:checked+.r-opt{box-shadow:none}
  @media(hover:hover){html:has(#display-mode input:is([value=dark],[value=gray]):checked) .reader-jump button:hover,html:has(#display-mode input:is([value=dark],[value=gray]):checked) .toc-wide-toggle:hover>span{filter:brightness(1.12)}}
}
@media print{html,body,body.has-toc{display:block;max-width:none;padding:0;background:white}main{padding:0;overflow:visible}nav,.top,.reader-bar,.reader-tools,.toc-backdrop{display:none}img{margin:0;border-radius:0;box-shadow:none;break-after:page}}
</style></head><body id="reader-top"${n?` class="has-toc"`:``} style="--reader-original-width:${e.width}px">
<div class="reader-bar"><div class="reader-tools" id="reader-tools">
${n?`<label class="toc-toggle"><input type="checkbox" id="toc-open"><span title="${z(r)}"${l?` data-reader-title="toc"`:``}><svg aria-hidden="true" viewBox="0 0 16 16" width="15" height="15"><path d="M2.5 4h11M2.5 8h11M2.5 12h7.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><span class="r-lbl" data-reader-text="toc">${z(r)}</span></span></label>
<label class="toc-wide-toggle"><input type="checkbox" id="toc-collapse"><span title="${z(r)}"${l?` data-reader-title="toc"`:``}><svg aria-hidden="true" viewBox="0 0 16 16" width="15" height="15"><rect x="2" y="2.5" width="12" height="11" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M6 2.5v11" fill="none" stroke="currentColor" stroke-width="1.5"/></svg><span class="r-lbl" data-reader-text="toc">${z(r)}</span></span></label>`:``}
<fieldset class="display" id="display-mode" dir="auto"><legend class="reader-group-heading">${l?`<span data-reader-text="display">${z(i.label)}</span>`:z(i.label)}</legend><div class="display-options">
<label><input type="radio" name="display-mode" value="original" checked><span class="r-opt" title="${z(i.original)}"${l?` data-reader-title="original"`:``}><svg class="r-ico" aria-hidden="true" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="3"/><path d="M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.6 3.6l1.05 1.05M11.35 11.35l1.05 1.05M12.4 3.6l-1.05 1.05M4.65 11.35L3.6 12.4"/></svg><span class="r-lbl" data-reader-text="original">${z(i.original)}</span></span></label>
<label><input type="radio" name="display-mode" value="dark"><span class="r-opt" title="${z(i.dark)}"${l?` data-reader-title="dark"`:``}><svg class="r-ico" aria-hidden="true" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12.7 9.8A5.2 5.2 0 0 1 6.2 3.3a5.4 5.4 0 1 0 6.5 6.5Z"/></svg><span class="r-lbl" data-reader-text="dark">${z(i.dark)}</span></span></label>
<label><input type="radio" name="display-mode" value="gray"><span class="r-opt" title="${z(i.grayscale)}"${l?` data-reader-title="gray"`:``}><svg class="r-ico" aria-hidden="true" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="5.5"/><path d="M8 2.5a5.5 5.5 0 0 1 0 11Z" fill="currentColor" stroke="none"/></svg><span class="r-lbl" data-reader-text="gray">${z(i.grayscale)}</span></span></label>
</div></fieldset>
${a?`<fieldset class="display" id="reader-size" dir="auto"><legend class="reader-group-heading">${l?`<span data-reader-text="size">${z(s.size)}</span>`:z(s.size)}</legend><div class="display-options">
<label><input type="radio" name="reader-size" value="fit" checked><span class="r-opt" title="${z(s.fit)}"${l?` data-reader-title="fit"`:``}><svg class="r-ico" aria-hidden="true" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3.5v9M14 3.5v9M4.5 8h7M6.5 6L4.5 8l2 2M9.5 6l2 2-2 2"/></svg><span class="r-lbl" data-reader-text="fit">${z(s.fit)}</span></span></label>
<label><input type="radio" name="reader-size" value="actual"><span class="r-opt" title="${z(s.actual)}"${l?` data-reader-title="actual"`:``}><svg class="r-ico" aria-hidden="true" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 5.5L5 4.2v7.6M11 5.5l1.5-1.3v7.6"/><circle cx="8" cy="6.25" r=".75" fill="currentColor" stroke="none"/><circle cx="8" cy="9.75" r=".75" fill="currentColor" stroke="none"/></svg><span class="r-lbl" data-reader-text="actual">${z(s.actual)}</span></span></label>
</div></fieldset>
<form class="reader-jump" id="reader-jump" data-book="${z(a.id)}" style="--reader-digits:${String(a.pageCount).length}ch" hidden dir="auto">
<label class="reader-group-heading" for="reader-page">${l?`<span data-reader-text="page">${z(s.page)}</span>`:z(s.page)}</label><div class="reader-jump-controls"><input id="reader-page" type="number" inputmode="numeric" min="1" max="${a.pageCount}" required placeholder="1" dir="ltr">
<span dir="ltr">/ ${a.pageCount}</span><button title="${z(s.go)}"${l?` data-reader-title="go"`:``}><svg class="r-ico r-flip" aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8h9M9 4.5L12.5 8 9 11.5"/></svg><span class="r-lbl" data-reader-text="go">${z(s.go)}</span></button></div></form>`:``}
${l?`<label class="reader-language">
<span class="reader-group-heading" data-reader-text="language">${z(c.labels.language)}</span>
<span class="reader-language-controls"><span class="reader-language-box">
<svg class="reader-language-icon" aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="5.5"/><path d="M2.5 8h11M8 2.5a8.5 8.5 0 0 1 0 11M8 2.5a8.5 8.5 0 0 0 0 11"/></svg>
<select id="reader-language" title="${z(c.labels.language)}" data-reader-title="language" data-reader-languages="${z(JSON.stringify(l))}" dir="auto">
${l.map(e=>`<option value="${z(e.lang)}" lang="${z(e.lang)}"${e===c?` selected`:``}>${z(e.name)}</option>`).join(``)}
</select>
<svg class="reader-language-caret" aria-hidden="true" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l4 4 4-4"/></svg>
</span></span></label>`:``}
</div></div><script>${W}<\/script>`),n&&m.push(`<label id="toc-backdrop" class="toc-backdrop" for="toc-open" aria-hidden="true"></label>
<nav id="toc"${l?` data-reader-label="toc"`:``} aria-label="${z(r)}"><div class="toc-head"><strong${l?` data-reader-text="toc"`:``}>${z(r)}</strong><label class="toc-close" for="toc-open" aria-label="×">×</label></div>${n}</nav>
<a class="top" href="#reader-top"${l?` data-reader-label="page"`:``} aria-label="${z(s.page)} 1">↑</a>`),l&&m.push(`<script>${K}<\/script>`),m.push(`<main id="reader-pages">`),{async page(t,n,r){let i=`images/${t}.${e.format}`;f?p(i,new Uint8Array(r)):i=await V(new Blob([r],{type:`image/`+e.format}));let a=`<img id="p${t}" width="${e.width}" height="${n}" alt="${t}" loading="lazy" src="${i}">\n`;m.push(f?a:new Blob([a]))},finish(){return m.push(`</main>`,a?`<script>${L}<\/script>`:``,`</body></html>`),f&&(p(`index.html`,O(m.join(``))),f.end()),new Blob(d,{type:f?`application/zip`:`text/html;charset=utf-8`})}}}async function Y(n,r,i,a,o,s,c,l){let[u,d]=await Promise.all([e(()=>import(`./pdf-BJ6jG36P.js`),__vite__mapDeps([0,1,2]),import.meta.url),e(()=>import(`./pdf.worker-CTVjJIgS.js`),__vite__mapDeps([3,1,2]),import.meta.url)]);o.throwIfAborted(),globalThis.pdfjsWorker=d;let f=new URL(`../pdfjs/`,import.meta.url).href,p=u.getDocument({data:n,cMapUrl:f+`cmaps/`,standardFontDataUrl:f+`standard_fonts/`,iccUrl:f+`iccs/`,wasmUrl:f+`wasm/`,useSystemFonts:!1}),m=document.createElement(`canvas`),h=[],g=new Set,_=navigator.deviceMemory,v=r.format===`avif`&&navigator.hardwareConcurrency>=4&&(_===void 0||_>=4)&&matchMedia(`(pointer: fine)`).matches,y=[],b,x=()=>{b?.();for(let e of g)e(o.reason);p.destroy()};o.addEventListener(`abort`,x);try{let e=await p.promise,n=t(r.pageRange??``,e.numPages),u=new Map(n.map((e,t)=>[e,t+1])),d=r.bookmarks?await B(e,e=>u.get(e)):``,f=Array.from(crypto.getRandomValues(new Uint32Array(4)),e=>e.toString(16).padStart(8,`0`)).join(``),_=J(r,i,d,a,c,{pageCount:n.length,id:f},l),x=0;async function S(){o.throwIfAborted();let e=await Promise.all(y.map((e,t)=>{let n=h[t]??=new Worker(new URL(new URL(`imageEncoder.worker-D5CYZ7ef.js`,import.meta.url).href,``+import.meta.url),{type:`module`});return new Promise((t,i)=>{g.add(i),n.onmessage=({data:e})=>typeof e==`string`?i(Error(e)):t(e),n.onerror=e=>i(Error(e.message)),n.postMessage({image:e,format:r.format,quality:r.quality},[e.data.buffer])})}));g.clear();for(let[t,r]of e.entries())o.throwIfAborted(),await _.page(++x,y[t].height,r),o.throwIfAborted(),s(x,n.length);y.length=0}for(let[t,i]of n.entries()){o.throwIfAborted();let a=await e.getPage(i),s=a.getViewport({scale:r.width/a.getViewport({scale:1}).width}),c=Math.max(1,Math.ceil(s.height));if(c>16383||c*r.width>16e6)throw Error(`Page too large`);let l=v&&c*r.width<=4e6;!l&&y.length&&await S(),o.throwIfAborted(),m.width=r.width,m.height=c;let u=m.getContext(`2d`,{alpha:!1,willReadFrequently:!0}),d=a.render({canvas:m,canvasContext:u,viewport:s});b=()=>d.cancel(),await d.promise,b=void 0;let f=u.getImageData(0,0,m.width,c);m.width=0,a.cleanup(),o.throwIfAborted(),y.push(f),(!l||y.length===2||t===n.length-1)&&await S()}return _.finish()}finally{o.removeEventListener(`abort`,x);for(let e of h)e.terminate();m.width=0,o.aborted||await p.destroy()}}export{Y as pdfToHtml};