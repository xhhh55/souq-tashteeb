// النواة: أدوات، حالة التطبيق، قاعدة البيانات، التشفير، السلة
import CFG from './config.js';
import {SHOPS,DEPTS,SPACES,ADS,STYLES,SIGNS,LAYS} from './data.js';
import {size,shelf,ratio} from './size.js';
import {PAINTS} from './paint.js';
export const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* العدد بالعربي: واحد، اثنين، 3-10، فوق */
export const cnt=(n,a,b,c,d)=>n===1?a:n===2?b:fmt(n)+' '+(n>2&&n<11?c:d);
export const fmt=n=>Number(n||0).toLocaleString('en-US',{maximumFractionDigits:1});
export const money=n=>`<span class="pr"><b>${fmt(Math.round(n))}</b> <i>د.ع</i></span>`;
export const okColor=(c,d='#17191c')=>/^#[0-9a-f]{6}$/i.test(c||'')?c:d;
export const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
export const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const newCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[x%31]).join('');
export const store={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));/* تخزين خربان أو من نوع ثاني ما يوقّف الموقع */return v===null||(d&&typeof d==='object'&&(typeof v!=='object'||Array.isArray(v)!==Array.isArray(d)))?d:v}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}},ses(k,d,v){try{if(v!==undefined){sessionStorage.setItem('tsh_'+k,JSON.stringify(v));return v}return JSON.parse(sessionStorage.getItem('tsh_'+k))??d}catch{return d}}};
/* أيقونات النظام: أشكال مصمتة مقصوصة، مرسومة للسوق على شبكة 24 */
const P={sun:'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM10.900 1h2.200v3.800h-2.200zM10.900 19.200h2.200V23h-2.200zM1 10.900h3.800v2.200H1zM19.200 10.900H23v2.200h-3.800zM5 3.450l2.700 2.700L6.150 7.700l-2.700-2.700zM19 3.450L20.550 5l-2.700 2.700-1.550-1.550zM5 20.550L3.450 19l2.700-2.700 1.550 1.550zM19 20.550l-2.700-2.700 1.550-1.550 2.700 2.700z',moon:'M21 14.800A9.600 9.600 0 1 1 9.200 3 7.700 7.700 0 0 0 21 14.800z',send:'M1.500 11.400L22.500 2l-6 20-5.200-8 5-6.400-6.400 5z',print:'M6 2h12v5H6zM2 8.500h20V18h-4v4H6v-4H2zM8 14.500V20h8v-5.500z',mark:'M5 2h14v20l-7-5.500L5 22z',mark0:'M5 2h14v20l-7-5.500L5 22zM7.600 4.600v12.200l4.400-3.500 4.400 3.500V4.600z',star:'M12 1.800l3.100 6.700 7.300.9-5.400 5 1.500 7.200L12 18l-6.500 3.600L7 14.400l-5.400-5 7.300-.9z',bell:'M12 2a7 7 0 0 1 7 7v5l2 2.500v2H3v-2L5 14V9a7 7 0 0 1 7-7zM9 20h6a3 3 0 0 1-6 0z',chart:'M3 13h4v8H3zM10 8h4v13h-4zM17 3h4v18h-4z',img:'M2 4h20v16H2zM5 7v7.5l4-4.500 4 4.500 2-2 4 4V7z',eye:'M12 4.500c5.200 0 8.800 3.700 11 7.500-2.200 3.800-5.800 7.500-11 7.500S3.200 15.800 1 12c2.200-3.800 5.800-7.500 11-7.500zM12 7.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9z',clock:'M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19zM10.700 6h2.600v5.300l3.700 3.500-1.800 1.900-4.500-4.300z',menu:'M3 5h18v3H3zM3 10.500h18v3H3zM9 16h12v3H9z',tag:'M3 3h9l9.500 9.500-9 9L3 12zM7.500 5.700a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600z',out:'M3 3h9v3H6v12h6v3H3zM14 6.500 21.500 12 14 17.500v-4H8.500v-3H14z',moon:'M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z',sun:'M12 7.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9zM10.700 1.500h2.600V5h-2.600zM10.700 19h2.600v3.500h-2.600zM1.500 10.700H5v2.600H1.500zM19 10.700h3.500v2.600H19z',cart:'M2.500 10.500h19L19 21H5zM7 10.500V9a5 5 0 0 1 10 0v1.500h-2.800V9a2.200 2.200 0 0 0-4.400 0v1.500zM8.500 13.500h1.800v4.500H8.500zM13.700 13.500h1.800v4.500h-1.800z',cam:'M8 5 9.500 2.500h5L16 5h6v15H2V5zM12 8a4.300 4.300 0 1 0 0 8.600A4.300 4.300 0 0 0 12 8zM12 10.500a1.800 1.800 0 1 1 0 3.600 1.800 1.800 0 0 1 0-3.600z',find:'M10 2.500a7.500 7.500 0 1 0 0 15 7.500 7.500 0 0 0 0-15zM10 5.500a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9zM16 18.100l2.100-2.100 4 4-2.100 2.100z',me:'M12 2.500A4.700 4.700 0 1 0 12 12a4.700 4.700 0 0 0 0-9.500zM3.500 21.500v-4L8 13.700h8l4.500 3.800v4z',lockx:'M5 10.500h14V21H5zM7.500 10.500V7.500a4.500 4.500 0 0 1 9 0v3h-2.700v-3a1.800 1.800 0 0 0-3.600 0v3zM10.900 14h2.200v3.500h-2.200z',home:'M12 2.500 2.500 10.200V21H9.500v-6.500h5V21h7V10.200z',shopx:'M3 3h18l1.500 6.500h-21zM3.500 11.500h17V21H15v-6.500H9V21H3.500z',shop:'M3 3h18l1.500 6.500h-21zM3.500 11.500h17V21H15v-6.500H9V21H3.500z',plus:'M10.500 4h3v6.500H20v3h-6.500V20h-3v-6.500H4v-3h6.500z',minus:'M4 10.500h16v3H4z',x:'M6.100 4 12 9.900 17.900 4 20 6.100 14.100 12 20 17.900 17.900 20 12 14.100 6.100 20 4 17.900 9.900 12 4 6.100z',next:'M8 4h4l7 8-7 8H8l7-8z',prev:'M16 4h-4l-7 8 7 8h4l-7-8z',up:'M12 3l8 8.500-2.100 2-4.400-4.600V21h-3V8.900l-4.400 4.600L4 11.500z',down:'M12 21l8-8.500-2.100-2-4.400 4.600V3h-3v12.100l-4.400-4.600L4 12.500z',move:'M8 6v4.500h8V6l6 6-6 6v-4.500H8V18l-6-6z',trash:'M9 2.500h6V5h6v3H3V5h6zM5 10h14l-1 11.500H6zM9 12.500h1.700V19H9zM13.300 12.500H15V19h-1.700z',ok:'M3.800 12.500l2.200-2.200 3.900 3.900L18 6l2.200 2.200L9.900 18.600z',undo:'M9 2.500V7h5a7 7 0 0 1 0 14H7v-3h7a4 4 0 0 0 0-8H9v4.500l-6.500-6z',rot:'M12 4.500a8.200 8.200 0 1 0 8.200 8.200h-3A5.200 5.200 0 1 1 12 7.500v3l5.500-4.500L12 1.500z',dup:'M8 8h13v13H8zM3 3h13v3H6v10H3z',save:'M10.500 3h3v8.300l3.400-3.400L19 10l-7 7-7-7 2.100-2.100 3.400 3.400zM4 18.500h16v3H4z',edit:'M15.200 3 21 8.800l-2 2L13.200 5zM11.800 6.400l5.800 5.800L8.800 21H3v-5.800z',truck:'M1 5h13v10.500H1zM15.500 8.500h4L23 12v3.500h-7.500zM6 17a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM18 17a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z',play:'M6 3.500v17L20 12z',pause:'M5 4h5v16H5zM14 4h5v16h-5z',area:'M3 3h3v15h15v3H3zM9 3h12v12H9zM12 6v6h6V6z',sweep:'M10.700 2h2.600v7.500h-2.600zM7 10.500h10l1 3H6zM5.700 14.500h12.600L20.500 22h-3.200l-1-4-.5 4h-3l-.8-4-.8 4h-3l-.5-4-1 4H3.500z',set:'M16.500 2h4.500l1.500 5.500H15zM17.900 8.500h1.700V19h2.400v2h-6.500v-2h2.400zM4.500 9h7a2 2 0 0 1 2 2v3h-11v-3a2 2 0 0 1 2-2zM1.500 13.500h2v2h9v-2h2V19h-1.500v2h-2v-2H5v2H3v-2H1.500z',seat:'M7 2h10a2 2 0 0 1 2 2v8H5V4a2 2 0 0 1 2-2zM3.500 13.500h17V17H18v5h-2.500v-5h-7v5H6v-5H3.500z',roll:'M3 2.500h14v6H3zM18.500 4H22v7.500h-8.700V13h1.200v8.500h-5V13h1.200V9H19.500V6.500h-1z',tile:'M12 1.500 16.700 6.200 12 10.900 7.300 6.200zM17.800 7.300l4.700 4.700-4.700 4.700L13.100 12zM6.200 7.300 10.900 12l-4.700 4.700L1.500 12zM12 13.100l4.700 4.700-4.700 4.700-4.700-4.700z',ruler:'M1.500 7.500h21v9h-3V12h-1.800v4.500h-2.400V13.500h-1.800v3h-2.400V12H9.300v4.500H6.900v-3H5.100v3H1.500z',half:'M3 4h8v16H3zM13 4h8v16h-8zM15.200 6.200v11.600h3.600V6.200z',layers:'M3 3h8v7H3zM13 3h8v12h-8zM3 12h8v9H3zM13 17h8v4h-8z',gear:'M3 5.500h7v3H3zM12 3.500h3v7h-3zM17 5.500h4v3h-4zM3 15.500h3v3H3zM8 13.500h3v7H8zM13 15.500h8v3h-8z'};
export const ic=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${P[n]}"/></svg>`;
export function toast(t,btn,fn){const el=$('#toast');if(!el)return;el.innerHTML=`<span>${esc(t)}</span>${btn?`<button>${esc(btn)}</button>`:''}`;if(btn)$('button',el).onclick=()=>{el.classList.remove('on');fn()};el.classList.add('on');toast.at=Date.now();clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('on'),btn?5000:2600)}
/* نافذة منبثقة */
export function sheet(html,cls=''){const d=document.createElement('dialog');d.className='sheet '+cls;d.innerHTML=`<button class="cx" data-x aria-label="إغلاق">${ic('x')}</button>${html}`;document.body.append(d);d.showModal();d.addEventListener('click',e=>{const b=d.getBoundingClientRect(),out=e.target===d&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom);if(out||e.target.closest('[data-x]'))d.close()});d.addEventListener('close',()=>d.remove());return d}

