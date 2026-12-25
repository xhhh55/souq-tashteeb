/* الزجاج السائل: التنقل يطفو فوق الصفحة، وحافته تكسر اللي وراها مثل عدسة حقيقية.
   الانكسار بمتصفحات Chromium (backdrop-filter ويا SVG). سفاري وفايرفوكس ياخذون ضباب الـCSS وحده، والشكل نفسه. */
const root=document.documentElement,mq=q=>matchMedia(q).matches,NS='http://www.w3.org/2000/svg';
const calm=mq('(prefers-reduced-motion:reduce)'),mem=(k,v)=>{try{return v===undefined?sessionStorage.getItem(k):sessionStorage.setItem(k,v)}catch{return null}};
let bend=!!navigator.userAgentData?.brands?.some(b=>b.brand==='Chromium')&&!mq('(prefers-reduced-transparency:reduce)')&&(navigator.deviceMemory||8)>=4&&mem('tsh_lite')!=='1';
/* قوس حافة الزجاج وقانون سنيل: لكل نقطة من الحافة للداخل، كم ينزاح الضوء */
const N=96,curve=(b,d)=>{const l=[];let mx=0;for(let i=0;i<=N;i++){const t=Math.max(.015,i/N),y=(1-(1-t)**4)**.25,a=Math.atan((1-t)**3/y**3*d/b),v=Math.tan(a-Math.asin(Math.sin(a)/1.5))*(y*d+d*.7);l.push(v);mx=Math.max(mx,v)}return[l.map(v=>v/mx),mx]};
const seen=new Map;
/* خريطتين بحجم العنصر: وحدة للانزياح (أحمر = يمين ويسار، أخضر = فوق وجوّه)، ووحدة للون الزجاج، شفاف بالحافة وأوضح بالوسط */
function maps(w,h,r,o){const k=[w,h,r,o.b,o.d,o.in].join();if(seen.has(k))return seen.get(k);const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),A=g.createImageData(w,h),B=g.createImageData(w,h),[l,mx]=curve(o.b,o.d);
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){const px=x+.5-w/2,py=y+.5-h/2,qx=Math.abs(px)-(w/2-r),qy=Math.abs(py)-(h/2-r);let n,nx=0,ny=0;if(qx>0&&qy>0){const m=Math.hypot(qx,qy);n=r-m;nx=qx/m*Math.sign(px);ny=qy/m*Math.sign(py)}else if(qx>qy){n=r-qx;nx=Math.sign(px)}else{n=r-qy;ny=Math.sign(py)}
  const t=Math.min(1,Math.max(0,n/o.b)),v=t<1?l[Math.round(t*N)]:0,s=t*t*(3-2*t);A.data[i]=128-nx*v*127;A.data[i+1]=128-ny*v*127;A.data[i+2]=128;A.data[i+3]=255;B.data[i]=B.data[i+1]=B.data[i+2]=255;B.data[i+3]=255*(o.out+(o.in-o.out)*s)}
 g.putImageData(A,0,0);const a=c.toDataURL();g.putImageData(B,0,0);const z=[a,c.toDataURL(),mx*2];if(seen.size>60)seen.clear();seen.set(k,z);return z}
let defs,id=0;const own=new WeakMap;
const BAR={b:18,d:24,out:.16,in:.73,blur:5,sat:1.2},LENS={b:15,d:9,out:0,in:0,blur:0,sat:1};
function draw(el,o=BAR){const w=Math.round(el.offsetWidth),h=Math.round(el.offsetHeight);if(!bend||!w||!h||o.in&&getComputedStyle(el,'::before').content==='none')return;const r=Math.min(w/2,h/2,parseFloat(getComputedStyle(el).borderTopLeftRadius)||0),[a,t,s]=maps(w,h,Math.floor(r),o);
 defs??=document.body.appendChild(Object.assign(document.createElementNS(NS,'svg'),{ariaHidden:'true'}));defs.setAttribute('width',0);defs.setAttribute('height',0);defs.style.position='absolute';
 let f=own.get(el);if(!f){f=document.createElementNS(NS,'filter');f.id='lg'+ ++id;for(const[k,v]of[['x',0],['y',0],['filterUnits','userSpaceOnUse'],['primitiveUnits','userSpaceOnUse'],['color-interpolation-filters','sRGB']])f.setAttribute(k,v);f.innerHTML='<feImage x="0" y="0" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" xChannelSelector="R" yChannelSelector="G"/>';defs.append(f);own.set(el,f)}
 const[im,dm]=f.children;const put=()=>{if(own.get(el)!==f)return;el.style.setProperty('--lgf',`${o.blur?`blur(${o.blur}px) saturate(${o.sat}) `:''}url(#${f.id})`);if(o.in)el.style.setProperty('--lgt',`url(${t}) 0 0/100% 100%`)};
 /* الخريطة تنفك قبل لا تنربط، حتى ما ترمش */
 const n=f.n=(f.n||0)+1,p=new Image;p.src=a;p.decode().then(()=>{if(f.n!==n)return;for(const e of[f,im]){e.setAttribute('width',w);e.setAttribute('height',h)}im.setAttribute('href',a);dm.setAttribute('scale',s.toFixed(1));put()}).catch(()=>{})}
