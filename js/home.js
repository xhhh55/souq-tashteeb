// الواجهة: صورة الحوش وبحث، إعلانات، شارع المحلات، أماكن، أقسام، معرض، أسعار، صوّر فراغك
import {S,$,$$,esc,fmt,money,ic,items,shop,shops,same,src,item,pins,pop,ads,tmpMedia,reduce} from './core.js';
import {street,places,shelves,sbox,tries} from './pages.js';
const low=im=>items().filter(x=>x.im===im).sort((a,b)=>a.p-b.p)[0];
/* قطع مبينة بصورة الحوش: مكانها على الصورة العريضة، والطولية للموبايل */
const PIN=[['glaze','.655,.262','.63,.47'],['brick','.47,.42','.86,.3'],['wallight','.482,.535',''],['palm','.965,.33','.2,.27']];
const SHOW=[['coffeebar','كاونتر قهوة كامل'],['sofa','قنفة ثلاث مقاعد'],['barber','كرسي حلاقة'],['desk','ميز شغل كامل']];
const BA=[['cafe','كافيه'],['room','غرفة'],['store','محل'],['roof','سطح']];
/* ترتيب الشارع بالواجهة: تنويع بين البيت والمشاريع */
const ORD=['s12','s1','s9','s13','s3','s15','s10','s14'];
const media=a=>{const u=a.url||tmpMedia[a.id];if(a.kind==='video'&&u)return `<video muted loop playsinline preload="none" data-src="${esc(u)}"></video>`;return `<img src="${esc(u||a.i||'img/s/living.webp')}" alt="" loading="lazy">`};
const vAds=()=>{const A=ads().filter(a=>a.on&&(!S.hide||shop(a.s)));return A.length?`<div class="track" id="adt" tabindex="0">${A.map(a=>`<a class="ad" href="#${esc(a.go)}" style="--c:${a.c}">${media(a)}<div><small>إعلان ${esc(shop(a.s)?.name||'السوق')}</small><h3>${esc(a.t)}</h3><span class="btn lt">شوفها</span></div></a>`).join('')}</div><div class="actl"><button data-adp aria-label="السابق">${ic('next')}</button><div class="dots">${A.map((a,i)=>`<button data-adi="${i}" aria-label="إعلان ${i+1}"></button>`).join('')}</div><button data-adn aria-label="التالي">${ic('prev')}</button><button data-adpl aria-label="إيقاف الحركة">${ic('pause')}</button></div>`:''};
const vStreet=()=>`${street(ORD.map(i=>shop(i)).filter(Boolean).concat(shops().filter(s=>!ORD.includes(s.id))).slice(0,8))}`;
const vDeals=()=>{const seen=new Set,deals=items().filter(x=>{const c=same(x);if(c.length<2||c[0].id!==x.id||seen.has(x.im))return false;seen.add(x.im);return c.at(-1).p>x.p}).map(x=>({x,hi:same(x).at(-1).p})).sort((a,b)=>(b.hi-b.x.p)/b.hi-(a.hi-a.x.p)/a.hi).slice(0,4);return `${deals.map(d=>`<a href="#item-${d.x.id}"><span class="pxi"><img src="${esc(src(d.x))}" alt="" loading="lazy" width="160" height="160"></span><h3>${esc(d.x.n)}</h3><p class="px1">${money(d.x.p)}<small>${esc(d.x.shop.name)}</small></p><p class="px2"><s>${fmt(d.hi)}</s><small>أغلى محل</small></p></a>`).join('')}`};
/* محلات حقيقية وصلت بعد ما انفتحت الصفحة */
export function refreshShops(){const a=$('#hst'),b=$('.pxl');if(a)a.innerHTML=vStreet();if(b){b.innerHTML=vDeals();b.closest('section').hidden=!b.children.length}}
export function vHome(){
 return `<section class="hx" id="hx"><picture><source media="(max-aspect-ratio:9/10)" srcset="img/h/court-m.webp"><img id="hxi" src="img/h/court.webp" alt="حوش بيت بغدادي: طابوق جفقيم وشناشيل وإيوان قاشاني" width="1536" height="864" fetchpriority="high"></picture><div class="hxp">${PIN.map(([k,a,b],i)=>{const x=low(k);return x?`<button class="spot" data-pin="${x.id}" data-a="${a}" data-b="${b}" style="--d:${900+i*160}ms" aria-label="${esc(x.n)}"></button>`:''}).join('')}</div>
 <div class="hxt"><h1><span class="l"><span>مكانك يخلص صح</span></span></h1>${sbox('hq')}${tries()}</div></section>
 <section class="ads" id="ads" aria-roledescription="carousel" aria-label="إعلانات المحلات">${vAds()}</section>
 <section class="bz hst" id="shops"><header class="bzh"><h2>شارع المحلات</h2><a class="btn ln" href="#shops">كل المحلات</a></header><div id="hst">${vStreet()}</div></section>
 <section class="hp"><h2>شنو تجهّز؟</h2>${places()}</section>
 <section class="hd2"><header class="hd"><h2>الأقسام</h2></header>${shelves()}</section>
 <section class="show" id="show" style="--n:${SHOW.length}"><div class="shs"><div class="shc" aria-hidden="true">${SHOW.map(([k],i)=>`<img src="img/h/w-${k}.webp" alt="" loading="lazy" width="1536" height="864" ${i?'':'data-on'}>`).join('')}</div><div class="sht">${SHOW.map(([k,n],i)=>{const x=low(k);return `<article data-i="${i}" ${i?'':'data-on'}><h2>${n}</h2>${x?`<p class="spr">${money(x.p)}</p><p>${esc(x.shop.name)}، ${esc(x.shop.area)}</p>`:''}<div class="row">${x?`<button class="btn lt" data-add="${x.id}">أضف للسلة</button><a class="btn gh" href="#item-${x.id}">التفاصيل</a>`:'<a class="btn lt" href="#depts">شوف الأقسام</a>'}</div></article>`}).join('')}</div><div class="shn" role="group" aria-label="القطع">${SHOW.map(([,n],i)=>`<button data-si="${i}" ${i?'':'aria-current="true"'} aria-label="${n}"><i></i></button>`).join('')}</div></div></section>
 <section class="pxs" ${vDeals()?'':'hidden'}><h2>نفس المادة، سعرين</h2><div class="pxl">${vDeals()}</div></section>
 <section class="ba"><div class="cmp" id="cmp" style="--x:50%"><img src="img/b/cafe_after.webp" alt="بعد التصميم" loading="lazy"><img class="bf" src="img/b/cafe.webp" alt="قبل التصميم" loading="lazy"><i></i><input type="range" id="cmpr" min="0" max="100" value="50" aria-label="قارن قبل وبعد"></div><div class="batxt"><h2>صوّر الفراغ، وشوفه جاهز</h2><div class="tabs" role="tablist">${BA.map(([k,n],i)=>`<button role="tab" data-ba="${k}" aria-selected="${!i}">${n}</button>`).join('')}</div><a class="btn" href="#studio">${ic('cam')}ابدأ بصورتك</a></div></section>`}