/* ---------- الكتالوج ---------- */
const mk=(s,x,i)=>Array.isArray(x)?{id:s.id+'p'+i,n:x[0],d:x[1],p:x[2],u:x[3],im:x[4]}:x;
const SAMPLE=SHOPS.map(s=>({...s,sample:true,items:s.items.map((x,i)=>mk(s,x,i))}));
export const IMS=new Set(SAMPLE.flatMap(s=>s.items.map(x=>x.im)));
export const S={db:null,user:null,assets:null,dl:null,me:'local',owner:false,mode:'wait',shops:{},orders:{},ads:null,styles:store.get('tsh_styles',{}),cust:store.get('tsh_cust',{name:'',phone:'',addr:''}),my:store.get('tsh_myorders',[]),fav:new Set(store.get('tsh_fav',[]).filter(k=>typeof k==='string').slice(0,300)),notes:[],joins:[],rep:null};
const JPG=/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const okPh=p=>typeof p==='string'&&(JPG.test(p)&&p.length<90000||!!S.media&&p.startsWith(S.media)&&/^shops\/[\w-]+\/[\w-]+$/.test(p.slice(S.media.length)));
export const cleanShop=s=>({id:String(s.id),name:String(s.name||'محل').slice(0,50),area:String(s.area||'').slice(0,40),phone:String(s.phone||'').slice(0,24),color:okColor(s.color),hours:String(s.hours||'').slice(0,30),fee:Math.max(0,+s.fee||0),min:Math.max(0,+s.min||0),eta:s.eta==null||s.eta===''?null:Math.max(0,Math.min(30,Math.round(+s.eta)||0)),created:+s.created||0,pub:okJwk(s.pub),...(s.demo===true?{sample:true,live:true}:{}),style:s.style&&typeof s.style==='object'?s.style:null,
 items:(Array.isArray(s.items)?s.items:[]).filter(x=>x&&DEPTS[x.d]).slice(0,500).map((x,i)=>({id:String(x.id||s.id+'p'+i),n:String(x.n||'').slice(0,70),d:x.d,p:Math.max(0,+x.p||0),u:String(x.u||'قطعة').slice(0,14),im:IMS.has(x.im)?x.im:null,ph:okPh(x.ph)?x.ph:null,...(+x.h>0?{h:Math.min(600,Math.round(+x.h))}:{}),...(x.st==null||x.st===''?{}:{st:Math.max(0,+x.st||0)}),...(+x.rn>0?{r:Math.min(5,+x.r||0),rn:+x.rn}:{}),...(typeof x.ab==='string'&&x.ab.trim()?{ab:x.ab.trim().slice(0,600)}:{})}))});
