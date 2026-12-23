// الواجهة: حوش وبحث، إعلانات، شارع المحلات، أماكن، أقسام، معرض، أسعار، صوّر فراغك
import {S,$,$$,esc,fmt,money,ic,items,shop,shops,same,src,ads,tmpMedia,reduce} from './core.js';
import {street,places,shelves,sbox,tries} from './pages.js';
const low=im=>items().filter(x=>x.im===im).sort((a,b)=>a.p-b.p)[0];
const MATS=[['brick','طابوق جفقيم','للجدران'],['stone','حجر واجهات','للجدران'],['marble_mosul','مرمر موصلي','للأرضية'],['marble_beige','مرمر بيج','للأرضية'],['terrazzo','تيرازو','للأرضية'],['glaze','قاشاني','للإيوان والبركة']];
const SHOW=[{k:'coffeebar',bg:'#3a1d17',rot:.4,n:'كاونتر قهوة كامل'},{k:'sofa',bg:'#5b3420',rot:.35,cols:['#e3ddd0','#7a2f22','#2c4a48','#24303c'],n:'قنفة بلون مكانك'},{k:'barber',bg:'#33232d',rot:.5,n:'كرسي حلاقة'},{k:'desk',bg:'#1a2f3a',rot:.4,n:'ميز شغل كامل'}];
const BA=[['cafe','كافيه'],['room','غرفة'],['store','محل'],['salon','صالون'],['roof','سطح']];
/* ترتيب الشارع بالواجهة: تنويع بين البيت والمشاريع */
const ORD=['s12','s1','s9','s13','s3','s15','s10','s14'];
const media=a=>{const u=a.url||tmpMedia[a.id];if(a.v||a.kind==='video'&&u)return `<video muted loop playsinline preload="none" ${a.v?`poster="vid/${a.v}.webp"`:''} data-src="${esc(a.v?`vid/${a.v}.mp4`:u)}"></video>`;return `<img src="${esc(u||a.i||'img/s/living.webp')}" alt="" loading="lazy">`};
const vAds=()=>{const A=ads().filter(a=>a.on&&(!S.hide||shop(a.s)));return A.length?`<div class="track" id="adt" tabindex="0">${A.map(a=>`<a class="ad" href="#${esc(a.go)}" style="--c:${a.c}">${media(a)}<div><small>إعلان ${esc(shop(a.s)?.name||'السوق')}</small><h3>${esc(a.t)}</h3><span class="btn lt">شوفها</span></div></a>`).join('')}</div><div class="actl"><button data-adp aria-label="السابق">${ic('next')}</button><div class="dots">${A.map((a,i)=>`<button data-adi="${i}" aria-label="إعلان ${i+1}"></button>`).join('')}</div><button data-adn aria-label="التالي">${ic('prev')}</button><button data-adpl aria-label="إيقاف الحركة">${ic('pause')}</button></div>`:''};
const vStreet=()=>`${street(ORD.map(i=>shop(i)).filter(Boolean).concat(shops().filter(s=>!ORD.includes(s.id))).slice(0,8))}`;
const vDeals=()=>{const seen=new Set,deals=items().filter(x=>{const c=same(x);if(c.length<2||c[0].id!==x.id||seen.has(x.im))return false;seen.add(x.im);return c.at(-1).p>x.p}).map(x=>({x,hi:same(x).at(-1).p})).sort((a,b)=>(b.hi-b.x.p)/b.hi-(a.hi-a.x.p)/a.hi).slice(0,4);return `${deals.map(d=>`<a href="#item-${d.x.id}"><span class="pxi"><img src="${esc(src(d.x))}" alt="" loading="lazy" width="160" height="160"></span><h3>${esc(d.x.n)}</h3><p class="px1">${money(d.x.p)}<small>${esc(d.x.shop.name)}</small></p><p class="px2"><s>${fmt(d.hi)}</s><small>أغلى محل</small></p></a>`).join('')}`};
/* محلات حقيقية وصلت بعد ما انفتحت الصفحة */
export function refreshShops(){const a=$('#hst'),b=$('.pxl');if(a)a.innerHTML=vStreet();if(b){b.innerHTML=vDeals();b.closest('section').hidden=!b.children.length}}
export function vHome(){
 return `<section class="hx" id="hx"><div class="hxs"><div class="hxc" id="wall" aria-hidden="true"></div>
 <div class="hxt"><h1><span class="l"><span>مكانك يخلص صح</span></span></h1>${sbox('hq')}${tries()}</div>
 <div class="mat"><div class="mata"><div class="mats" role="radiogroup" aria-label="مواد الحوش">${MATS.map(([k,n,w])=>`<button role="radio" aria-checked="false" data-mat="${k}" aria-label="${n}، ${w}"><img src="img/x/${k}.webp" alt="" width="64" height="80"></button>`).join('')}</div><div class="matp" id="matp" aria-live="polite"><span>اختار مادة وشوفها بالحوش</span></div></div><button class="ngt" id="ngt" aria-pressed="false" hidden>${ic('moon')}<span>شوفه بالليل</span></button></div></div></section>
 <section class="ads" id="ads" aria-roledescription="carousel" aria-label="إعلانات المحلات">${vAds()}</section>
 <section class="bz hst" id="shops"><header class="bzh"><h2>شارع المحلات</h2><a class="btn ln" href="#shops">كل المحلات</a></header><div id="hst">${vStreet()}</div></section>
 <section class="hp"><h2>شنو تجهّز؟</h2>${places()}</section>
 <section class="hd2"><header class="hd"><h2>الأقسام</h2></header>${shelves()}</section>
 <section class="show" id="show" style="--n:${SHOW.length}"><div class="shs"><div class="shc" id="ring" aria-hidden="true"></div><div class="sht">${SHOW.map((q,i)=>{const x=low(q.k);return `<article data-i="${i}" ${i?'':'data-on'}><h2>${q.n}</h2>${x?`<p class="spr">${money(x.p)}</p><p>${esc(x.shop.name)}، ${esc(x.shop.area)}</p>`:''}${q.cols?`<div class="sws" role="group" aria-label="اللون">${q.cols.map((c,j)=>`<button data-col="${c}" style="--c:${c}" aria-pressed="${!j}" aria-label="لون ${j+1}"></button>`).join('')}</div>`:''}<div class="row">${x?`<button class="btn lt" data-add="${x.id}">أضف للسلة</button><a class="btn gh" href="#item-${x.id}">التفاصيل</a>`:'<a class="btn lt" href="#depts">شوف الأقسام</a>'}</div></article>`}).join('')}</div><div class="shn" role="group" aria-label="القطع">${SHOW.map((q,i)=>`<button data-si="${i}" ${i?'':'aria-current="true"'} aria-label="${q.n}"><i></i></button>`).join('')}</div></div></section>
 <section class="pxs" ${vDeals()?'':'hidden'}><h2>نفس المادة، سعرين</h2><div class="pxl">${vDeals()}</div></section>
 <section class="ba"><div class="cmp" id="cmp" style="--x:50%"><img src="img/e/cafe_after.webp" alt="بعد التصميم" loading="lazy"><img class="bf" src="img/e/cafe.webp" alt="قبل التصميم" loading="lazy"><i></i><input type="range" id="cmpr" min="0" max="100" value="50" aria-label="قارن قبل وبعد"></div><div class="batxt"><h2>صوّر الفراغ، وشوفه جاهز</h2><div class="tabs" role="tablist">${BA.map(([k,n],i)=>`<button role="tab" data-ba="${k}" aria-selected="${!i}">${n}</button>`).join('')}</div><a class="btn" href="#studio">${ic('cam')}ابدأ بصورتك</a></div></section>`}

