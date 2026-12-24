// المتجر: غرفة كل قطعة بيها للبيع، أقسام مرتبة، قطع مختارة، إعلانات، أماكن
import {S,$,$$,esc,ic,items,item,shop,pins,pop,ads,card,tmpMedia,reduce} from './core.js';
import {places,groups,sbox,tries} from './pages.js';
const low=im=>items().filter(x=>x.im===im).sort((a,b)=>a.p-b.p)[0];
/* مكان كل قطعة بلقطة الغرفة: العريضة، والطولية للموبايل */
const PIN=[['globe','.505,.17','.5,.31'],['sofa2','.6,.63','.62,.6'],['coffee2','.47,.72','.5,.64'],['lounge','.865,.62',''],['plant2','.165,.66',''],['frame','.915,.365',''],['side2','.29,.72','.12,.62'],['parq_herring','.24,.93','.3,.86']];
const PICK=['sofa3','chand','lounge','coffee2','arm3','vase2','barber2','gset','cconsole','lantern2'];
const media=a=>{const u=a.url||tmpMedia[a.id];if(a.kind==='video'&&u)return `<video muted loop playsinline preload="none" data-src="${esc(u)}"></video>`;return `<img src="${esc(u||a.i||'img/s/living.webp')}" alt="" loading="lazy">`};
const vAds=()=>{const A=ads().filter(a=>a.on&&(!S.hide||shop(a.s)));return A.length?`<div class="track" id="adt" tabindex="0">${A.map(a=>`<a class="ad" href="#${esc(a.go)}" style="--c:${a.c}">${media(a)}<div><small>إعلان ${esc(shop(a.s)?.name||'السوق')}</small><h3>${esc(a.t)}</h3><span class="btn lt">شوفها</span></div></a>`).join('')}</div><div class="actl"><button data-adp aria-label="السابق">${ic('next')}</button><div class="dots">${A.map((a,i)=>`<button data-adi="${i}" aria-label="إعلان ${i+1}"></button>`).join('')}</div><button data-adn aria-label="التالي">${ic('prev')}</button><button data-adpl aria-label="إيقاف الحركة">${ic('pause')}</button></div>`:''};
const vPick=()=>PICK.map(low).filter(Boolean).slice(0,10).map(x=>card(x)).join('');
export function refreshShops(){const a=$('#pk');if(a)a.innerHTML=vPick()}
export function vHome(){
 return `<section class="hx" id="hx"><picture><source media="(max-aspect-ratio:9/10)" srcset="img/c/p/last.webp"><img id="hxi" src="img/c/w/last.webp" alt="غرفة معيشة بالليل: جدار شرائح جوز، قنفة كلاسيك، ميز مرمر وكرات إنارة" width="1200" height="675" fetchpriority="high"></picture><div class="hxp">${PIN.map(([k,a,b],i)=>{const x=low(k);return x?`<button class="spot" data-pin="${esc(x.id)}" data-a="${a}" data-b="${b}" style="--d:${900+i*130}ms" aria-label="${esc(x.n)}"></button>`:''}).join('')}</div>
 <div class="hxt"><h1><span class="l"><span>كل شي بهالغرفة للبيع</span></span></h1>${sbox('hq')}${tries()}</div></section>
 <section class="wrap gxw"><header class="hd"><h2>الأقسام</h2><a href="#depts">كلها</a></header>${groups(true)}</section>
 <section class="wrap pkw"><header class="hd"><h2>قطع مختارة</h2></header><div class="grid" id="pk">${vPick()}</div></section>
 <section class="ads" id="ads" aria-roledescription="carousel" aria-label="إعلانات المحلات">${vAds()}</section>
 <section class="hp"><h2>شنو تجهّز؟</h2>${places()}</section>`}

let off=[],T=0;
export function leaveHome(){document.body.classList.remove('solid');off.forEach(f=>{try{f()}catch{}});off=[];clearInterval(T)}
const script=u=>new Promise((y,n)=>{const s=document.createElement('script');s.src=u;s.onload=y;s.onerror=n;document.head.append(s)});
let gs=null;const motion=()=>gs??=script('lib/gsap.min.js').then(()=>script('lib/ScrollTrigger.min.js')).then(()=>{gsap.registerPlugin(ScrollTrigger);ScrollTrigger.config({ignoreMobileResize:true});return gsap});
const near=(el,f,m='900px')=>{const o=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){o.disconnect();f()}},{rootMargin:m});o.observe(el);off.push(()=>o.disconnect())};
export function refreshAds(){const s=$('#ads');if(s){s.innerHTML=vAds();slider()}}
export function afterHome(){leaveHome();const root=$('#hx');hero(root);slider();
 if(!reduce)motion().then(g=>{if(!root.isConnected)return;const c=g.context(()=>scenes(g));off.push(()=>c.revert());document.fonts?.ready.then(()=>ScrollTrigger.refresh())}).catch(e=>console.warn(e))}