let cache=null;export const dirty=()=>{cache=null};
export function shops(){return (cache??=build()).shops}
function build(){const sh=[...Object.values(S.shops).sort((a,b)=>b.created-a.created),...(S.hide?[]:SAMPLE.filter(m=>!S.shops[m.id]))],items=[],by={};for(const s of sh)for(const x of s.items){const o={...x,shop:s};items.push(o);by[o.id]=o}return{shops:sh,items,by}}
export const items=()=>(cache??=build()).items;export const item=id=>(cache??=build()).by[id];export const shop=id=>shops().find(s=>s.id===id);
const DS={living:['decor','wood','paint','textile','light'],kitchen:['kitchen'],bath:['plumb'],garden:['out'],roof:['out'],facade:['marble','alum'],structure:['plaster','insul','tools'],cafe:['cafe'],rest:['cafe'],store:['shopfit'],office:['office'],salon:['salon']};
export const inSpace=(x,k)=>x.im?SPACES[k].im.includes(x.im):(DS[k]||[]).includes(x.d);
export const src=x=>x.ph||`img/q/${x.im||'cement'}.webp`;
/* نفسها بلا فراغ حواليها، حتى توگف على الأرض بالضبط */
/* نسختين من كل صورة: img/s نص الحجم للقوائم، وimg/q للشاشات الدقيقة وصفحة المنتج */
export const fit=x=>x.ph||`img/s/${x.im||'cement'}.webp`;
export const im2=x=>x.ph?`src="${esc(x.ph)}"`:`src="${esc(fit(x))}" srcset="${esc(fit(x))} 1x, ${esc(src(x))} 2x"`;
/* نفس المادة عند محلات ثانية: نفس الصورة ونفس الوحدة ونفس القياس بالاسم */
const nums=n=>(n.match(/\d+([./×]\d+)*/g)||[]).join();
export const same=x=>x.im?items().filter(y=>y.im===x.im&&y.u===x.u&&nums(y.n)===nums(x.n)).sort((a,b)=>a.p-b.p):[x];
/* ألوان المحلات والإعلانات: نفس علب الصبغ */
export const TONES=PAINTS.map(p=>p.c);
/* كم وحدة من القطعة بالسلة */
export const inCart=id=>home.spaces.reduce((a,s)=>a+(s.items[id]||0),0);
const addT=id=>{const n=inCart(id);return item(id)?.st===0?'خلصت':n?`بالسلة ${fmt(n)}`:'أضف'};
/* الباقي ينذكر بس إذا قليل */
export const stT=x=>x.u==='قطعة'?cnt(x.st,'قطعة وحدة','قطعتين','قطع','قطعة'):`${fmt(x.st)} ${esc(x.u)}`,left=x=>x.st===0?'خلصت من المحل':x.st<=5?'باقي '+stT(x):'';
export const rated=x=>x.rn?`<span class="str" role="img" aria-label="${fmt(x.r)} من 5، ${cnt(x.rn,'تقييم واحد','تقييمين','تقييمات','تقييم')}">${ic('star')}${fmt(x.r)}<i>(${fmt(x.rn)})</i></span>`:'';
export const favB=(x,t)=>`<button class="${t?'btn gh2':'fv'}" data-fav="${esc(x.id)}" aria-pressed="${S.fav.has(x.id)}" ${t?'':`aria-label="احفظ ${esc(x.n)}"`}>${ic('mark0')}${ic('mark')}${t?`<span>${S.fav.has(x.id)?'محفوظة':'احفظها'}</span>`:''}</button>`;
/* القطعة: واگفة على خط الأرض أو معلّقة، بنسبة حجمها من اللي يمها */
export function card(x,o={}){const c=same(x),lo=c.length>1&&c[0].id===x.id,z=size(x);return `<article class="pc" data-m="${z.m}"><a class="pi${x.ph?' ph':''}" href="#item-${esc(x.id)}" aria-label="${esc(x.n)}" tabindex="-1"><img ${im2(x)} alt="" loading="lazy" ${z.s?'':`data-h="${z.h}"`} data-r="${x.ph?1:ratio(x.im)}" style="--s:${shelf(z.h,o.max||230).toFixed(3)}"></a>${favB(x)}<h3><a href="#item-${esc(x.id)}">${esc(x.n)}</a></h3><p>${money(x.p)}${x.u==='قطعة'?'':`<small>/ ${esc(x.u)}</small>`}</p><small>${rated(x)}${x.st<=5?left(x):lo?`<b>الأرخص من ${cnt(c.length,'محل','محلين','محلات','محل')}</b>`:z.s?esc(x.shop.name):`ارتفاعها ${z.h} سم`}</small><button class="add" data-add="${esc(x.id)}" ${o.k?`data-k="${o.k}"`:''} ${inCart(x.id)?'data-in':''} ${x.st===0?'disabled':''} aria-label="${x.st===0?'خلصت: '+esc(x.n):`أضف ${esc(x.n)} للسلة`}">${addT(x.id)}</button></article>`}
export const cards=(l,o={})=>{const max=Math.max(40,...l.map(x=>size(x).h));return l.map(x=>card(x,{max,...o})).join('')};
/* الحجم الحقيقي: كل سنتيمتر نفس عدد البكسلات بكل القطع المعروضة */
export function trueScale(g,on){const l=$$('.pi img',g);if(!l.length)return;if(!on){g.removeAttribute('data-true');l.forEach(i=>i.style.setProperty('--s',i.dataset.s||i.style.getPropertyValue('--s')));return}
 const w=l[0].parentElement.clientWidth*.9,H=l[0].parentElement.clientHeight*.96;let u=1e9;const v=l.map(i=>{const h=+i.dataset.h||60,r=+i.dataset.r;u=Math.min(u,H/h,w/(h*r));return[i,h]});g.dataset.true='';g.style.setProperty('--m',(u*50).toFixed(1)+'px');v.forEach(([i,h])=>{i.dataset.s??=i.style.getPropertyValue('--s');i.style.setProperty('--s',(u*h/(H/.96)).toFixed(4))})}