let off=[],T=0,vt=0;
export function leaveHome(){document.body.classList.remove('solid');off.forEach(f=>{try{f()}catch{}});off=[];clearInterval(T);cancelAnimationFrame(vt)}
const script=u=>new Promise((y,n)=>{const s=document.createElement('script');s.src=u;s.onload=y;s.onerror=n;document.head.append(s)});
let gs=null;const motion=()=>gs??=script('lib/gsap.min.js').then(()=>script('lib/ScrollTrigger.min.js')).then(()=>{gsap.registerPlugin(ScrollTrigger);ScrollTrigger.config({ignoreMobileResize:true});return gsap});
const near=(el,f,m='900px')=>{const o=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){o.disconnect();f()}},{rootMargin:m});o.observe(el);off.push(()=>o.disconnect())};
const bgOf=()=>getComputedStyle(document.body).backgroundColor;
export function refreshAds(){const s=$('#ads');if(s){s.innerHTML=vAds();slider()}}
export function afterHome(){leaveHome();const root=$('#hx');hero(root);show();slider();compare();
 if(!reduce)motion().then(g=>{if(!root.isConnected)return;const c=g.context(()=>scenes(g));off.push(()=>c.revert());document.fonts?.ready.then(()=>ScrollTrigger.refresh())}).catch(e=>console.warn(e))}