let off=[],T=0,vt=0;
export function leaveHome(){document.body.classList.remove('solid');off.forEach(f=>{try{f()}catch{}});off=[];clearInterval(T);cancelAnimationFrame(vt)}
const script=u=>new Promise((y,n)=>{const s=document.createElement('script');s.src=u;s.onload=y;s.onerror=n;document.head.append(s)});
let gs=null;const motion=()=>gs??=script('lib/gsap.min.js').then(()=>script('lib/ScrollTrigger.min.js')).then(()=>{gsap.registerPlugin(ScrollTrigger);ScrollTrigger.config({ignoreMobileResize:true});return gsap});
const near=(el,f,m='900px')=>{const o=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){o.disconnect();f()}},{rootMargin:m});o.observe(el);off.push(()=>o.disconnect())};
export function refreshAds(){const s=$('#ads');if(s){s.innerHTML=vAds();slider()}}
export function afterHome(){leaveHome();const root=$('#hx');hero(root);show();slider();compare();
 if(!reduce)motion().then(g=>{if(!root.isConnected)return;const c=g.context(()=>scenes(g));off.push(()=>c.revert());document.fonts?.ready.then(()=>ScrollTrigger.refresh())}).catch(e=>console.warn(e))}

function scenes(g){
 g.from('.hxt .l>span',{yPercent:110,duration:1.6,ease:'expo.out',delay:.35});g.from('.hxt>:not(h1)',{opacity:0,y:18,duration:1.1,stagger:.12,delay:.9,ease:'power3.out',clearProps:'all'});g.fromTo('#hxi',{scale:1.12},{scale:1,duration:2.6,ease:'expo.out'});
 g.fromTo('.hx picture',{yPercent:0},{yPercent:14,ease:'none',scrollTrigger:{trigger:'.hx',start:'top top',end:'bottom top',scrub:true}});
 g.fromTo('.cmp',{clipPath:'inset(12% 14% 12% 14%)'},{clipPath:'inset(0% 0% 0% 0%)',ease:'none',scrollTrigger:{trigger:'.cmp',start:'top 92%',end:'top 22%',scrub:.6}});
 g.from('.hst .shw',{yPercent:10,duration:1.1,ease:'expo.out',stagger:.07,scrollTrigger:{trigger:'.hst .street',start:'top 85%'}});
}
/* تقدّم السكرول داخل قسم طويل لاصق */
const track=(el,f)=>{const g=()=>{const b=el.getBoundingClientRect(),n=b.height-innerHeight;f(n>0?Math.max(0,Math.min(1,-b.top/n)):0)};let q=0;const h=()=>{if(!q)q=requestAnimationFrame(()=>{q=0;g()})};addEventListener('scroll',h,{passive:true});addEventListener('resize',h);off.push(()=>{removeEventListener('scroll',h);removeEventListener('resize',h);cancelAnimationFrame(q)});g()};
function hero(root){const box=$('.hxp'),im=$('#hxi'),mq=matchMedia('(max-aspect-ratio:9/10)');track(root,()=>document.body.classList.toggle('solid',scrollY>root.offsetHeight-90));
 const lay=()=>$$('[data-pin]',box).forEach(b=>{const v=mq.matches?b.dataset.b:b.dataset.a;v?b.dataset.xy=v:(delete b.dataset.xy,b.hidden=true)});lay();mq.addEventListener('change',lay);
 const txt=$('.hxt');off.push(()=>mq.removeEventListener('change',lay),pins(box,im,(x,y)=>{const a=box.getBoundingClientRect(),t=txt.getBoundingClientRect();return y<84||y>t.top-a.top-34&&x>t.left-a.left-30&&x<t.right-a.left+30}));
 root.onclick=e=>{const b=e.target.closest('[data-pin]');if(e.target.closest('.pop'))return;$$('.pop',root).forEach(p=>p.remove());if(b)pop(box,b,item(b.dataset.pin))}}