/* ---------- بيتي: السلة ---------- */
const H0=()=>({name:'سلتي',wall:'brick',spaces:[]});
const pos=n=>Math.max(0,Math.min(99999,+n||0));
function cleanHome(h){h=h&&typeof h==='object'?h:H0();return{name:String(h.name||'سلتي').slice(0,30),wall:['brick','stone','plaster','glaze'].includes(h.wall)?h.wall:'brick',spaces:(Array.isArray(h.spaces)?h.spaces:[]).filter(s=>s&&SPACES[s.k]).slice(0,40).map(s=>({id:String(s.id).replace(/[^\w-]/g,'').slice(0,40)||uid('r'),k:s.k,n:String(s.n||SPACES[s.k].n).slice(0,24),c:okColor(s.c,SPACES[s.k].c),off:!!s.off,b:pos(s.b)*1||0,items:Object.fromEntries(Object.entries(s.items||{}).map(([k,v])=>[k,pos(v)]).filter(e=>e[1]>0))}))}}
export const home=cleanHome(store.get('tsh_home',null));
{const old=store.get('tsh_cart',null);if(old&&!store.get('tsh_home',null)&&Object.keys(old).length)home.spaces.push({id:uid('r'),k:'living',n:'الصالة',c:'#c9762f',off:false,b:0,items:old})}
/* t: وقت آخر تعديل، u: رقم صاحبها إذا داخل بحسابه. بيهم تتطابق السلة بين الأجهزة */
let cartT=+store.get('tsh_home',null)?.t||0,cartU=store.get('tsh_home',null)?.u||'';
const keepHome=()=>{store.set('tsh_home',{...home,t:cartT,u:cartU});badge()};
export function saveHome(){cartT=Date.now();keepHome();if(S.acct)pushCart()}
let pushT=0;const pushCart=()=>{clearTimeout(pushT);pushT=setTimeout(flushCart,1200)};
export async function flushCart(){clearTimeout(pushT);pushT=0;if(S.acct)await S.live.me.cart({...home,t:cartT}).catch(e=>console.warn(e))}
/* سلة الزائر تندمج ويا سلة حسابه أول ما يدخل، وبعدها الأحدث هي الصح */
function syncCart(r){const me=S.acct.phone,rc=r?cleanHome(r):null,rt=+r?.t||0,was=JSON.stringify(home);let push=false;
 if(cartU&&cartU!==me){Object.assign(home,rc||cleanHome(null));cartT=rt}
 else if(!cartU&&count()){for(const s of rc?.spaces||[]){const m=home.spaces.find(q=>q.k===s.k&&q.n===s.n);if(m){for(const[k,v]of Object.entries(s.items))m.items[k]=Math.max(m.items[k]||0,v);m.b=m.b||s.b}else home.spaces.push(s)}if(rc&&home.name==='سلتي')home.name=rc.name;cartT=Date.now();push=true}
 else if(rc&&rt>cartT){Object.assign(home,rc);cartT=rt}else push=cartT>rt;
 cartU=me;keepHome();if(push)pushCart();return was!==JSON.stringify(home)}
/* المحفوظات: تشتغل بلا حساب، ومن يدخل تنضاف لحسابه */
const favP=store.get('tsh_favp',{});
const marks=()=>$$('[data-fav]').forEach(b=>{const on=S.fav.has(b.dataset.fav);b.setAttribute('aria-pressed',on);const t=$('span',b);if(t)t.textContent=on?'محفوظة':'احفظها'});
const keepFav=()=>{store.set('tsh_fav',[...S.fav]);store.set('tsh_favp',favP);marks()};
export function fav(id){const on=!S.fav.has(id);if(on&&S.fav.size>=300){toast('المحفوظات وصلت 300، احذف شي قديم');return on}on?S.fav=new Set([id,...S.fav]):S.fav.delete(id);favP[id]=on;keepFav();flushFav();return on}
let favBusy=false;async function flushFav(){if(!S.acct||favBusy)return;favBusy=true;try{for(const[id,on]of Object.entries(favP)){await S.live.fav.set(id,on);if(favP[id]===on)delete favP[id]}store.set('tsh_favp',favP)}catch(e){console.warn(e)}favBusy=false}
async function syncFav(){const me=S.acct.phone,by=store.get('tsh_favu',null),l=await S.live.fav.list();if(by&&by!==me){for(const k in favP)delete favP[k];S.fav=new Set}else if(!by)for(const k of S.fav)favP[k]??=true;const set=new Set(l);for(const[k,on]of Object.entries(favP))on?set.add(k):set.delete(k);S.fav=set;store.set('tsh_favu',me);keepFav();flushFav()}
export const count=()=>home.spaces.reduce((a,s)=>a+Object.keys(s.items).length,0);
export const sum=()=>home.spaces.filter(s=>!s.off).reduce((a,s)=>a+total(s),0);
const roll=(e,to)=>{const from=+e.dataset.v||0;e.dataset.v=to;if(from===to&&e.textContent)return;if(reduce||!from){e.textContent=fmt(to);return}const t0=performance.now(),f=t=>{if(+e.dataset.v!==to)return;const k=Math.min(1,(t-t0)/420);e.textContent=fmt(Math.round(from+(to-from)*(1-(1-k)**3)));if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)};
export function badge(){const n=count(),t=sum();$$('[data-count]').forEach(e=>{e.textContent=n;e.hidden=!n});$$('[data-sum]').forEach(e=>{e.parentElement.toggleAttribute('data-full',t>0);roll(e,t)});const u=S.my.length&&fresh().length;$$('[data-nav=orders]').forEach(e=>e.toggleAttribute('data-new',!!u))}
export const rows=s=>Object.entries(s.items).map(([id,q])=>({x:item(id),q})).filter(r=>r.x);
export const total=s=>rows(s).reduce((a,r)=>a+r.x.p*r.q,0);
export function addSpace(k,n){const same=home.spaces.filter(s=>s.k===k).length,s={id:uid('r'),k,n:n||SPACES[k].n+(same?' '+(same+1):''),c:SPACES[k].c,off:false,b:0,items:{}};home.spaces.push(s);return s}
export const guess=x=>Object.keys(SPACES).find(k=>k!=='living'&&['structure','garden','bath','kitchen','facade'].includes(k)&&inSpace(x,k)&&x.d!=='decor'&&x.d!=='elec'&&x.d!=='wood')||Object.keys(SPACES).find(k=>inSpace(x,k))||'living';
export function add(id,q=1,k,sid,from){const x=item(id);if(!x)return;if(x.st===0){toast(x.n+' خلصت من المحل');return}k=k&&SPACES[k]?k:guess(x);const s=home.spaces.find(s=>s.id===sid)||home.spaces.find(s=>s.k===k)||addSpace(k);s.items[id]=pos((s.items[id]||0)+q);saveHome();if(from)hop(from,id);toast(`${x.n}، صارت ${s.n.startsWith('ال')?'ب':'بـ'}${s.n}`,'افتح السلة',()=>location.hash='cart');return s}
export function chooser(id,q,from){const x=item(id),d=sheet(`<h2>وين تحطه؟</h2><div class="pick">${home.spaces.map(s=>`<button data-s="${s.id}" style="--c:${s.c}" ${from&&from.id===s.id?'aria-current="true"':''}>${esc(s.n)}</button>`).join('')}</div><h3>مساحة جديدة</h3><div class="pick new">${Object.entries(SPACES).map(([k,s])=>`<button data-n="${k}">${ic('plus')}${s.n}</button>`).join('')}</div>`);
 d.addEventListener('click',e=>{const b=e.target.closest('[data-s],[data-n]');if(!b)return;const to=b.dataset.s?home.spaces.find(s=>s.id===b.dataset.s):addSpace(b.dataset.n);move(id,from,to,q);d.close();toast(x.n+' صار بـ'+to.n);dispatchEvent(new Event('home'))})}
