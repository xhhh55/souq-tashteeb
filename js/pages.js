// صفحات السوق: الأقسام، الأماكن، المنتج، شارع المحلات، واجهة المحل، البحث، الطلبات
import {SPACES,DEPTS,DIM_,SPOTS,SIGNS,TOPS,LAYS,P3} from './data.js';
import {S,$,$$,esc,fmt,money,ic,items,item,shop,shops,same,src,tint,card,pins,pop,inSpace,reduce,STAGES,SL,cnt,add,guess,sheet,toast,styleOf,saveStyle,uid,IMS} from './core.js';
import {find,TRY} from './find.js';
const K=Object.keys(SPACES);
export const HOMEK=K.filter(k=>!SPACES[k].biz),BIZ=K.filter(k=>SPACES[k].biz);
/* صورة مرة وحدة لكل مادة، حتى ما تتكرر البضاعة بالعرض */
export const uniq=l=>{const s=new Set;return l.filter(x=>{const c=same(x)[0].id;if(s.has(c))return false;s.add(c);return true})};
const crumb=(...l)=>`<nav class="crumb" aria-label="مسار الصفحة"><button data-back>${ic('next')}رجوع</button>${l.map(([h,n])=>h?`<a href="${h}">${n}</a>`:`<span aria-current="page">${n}</span>`).join('')}</nav>`;
export const spaceRail=(on='')=>`<nav class="spaces" aria-label="الأماكن">${(SPACES[on]?.biz?BIZ:HOMEK).map(k=>`<a href="#space-${k}" style="--c:${SPACES[k].c}" ${on===k?'aria-current="page"':''}><img src="img/t/${k}.webp" alt="" width="160" height="110" loading="lazy"><span>${SPACES[k].n}</span></a>`).join('')}</nav>`;

/* ---------- واجهة محل مرسومة: لافتة، سقيفة، فاترينة، باب ---------- */
const SG=k=>k==='plain'||k==='metal'?'none':`url(../img/x/${k}.webp)`;
const goods=s=>s.items.filter(x=>x.im||x.ph);
/* صورة الواجهة ولوين تجي اللافتة بيها */
const FY={s1:15.6,s2:11.7,s3:11.3,s4:11.4,s5:13.4,s6:12.4,s7:10.4,s8:13.6,s9:12.4,s10:12.4,s11:11.8,s12:11.8,s13:11.2,s14:11.2,s15:10.6,s16:10.6,s17:10.4,s18:10.2,s19:10.2,s20:10.2};
const plain=t=>t.sign==='plain'&&t.top==='flat';
export const front=(s,t=styleOf(s))=>FY[s.id]&&s.sample&&plain(t)?`<a class="shw" href="#shop-${esc(s.id)}" style="--y:${FY[s.id]}%"><img src="img/f/${s.id}.webp" alt="" loading="lazy" width="762" height="506"><b>${esc(s.name)}</b><small>${esc(s.area)}</small></a>`:`<a class="shw own" href="#shop-${esc(s.id)}" data-sign="${t.sign}" style="--c:${t.c};--sg:${SG(t.sign)}"><img src="${esc(s.items.find(x=>x.ph)?.ph||`img/s/${t.cov}.webp`)}" alt="" loading="lazy" width="762" height="506"><span class="sg"><b>${esc(s.name)}</b></span><small>${esc(s.area)}</small></a>`;
export const street=l=>`<div class="street">${l.map(s=>front(s)).join('')}</div>`;