const drop=el=>{own.get(el)?.remove();own.delete(el);el.style.removeProperty('--lgf');el.style.removeProperty('--lgt')};
const all=new Set,ro=new ResizeObserver(l=>{for(const{target:e}of l){if(!e.isConnected){ro.unobserve(e);all.delete(e);drop(e)}else draw(e)}});
export const glass=(p=document)=>p.querySelectorAll('.g:not(.gx,[data-gl])').forEach(e=>{e.dataset.gl='';all.add(e);ro.observe(e)});
/* العدسة: كبسولة زجاج فوق القسم الحالي. تلحق الماوس، وبالموبايل تنسحب بالإصبع من قسم لقسم */
export function lens(nav){const l=document.createElement('i'),key='tsh_ln_'+nav.className.split(' ')[0];l.className='lens';nav.append(l);let cur=null,from=null,hold=false;
 try{from=JSON.parse(mem(key)||'null')}catch{}
 const its=()=>[...nav.querySelectorAll('a,button')].filter(e=>e.offsetWidth),act=()=>its().find(e=>e.hasAttribute('data-on')||e.getAttribute('aria-expanded')==='true');
 const box=()=>{const n=nav.getBoundingClientRect(),r=l.getBoundingClientRect();return{x:r.left-n.left-nav.clientLeft,w:r.width}};
 const to=(e,go=true)=>{if(!e){l.removeAttribute('data-v');cur=null;return}const was=l.hasAttribute('data-v')?box():from;from=null;const x=e.offsetLeft,w=e.offsetWidth;cur=e;l.style.left=x+'px';l.style.width=w+'px';l.dataset.v='';if(bend)draw(l,LENS);
  l.getAnimations().forEach(a=>a.id==='go'&&a.cancel());if(!hold)l.removeAttribute('data-up');if(!go||calm||!was||Math.abs(was.x-x)+Math.abs(was.w-w)<1)return;
  const d=was.x+was.w/2-x-w/2,far=Math.min(1,Math.abs(d)/160);const a=l.animate([{transform:`translateX(${d}px) scale(${was.w/w},1)`},{transform:`translateX(${d*.34}px) scale(${1+.22*far},${1-.1*far})`,offset:.42},{transform:`translateX(${-d*.02}px) scale(${1-.02*far},${1+.05*far})`,offset:.8},{transform:'none'}],{duration:260+160*far,easing:'cubic-bezier(.3,.7,.3,1)'});a.id='go';if(far>.3){l.dataset.up='';a.finished.then(()=>{if(!hold)l.removeAttribute('data-up')}).catch(()=>{})}};
 const home=go=>to(act(),go);
 if(mq('(hover:hover)')){nav.addEventListener('pointerover',e=>{const a=e.target.closest('a,button');if(a&&a!==cur&&e.pointerType==='mouse'&&!hold)to(a)});nav.addEventListener('pointerleave',()=>{if(!hold)home()})}
 new MutationObserver(()=>{if(!hold)home()}).observe(nav,{attributes:true,subtree:true,attributeFilter:['data-on','aria-expanded']});let ready=false;new ResizeObserver(()=>{if(ready&&!hold)home(false);ready=true}).observe(nav);
 addEventListener('pagehide',()=>{if(l.hasAttribute('data-v'))mem(key,JSON.stringify(box()))});
 home();
 if(!nav.hasAttribute('data-drag'))return;let x0=null,skip=false;const near=x=>its().reduce((a,b)=>{const d=e=>{const r=e.getBoundingClientRect();return Math.abs(r.left+r.width/2-x)};return d(b)<d(a)?b:a});
 nav.addEventListener('pointerdown',e=>{if(!e.button)x0=e.clientX;skip=false});
 nav.addEventListener('pointermove',e=>{if(x0===null)return;if(!hold){if(Math.abs(e.clientX-x0)<9)return;hold=true;nav.setPointerCapture(e.pointerId);l.dataset.up='';if(!cur)to(near(e.clientX),false)}
  const n=nav.getBoundingClientRect(),w=l.offsetWidth,p=6;l.getAnimations().forEach(a=>a.id==='go'&&a.cancel());l.style.left=Math.max(p,Math.min(n.width-w-p,e.clientX-n.left-w/2))+'px';const k=near(e.clientX);its().forEach(i=>i.toggleAttribute('data-near',i===k))});
 const end=e=>{if(x0===null)return;x0=null;if(!hold)return;hold=false;skip=true;l.removeAttribute('data-up');its().forEach(i=>i.removeAttribute('data-near'));if(e.type==='pointercancel')return home();const a=near(e.clientX);to(a);if(a!==act())a.click()};
 nav.addEventListener('pointerup',end);nav.addEventListener('pointercancel',end);nav.addEventListener('dragstart',e=>e.preventDefault());
 nav.addEventListener('click',e=>{if(skip&&e.isTrusted){e.preventDefault();e.stopPropagation();skip=false}},true)}
/* بالموبايل: حقل البحث ينسحب من تنزل ويرجع من تصعد، حتى الشاشة تبقى للبضاعة */
let y0=scrollY;addEventListener('scroll',()=>{const y=scrollY,d=y-y0;if(Math.abs(d)<8)return;root.toggleAttribute('data-down',d>0&&y>140);y0=y},{passive:true});
/* جهاز ضعيف: إذا السكرول نزل عن 40 لقطة بالثانية، يبقى الضباب ويروح الانكسار */
const lite=()=>{bend=false;mem('tsh_lite','1');all.forEach(drop);document.querySelectorAll('.lens').forEach(drop)};
if(bend){let run=false,fine=0;const go=()=>{if(run)return;run=true;let t=performance.now();const d=[],f=n=>{d.push(n-t);t=n;if(d.length<32)return requestAnimationFrame(f);run=false;d.sort((a,b)=>a-b);if(d[16]>24){lite();removeEventListener('scroll',go)}else if(++fine>3)removeEventListener('scroll',go)};requestAnimationFrame(f)};addEventListener('scroll',go,{passive:true});if(document.querySelector('video'))setTimeout(go,1800)}
glass();document.querySelectorAll('[data-lens]').forEach(lens);
const app=document.getElementById('app');if(app)new MutationObserver(()=>glass(app)).observe(app,{childList:true});