export function move(id,from,to,q){if(!to||from===to)return;const n=from?Math.min(q??from.items[id],from.items[id]||0):q||1;if(from){from.items[id]=pos(from.items[id]-n);if(!from.items[id])delete from.items[id];if(!Object.keys(from.items).length&&q!=null&&from.auto)home.spaces.splice(home.spaces.indexOf(from),1)}to.items[id]=pos((to.items[id]||0)+n);saveHome()}
/* الإضافة: القطعة تنط وترجع لمكانها، والزر والمجموع يتحدثون */
function hop(el,id){$$(`[data-add="${CSS.escape(id)}"]`).forEach(b=>{b.toggleAttribute('data-in',true);b.textContent=addT(id)});const i=el.closest('.pc,.rw,.it')?.querySelector('.pi img,.fig img,.itm>img,a img');if(reduce||!i?.animate)return;i.animate([{transform:'none'},{transform:'translateY(-22px)',offset:.45,easing:'cubic-bezier(.5,0,.9,.6)'},{transform:'translateY(0) scale(1.03,.96)',offset:.8},{transform:'none'}],{duration:360,easing:'cubic-bezier(.2,.8,.4,1)'})}

/* ---------- الطلبات ---------- */
export const STAGES=[['new','جديد'],['ok','مقبول'],['prep','يتجهّز'],['ship','بالطريق'],['done','وصل']],SL={...Object.fromEntries(STAGES),cancel:'ملغي'};
const okJwk=k=>k&&k.kty==='EC'&&k.crv==='P-256'&&typeof k.x==='string'&&typeof k.y==='string'?{kty:'EC',crv:'P-256',x:k.x.slice(0,64),y:k.y.slice(0,64)}:null;
const okSec=x=>x&&okJwk(x.epk)&&typeof x.iv==='string'&&typeof x.ct==='string'?{epk:okJwk(x.epk),iv:x.iv.slice(0,40),ct:x.ct.slice(0,6000)}:null;
/* بيانات الزبون والموعد والملاحظة: تنشفّر كلها للمحل */
export const cleanCust=v=>({name:String(v.name||'').slice(0,60),phone:String(v.phone||'').slice(0,24),addr:String(v.addr||'').slice(0,190),floor:String(v.floor||'').slice(0,20),day:Math.max(0,+v.day||0),slot:['am','pm','ev'].includes(v.slot)?v.slot:'',note:String(v.note||'').slice(0,200)});
export const cleanOrder=o=>({id:String(o.id).slice(0,16),shopId:String(o.shopId||''),shopName:String(o.shopName||'').slice(0,50),items:(Array.isArray(o.items)?o.items:[]).slice(0,100).map(i=>({n:String(i.n||'').slice(0,70),u:String(i.u||'').slice(0,14),p:+i.p||0,q:+i.q||0,d:DEPTS[i.d]?i.d:'decor',i:String(i.i||'').slice(0,40),r:String(i.r||'').slice(0,24)})),fee:+o.fee||0,total:+o.total||0,status:SL[o.status]?o.status:'new',created:+o.created||0,hist:(Array.isArray(o.hist)?o.hist:[]).slice(-20).map(h=>({s:SL[h.s]?h.s:'new',t:+h.t||0})),sec:okSec(o.sec),cust:o.cust&&typeof o.cust==='object'?cleanCust(o.cust):null,rv:o.rv&&typeof o.rv==='object'?o.rv:{},pay:'cash',demo:!!o.demo});
for(const o of store.get('tsh_orders',[]))if(o&&o.id)S.orders[o.id]={...cleanOrder(o),local:true};
export const saveLocal=()=>store.set('tsh_orders',Object.values(S.orders).filter(o=>o.local&&!o.demo));
const SUB=globalThis.crypto?.subtle,EC={name:'ECDH',namedCurve:'P-256'},b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),un=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0));
async function seal(pub,obj){const e=await SUB.generateKey(EC,true,['deriveKey']),k=await SUB.deriveKey({name:'ECDH',public:await SUB.importKey('jwk',pub,EC,false,[])},e.privateKey,{name:'AES-GCM',length:256},false,['encrypt']),iv=crypto.getRandomValues(new Uint8Array(12));return{epk:okJwk(await SUB.exportKey('jwk',e.publicKey)),iv:b64(iv),ct:b64(await SUB.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(JSON.stringify(obj))))}}
let priv=null;
export async function keys(create){if(!SUB||!S.db)return null;const d=S.db.doc(`data/users/${S.me}/shopkey`),s=await d.get();if(s.exists&&s.data().priv){const v=s.data();priv=await SUB.importKey('jwk',{kty:'EC',crv:'P-256',...v.priv},EC,false,['deriveKey']);return okJwk(v.pub)}
 if(!create||s.metadata?.fromCache)return null;const kp=await SUB.generateKey(EC,true,['deriveKey']),r=await SUB.exportKey('jwk',kp.privateKey),pub=okJwk(await SUB.exportKey('jwk',kp.publicKey));await d.set({priv:{x:r.x,y:r.y,d:r.d},pub});return keys()}