/* ---------- شارع المحلات ---------- */
let SF={d:'',q:''};
const GR=[['','الكل'],['mat','مواد البناء',['tiles','marble','plaster','insul','gyps','paint','clad']],['fix','صحيات وكهرباء',['plumb','bath','elec','cool','smart','power','appl']],['fur','أثاث وديكور',['decor','textile','wood','kitchen','kids','art']],['biz','تجهيز مشاريع',['cafe','shopfit','office','salon','gym']],['out','خارجي وألمنيوم',['out','plants','alum']]];
/* المحل ينتمي للمجموعة اللي بيها أغلب بضاعته */
const group=s=>{let b='',m=0;for(const[k,,l]of GR)if(l){const n=s.items.filter(x=>l.includes(x.d)).length;if(n>m){m=n;b=k}}return b};
const shopList=()=>shops().filter(s=>(!SF.d||group(s)===SF.d));
export const vShops=()=>`<section class="bz"><header class="bzh"><h1>شارع المحلات</h1><div class="chips" role="group" aria-label="نوع المحل">${GR.map(([k,n])=>`<button data-g="${k}" aria-pressed="${SF.d===k}">${n}</button>`).join('')}</div></header><div id="stl">${street(shopList())}</div></section>`;
export function afterShops(){$('.bzh .chips').onclick=e=>{const b=e.target.closest('[data-g]');if(!b)return;SF.d=b.dataset.g;$$('[data-g]').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#stl').innerHTML=street(shopList())}}

/* ---------- داخل المحل: كل محل بستايله ---------- */
const rowI=x=>`<article class="rw" style="--t:${tint(x)}"><a href="#item-${esc(x.id)}"><img src="${esc(src(x))}" alt="" loading="lazy" width="160" height="160"></a><h3><a href="#item-${esc(x.id)}">${esc(x.n)}</a></h3><p>${money(x.p)}<small>/ ${esc(x.u)}</small></p><button class="add" data-add="${esc(x.id)}" aria-label="أضف ${esc(x.n)} للسلة">${ic('plus')}</button></article>`;
const goodsOf=(s,t,d='')=>{const l=s.items.filter(x=>!d||x.d===d).map(x=>item(x.id)||{...x,shop:s});return t.lay==='rows'?`<div class="rws">${l.map(rowI).join('')}</div>`:`<div class="grid ${t.lay==='feature'&&l.length>4?'ft':''}">${l.map(x=>card(x)).join('')}</div>`};
let draft=null;
export function vShop(id){const s=shop(id);if(!s)return miss('هذا المحل مو موجود');const t=draft?.id===id?{...styleOf(s),...draft.t}:styleOf(s),ds=[...new Set(s.items.map(x=>x.d))];
 return `<div class="shp${plain(t)?' cl':''}" id="shp" data-top="${t.top}" data-sign="${t.sign}" style="--c:${t.c};--sg:${SG(t.sign)}">${crumb(['#shops','المحلات'],[0,esc(s.name)])}
 <section class="shf"><div class="sg"><h1>${esc(s.name)}</h1></div><span class="tp" aria-hidden="true"><i></i><i></i><i></i></span><img class="cov" src="img/s/${t.cov}.webp" alt="" width="1600" height="900" fetchpriority="high"></section>
 <section class="shi">${t.say?`<p class="say2">${esc(t.say)}</p>`:''}<dl><div><dt>المنطقة</dt><dd>${esc(s.area)||'بغداد'}</dd></div>${s.hours?`<div><dt>الدوام</dt><dd>${esc(s.hours)}</dd></div>`:''}<div><dt>التوصيل</dt><dd>${s.fee?fmt(s.fee)+' د.ع':'مجاني'}</dd></div>${s.min?`<div><dt>أقل طلب</dt><dd>${fmt(s.min)} د.ع</dd></div>`:''}${s.phone?`<div><dt>الهاتف</dt><dd dir="ltr">${s.sample?esc(s.phone):`<a href="tel:${esc(s.phone.replace(/[^\d+]/g,''))}">${esc(s.phone)}</a>`}</dd></div>`:''}</dl>${S.owner?`<button class="btn sm cz" data-cz>${ic('edit')}خصّص الواجهة</button>`:''}</section>
 <section class="wrap shg">${ds.length>1?`<div class="chips fil"><button data-fd="" aria-pressed="true">الكل</button>${ds.map(d=>`<button data-fd="${esc(d)}" aria-pressed="false">${DEPTS[d]}</button>`).join('')}</div>`:''}<div id="sg">${goodsOf(s,t)}</div></section></div>`}
export function afterShop(id,re){const s=shop(id);if(!s)return;const T=()=>draft?.id===id?{...styleOf(s),...draft.t}:styleOf(s);const f=$('.fil');if(f)f.onclick=e=>{const b=e.target.closest('[data-fd]');if(!b)return;$$('[data-fd]').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#sg').innerHTML=goodsOf(s,T(),b.dataset.fd)};
 const c=$('[data-cz]');if(c)c.onclick=()=>custom(s,re)}
/* لوحة التخصيص: كل تغيير يبين مباشرة على الواجهة */
const COL=['#223535','#673a30','#7d663b','#3f3b37','#334d5f','#5a2a22','#24303c','#59404d','#354d31','#8f4f26','#1d3f63','#0e1a26'];
function custom(s,re){$('.czp')?.remove();draft={id:s.id,t:styleOf(s)};const p=document.createElement('aside');p.className='czp';p.setAttribute('aria-label','تخصيص الواجهة');document.body.append(p);
 const opt=(k,o,img)=>Object.entries(o).map(([v,n])=>`<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${draft.t[k]===v}">${img?img(v):''}<span>${n}</span></button>`).join('');
 const draw=()=>{p.innerHTML=`<header><h2>واجهة ${esc(s.name)}</h2><button class="ib" data-cl aria-label="إغلاق">${ic('x')}</button></header><div class="czb"><h3>اللون</h3><div class="czc">${[...new Set([...COL,draft.t.c])].map(c=>`<button type="button" data-k="c" data-v="${c}" style="--c:${c}" aria-pressed="${draft.t.c===c}" aria-label="لون ${c}"></button>`).join('')}<label class="cpk" aria-label="لون ثاني">${ic('plus')}<input type="color" value="${draft.t.c}"></label></div><h3>اللافتة</h3><div class="czi">${opt('sign',SIGNS,v=>v==='plain'||v==='metal'?`<i class="${v}" style="--c:${draft.t.c}"></i>`:`<img src="img/x/${v}.webp" alt="">`)}</div><h3>فوق الواجهة</h3><div class="czt">${opt('top',TOPS)}</div><h3>ترتيب البضاعة</h3><div class="czt">${opt('lay',LAYS)}</div><h3>صورة الغلاف</h3><div class="czi">${opt('cov',Object.fromEntries(K.map(k=>[k,SPACES[k].n])),v=>`<img src="img/t/${v}.webp" alt="">`)}</div><label class="czs">جملة المحل<input id="czs" maxlength="60" value="${esc(draft.t.say)}" placeholder="كل شي للحمام"></label></div><footer><button class="btn" data-sv>احفظ</button><button class="btn gh2" data-rs>رجّع الأصلي</button></footer>`};
 const live=()=>{const y=scrollY;re();scrollTo(0,y)},end=()=>{draft=null;p.remove()};draw();
 p.onclick=async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.k){const y=$('.czb',p).scrollTop;draft.t[d.k]=d.v;draw();$('.czb',p).scrollTop=y;$(`[data-k="${d.k}"][data-v="${CSS.escape(d.v)}"]`,p)?.focus({preventScroll:true});live()}else if('cl'in d){end();live()}else{b.disabled=true;try{await saveStyle(s.id,'rs'in d?null:{...draft.t});end();live();toast('rs'in d?'رجع الأصلي':'انحفظت الواجهة')}catch(x){console.warn(x);b.disabled=false;toast('ما انحفظ، جرّب مرة ثانية')}}};
 p.oninput=e=>{if(e.target.id==='czs'){draft.t.say=e.target.value;live()}else if(e.target.type==='color'){draft.t.c=e.target.value;live()}}}
export const closeCustom=()=>{draft=null;$('.czp')?.remove()};

/* ---------- قسم أو مكان: صفحة قائمة ---------- */
let F={k:'',d:'',sort:'im'};
const sorted=(l,o)=>F.sort==='lo'?l.sort((a,b)=>a.p-b.p):F.sort==='hi'?l.sort((a,b)=>b.p-a.p):o?l.sort((a,b)=>(o.indexOf(a.im)-o.indexOf(b.im))||a.p-b.p):l;
const sortBox='<select id="fsort" aria-label="الترتيب"><option value="im">المقترح</option><option value="lo">الأرخص أولاً</option><option value="hi">الأغلى أولاً</option></select>';
const best=l=>uniq(l).map(x=>same(x)[0]);
const spaceL=k=>sorted(best(items().filter(x=>inSpace(x,k)&&(!F.d||x.d===F.d))),SPACES[k].im);
export function vSpace(k){if(!SPACES[k])return miss();if(F.k!==k)F={k,d:'',sort:'im'};const ds=[...new Set(items().filter(x=>inSpace(x,k)).map(x=>x.d))],z=SPACES[k];
 return `${crumb([z.biz?'#depts':'#house',z.biz?'الأقسام':'غرف البيت'],[0,z.n])}<section class="sp" style="--c:${z.c}"><div class="shot"><img src="img/s/${k}.webp" alt="${z.n}" width="1600" height="900" fetchpriority="high">${Object.entries(SPOTS[k]||{}).filter(([p])=>item(p)).map(([p,q],i)=>`<button class="spot" data-spot="${p}" data-xy="${q}" style="--d:${i*120}ms" aria-label="${esc(item(p).n)}"></button>`).join('')}<h1>${z.n}</h1></div></section>
 ${spaceRail(k)}<section class="wrap"><div class="filt"><div class="chips"><button data-fd="" aria-pressed="${!F.d}">الكل</button>${ds.map(d=>`<button data-fd="${esc(d)}" aria-pressed="${F.d===d}">${DEPTS[d]}</button>`).join('')}</div>${sortBox}</div><div class="grid" id="sg">${spaceL(k).map(x=>card(x,{k})).join('')}</div></section>`}
export function afterSpace(k){if(!SPACES[k])return;const re=()=>{$('#sg').innerHTML=spaceL(k).map(x=>card(x,{k})).join('')};$('#fsort').value=F.sort;$('#fsort').onchange=e=>{F.sort=e.target.value;re()};$('.filt .chips').onclick=e=>{const b=e.target.closest('[data-fd]');if(!b)return;F.d=b.dataset.fd;$$('[data-fd]').forEach(x=>x.setAttribute('aria-pressed',x===b));re()};
 const h=$('.shot');pins(h,$('img',h),(x,y,W,H)=>y>H-110&&x>W-230);h.onclick=e=>{const b=e.target.closest('[data-spot]');if(e.target.closest('.pop'))return;$$('.pop').forEach(p=>p.remove());if(b)pop(h,b,item(b.dataset.spot),k)}}
/* قسم: بضاعته من كل المحلات */
const deptL=d=>sorted(best(items().filter(x=>x.d===d&&(!F.d||x.shop.id===F.d))));
const D3={decor:'lounge',light:'chand',art:'vase2',plants:'plant2',out:'gset',salon:'barber2',office:'ochair',cafe:'espresso',bath:'vanity',plumb:'wc'},dp3=d=>P3.has(D3[d])?D3[d]:P3.has(DIM_[d])?DIM_[d]:'';
/* يحمّل النموذج بعد ما تهدأ الصفحة، وما يحمّله على باقة محدودة */
export const live3=(el,k,z)=>{const go=()=>{if(!el.isConnected)return;import('./studio.js').then(async m=>{const v=document.createElement('div');v.className='v3';el.append(v);await m.viewer(v,k,z);if(el.isConnected)el.classList.add('on3')}).catch(e=>console.warn(e))};if(navigator.connection?.saveData)return;const o=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){o.disconnect();(globalThis.requestIdleCallback||setTimeout)(go,{timeout:1500})}});o.observe(el)};
export function vDept(d){if(!DEPTS[d])return miss();if(F.k!=='d'+d)F={k:'d'+d,d:'',sort:'im'};const all=items().filter(x=>x.d===d),sh=[...new Map(all.map(x=>[x.shop.id,x.shop])).values()];
 return `${crumb(['#depts','الأقسام'],[0,DEPTS[d]])}<section class="dph"><h1>${DEPTS[d]}</h1><div class="dpv"${dp3(d)?` data-live3="${dp3(d)}"`:''}><img src="img/g/${DIM_[d]}.webp" alt="" width="560" height="560"></div></section><nav class="dpn" aria-label="الأقسام">${Object.entries(DEPTS).map(([k,n])=>`<a href="#dept-${k}" ${k===d?'aria-current="page"':''}>${n}</a>`).join('')}</nav>
 <section class="wrap"><div class="filt"><div class="chips">${sh.length>1?`<button data-fd="" aria-pressed="true">كل المحلات</button>${sh.map(s=>`<button data-fd="${esc(s.id)}" aria-pressed="false">${esc(s.name)}</button>`).join('')}`:`<span class="mut">${esc(sh[0]?.name||'')}</span>`}</div>${sortBox}</div><div class="grid" id="sg">${deptL(d).map(x=>card(x)).join('')}</div></section>`}
