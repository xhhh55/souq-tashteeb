// صفحات السوق: الأقسام، الأماكن، المنتج، المحلات، البحث
import {SPACES,DEPTS,DIM_,SIGNS,LAYS,GR,R3} from './data.js';
import {S,$,$$,esc,fmt,cnt,money,ic,items,item,shop,shops,same,src,fit,im2,card,cards,trueScale,inSpace,reduce,STAGES,SL,add,addSpace,saveHome,home,guess,sheet,toast,styleOf,saveStyle,tile,onc,inCart,TONES,left,rated,favB} from './core.js';
import {room,look,swap,LOOKS,RMK,dress,roll,pots,potOn,inRoom,low,SCN,EMPTY,TAGS} from './room.js';import {SETS,setRoom} from './sets.js';import {LK,MT} from './looks.js';import {paint,wear} from './paint.js';import {find,TRY} from './find.js';import {size,ratio,shelf as sc} from './size.js';
const K=Object.keys(SPACES),STAR='M12 1.800l3.100 6.700 7.300.9-5.400 5 1.500 7.200L12 18l-6.500 3.600L7 14.400l-5.400-5 7.300-.9z';
export const HOMEK=K.filter(k=>!SPACES[k].biz),BIZ=K.filter(k=>SPACES[k].biz);
/* صورة مرة وحدة لكل مادة، حتى ما تتكرر البضاعة بالعرض */
export const uniq=l=>{const s=new Set;return l.filter(x=>{const c=same(x)[0].id;if(s.has(c))return false;s.add(c);return true})};
export {low};
/* كل مجموعة أقسام: غرفة فارغة، صبغ، وثلاث قطع توگف بيها */
export const GP={mat:['fadi4','tabuq',['ladder','cement','marble_mosul']],fix:['fadi2','nili',['vanity','lamp2','heater']],fur:['fadi','shathri',['gclock','arm7','vase2']],biz:['fadi3','rumman',['barber2','stool','cafeset']],out:['fadi5','mishmish',['palm','planter4','grill']]};
/* بضاعة واگفة على أرض الغرفة، بنسبة أحجامها */
export const on=l=>{l=l.filter(Boolean);const max=Math.max(1,...l.map(x=>size(x).h));return `<span class="gds" aria-hidden="true">${l.map(x=>`<span data-m="${size(x).m}" style="--s:${sc(size(x).h,max).toFixed(3)}"><img ${im2(x)} alt="" loading="lazy"></span>`).join('')}</span>`};
const ims=l=>l.map(im=>({im}));
/* أرضية كل مكان */
const FLO={living:'fur',bed:'fur',kids:'ak',hall:'mat',kitchen:'ak',bath:'fix',cafe:'biz',store:'biz',salon:'biz',gym:'biz',office:'fur',rest:'ak',roof:'out',garden:'out',facade:'out'};
/* لون كل صفحة */
export const tone=(a,b)=>a==='space'?SCN[b]?.[1]:a==='dept'?GP[GOF[b]?.k]?.[1]:a==='item'?GP[GOF[item(b)?.d]?.k]?.[1]:a==='shop'?(s=>s&&styleOf(s).c)(shop(b)):'shathri';
const crumb=(...l)=>`<nav class="crumb" aria-label="مسار الصفحة"><button data-back>${ic('next')}رجوع</button>${l.map(([h,n])=>h?`<a href="${h}">${n}</a>`:`<span aria-current="page">${n}</span>`).join('')}</nav>`;
const GOF=Object.fromEntries(GR.flatMap(([k,n,l,c])=>l.map(d=>[d,{k,n,l,c}])));

/* ---------- بطاقة المحل: اسمه وبضاعته واگفة يمه ---------- */
const goods=(s,n)=>{const seen=new Set,l=[];for(const x of s.items){const k=x.im||x.ph;if(!k||seen.has(k)||seen.has(x.d+l.length))continue;seen.add(k);l.push(x);if(l.length>=n)break}return l};
export const sign=(s,t=styleOf(s),h='b')=>`<span class="sgn" style="--c:${t.c};--p:${esc(tile(s.id,t))}"><i></i><${h}>${esc(s.name)}</${h}></span>`;
const hs=s=>[...String(s.id)].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
export const front=(s,i=hs(s))=>`<a class="sc" href="#shop-${esc(s.id)}">${room(EMPTY[(i*3+1)%5],{v:'w',p:styleOf(s).c,fix:1,t:esc(s.name),tag:'b',sizes:'(max-width:800px) 100vw, 34vw',x:on(goods(s,4).filter(x=>!x.ph).slice(0,3))})}<span><b>${esc(s.area)||'بغداد'}</b><small>${cnt(s.items.length,'منتج واحد','منتجين','منتجات','منتج')}</small></span></a>`;
export const street=l=>`<div class="scs">${l.map((s,i)=>front(s,i)).join('')}</div>`;