export async function open(o){if(o.cust||!o.sec)return o.cust;if(!priv)return null;try{const k=await SUB.deriveKey({name:'ECDH',public:await SUB.importKey('jwk',o.sec.epk,EC,false,[])},priv,{name:'AES-GCM',length:256},false,['decrypt']);const v=JSON.parse(new TextDecoder().decode(await SUB.decrypt({name:'AES-GCM',iv:un(o.sec.iv)},k,un(o.sec.ct))));return o.cust=cleanCust(v)}catch{return null}}
/* يجمع البيت حسب المحل: كل محل يستلم طلبه بس */
export function byShop(sp=home.spaces.filter(s=>!s.off)){const m=new Map;for(const s of sp)for(const {x,q} of rows(s)){const g=m.get(x.shop.id)||{s:x.shop,r:[],sub:0};g.r.push({x,q,r:s.n,sid:s.id});g.sub+=x.p*q;m.set(x.shop.id,g)}return[...m.values()]}
/* إذا انقطع النت بعد الإرسال، المحاولة الثانية ترسل نفس الرقم فما يتكرر الطلب */
const tries=new Map;
export async function checkout({skip=new Set,notes={},...ex}={}){let why='';const made=[],bad=[],inf=store.get('tsh_info',{});for(const g of byShop()){if(skip.has(g.s.id))continue;const cust=cleanCust({...S.cust,...ex,note:notes[g.s.id]}),now=Date.now(),o=cleanOrder({id:newCode(),shopId:g.s.id,shopName:g.s.name,items:g.r.map(r=>({n:r.x.n,u:r.x.u,p:r.x.p,q:r.q,d:r.x.d,r:r.r,i:r.x.id})),fee:g.s.fee,total:g.sub+g.s.fee,status:'new',created:now,hist:[{s:'new',t:now}]});
  try{if(S.live&&(g.s.live||!g.s.sample)){o.cust=cust;const k=JSON.stringify([o.shopId,o.items,cust]);o.id=tries.get(k)||o.id;tries.set(k,o.id);Object.assign(o,cleanOrder(await S.live.place(o)));tries.delete(k);S.watch()}else if(S.db&&!g.s.sample){if(!g.s.pub)throw 0;o.sec=await seal(g.s.pub,cust);const p={...o};delete p.cust;await S.db.doc('orders/'+o.id).set(p);S.db.doc(`data/users/${S.me}/${o.id}`).set({id:o.id,created:now}).catch(()=>{})}else{o.cust=cust;o.local=true}
   S.orders[o.id]=o;made.push(o.id);inf[o.id]={cust};for(const r of g.r){const s=home.spaces.find(s=>s.id===r.sid);if(s)delete s.items[r.x.id]}}catch(e){console.warn(e);why=e.message;if(['price','stock','shop'].includes(why))S.reload?.();bad.push(g.s.name)}}
 for(const s of[...home.spaces])if(!Object.keys(s.items).length&&!s.b)home.spaces.splice(home.spaces.indexOf(s),1);
 S.my=[...made,...S.my];store.set('tsh_info',Object.fromEntries(S.my.filter(i=>inf[i]).slice(0,60).map(i=>[i,inf[i]])));store.set('tsh_myorders',S.my);store.set('tsh_cust',S.cust);saveLocal();saveHome();saveSeen();return{made,bad,why}}
/* نقطة على «طلباتي» من تتغيّر حالة طلب وانت مو شايفها */
export const fresh=()=>{const v=store.get('tsh_seen',{});return S.my.map(i=>S.orders[i]).filter(o=>o&&v[o.id]&&v[o.id]!==o.status)};
export const saveSeen=()=>{store.set('tsh_seen',Object.fromEntries(S.my.map(i=>S.orders[i]).filter(Boolean).map(o=>[o.id,o.status])));badge()};
export async function setStatus(o,s){const n={...o,status:s,hist:[...o.hist,{s,t:Date.now()}]};if(S.live&&!o.local){S.orders[o.id]=cleanOrder(await(S.owner||S.shopId===o.shopId?S.live.status(o.id,s):S.live.cancel(o.id)));return}if(o.local||!S.db){S.orders[o.id]=n;saveLocal();return}const p={...n};delete p.cust;delete p.local;await S.db.doc('orders/'+o.id).update({status:n.status,hist:n.hist})}

/* ---------- الإعلانات ---------- */
const cleanAd=a=>({id:String(a.id),i:typeof a.i==='string'&&JPG.test(a.i)?a.i:null,p:(Array.isArray(a.p)?a.p:[]).filter(k=>IMS.has(k)).slice(0,4),up:typeof a.up==='string'&&/^[\w-]{6,80}$/.test(a.up)?a.up:null,kind:a.kind==='video'?'video':'image',t:String(a.t||'').slice(0,40),s:String(a.s||''),go:/^(item|shop|space|dept)-[\w-]+$|^studio$/.test(a.go||'')?a.go:'shops',c:okColor(a.c),on:a.on!==false,o:+a.o||0});
export const ads=()=>(S.ads??store.get('tsh_ads',null)??ADS).map(cleanAd).map(a=>({...a,url:a.blob||(a.up?(S.media?S.media+'ads/':'/_blob/')+encodeURIComponent(a.up):null)})).sort((a,b)=>a.o-b.o);
export const tmpMedia={}; // ملفات مرفوعة بوضع المعاينة، تبقى لحد إغلاق الصفحة
export async function saveAds(l){l=l.map((a,i)=>{const c={...cleanAd(a),o:i};for(const k in c)if(c[k]===null)delete c[k];return c});if(S.live){await S.live.setSite('ads',{list:l});S.ads=l}else if(S.db){await S.db.doc('site/ads').set({list:l});S.ads=l}else store.set('tsh_ads',l)}