export function afterDept(d){if(!DEPTS[d])return;const l3=$('[data-live3]');if(l3)live3(l3,l3.dataset.live3,1.25);const re=()=>{$('#sg').innerHTML=(F.d?sorted(items().filter(x=>x.d===d&&x.shop.id===F.d)):deptL(d)).map(x=>card(x)).join('')};$('#fsort').value=F.sort;$('#fsort').onchange=e=>{F.sort=e.target.value;re()};F.d='';$('.filt .chips').onclick=e=>{const b=e.target.closest('[data-fd]');if(!b)return;F.d=b.dataset.fd;$$('[data-fd]').forEach(x=>x.setAttribute('aria-pressed',x===b));re()};const n=$('.dpn'),w=$('[aria-current]',n);if(w){const a=n.getBoundingClientRect(),q=w.getBoundingClientRect();n.scrollLeft+=q.left+q.width/2-a.left-a.width/2}}
/* كل الأقسام: صورة لكل قسم */
export const places=()=>`<nav class="plc" aria-label="شنو تجهّز">${['house',...BIZ].map(k=>`<a href="#${k==='house'?'house':'space-'+k}"><img src="img/s/${k==='house'?'living':k}.webp" alt="" loading="lazy" width="1600" height="900"><b>${k==='house'?'بيت':SPACES[k].n}</b></a>`).join('')}</nav>`;
/* الأقسام مرتبة بخمس مجموعات. قصير: صف لكل مجموعة. كامل: بطاقات تحت كل عنوان */
const GI={mat:'glaze',fix:'faucet_brass',fur:'lounge',biz:'espresso',out:'gset'};
const gimg=(k,l)=>IMS.has(GI[k])?GI[k]:DIM_[l[0]];
export const groups=short=>short?`<ul class="gx">${GR.slice(1).map(([k,n,l])=>`<li><a class="gxh" href="#depts-${k}"><h3>${n}</h3></a><p>${l.map(d=>`<a href="#dept-${d}">${DEPTS[d]}</a>`).join('')}</p><img src="img/p/${gimg(k,l)}.webp" alt="" loading="lazy" width="480" height="480"></li>`).join('')}</ul>`:GR.slice(1).map(([k,n,l])=>`<section class="gs" id="g-${k}"><h2>${n}</h2><div class="shv" style="--n:${l.length}">${l.map(d=>`<a href="#dept-${d}"><img src="img/g/${DIM_[d]}.webp" alt="" loading="lazy" width="560" height="560"><b>${DEPTS[d]}</b></a>`).join('')}</div></section>`).join('');
export const vDepts=()=>`<section class="wrap top dps"><header><h1>الأقسام</h1><nav class="gnav" aria-label="مجموعات الأقسام">${GR.slice(1).map(([k,n])=>`<button data-gg="${k}">${n}</button>`).join('')}</nav></header>${groups()}</section><section class="hp"><h2>حسب المكان</h2>${places()}</section>`;
export function afterDepts(g){const to=(k,b)=>$('#g-'+k)?.scrollIntoView({behavior:b,block:'start'});$('.gnav').onclick=e=>{const b=e.target.closest('[data-gg]');if(b)to(b.dataset.gg,reduce?'instant':'smooth')};if(GR.some(x=>x[0]&&x[0]===g))requestAnimationFrame(()=>to(g,'instant'))}
/* غرف البيت: القائمة تبدّل الصورة */
export const vHouse=()=>`${crumb(['#depts','الأقسام'],[0,'غرف البيت'])}<section class="idx" id="index"><div class="rms" aria-hidden="true">${HOMEK.map((k,i)=>`<img src="img/s/${k}.webp" alt="" data-i="${k}" ${i?'loading="lazy"':'data-on'} width="1536" height="864">`).join('')}</div>
 <nav class="ixl" aria-label="غرف البيت"><h1>غرف البيت</h1>${HOMEK.map(k=>`<a href="#space-${k}" data-r="${k}"><img src="img/t/${k}.webp" alt="" loading="lazy" width="480" height="270"><b>${SPACES[k].n}</b><span>${fmt(best(items().filter(x=>inSpace(x,k))).length)} مادة</span></a>`).join('')}</nav></section>`;