function show(){const s=$('#show'),L=$$('.sht article'),I=$$('.shc img'),N=SHOW.length;let cur=0;const set=i=>{if(i===cur)return;cur=i;[L,I].forEach(l=>l.forEach((a,j)=>a.toggleAttribute('data-on',j===i)));$$('[data-si]').forEach((b,j)=>j===i?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))};
 if(!reduce)track(s,v=>set(Math.min(N-1,Math.floor(v*N))));
 s.onclick=e=>{const n=e.target.closest('[data-si]');if(!n)return;const i=+n.dataset.si;if(reduce)set(i);else scrollTo({top:s.offsetTop+(s.offsetHeight-innerHeight)*(i+.5)/N,behavior:'smooth'})}}
function slider(){const t=$('#adt');clearInterval(T);if(!t)return;const S_=()=>[...t.children],go=i=>{const n=S_().length,c=S_()[(i+n)%n];t.scrollTo({left:c.offsetLeft-(t.clientWidth-c.clientWidth)/2,behavior:reduce?'auto':'smooth'})};let cur=0,play=!reduce;
 const set=i=>{cur=i;$$('.dots button').forEach((b,j)=>b.toggleAttribute('data-on',j===i));S_().forEach((s,j)=>{const m=$('video',s);if(!m)return;if(j===i){if(!m.src)m.src=m.dataset.src;if(play)m.play().catch(()=>{})}else m.pause()})};
 const o=new IntersectionObserver(e=>e.forEach(x=>{if(x.isIntersecting)set(S_().indexOf(x.target))}),{root:t,threshold:.6});near(t,()=>S_().forEach(s=>o.observe(s)),'300px');off.push(()=>o.disconnect());
 const tick=()=>{clearInterval(T);if(play)T=setInterval(()=>{if(!t.isConnected)return clearInterval(T);const b=t.getBoundingClientRect();if(!document.hidden&&b.bottom>0&&b.top<innerHeight&&!t.matches(':hover,:focus-within'))go(cur+1)},6500)};tick();
 $('.actl').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('adn'in b.dataset)go(cur+1);else if('adp'in b.dataset)go(cur-1);else if(b.dataset.adi)go(+b.dataset.adi);else{play=!play;b.innerHTML=ic(play?'pause':'play');b.setAttribute('aria-label',play?'إيقاف الحركة':'تشغيل الحركة');set(cur);if(!play)$$('video',t).forEach(m=>m.pause())}tick()};
 t.onkeydown=e=>{if(e.key==='ArrowLeft'){e.preventDefault();go(cur+1)}if(e.key==='ArrowRight'){e.preventDefault();go(cur-1)}}}
function compare(){const c=$('#cmp'),r=$('#cmpr');r.oninput=()=>c.style.setProperty('--x',r.value+'%');
 const sweep=()=>{if(reduce)return;const t0=performance.now();cancelAnimationFrame(vt);const f=n=>{const u=Math.min(1,(n-t0)/1800),x=50+42*Math.sin(u*Math.PI*2)*(1-u*.3);r.value=x;c.style.setProperty('--x',x+'%');if(u<1&&c.isConnected)vt=requestAnimationFrame(f)};vt=requestAnimationFrame(f)};
 $('.ba .tabs').onclick=e=>{const b=e.target.closest('[data-ba]');if(!b)return;$$('[data-ba]').forEach(x=>x.setAttribute('aria-selected',x===b));const[a,f]=$$('img',c);a.src=`img/b/${b.dataset.ba}_after.webp`;f.src=`img/b/${b.dataset.ba}.webp`;sweep()};near(c,sweep,'-30% 0px');r.onpointerdown=()=>cancelAnimationFrame(vt)}