function scenes(g){
 g.from('.hxt .l>span',{yPercent:110,duration:1.6,ease:'expo.out',delay:.35});g.from('.mat',{opacity:0,duration:1.4,delay:1});
 g.fromTo('.cmp',{clipPath:'inset(12% 14% 12% 14%)'},{clipPath:'inset(0% 0% 0% 0%)',ease:'none',scrollTrigger:{trigger:'.cmp',start:'top 92%',end:'top 22%',scrub:.6}});
 g.from('.shw',{yPercent:10,duration:1.1,ease:'expo.out',stagger:.07,scrollTrigger:{trigger:'.hst .street',start:'top 85%'}});
}
/* تقدّم السكرول داخل قسم طويل لاصق */
const track=(el,f)=>{const g=()=>{const b=el.getBoundingClientRect(),n=b.height-innerHeight;f(n>0?Math.max(0,Math.min(1,-b.top/n)):0)};let q=0;const h=()=>{if(!q)q=requestAnimationFrame(()=>{q=0;g()})};addEventListener('scroll',h,{passive:true});addEventListener('resize',h);off.push(()=>{removeEventListener('scroll',h);removeEventListener('resize',h);cancelAnimationFrame(q)});g()};
async function hero(root){
 let W=null;const setP=t=>{root.style.setProperty('--t',t.toFixed(3));root.toggleAttribute('data-in',t>.12);document.body.classList.toggle('solid',t>.62);if(W)W.t=t};track(root,reduce?()=>document.body.classList.toggle('solid',scrollY>innerHeight*.6):setP);
 const show=k=>{const x=low(k);$$('[data-mat]').forEach(b=>b.setAttribute('aria-checked',b.dataset.mat===k));$('#matp').innerHTML=!x?`<span>${MATS.find(q=>q[0]===k)[1]}</span>`:`<a href="#item-${x.id}"><span>${esc(x.n)}، ${MATS.find(q=>q[0]===k)[2]}</span>${money(x.p)}<small>/ ${esc(x.u)}</small></a><button data-add="${x.id}" aria-label="أضف ${esc(x.n)} لبيتك">${ic('plus')}</button>`};
 $('#ngt').onclick=e=>{const b=e.currentTarget,v=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',v);b.innerHTML=ic(v?'sun':'moon')+`<span>${v?'رجّعه للعصر':'شوفه بالليل'}</span>`;if(W)reduce?W.snap(v):W.night=v};
 $('.mats').onclick=e=>{const b=e.target.closest('[data-mat]');if(!b)return;show(b.dataset.mat);W?.pick(b.dataset.mat)};
 $('.mats').onkeydown=e=>{const d={ArrowLeft:1,ArrowDown:1,ArrowRight:-1,ArrowUp:-1}[e.key];if(!d)return;e.preventDefault();const l=$$('[data-mat]'),n=l[(l.indexOf(document.activeElement)+d+l.length)%l.length];n.focus();n.click()};
 try{const m=await import('./court.js');if(!root.isConnected)return;const w=await m.court($('#wall'),{bg:bgOf()});if(!root.isConnected){w.kill();return}W=w;const mq=new MutationObserver(()=>W.bg=bgOf());mq.observe(document.documentElement,{attributes:true});off.push(()=>{mq.disconnect();w.kill()});
  if(reduce)w.still();else{setP(+root.style.getPropertyValue('--t')||0)}$('#wall').classList.add('on');$('#ngt').hidden=false}catch(e){console.warn(e);$('#wall').classList.add('no')}}
function show(){const s=$('#show'),L=$$('.sht article'),N=SHOW.length;let G=null,cur=0,P=0;const set=i=>{if(i===cur)return;cur=i;L.forEach((a,j)=>a.toggleAttribute('data-on',j===i));$$('[data-si]').forEach((b,j)=>j===i?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))};
 const paint=p=>{P=p;if(G)G.p=p;if(!G)s.style.setProperty('--bg',SHOW[Math.round(p)].bg);set(Math.round(p))};paint(0);
 /* كل قطعة توقف شوي بالنص قبل ما يدور القرص للي بعدها */
 const hold=v=>{const x=v*(N-1),a=Math.floor(x),f=x-a,u=Math.max(0,Math.min(1,(f-.22)/.56));return a+u*u*(3-2*u)};
 const picked=new Set,col=(i,c)=>{G?.color(i,c);$$('[data-col]',L[i]).forEach(b=>b.setAttribute('aria-pressed',b.dataset.col===c))};
 if(!reduce)track(s,v=>{paint(hold(v));SHOW.forEach((q,i)=>{if(!q.cols||picked.has(i)||i!==cur)return;const w=i?q.cols[Math.max(0,Math.min(q.cols.length-1,Math.floor((v*(N-1)-i+.5)*q.cols.length)))]:q.cols[Math.min(q.cols.length-1,Math.floor(v*(N-1)/.5*q.cols.length))];if(w!==q._c){q._c=w;col(i,w)}})});
 s.onclick=e=>{const c=e.target.closest('[data-col]'),n=e.target.closest('[data-si]');if(c){const i=+c.closest('article').dataset.i;picked.add(i);col(i,c.dataset.col)}if(n){const i=+n.dataset.si;if(reduce){paint(i);G?.jump(i)}else scrollTo({top:s.offsetTop+(s.offsetHeight-innerHeight)*i/(N-1),behavior:'smooth'})}};
 near(s,async()=>{try{const{ring}=await import('./ring.js');if(!s.isConnected)return;G=await ring($('#ring'),SHOW);off.push(()=>G.kill());G.jump(P);await G.ready;$('#ring').classList.add('on')}catch(e){console.warn(e)}},'1400px')}