export function afterHouse(){const hot=k=>{if(k)$$('.rms img').forEach(i=>i.toggleAttribute('data-on',i.dataset.i===k));$$('.ixl a').forEach(a=>a.toggleAttribute('data-on',a.dataset.r===k))};for(const e of['pointerover','focusin'])$('#index').addEventListener(e,q=>hot(q.target.closest('[data-r]')?.dataset.r));$('#index').addEventListener('pointerleave',()=>hot())}

/* ---------- منتج ---------- */
const UN={'م²':[1,5,20,50],'متر':[1,10,25,50],'م³':[1,3,5,10]};
export function vItem(id){const x=item(id);if(!x)return miss('هذا المنتج مو موجود');const c=same(x),hi=c.at(-1).p,k=guess(x),more=uniq(items().filter(y=>y.im!==x.im&&(y.d===x.d||inSpace(y,k)))).sort((a,b)=>(b.d===x.d)-(a.d===x.d)).slice(0,10),st=globalThis.__pieces?.[x.im],pl=K.filter(q=>x.im&&SPACES[q].im.includes(x.im)).slice(0,5);
 return `${crumb([`#dept-${esc(x.d)}`,DEPTS[x.d]],[0,esc(x.n)])}<section class="it"><div class="itm" style="--t:${tint(x)}"><img src="${esc(src(x))}" alt="${esc(x.n)}" width="640" height="640" fetchpriority="high">${st?`<span class="v3h" aria-hidden="true">${ic('rot')}اسحب ودوّرها</span>`:''}</div>
 <div class="itx"><h1>${esc(x.n)}</h1><p class="big">${money(x.p)}<small>/ ${esc(x.u)}</small></p>
 <div class="qty"><button data-q="-1" aria-label="نقّص">${ic('minus')}</button><input id="q" type="number" inputmode="decimal" min="1" value="1" aria-label="الكمية"><button data-q="1" aria-label="زيد">${ic('plus')}</button><span>${esc(x.u)}</span></div>${UN[x.u]?`<div class="chips qk">${UN[x.u].map(n=>`<button data-qs="${n}">${n} ${esc(x.u)}</button>`).join('')}${x.u==='م²'?`<button data-calc>${ic('area')}احسبها</button>`:''}</div>`:''}
 <p class="tot">المجموع <b id="qt">${fmt(x.p)}</b> د.ع</p>
 <div class="row"><button class="btn big" data-addq="${esc(x.id)}">${ic('cart')}أضف للسلة</button>${st?`<a class="btn gh2" href="#studio" data-try="${x.im}">${ic('cam')}جرّبها بصورتك</a>`:''}</div>
 <a class="by" href="#shop-${esc(x.shop.id)}" style="--c:${styleOf(x.shop).c}"><i>${esc(x.shop.name[0])}</i><b>${esc(x.shop.name)}</b><span>${esc(x.shop.area)}${x.shop.fee?`، التوصيل ${fmt(x.shop.fee)} د.ع`:''}</span></a>
 ${pl.length?`<p class="fit">يناسب ${pl.map(q=>`<a href="#space-${q}">${SPACES[q].n}</a>`).join('')}</p>`:''}</div></section>
 ${c.length>1?`<section class="wrap"><header class="hd"><h2>سعرها عند ${fmt(c.length)} محلات</h2></header><div class="cmpr">${c.map((y,i)=>`<a href="#item-${esc(y.id)}" ${y.id===x.id?'aria-current="true"':''}><b>${esc(y.shop.name)}</b><div><i style="width:${y.p/hi*100}%" ${i?'':'data-lo'}></i></div>${money(y.p)}</a>`).join('')}</div></section>`:''}
 <section class="wrap"><header class="hd"><h2>وياها</h2><a href="#dept-${esc(x.d)}">${DEPTS[x.d]}</a></header><div class="rail">${more.map(y=>card(y)).join('')}</div></section>`}
export function afterItem(id){const x=item(id);if(!x)return;const q=$('#q'),u=()=>{$('#qt').textContent=fmt(Math.round(x.p*Math.max(0,+q.value||0)))};q.oninput=u;$('.itx').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.q)q.value=Math.max(1,(+q.value||0)+ +d.q);else if(d.qs)q.value=d.qs;else if(d.addq){const v=+q.value;if(!(v>0)){q.focus();return}add(x.id,v,null,null,b)}else if('calc'in d){const s=sheet(`<h2>شكد تحتاج؟</h2><form class="f2"><label>الطول م<input id="ca" type="number" step="0.1" min="0" value="5" inputmode="decimal"></label><label>العرض م<input id="cb" type="number" step="0.1" min="0" value="4" inputmode="decimal"></label></form><p class="tot">مع 10% للقص <b id="cr"></b> م²</p><button class="btn big" id="cok">استعملها</button>`);const f=()=>{const v=Math.ceil(($('#ca',s).value||0)*($('#cb',s).value||0)*1.1);$('#cr',s).textContent=fmt(v);return v};f();s.oninput=f;$('form',s).onsubmit=e=>e.preventDefault();$('#cok',s).onclick=()=>{q.value=Math.max(1,f());u();s.close()}}u()});
 if(globalThis.__pieces?.[x.im])live3($('.itm'),x.im,1.12)}
export const miss=(t='ما موجود')=>`<section class="wrap empty"><h1>${t}</h1><a class="btn" href="#home">روح للسوق</a></section>`;

/* ---------- البحث بالوصف ---------- */
export const sbox=(id,v='',ph='اوصف اللي تحتاجه')=>`<form class="sbx" id="${id}" role="search">${ic('find')}<input type="search" name="q" value="${esc(v)}" placeholder="${ph}" aria-label="اوصف اللي تحتاجه" autocomplete="off" enterkeyhint="search" maxlength="120"><button class="btn">دوّر</button></form>`;
export const tries=()=>`<div class="tries">${TRY.slice(0,4).map(t=>`<a href="#find-${encodeURIComponent(t)}">${t}</a>`).join('')}</div>`;
export const goFind=q=>{q=q.trim();if(q)location.hash='find-'+encodeURIComponent(q)};
document.addEventListener('submit',e=>{if(e.target.matches('.sbx')){e.preventDefault();const q=e.target.elements.q.value;$$('dialog[open]').forEach(d=>d.close());goFind(q)}});
const dec=q=>{try{return decodeURIComponent(q)}catch{return q}};
export function vFind(q){q=dec(q).slice(0,120);const r=q?find(q):null;
 if(!r)return `<section class="wrap top fnd"><h1>شنو تحتاج؟</h1>${sbox('fbx')}${tries()}</section>`;
 const n=r.items.length;return `<section class="wrap top fnd">${sbox('fbx',q)}${r.un.length?`<ul class="un" aria-label="فهمنا من وصفك">${r.un.map(u=>`<li>${ic('ok')}${u}</li>`).join('')}</ul>`:''}
 ${n?`<h1>${n===1?'نتيجة وحدة':n===2?'نتيجتين':fmt(n)+(n<11?' نتائج':' نتيجة')}</h1><div class="grid">${r.items.map(x=>card(x)).join('')}</div>`:`<div class="none"><h1>ما لكينا شي بهذا الوصف</h1><p>جرّب تذكر المكان أو اللون أو الاستعمال.</p>${tries()}</div>`}</section>
 ${r.place||r.depts.length?`<section class="wrap fdl"><h2>أقسام قريبة</h2><div class="chips">${r.place?`<a href="#space-${r.place}">${SPACES[r.place].n}</a>`:''}${r.depts.map(d=>`<a href="#dept-${d}">${DEPTS[d]}</a>`).join('')}</div></section>`:''}
 ${r.shops.length?`<section class="bz bzs"><h2>${r.named?'محلات':'محلات عدها هالشي'}</h2>${street(r.shops)}</section>`:''}`}
/* نافذة البحث السريع: النتائج تطلع وانت تكتب */
export function search(){const d=sheet(`${sbox('sqf')}<div class="res" id="sr"></div>`,'find'),q=$('input',d),r=$('#sr',d);let t=0;
 const f=()=>{const v=q.value.trim(),l=v?find(v,8):null;r.innerHTML=l?l.items.length?(l.un.length?`<ul class="un">${l.un.map(u=>`<li>${ic('ok')}${u}</li>`).join('')}</ul>`:'')+l.items.slice(0,7).map(x=>`<a href="#item-${esc(x.id)}" style="--t:${tint(x)}"><img src="${esc(src(x))}" alt=""><b>${esc(x.n)}</b>${money(x.p)}<small>${esc(x.shop.name)}</small></a>`).join('')+`<a class="all" href="#find-${encodeURIComponent(v)}">كل النتائج</a>`:'<p class="mut">ما لكينا، جرّب تذكر المكان أو اللون.</p>':tries()};f();q.oninput=()=>{clearTimeout(t);t=setTimeout(f,120)};q.focus();r.onclick=e=>{if(e.target.closest('a'))d.close()}}

/* ---------- طلباتي ---------- */
export const line=o=>{const i=STAGES.findIndex(s=>s[0]===o.status);return o.status==='cancel'?'<p class="st x">ملغي</p>':`<ol class="line" aria-label="${SL[o.status]}">${STAGES.map((s,j)=>`<li ${j<=i?'data-on':''} ${j===i?'aria-current="step"':''}>${s[1]}</li>`).join('')}</ol>`};