function scenes(g){
 g.from('.hxt .l>span',{yPercent:110,duration:1.6,ease:'expo.out',delay:.35});g.from('.hxt>:not(h1)',{opacity:0,y:18,duration:1.1,stagger:.12,delay:.9,ease:'power3.out',clearProps:'all'});g.fromTo('#hxi',{scale:1.12},{scale:1,duration:2.6,ease:'expo.out'});
 g.fromTo('.hx picture',{yPercent:0},{yPercent:14,ease:'none',scrollTrigger:{trigger:'.hx',start:'top top',end:'bottom top',scrub:true}});
 g.from('.gx li',{opacity:0,y:26,duration:.9,ease:'expo.out',stagger:.07,clearProps:'all',scrollTrigger:{trigger:'.gx',start:'top 82%'}});g.from('.plc a',{yPercent:14,opacity:0,duration:1.1,ease:'expo.out',stagger:.06,clearProps:'all',scrollTrigger:{trigger:'.plc',start:'top 86%'}});
}
/* تقدّم السكرول داخل قسم طويل لاصق */
const track=(el,f)=>{const g=()=>{const b=el.getBoundingClientRect(),n=b.height-innerHeight;f(n>0?Math.max(0,Math.min(1,-b.top/n)):0)};let q=0;const h=()=>{if(!q)q=requestAnimationFrame(()=>{q=0;g()})};addEventListener('scroll',h,{passive:true});addEventListener('resize',h);off.push(()=>{removeEventListener('scroll',h);removeEventListener('resize',h);cancelAnimationFrame(q)});g()};
function hero(root){const box=$('.hxp'),im=$('#hxi'),mq=matchMedia('(max-aspect-ratio:9/10)');track(root,()=>document.body.classList.toggle('solid',scrollY>root.offsetHeight-90));
 const lay=()=>$$('[data-pin]',box).forEach(b=>{const v=mq.matches?b.dataset.b:b.dataset.a;v?b.dataset.xy=v:(delete b.dataset.xy,b.hidden=true)});lay();mq.addEventListener('change',lay);
 const txt=$('.hxt');off.push(()=>mq.removeEventListener('change',lay),pins(box,im,(x,y)=>{const a=box.getBoundingClientRect(),t=txt.getBoundingClientRect();return y<84||y>t.top-a.top-34&&x>t.left-a.left-30&&x<t.right-a.left+30}));
 root.onclick=e=>{const b=e.target.closest('[data-pin]');if(e.target.closest('.pop'))return;$$('.pop',root).forEach(p=>p.remove());if(b)pop(box,b,item(b.dataset.pin))}}
function slider(){const t=$('#adt');clearInterval(T);if(!t)return;const S_=()=>[...t.children],go=i=>{const n=S_().length,c=S_()[(i+n)%n];t.scrollTo({left:c.offsetLeft-(t.clientWidth-c.clientWidth)/2,behavior:reduce?'auto':'smooth'})};let cur=0,play=!reduce;
 const set=i=>{cur=i;$$('.dots button').forEach((b,j)=>b.toggleAttribute('data-on',j===i));S_().forEach((s,j)=>{const m=$('video',s);if(!m)return;if(j===i){if(!m.src)m.src=m.dataset.src;if(play)m.play().catch(()=>{})}else m.pause()})};
 const o=new IntersectionObserver(e=>e.forEach(x=>{if(x.isIntersecting)set(S_().indexOf(x.target))}),{root:t,threshold:.6});near(t,()=>S_().forEach(s=>o.observe(s)),'300px');off.push(()=>o.disconnect());
 const tick=()=>{clearInterval(T);if(play)T=setInterval(()=>{if(!t.isConnected)return clearInterval(T);const b=t.getBoundingClientRect();if(!document.hidden&&b.bottom>0&&b.top<innerHeight&&!t.matches(':hover,:focus-within'))go(cur+1)},6500)};tick();
 $('.actl').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('adn'in b.dataset)go(cur+1);else if('adp'in b.dataset)go(cur-1);else if(b.dataset.adi)go(+b.dataset.adi);else{play=!play;b.innerHTML=ic(play?'pause':'play');b.setAttribute('aria-label',play?'إيقاف الحركة':'تشغيل الحركة');set(cur);if(!play)$$('video',t).forEach(m=>m.pause())}tick()};
 t.onkeydown=e=>{if(e.key==='ArrowLeft'){e.preventDefault();go(cur+1)}if(e.key==='ArrowRight'){e.preventDefault();go(cur-1)}}}