function slider(){const t=$('#adt');clearInterval(T);if(!t)return;const S_=()=>[...t.children],go=i=>{const n=S_().length,c=S_()[(i+n)%n];t.scrollTo({left:c.offsetLeft-(t.clientWidth-c.clientWidth)/2,behavior:reduce?'auto':'smooth'})};let cur=0,play=!reduce;
 const set=i=>{cur=i;$$('.dots button').forEach((b,j)=>b.toggleAttribute('data-on',j===i));S_().forEach((s,j)=>{const m=$('video',s);if(!m)return;if(j===i){if(!m.src)m.src=m.dataset.src;if(play)m.play().catch(()=>{})}else m.pause()})};
 const o=new IntersectionObserver(e=>e.forEach(x=>{if(x.isIntersecting)set(S_().indexOf(x.target))}),{root:t,threshold:.6});near(t,()=>S_().forEach(s=>o.observe(s)),'300px');off.push(()=>o.disconnect());
 const tick=()=>{clearInterval(T);if(play)T=setInterval(()=>{if(!t.isConnected)return clearInterval(T);const b=t.getBoundingClientRect();if(!document.hidden&&b.bottom>0&&b.top<innerHeight&&!t.matches(':hover,:focus-within'))go(cur+1)},6500)};tick();
 $('.actl').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('adn'in b.dataset)go(cur+1);else if('adp'in b.dataset)go(cur-1);else if(b.dataset.adi)go(+b.dataset.adi);else{play=!play;b.innerHTML=ic(play?'pause':'play');b.setAttribute('aria-label',play?'إيقاف الحركة':'تشغيل الحركة');set(cur);if(!play)$$('video',t).forEach(m=>m.pause())}tick()};
 t.onkeydown=e=>{if(e.key==='ArrowLeft'){e.preventDefault();go(cur+1)}if(e.key==='ArrowRight'){e.preventDefault();go(cur-1)}}}
function compare(){const c=$('#cmp'),r=$('#cmpr');r.oninput=()=>c.style.setProperty('--x',r.value+'%');
 const sweep=()=>{if(reduce)return;const t0=performance.now();cancelAnimationFrame(vt);const f=n=>{const u=Math.min(1,(n-t0)/1800),x=50+42*Math.sin(u*Math.PI*2)*(1-u*.3);r.value=x;c.style.setProperty('--x',x+'%');if(u<1&&c.isConnected)vt=requestAnimationFrame(f)};vt=requestAnimationFrame(f)};
 $('.ba .tabs').onclick=e=>{const b=e.target.closest('[data-ba]');if(!b)return;$$('[data-ba]').forEach(x=>x.setAttribute('aria-selected',x===b));const[a,f]=$$('img',c);a.src=`img/e/${b.dataset.ba}_after.webp`;f.src=`img/e/${b.dataset.ba}.webp`;sweep()};near(c,sweep,'-30% 0px');r.onpointerdown=()=>cancelAnimationFrame(vt)}