/* ---------- الاتصال ---------- */
/* وضع العرض للتطوير بس: على الموقع الحي اللوحة ما تنفتح بدون دخول */
const PANEL=document.body?.dataset.app==='panel',LORD=PANEL&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&new URLSearchParams(location.search).has('owner');
export async function boot(change){
 const U=n=>window.claude?.use?window.claude.use(n).catch(()=>null):Promise.resolve(null);
 if(!window.claude&&(globalThis.__live||CFG.url)&&!LORD)return live(change).catch(e=>{console.warn(e);S.mode='off';change();toast('ما اتصل بالسوق. تأكد من الإنترنت وحدّث الصفحة')});
 U('downloads').then(d=>S.dl=d);U('assets').then(a=>S.assets=a);
 const t=setTimeout(()=>{if(S.mode==='wait'){S.mode='local';S.owner=LORD;local();change()}},9000);
 const local=()=>{const o=store.get('tsh_local2',null),l=store.get('tsh_shops',null)??(o?.id?[{...o,id:'local'}]:[]);for(const m of l)if(m?.id&&m.name)S.shops[m.id]=cleanShop(m);dirty()};
 S.db=await U('db');if(!S.db){clearTimeout(t);S.mode='local';S.owner=LORD;local();change();return}
 S.user=await U('user');if(S.user){S.me=await S.user.id()||'local';S.owner=!!(await S.user.isOwner?.())||!!(await S.user.canEdit?.())}
 const on=()=>{clearTimeout(t);S.mode='on'};
 S.db.collection('shops').onSnapshot(q=>{on();S.shops={};q.docs.forEach(d=>{const v=d.data();if(v?.name)S.shops[d.id]=cleanShop({...v,id:d.id})});dirty();change('shops')},()=>{clearTimeout(t);S.mode='on';change()});
 S.db.doc('site/ads').onSnapshot(d=>{if(d.exists&&Array.isArray(d.data().list)){S.ads=d.data().list;change('ads')}},()=>{});
 S.db.doc('site/styles').onSnapshot(d=>{if(d.exists&&d.data().map){S.styles=d.data().map;change('shops')}},()=>{});if(S.owner)keys(true).catch(()=>{});
 let q=S.db.collection('orders');if(!S.owner)q=q.where('shopId','==',S.me);
 q.onSnapshot(r=>{r.docs.forEach(d=>{const v=d.data();if(v?.id)S.orders[v.id]=cleanOrder(v)});change('orders')},()=>{});
 S.my.forEach(watch);if(!S.owner)keys().catch(()=>{});function watch(id){if(S.orders[id]?.local)return;S.db.doc('orders/'+id).onSnapshot(d=>{if(d.exists){S.orders[id]=cleanOrder(d.data());change('orders')}},()=>{})}
}
/* الموقع الحي: Supabase. الصلاحيات بالقاعدة مو بالواجهة */
async function live(change){/* آخر نسخة من الكتالوج تنعرض فوراً، والخادم يرسلها من جديد بس إذا تغيّرت. السعر النهائي يتأكد منه الخادم */
 const site=m=>{const h=!!m.settings?.hide;if(h!==!!S.hide){S.hide=h;store.set('tsh_hide',h);dirty();change('hide')}
  if(Array.isArray(m.ads?.list)&&JSON.stringify(m.ads.list)!==JSON.stringify(S.ads)){S.ads=m.ads.list;change('ads')}
  if(m.styles?.map&&JSON.stringify(m.styles.map)!==JSON.stringify(S.styles)){S.styles=m.styles.map;change('shops')}};
 const cat=r=>{S.shops={};for(const v of r.shops)if(v?.name)S.shops[v.id]=cleanShop(v);dirty();change('shops');site(r.site||{})};
 const old=store.get('tsh_cat',null);S.hide=store.get('tsh_hide',false)===true;S.media=(globalThis.__live||CFG).url+'/storage/v1/object/public/media/';if(old?.v&&Array.isArray(old.shops))cat(old);
 const f=await(await import('./live.js')).connect(globalThis.__live||CFG,PANEL);S.live=f;S.assets={upload:f.upload};dirty();S.user=f.user;S.owner=f.user.owner();S.shopId=f.user.shop();S.mail=f.user.mail();S.me=S.shopId||'guest';S.acct=f.me.get();if(S.acct)useAcct();change('acct');
 const put=l=>{for(const v of l)if(v?.id)S.orders[v.id]=cleanOrder(v)};
 S.reload=f.catalog(old?.v||0,r=>{const first=S.mode!=='on';S.mode='on';if(r){if(!store.set('tsh_cat',r))localStorage.removeItem('tsh_cat');cat(r)}else if(first)change('shops')},e=>{console.warn(e);if(S.mode==='wait'){S.mode='on';change();toast('ما اتصل بالسوق. تأكد من الإنترنت وحدّث الصفحة')}});
 let on=false,first=true;S.watch=()=>{if(on||!f.hasKey())return;on=true;f.mine(l=>{first=false;if(!l.length)return;const was=JSON.stringify(l.map(o=>S.orders[o.id]?.status));put(l);const ids=l.map(o=>o.id).filter(i=>!S.my.includes(i));if(ids.length){S.my=[...S.my,...ids];store.set('tsh_myorders',S.my)}if(ids.length||was!==JSON.stringify(l.map(o=>o.status)))change('orders')},()=>first||S.my.some(i=>S.orders[i]&&!S.orders[i].local&&!['done','cancel'].includes(S.orders[i].status)))};S.watch();
 /* الإشعارات: للزبون الداخل بحسابه، وللمحل، ولصاحب السوق */
 /* null: بعدها ما انقرت أول مرة. أول إشعار بالسوق رقمه 1 وينبّه مثل غيره */let told=null;const notes=()=>f.notes(l=>{const n=told===null?[]:l.filter(x=>x.id>told&&!x.read);told=Math.max(told||0,l[0]?.id||0);S.notes=l;if(S.owner&&n.some(x=>x.kind==='join'))S.pullJoins();change('notes',n)});
 /* من يدخل الزبون: سلته ومحفوظاته وإشعاراته توصل لهذا الجهاز */
 let joined=false;S.join=()=>{if(!S.acct)return;if(syncCart(f.me.get().cart))change('cart');syncFav().then(()=>change('fav')).catch(e=>console.warn(e));if(joined)return;joined=true;notes();
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(pushT)flushCart()}else if(S.acct&&!pushT)f.me.pull().then(c=>{if(syncCart(c.cart))change('cart')}).catch(e=>console.warn(e))})};S.join();
 /* طلبات الانضمام تنقرا أول الفتح، ومن يوصل إشعار بطلب جديد */
 S.pullJoins=()=>f.joins().then(l=>{S.joins=l;change('joins')}).catch(e=>console.warn(e));if(S.owner)S.pullJoins();
 if(S.owner||S.shopId){notes();let known=null,rt=0;const rep=()=>{clearTimeout(rt);rt=setTimeout(()=>f.report(14).then(r=>{S.rep=r;S.repAt=Date.now();change('rep')}).catch(e=>console.warn(e)),known?600:0)};S.recount=rep;f.orders(l=>{const n=known?l.filter(o=>!known.has(o.id)&&!S.my.includes(o.id)).length:0;rep();known=new Set(l.map(o=>o.id));put(l);change('orders',n)})}change('orders')}