/* ---------- المحلات ---------- */
let SF={d:''};
/* المحل ينتمي للمجموعة اللي بيها أغلب بضاعته */
const group=s=>{let b='',m=0;for(const[k,,l]of GR){const n=s.items.filter(x=>l.includes(x.d)).length;if(n>m){m=n;b=k}}return b};
const shopList=()=>shops().filter(s=>!SF.d||group(s)===SF.d);
export const vShops=()=>`<section class="wrap top shs"><header class="hd"><h1>المحلات</h1><div class="chips sc1" role="group" aria-label="نوع المحل">${[['','الكل'],...GR].map(([k,n])=>`<button data-g="${k}" aria-pressed="${SF.d===k}">${n}</button>`).join('')}</div></header><div id="stl">${street(shopList())}</div></section>`;
export function afterShops(){$('#app .chips').onclick=e=>{const b=e.target.closest('[data-g]');if(!b)return;SF.d=b.dataset.g;$$('[data-g]').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#stl').innerHTML=street(shopList())}}

/* ---------- داخل المحل ---------- */
const rowI=x=>`<article class="rw"><a href="#item-${esc(x.id)}" tabindex="-1" aria-label="${esc(x.n)}"><img ${im2(x)} alt="" loading="lazy" width="160" height="160"></a><h3><a href="#item-${esc(x.id)}">${esc(x.n)}</a></h3><p>${money(x.p)}<small>/ ${esc(x.u)}</small></p><button class="add" data-add="${esc(x.id)}" aria-label="أضف ${esc(x.n)} للسلة" ${inCart(x.id)?'data-in':''} ${x.st===0?'disabled':''}>${x.st===0?'خلصت':inCart(x.id)?`بالسلة ${fmt(inCart(x.id))}`:'أضف'}</button></article>`;
const goodsOf=(s,t,d='')=>{const l=s.items.filter(x=>!d||x.d===d).map(x=>item(x.id)||{...x,shop:s});return t.lay==='rows'?`<div class="rws">${l.map(rowI).join('')}</div>`:`<div class="grid ${t.lay==='feature'&&l.length>4?'ft':''}">${cards(l)}</div>`};
let draft=null;
export function vShop(id){const s=shop(id);if(!s)return miss('هذا المحل مو موجود');const t=draft?.id===id?{...styleOf(s),...draft.t}:styleOf(s),ds=[...new Set(s.items.map(x=>x.d))];
 return `<div class="shp" id="shp" style="--c:${t.c};--on:${onc(t.c)};--p:${esc(tile(s.id,t))}">${crumb(['#shops','المحلات'],[0,esc(s.name)])}
 ${room(EMPTY[hs(s)%5],{v:'w',p:t.c,fix:1,now:1,cls:'shf',t:esc(s.name),x:on(goods(s,5).filter(x=>!x.ph).slice(0,4))+(t.say?`<p class="say">${esc(t.say)}</p>`:'')})}
 <section class="shi"><dl><div><dt>المنطقة</dt><dd>${esc(s.area)||'بغداد'}</dd></div>${s.hours?`<div><dt>الدوام</dt><dd>${esc(s.hours)}</dd></div>`:''}<div><dt>التوصيل</dt><dd>${s.fee?fmt(s.fee)+' د.ع':'مجاني'}</dd></div>${s.min?`<div><dt>أقل طلب</dt><dd>${fmt(s.min)} د.ع</dd></div>`:''}${s.phone?`<div><dt>الهاتف</dt><dd dir="ltr">${s.sample?esc(s.phone):`<a href="tel:${esc(s.phone.replace(/[^\d+]/g,''))}">${esc(s.phone)}</a>`}</dd></div>`:''}</dl>${s.sample?'<p class="mut">محل نموذج للعرض: بضاعته وأسعاره ورقمه مو حقيقية.</p>':''}${S.owner||S.shopId===s.id?`<button class="btn sm cz" data-cz>${ic('edit')}خصّص الواجهة</button>`:''}</section>
 <section class="wrap shg">${ds.length>1?`<div class="chips fil"><button data-fd="" aria-pressed="true">الكل</button>${ds.map(d=>`<button data-fd="${esc(d)}" aria-pressed="false">${DEPTS[d]}</button>`).join('')}</div>`:''}<div id="sg" data-k="${GOF[s.items[0]?.d]?.k||'mat'}">${goodsOf(s,t)}</div></section>${s.items.some(x=>x.rn)?'<section class="wrap rvs" id="rvs" hidden></section>':''}</div>`}
export function afterShop(id,re){const s=shop(id);if(!s)return;const T=()=>draft?.id===id?{...styleOf(s),...draft.t}:styleOf(s);const f=$('.fil');if(f)f.onclick=e=>{const b=e.target.closest('[data-fd]');if(!b)return;$$('[data-fd]').forEach(x=>x.setAttribute('aria-pressed',x===b));$('#sg').innerHTML=goodsOf(s,T(),b.dataset.fd)};
 const c=$('[data-cz]');if(c)c.onclick=()=>custom(s,re);opinions('shop_id',id)}
/* ---------- آراء اللي اشتروا: تنقرا من القاعدة، وتطلع بس إذا موجودة ---------- */
const stars=n=>`<span class="str" role="img" aria-label="${n} من 5">${Array.from({length:5},(_,i)=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" ${i<n?'':'data-e'}><path d="${STAR}"/></svg>`).join('')}</span>`;
export const opin=(r,x='')=>`<article class="rv"><header>${stars(r.stars)}<b>${esc(r.name)}</b><small>${new Date(r.created_at).toLocaleDateString('ar-IQ-u-nu-latn',{day:'numeric',month:'long',year:'numeric'})}</small></header>${x}${r.body?`<p>${esc(r.body)}</p>`:''}${r.reply?`<p class="rp"><b>رد المحل</b>${esc(r.reply)}</p>`:''}</article>`;
async function opinions(col,id){const b=$('#rvs');if(!b||!S.live)return;try{const l=await S.live.reviews(col,id);if(!l.length||!b.isConnected)return;b.innerHTML=`<header class="hd"><h2>رأي اللي اشتروا</h2></header>${l.map(r=>opin(r,col==='shop_id'&&item(r.product_id)?`<a href="#item-${esc(r.product_id)}">${esc(item(r.product_id).n)}</a>`:'')).join('')}`;b.hidden=false}catch(e){console.warn(e)}}
/* ---------- المحفوظات ---------- */
/* راس صفحة: حايط مصبوغ وعنوانها عليه */
export const head=(t,l=[],n='fadi',p='shathri')=>room(n,{v:'w',p,now:1,cls:'dhd',t,x:l.length?on(l.filter(x=>!x.ph).slice(0,4)):''});
export function vSaved(){const l=[...S.fav].map(item).filter(Boolean);if(!l.length)return still('maktab','محفوظاتك',`اضغط ${ic('mark0')} على أي منتج حتى تلكاه هنا.`);return `<section class="wrap top"><header class="dph"><h1>محفوظاتك</h1><p>${cnt(l.length,'منتج واحد','منتجين','منتجات','منتج')}</p></header><div class="grid">${cards(l)}</div></section>`}
/* لوحة التخصيص: كل تغيير يبين مباشرة على الواجهة */
const COL=TONES;
function custom(s,re){$('.czp')?.remove();draft={id:s.id,t:styleOf(s)};const p=document.createElement('aside');p.className='czp';p.setAttribute('aria-label','تخصيص الواجهة');document.body.append(p);
 const draw=()=>{p.innerHTML=`<header><h2>واجهة ${esc(s.name)}</h2><button class="ib" data-cl aria-label="إغلاق">${ic('x')}</button></header><div class="czb"><h3>اللون</h3><div class="czc">${[...new Set([...COL,draft.t.c])].map(c=>`<button type="button" data-k="c" data-v="${c}" style="--c:${c}" aria-pressed="${draft.t.c===c}" aria-label="لون ${c}"></button>`).join('')}<label class="cpk" aria-label="لون ثاني">${ic('plus')}<input type="color" value="${draft.t.c}"></label></div><h3>البلاطة</h3><div class="czi">${Object.entries(SIGNS).map(([v,n])=>`<button type="button" data-k="sign" data-v="${v}" aria-pressed="${draft.t.sign===v}"><i style="--p:${esc(tile(s.id,{...draft.t,sign:v}))}"></i><span>${n}</span></button>`).join('')}</div><h3>ترتيب البضاعة</h3><div class="czt">${Object.entries(LAYS).map(([v,n])=>`<button type="button" data-k="lay" data-v="${v}" aria-pressed="${draft.t.lay===v}">${n}</button>`).join('')}</div><label class="czs">جملة المحل<input id="czs" maxlength="60" value="${esc(draft.t.say)}"></label></div><footer><button class="btn" data-sv>احفظ</button><button class="btn gh2" data-rs>رجّع الأصلي</button></footer>`};
 const live=()=>{const y=scrollY;re();scrollTo(0,y)},end=()=>{draft=null;p.remove()};draw();
 p.onclick=async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.k){const y=$('.czb',p).scrollTop;draft.t[d.k]=d.v;draw();$('.czb',p).scrollTop=y;$(`[data-k="${d.k}"][data-v="${CSS.escape(d.v)}"]`,p)?.focus({preventScroll:true});live()}else if('cl'in d){end();live()}else{b.disabled=true;try{await saveStyle(s.id,'rs'in d?null:{...draft.t});end();live();toast('rs'in d?'رجع الأصلي':'انحفظت الواجهة')}catch(x){console.warn(x);b.disabled=false;toast('ما انحفظ، جرّب مرة ثانية')}}};
 p.oninput=e=>{if(e.target.id==='czs'){draft.t.say=e.target.value;live()}else if(e.target.type==='color'){draft.t.c=e.target.value;live()}}}
export const closeCustom=()=>{draft=null;$('.czp')?.remove()};

/* ---------- المكان وأشكاله: غرفة مصوّرة، كل غرض بيها من السوق، ينشال وينحط، وشكل ثاني بضغطة ---------- */
const off={},LO={};export const lookOf=k=>LO[k]??=SCN[k][0];
const setOf=k=>inRoom(lookOf(k)),picked=k=>setOf(k).filter(r=>!off[lookOf(k)]?.has(r.im)),tot=l=>l.reduce((a,r)=>a+r.it.p*(r.n||1),0),sumOf=k=>tot(picked(k));
const nameL=(k,n)=>SETS[n]?.[0]||SPACES[k].n;
export const LO0=(k,i)=>{const n=LOOKS(k)[i];if(n)LO[k]??=n};
export const place=(k,o={})=>{const n=lookOf(k),q={t:nameL(k,n),alt:`${SPACES[k].n} مفروش من السوق`,...o};return SETS[n]?look(n,q):room(n,{p:SCN[k][1],...q})};
/* نفس المكان مفروش بالاستوديو: الطقم إذا الشكل طقم، وإلا قطع الغرفة نفسها */
export const inStudio=(rm,d,t='افتحها بالاستوديو',c='btn gh2')=>`<a class="${c}" href="#studio-${rm}" data-dress="${esc(d)}">${ic('set')}${t}</a>`;
const stOf=(n,t)=>{if(SETS[n])return inStudio(setRoom(n),n,t);const m=MT[n.slice(2)];if(n.startsWith('m-')&&m)return inStudio(m[2],n,t);const k=K.find(q=>SCN[q][0]===n);return RMK[k]?inStudio(RMK[k],`${SCN[k][1]}:${inRoom(n).map(r=>r.im).join()}`,t):''},st0=k=>stOf(lookOf(k));
const rowS=(r,k)=>`<li><label><input type="checkbox" data-s="${r.im}" ${off[lookOf(k)]?.has(r.im)?'':'checked'}><i aria-hidden="true">${ic('ok')}</i><img src="${esc(fit(r.it))}" alt="" loading="lazy"><span>${esc(r.it.n)}${r.n>1?` <small>× ${r.n}</small>`:''}</span></label><b>${fmt(r.it.p*(r.n||1))}${r.it.u==='قطعة'||r.it.u==='طقم'?'':` <small>/ ${esc(r.it.u)}</small>`}</b></li>`;
const listOf=(k,all)=>`<div class="stl"><ul>${setOf(k).map(r=>rowS(r,k)).join('')}</ul><div class="ftt"><p class="stt"><span>المجموع</span>${money(sumOf(k))}</p><div class="row"><button class="btn big" data-sadd>${ic('cart')}أضفها كلها للسلة</button>${st0(k)}${all?`<a class="lk0" href="#space-${k}">كل بضاعة ${esc(SPACES[k].n)}</a>`:''}</div></div></div>`;
/* صف الأشكال: صورة واسم وسعر */
export const strip=k=>{const l=LOOKS(k);return l.length<2?'':`<div class="lks" role="group" aria-label="أشكال ${esc(SPACES[k].n)}">${l.map(n=>`<button data-lk="${n}" aria-pressed="${n===lookOf(k)}"><img src="img/l/${n}_p.webp" alt="" width="330" height="220" loading="lazy"><b>${esc(nameL(k,n))}</b><small>${fmt(tot(inRoom(n)))} د.ع</small></button>`).join('')}</div>`};
export const setBox=k=>`<div class="set" data-set="${k}"><div class="lkb">${place(k,{tag:'h2',sizes:'(max-width:1000px) 100vw, 62vw'})}</div>${listOf(k,1)}${strip(k)}</div>`;
export const setIn=(k,root=document)=>{const j=$('.lkb>.jd:last-child',root),n=lookOf(k);if(j)dress(j,{tags:TAGS[n]||[],off:off[n]})};
/* صفحة الهبوط: نفس الغرفة وأشكالها، بلا قائمة */
const lookAct=k=>`<div class="lka">${st0(k)}<a class="btn" href="#space-${k}">قطعها وأسعارها</a></div>`;
export const lookBox=k=>`<div class="spw" data-set="${k}"><div class="lkb">${place(k,{cls:'hero',tag:'b'})}</div><div class="spb">${strip(k)}${lookAct(k)}</div></div>`;
export const setTabs=(k,l)=>`<div class="chips stb" role="tablist" aria-label="المكان">${l.map(q=>`<button role="tab" data-st="${q}" aria-selected="${q===k}">${SPACES[q].n}</button>`).join('')}</div>`;
/* يبدّل الشكل: الصورة تنزل بالرولة، والقائمة والمجموع وياها. all: الصفحة كلها تلبس صبغ الشكل */
async function turn(k,n,root,all){if(lookOf(k)===n)return;LO[k]=n;const b=$(`[data-lk="${n}"]`,root),box=$('.lkb',root),was=box.lastElementChild;$$('[data-lk]',root).forEach(x=>x.setAttribute('aria-pressed',x===b));b?.setAttribute('aria-busy','true');const j=await swap(box,place(k,{tag:was.querySelector('.sbg>*')?.tagName.toLowerCase()||'h2',cls:was.dataset.c||'',sizes:was.querySelector('img').sizes}));b?.removeAttribute('aria-busy');if(!j)return;j.dataset.c=was.dataset.c||'';const p=paint(j.dataset.p);potOn(p);if(all)wear(p);const s=$('.stl',root),a=$('.lka',root);if(s)s.outerHTML=listOf(k,!all);if(a)a.outerHTML=lookAct(k);setIn(k,root)}
export function afterSet(root,all){$$('.lkb>.jd',root).forEach(j=>{j.dataset.c=j.classList.contains('hero')?'hero':''});
 root.addEventListener('change',e=>{const b=e.target.closest('[data-s]');if(!b)return;const k=b.closest('[data-set]').dataset.set,o=off[lookOf(k)]??=new Set;b.checked?o.delete(b.dataset.s):o.add(b.dataset.s);$$(`.ovl [data-im="${b.dataset.s}"]`,root).forEach(i=>i.toggleAttribute('data-off',!b.checked));$$(`.spt[data-im="${b.dataset.s}"]`,root).forEach(i=>{i.hidden=!b.checked});$('.stt .pr',root).outerHTML=money(sumOf(k));$('[data-sadd]',root).disabled=!picked(k).length});
 root.addEventListener('click',e=>{const z=e.target.closest('[data-lk]');if(z){turn(z.closest('[data-set]').dataset.set,z.dataset.lk,z.closest('[data-set]'),all);return}const b=e.target.closest('[data-sadd]');if(!b)return;const k=b.closest('[data-set]').dataset.set,l=picked(k),s=home.spaces.find(x=>x.k===k)||addSpace(k);for(const r of l)s.items[r.it.id]=(s.items[r.it.id]||0)+(r.n||1);saveHome();toast(`${cnt(l.length,'مادة وحدة','مادتين','مواد','مادة')} صارت ${s.n.startsWith('ال')?'ب':'بـ'}${s.n}`,'السلة',()=>location.hash='cart')})}

/* ---------- قسم أو مكان: صفحة قائمة ---------- */
let F={k:'',d:'',sort:'im'};
const sorted=(l,o)=>F.sort==='lo'?l.sort((a,b)=>a.p-b.p):F.sort==='hi'?l.sort((a,b)=>b.p-a.p):o?l.sort((a,b)=>(o.indexOf(a.im)-o.indexOf(b.im))||a.p-b.p):l;
const sortBox='<select id="fsort" aria-label="الترتيب"><option value="im">المقترح</option><option value="lo">الأرخص أولاً</option><option value="hi">الأغلى أولاً</option></select>';
const best=l=>uniq(l).map(x=>same(x)[0]);
const spaceL=k=>sorted(best(items().filter(x=>inSpace(x,k)&&(!F.d||x.d===F.d))),SPACES[k].im);
/* القائمة الطويلة تنفتح شوية شوية */
const PG=24;let shown=PG;
const page=(l,o)=>cards(l.slice(0,shown),o),moreB=l=>l.length>shown?`<button class="btn gh2 big mr" data-more>شوف بعد ${fmt(Math.min(PG,l.length-shown))} من ${fmt(l.length-shown)}</button>`:'';
const fill=(l,o)=>{$('#sg').innerHTML=page(l,o);$('#mr').innerHTML=moreB(l)};
const onMore=re=>{$('#mr').onclick=e=>{if(!e.target.closest('[data-more]'))return;const n=shown;shown+=PG;re();$$('#sg .pc h3 a')[n]?.focus({preventScroll:true})}};
export function vSpace(k){if(!SPACES[k])return miss();if(F.k!==k){F={k,d:'',sort:'im'};shown=PG}const ds=[...new Set(items().filter(x=>inSpace(x,k)).map(x=>x.d))],z=SPACES[k],l=spaceL(k);
 return `<div class="spw" data-set="${k}"><div class="lkb">${place(k,{cls:'hero',now:1})}</div><div class="spb">${strip(k)}${pots(SETS[lookOf(k)]?.[2]||SCN[k][1],1)}</div>
 <section class="wrap spc" style="padding-top:0"><div class="set w">${listOf(k)}</div></section></div><section class="wrap"><nav class="chips plt" aria-label="الأماكن">${K.map(q=>`<a href="#space-${q}" ${q===k?'aria-current="page"':''}>${SPACES[q].n}</a>`).join('')}</nav></section>
 <section class="wrap" style="padding-top:var(--s5)"><header class="hd"><h2>كل بضاعة ${z.n}</h2>${sortBox}</header><div class="chips fil"><button data-fd="" aria-pressed="${!F.d}">الكل</button>${ds.map(d=>`<button data-fd="${esc(d)}" aria-pressed="${F.d===d}">${DEPTS[d]}</button>`).join('')}</div><div class="grid" id="sg" data-k="${FLO[k]||'mat'}">${page(l,{k})}</div><div id="mr">${moreB(l)}</div></section>`}
export function afterSpace(k){if(!SPACES[k])return;const re=()=>fill(spaceL(k),{k});const w=$('.spw');afterSet(w,1);setIn(k,w);if(SETS[lookOf(k)])wear(paint(SETS[lookOf(k)][2]));onMore(re);mid($('.plt'));$('#fsort').value=F.sort;$('#fsort').onchange=e=>{F.sort=e.target.value;re()};$('.fil').onclick=e=>{const b=e.target.closest('[data-fd]');if(!b)return;F.d=b.dataset.fd;shown=PG;$$('[data-fd]').forEach(x=>x.setAttribute('aria-pressed',x===b));re()}}
/* الخيار الحالي يجي بنص الشريط */
const mid=n=>{const w=$('[aria-current],[aria-selected=true]',n);if(w){const a=n.getBoundingClientRect(),q=w.getBoundingClientRect();n.scrollLeft+=q.left+q.width/2-a.left-a.width/2}};
/* قسم: بضاعته من كل المحلات */
const deptL=d=>sorted(best(items().filter(x=>x.d===d&&(!F.d||x.shop.id===F.d))));
export const live3=(el,k,z,done)=>import('./kit.js').then(async m=>{const v=document.createElement('div');v.className='v3';el.append(v);await m.viewer(v,k,z);if(el.isConnected)el.classList.add('on3');done?.()}).catch(e=>{console.warn(e);done?.();toast('ما انفتح المجسّم، جرّب مرة ثانية')});
export function vDept(d){if(!DEPTS[d])return miss();if(F.k!=='d'+d){F={k:'d'+d,d:'',sort:'im'};shown=PG}const all=items().filter(x=>x.d===d),sh=[...new Map(all.map(x=>[x.shop.id,x.shop])).values()],g=GOF[d],n=deptL(d).length;
 const[rm,rp]=GP[g.k],gd=uniq(all).filter(x=>!x.ph).slice(0,3);
 return `${room(rm,{v:'w',p:rp,now:1,cls:'dhd',t:DEPTS[d],x:on(gd)})}<section class="wrap top"><header class="dph"><p><span id="fn">${cnt(n,'منتج واحد','منتجين','منتجات','منتج')}</span> من ${cnt(sh.length,'محل واحد','محلين','محلات','محل')}</p><nav class="chips plt" aria-label="${g.n}">${g.l.map(k=>`<a href="#dept-${k}" ${k===d?'aria-current="page"':''}>${DEPTS[k]}</a>`).join('')}</nav></header>
 <div class="filt">${sh.length>1?`<select id="fshop" aria-label="المحل"><option value="">كل المحلات</option>${sh.map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select>`:''}${sortBox}${all.filter(x=>!size(x).s).length>3?`<button class="ts" data-ts aria-pressed="${TS}">${ic('area')}بالحجم الحقيقي</button><p class="tsn" id="tsn" ${TS?'':'hidden'}>كل القطع بنفس المقياس، وكل خط 50 سم.</p>`:''}</div><div class="grid" id="sg" data-k="${g.k}">${page(deptL(d))}</div><div id="mr">${moreB(deptL(d))}</div></section>`}
let TS=false;
export function afterDept(d){if(!DEPTS[d])return;const g=$('#sg'),b=$('[data-ts]'),re=()=>{const l=F.d?sorted(items().filter(x=>x.d===d&&x.shop.id===F.d)):deptL(d);fill(l);$('#fn').textContent=cnt(l.length,'منتج واحد','منتجين','منتجات','منتج');if(TS&&b)trueScale(g,true)};F.d='';onMore(re);$('#fsort').value=F.sort;$('#fsort').onchange=e=>{F.sort=e.target.value;re()};const f=$('#fshop');if(f)f.onchange=e=>{F.d=e.target.value;shown=PG;re()};if(b){b.onclick=()=>{TS=!TS;b.setAttribute('aria-pressed',TS);$('#tsn').hidden=!TS;trueScale(g,TS)};if(TS)trueScale(g,true)}mid($('.plt'))}
/* الأقسام: خمس غرف، وبكل غرفة قطعة من كل قسم */
const deptA=(d,max)=>{const im=DIM_[d],z=size({im}),v=items().filter(x=>x.d===d);return `<a href="#dept-${d}"><span><img ${im2({im})} alt="" loading="lazy" style="--s:${sc(z.h,max).toFixed(3)}"></span><b>${DEPTS[d]}${v.length?`<small>من ${fmt(Math.min(...v.map(x=>x.p)))}</small>`:''}</b></a>`};
export const wall=()=>`<nav class="walk five" aria-label="الأقسام">${GR.map(([k,n])=>`<a href="#depts-${k}">${room(GP[k][0],{v:'t',p:GP[k][1],fix:1,t:n,tag:'b',sizes:'(max-width:1160px) 240px, 20vw',x:on(ims(GP[k][2]))})}</a>`).join('')}</nav>`;
export const vDepts=()=>`<h1 class="vh">الأقسام</h1>${GR.map(([k,n,l],i)=>`<section class="gs" id="g-${k}">${room(GP[k][0],{v:'w',p:GP[k][1],fix:1,now:!i,t:n,tag:'h2'})}<div class="dw">${l.map(d=>deptA(d,210)).join('')}</div></section>`).join('')}`;
export function afterDepts(g){if(GR.some(x=>x[0]===g))requestAnimationFrame(()=>$('#g-'+g)?.scrollIntoView({behavior:'instant',block:'start'}))}

/* ---------- منتج ---------- */
/* القطعة وهي بمكانها: الغرف المصوّرة اللي بيها، والمادة مفروشة على أرضية أو حايط */
const scenes=im=>!im?[]:MT[im]?['m-'+im]:[...K.map(k=>SCN[k][0]),'sabugh',...Object.keys(LK).filter(n=>!n.startsWith('m-'))].filter((n,i,a)=>a.indexOf(n)===i&&(LK[n]?LK[n].split(' ').includes(im):inRoom(n).some(r=>r.im===im))).slice(0,6);
const scn=(n,o)=>LK[n]?look(n,{p:SETS[n]?.[2]||SETS[MT[n.slice(2)]?.[0]]?.[2],...o}):room(n,{p:SCN[K.find(k=>SCN[k][0]===n)]?.[1]||'mishmish',...o});
const inPlace=x=>{const l=scenes(x.im);return l.length?`<section class="inp" id="inp"><h2>شوفها بمكانها</h2><div class="lkb">${scn(l[0],{alt:`${x.n} بغرفة مفروشة`})}</div><div class="spb">${l.length>1?`<div class="lks" role="group" aria-label="أماكن ثانية">${l.map((n,i)=>`<button data-sn="${n}" aria-pressed="${!i}" aria-label="${esc(SETS[n]?.[0]||SPACES[K.find(k=>SCN[k][0]===n)]?.n||'غرفة ثانية')}"><img src="img/l/${n}_p.webp" alt="" width="330" height="220" loading="lazy"></button>`).join('')}</div>`:'<span></span>'}<div class="row" id="ins">${stOf(l[0])}</div></div></section>`:''};
function afterPlace(x){const w=$('#inp');if(!w)return;const on=n=>dress($('.lkb>.jd:last-child',w),{tags:MT[x.im]?[]:[x.im]});on();w.addEventListener('click',async e=>{const b=e.target.closest('[data-sn]');if(!b||b.getAttribute('aria-pressed')==='true')return;$$('[data-sn]',w).forEach(q=>q.setAttribute('aria-pressed',q===b));b.setAttribute('aria-busy','true');const n=b.dataset.sn,j=await swap($('.lkb',w),scn(n,{alt:`${x.n} بغرفة مفروشة`}));b.removeAttribute('aria-busy');if(!j)return;$('#ins').innerHTML=stOf(n);on()})}
const UN={'م²':[1,5,20,50],'متر':[1,10,25,50],'م³':[1,3,5,10]};
export function vItem(id){const x=item(id);if(!x)return miss('هذا المنتج مو موجود');const c=same(x),k=guess(x),z=size(x),n=inCart(x.id),more=uniq(items().filter(y=>y.im!==x.im&&(y.d===x.d||inSpace(y,k)))).sort((a,b)=>(b.d===x.d)-(a.d===x.d)).slice(0,10),st=globalThis.__pieces?.[x.im],pl=K.filter(q=>x.im&&SPACES[q].im.includes(x.im)).slice(0,5);
 return `<section class="wrap it"><div class="itl">${x.ph?`<div class="itm ph"><img src="${esc(x.ph)}" alt="${esc(x.n)}" fetchpriority="high"></div>`:room(GP[GOF[x.d].k][0],{v:'w',p:GP[GOF[x.d].k][1],cls:'itm',m:z.m,sizes:'(max-width:1000px) 100vw, 60vw',x:`<div class="fig" data-m="${z.m}" style="--s:${Math.max(.5,sc(z.h,200)).toFixed(3)};--r:${ratio(x.im)}"><img src="${esc(src(x))}" alt="${esc(x.n)}" fetchpriority="high">${z.s?'':`<span><b>${z.h} سم</b></span>`}</div>${R3.has(x.im)?`<button class="btn gh2 go3" data-go3>${ic('rot')}دوّرها</button>`:''}`})+pots(GP[GOF[x.d].k][1])}</div>
 <div class="itx">${crumb([`#dept-${esc(x.d)}`,DEPTS[x.d]],[0,esc(x.n)])}<h1>${esc(x.n)}</h1>${rated(x)?`<a class="rl" href="#rvs" data-rvs>${rated(x)}</a>`:''}<p class="big">${money(x.p)}<small>/ ${esc(x.u)}</small></p>${left(x)?`<p class="lw">${left(x)}</p>`:''}${x.ab?`<p class="abt">${esc(x.ab)}</p>`:''}
 ${UN[x.u]?`<div class="chips qk">${UN[x.u].map(n=>`<button data-qs="${n}">${n} ${esc(x.u)}</button>`).join('')}${x.u==='م²'?`<button data-calc>${ic('area')}احسبها</button>`:''}</div>`:''}
 <div class="buy1"><div class="qty"><button data-q="-1" aria-label="نقّص">${ic('minus')}</button><input id="q" type="number" inputmode="decimal" min="1" value="1" aria-label="الكمية، ${esc(x.u)}"><button data-q="1" aria-label="زيد">${ic('plus')}</button></div><button class="btn" data-addq="${esc(x.id)}" ${x.st===0?'disabled':''}>${x.st===0?'خلصت':'أضف للسلة'}</button></div>
 <p class="tot" id="qtp" hidden>المجموع <b id="qt"></b> د.ع</p>${n?`<p class="mut">عندك منها ${fmt(n)} بالسلة</p>`:''}
 <div class="row">${st?`<a class="btn gh2" href="#studio" data-try="${x.im}">${ic('cam')}جرّبها بغرفتك</a>`:''}${favB(x,1)}</div>
 <a class="by" href="#shop-${esc(x.shop.id)}"><i style="--p:${esc(tile(x.shop.id,styleOf(x.shop)))}"></i><b>${esc(x.shop.name)}</b><span>${esc(x.shop.area)}${x.shop.fee?`، التوصيل ${fmt(x.shop.fee)} د.ع`:''}</span></a>
 ${pl.length?`<p class="fit">تناسب ${pl.map(q=>`<a href="#space-${q}">${SPACES[q].n}</a>`).join('')}</p>`:''}
 <div class="buyb g">${money(x.p)}<button class="btn" data-addq="${esc(x.id)}" ${x.st===0?'disabled':''}>${x.st===0?'خلصت':'أضف للسلة'}</button></div></div></section>
 ${inPlace(x)}
 ${x.rn?'<section class="wrap rvs" id="rvs" style="padding-top:var(--s7)" hidden></section>':''} ${c.length>1?`<section class="wrap" style="padding-top:var(--s7)"><header class="hd"><h2>نفسها عند ${cnt(c.length,'محل','محلين','محلات','محل')}</h2></header><div class="cmpr">${c.map((y,i)=>`<a href="#item-${esc(y.id)}" ${y.id===x.id?'aria-current="true"':''}><b>${esc(y.shop.name)}</b><small ${i?'':'data-lo'}>${i?`أغلى بـ${fmt(y.p-c[0].p)}`:'الأرخص'}</small>${money(y.p)}</a>`).join('')}</div></section>`:''}
 <section class="wrap" style="padding-top:var(--s7)"><header class="hd"><h2>وياها</h2><a href="#dept-${esc(x.d)}">${DEPTS[x.d]}</a></header><div class="rail">${cards(more)}</div></section>`}
export function afterItem(id){const x=item(id);if(!x)return;opinions('product_id',id);afterPlace(x);const rl=$('[data-rvs]');if(rl)rl.onclick=e=>{e.preventDefault();$('#rvs')?.scrollIntoView({behavior:reduce?'auto':'smooth'})};const q=$('#q'),u=()=>{const v=Math.max(0,+q.value||0);$('#qtp').hidden=v===1;$('#qt').textContent=fmt(Math.round(x.p*v))};q.oninput=u;$('.itx').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.q)q.value=Math.max(1,(+q.value||0)+ +d.q);else if(d.qs)q.value=d.qs;else if(d.addq){const v=+q.value;if(!(v>0)){q.focus();return}add(x.id,v,null,null,b)}else if('calc'in d){const s=sheet(`<h2>شكد تحتاج؟</h2><form class="f2"><label>الطول م<input id="ca" type="number" step="0.1" min="0" value="5" inputmode="decimal"></label><label>العرض م<input id="cb" type="number" step="0.1" min="0" value="4" inputmode="decimal"></label></form><p class="tot">مع 10% للقص <b id="cr"></b> م²</p><button class="btn big" id="cok">استعملها</button>`);const f=()=>{const v=Math.ceil(($('#ca',s).value||0)*($('#cb',s).value||0)*1.1);$('#cr',s).textContent=fmt(v);return v};f();s.oninput=f;$('form',s).onsubmit=e=>e.preventDefault();$('#cok',s).onclick=()=>{q.value=Math.max(1,f());u();s.close()}}u()});
 /* المجسّم يتحمّل بس إذا الزبون طلبه */
 const g=$('[data-go3]');if(g)g.onclick=()=>{g.disabled=true;g.textContent='يفتح…';live3($('.itm'),x.im,1.12,()=>g.remove())}}
/* صفحة ما بيها شي: غرفة كاملة، الجملة على حايطها، وزر واحد */
export const still=(n,t,x,b='<a class="btn big" href="#depts">تصفّح الأقسام</a>')=>`${scn(n,{cls:'hero',now:1,t})}<div class="ptb"><p>${x}</p><div class="row">${b}</div></div>`;
export const miss=(t='ما لكينا هالصفحة')=>still('asas',t,'يمكن الرابط قديم أو انشالت من المحل.','<a class="btn big" href="#home">روح للسوق</a>');
/* رف: بضاعة واگفة على حايط مصبوغ. done: شكد انصبغ منه، من 0 لـ1 */
export const rack=(c,l,x='',done=1)=>{const p=paint(c);return `<div class="rk" data-pt="${p.k}" style="--wp:${p.c};--won:${p.on};--pr:${Math.round(done*100)}%">${on(l)}${x}</div>`};

/* ---------- البحث بالوصف ---------- */
export const tries=()=>`<div class="tries">${TRY.slice(0,4).map(t=>`<a href="#find-${encodeURIComponent(t)}">${t}</a>`).join('')}</div>`;
export const goFind=q=>{q=q.trim();if(q)location.hash='find-'+encodeURIComponent(q)};
const dec=q=>{try{return decodeURIComponent(q)}catch{return q}};
const und=l=>l.length?`<ul class="un" aria-label="فهمنا من وصفك">${l.map(u=>`<li>${ic('ok')}${u}</li>`).join('')}</ul>`:'';
export function vFind(q){q=dec(q).slice(0,120);const r=q?find(q):null,f=$('#hsf input');if(f&&document.activeElement!==f)f.value=q;
 if(!r)return still('mahal','شنو تحتاج؟','اكتب المكان أو اللون أو الاستعمال.',tries());
 const n=r.items.length;if(!n&&!r.place&&!r.depts.length&&!r.shops.length)return still('asas','ما لكينا هالشي','جرّب تذكر المكان أو اللون أو الاستعمال.',tries());return `<section class="wrap top fnd">${n?`<h1>${n===1?'نتيجة وحدة':n===2?'نتيجتين':fmt(n)+(n<11?' نتائج':' نتيجة')}</h1>${und(r.un)}<div class="grid">${cards(r.items)}</div>`:`<div class="none"><h1>ما لكينا شي بهذا الوصف</h1><p>جرّب تذكر المكان أو اللون أو الاستعمال.</p>${tries()}</div>`}</section>
 ${r.place||r.depts.length?`<section class="wrap"><h2>أقسام قريبة</h2><div class="chips">${r.place?`<a href="#space-${r.place}">${SPACES[r.place].n}</a>`:''}${r.depts.map(d=>`<a href="#dept-${d}">${DEPTS[d]}</a>`).join('')}</div></section>`:''}
 ${r.shops.length?`<section class="wrap"><h2>${r.named?'محلات':'محلات عدها هالشي'}</h2>${street(r.shops)}</section>`:''}`}
/* بحث الشريط: النتائج تطلع تحته وانت تكتب */
export function headFind(f){const q=$('input',f),r=$('.res',f);let t=0;
 const hide=()=>{r.hidden=true;q.setAttribute('aria-expanded','false')},show=()=>{const v=q.value.trim(),l=v?find(v,8):null;r.innerHTML=l?l.items.length?und(l.un)+l.items.slice(0,6).map(x=>`<a href="#item-${esc(x.id)}"><img src="${esc(fit(x))}" alt=""><b>${esc(x.n)}</b>${money(x.p)}<small>${esc(x.shop.name)}</small></a>`).join('')+`<a class="all" href="#find-${encodeURIComponent(v)}">كل النتائج</a>`:'<p class="mut">ما لكينا، جرّب تذكر المكان أو اللون.</p>':tries();r.hidden=false;q.setAttribute('aria-expanded','true')};
 q.addEventListener('focus',show);q.addEventListener('input',()=>{clearTimeout(t);t=setTimeout(show,120)});f.addEventListener('submit',e=>{e.preventDefault();clearTimeout(t);goFind(q.value);q.blur();hide()});
 r.addEventListener('click',e=>{if(e.target.closest('a'))setTimeout(hide)});document.addEventListener('pointerdown',e=>{if(!f.contains(e.target))hide()});f.addEventListener('focusout',e=>{if(e.relatedTarget&&!f.contains(e.relatedTarget))hide()});f.addEventListener('keydown',e=>{if(e.key==='Escape'){hide();q.blur()}})}

/* ---------- طلباتي ---------- */
export const line=o=>{const i=STAGES.findIndex(s=>s[0]===o.status);return o.status==='cancel'?'<p class="st x">ملغي</p>':`<ol class="line" aria-label="${SL[o.status]}">${STAGES.map((s,j)=>`<li ${j<=i?'data-on':''} ${j===i?'aria-current="step"':''}>${s[1]}</li>`).join('')}</ol>`};