export const unread=()=>S.notes.filter(n=>!n.read).length;
export async function seeNotes(){const l=S.notes.filter(n=>!n.read);if(!l.length)return;l.forEach(n=>n.read=true);await S.live.seen(S.notes[0].id).catch(e=>console.warn(e))}
/* حساب الزبون: بياناته تعبّي الطلب لوحدها. بلا حساب تبقى على جهازه */
export const acct=()=>S.acct?{phone:S.acct.phone,ok:true,...cleanAcct(S.acct.data)}:(a=>a?.phone?{phone:String(a.phone).slice(0,11),ok:false,...cleanAcct(a)}:null)(S.owner||S.shopId?null:store.get('tsh_acct',null));
/* التنظيف: بلا رموز تحكم ولا أقواس HTML، وبطول محدود */
const cut_=(v,n)=>String(v||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n);
export const KIND={home:'صاحب بيت',biz:'صاحب مشروع',con:'مقاول',des:'مهندس ديكور'},WHEN={now:'هسه',month:'خلال شهر',plan:'بعدني أخطط'},VIA={call:'اتصال',wa:'واتساب'};
export const addrLine=a=>[a.gov&&a.gov!=='بغداد'?a.gov:'',a.area,a.st,a.house?'دار '+a.house:'',a.mark].filter(Boolean).join('، ').slice(0,190);
export const cleanAddr=a=>({gov:cut_(a.gov||'بغداد',20),st:cut_(a.st,40),house:cut_(a.house,12),n:String(a.n||a.area||'').slice(0,20),area:String(a.area||'').slice(0,40),mark:String(a.mark||'').slice(0,120),floor:String(a.floor||'أرضي').slice(0,20)});
const MAIL=/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;
const cleanAcct=d=>({phone2:/^07\d{9}$/.test(d?.phone2||'')?d.phone2:'',email:MAIL.test(d?.email||'')?String(d.email).slice(0,80):'',kind:Object.hasOwn(KIND,d?.kind)?d.kind:'',when:Object.hasOwn(WHEN,d?.when)?d.when:'',via:Object.hasOwn(VIA,d?.via)?d.via:'',size:Math.max(0,Math.min(99999,+d?.size||0)),name:String(d?.name||'').slice(0,60),for:(Array.isArray(d?.for)?d.for:[]).filter(k=>SPACES[k]).slice(0,20),addrs:(Array.isArray(d?.addrs)?d.addrs:[]).filter(a=>a?.area).slice(0,6).map(cleanAddr)});
export function useAcct(){const a=acct();if(!a?.name)return;S.cust={...S.cust,name:a.name,phone:a.phone};store.set('tsh_cust',S.cust);if(a.addrs.length)store.set('tsh_addrs',a.addrs)}
export async function saveAcct(v,phone){const d=cleanAcct(v);if(S.acct){await S.live.me.save(d);S.acct={...S.acct,data:d}}else store.set('tsh_acct',{phone,...d});useAcct()}
export async function hideSamples(h){await S.live.setSite('settings',{hide:h});S.hide=h;store.set('tsh_hide',h);dirty()}
/* صاحب السوق يضيف ويعدّل أي محل، وصاحب المحل يعدّل محله بس */
const localShops=()=>store.set('tsh_shops',Object.values(S.shops));
export async function saveShop(s){const id=S.owner?s.id||uid('m'):S.shopId||S.me,c=cleanShop({...s,id,created:s.created||Date.now()});if(S.live){c.items.forEach(x=>x.st0=s.items.find(y=>y.id===x.id)?.st0??null);Object.assign(c,cleanShop({...await S.live.saveShop(c),style:S.shops[id]?.style}));delete c.pub;S.reload?.()}else if(S.db){c.pub=id===S.me||!s.pub?await keys(true):s.pub;const p={...c};if(!p.pub)delete p.pub;await S.db.doc('shops/'+id).set(p)}S.shops[id]=c;if(!S.db&&!S.live)localShops();dirty();return c}
export async function dropShop(id){if(S.live)await S.live.dropShop(id);else if(S.db)await S.db.doc('shops/'+id).delete();delete S.shops[id];if(!S.db&&!S.live)localShops();dirty()}
export const myShop=()=>S.shops[S.shopId||S.me];
/* هوية المحل: لون، نقشة بلاطة، ترتيب، جملة */
const hash=t=>{let h=7;for(const c of String(t))h=(h*31+c.charCodeAt(0))>>>0;return h},SK=Object.keys(SIGNS);
export const styleOf=s=>{const t={...STYLES[s.id],...S.styles?.[s.id],...s.style};return{c:okColor(t.c,okColor(s.color)),sign:SIGNS[t.sign]?t.sign:SK[hash(s.id)%SK.length],lay:LAYS[t.lay]?t.lay:'grid',say:String(t.say||'').slice(0,60)}};
/* البلاطة: ربع نقشة ينعكس أربع مرات، مثل القاشاني */
const MO={star:'<path d="M0 0H34L22 12 34 24 24 34 12 22 0 34z" fill="A"/><path d="M50 50V26L38 38 26 50z" fill="B"/>',petal:'<path d="M0 0C30 4 42 18 46 46 18 42 4 30 0 0z" fill="A"/><circle r="11" fill="B"/><path d="M50 0v14A14 14 0 0 1 36 0z" fill="B"/><path d="M0 50h14A14 14 0 0 0 0 36z" fill="B"/>',moon:'<path d="M50 50V10A40 40 0 0 0 10 50z" fill="A"/><path d="M50 50V26A24 24 0 0 0 26 50z" fill="D"/><circle r="15" fill="B"/>',step:'<path d="M0 0h42v10H32v10H20v12H10v10H0z" fill="A"/><path d="M50 50H34V40h8v-8h8z" fill="B"/>',leaf:'<path d="M0 50C0 22 22 0 50 0 50 28 28 50 0 50z" fill="A"/><path d="M0 0h16L0 16z" fill="B"/><path d="M50 50H34l16-16z" fill="B"/>',wave:'<path d="M0 0a50 50 0 0 1 50 50H36A36 36 0 0 0 0 14z" fill="A"/><path d="M0 28a22 22 0 0 1 22 22H10A10 10 0 0 0 0 40z" fill="B"/><path d="M50 0v20A20 20 0 0 0 30 0z" fill="A"/>',sun:'<path d="M0 0 50 12 28 28 12 50z" fill="A"/><circle r="14" fill="B"/><circle cx="50" cy="50" r="13" fill="B"/>'};
export function tile(id,t){const k=onc(t.c)==='#fff'||t.c!=='#f4f4f1'?t.c:'#8d897d',g=MO[t.sign].replace(/"[AB]"/g,'"#fff"').replaceAll('"D"',`"${k}"`);return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100" width="100" height="100"><rect x="-50" y="-50" width="100" height="100" fill="${t.c}"/><defs><g id="q">${g}</g></defs><use href="#q"/><use href="#q" transform="scale(-1 1)"/><use href="#q" transform="scale(1 -1)"/><use href="#q" transform="scale(-1 -1)"/></svg>`).replace(/'/g,'%27')}")`}
/* نص أبيض لو أسود فوق لون المحل */
export const onc=c=>{const[r,g,b]=[1,3,5].map(i=>{const v=parseInt(c.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b>.3?'#17191c':'#fff'};
export async function saveStyle(id,t){/* المحل الحقيقي واجهته وياه، والنموذج بإعدادات السوق */if(S.live&&S.shops[id]){await S.live.style(id,t);S.shops[id].style=t;dirty();S.reload?.();return}const m={...S.styles,[id]:t};if(!t)delete m[id];if(S.live)await S.live.setSite('styles',{map:m});else if(S.db)await S.db.doc('site/styles').set({map:m});else store.set('tsh_styles',m);S.styles=m}
/* يصغّر صورة قبل الحفظ */
export async function shrink(file,max=360,q=.8,type='image/webp'){const b=await createImageBitmap(file,{imageOrientation:'from-image'}),k=Math.min(1,max/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);c.getContext('2d').drawImage(b,0,0,c.width,c.height);return c.toDataURL(type,q)}
