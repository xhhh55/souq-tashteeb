// النواة: أدوات، حالة التطبيق، قاعدة البيانات، التشفير، السلة
import CFG from './config.js';
import {SHOPS,DEPTS,SPACES,ADS,STYLES,SIGNS,TOPS,LAYS} from './data.js';
export const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* العدد بالعربي: واحد، اثنين، 3-10، فوق */
export const cnt=(n,a,b,c,d)=>n===1?a:n===2?b:fmt(n)+' '+(n>2&&n<11?c:d);
export const fmt=n=>Number(n||0).toLocaleString('en-US',{maximumFractionDigits:1});
export const money=n=>`<span class="pr"><b>${fmt(Math.round(n))}</b> <i>د.ع</i></span>`;
export const okColor=(c,d='#24424a')=>/^#[0-9a-f]{6}$/i.test(c||'')?c:d;
export const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
export const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const newCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[x%31]).join('');
export const store={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));/* تخزين خربان أو من نوع ثاني ما يوقّف الموقع */return v===null||(d&&typeof d==='object'&&(typeof v!=='object'||Array.isArray(v)!==Array.isArray(d)))?d:v}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}},ses(k,d,v){try{if(v!==undefined){sessionStorage.setItem('tsh_'+k,JSON.stringify(v));return v}return JSON.parse(sessionStorage.getItem('tsh_'+k))??d}catch{return d}}};
const P={moon:'M19.5 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z',sun:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400',cart:'M3 5h3l2.500 10.500h9.500l2.500-7.500H7M9.500 18.500a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600m7.500 0a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600',cam:'M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7',find:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14m5 12 4.5 4.5',me:'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4.5 20c.8-4 3.7-5.5 7.5-5.500s6.7 1.5 7.5 5.5',lockx:'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',home:'M4 11l8-7 8 7v9h-5.500v-6h-5v6H4z',shopx:'M4 10h16M4 10V20h16V10M7 10V5h10v5M10 20v-5h4v5',shop:'M5 4h14l1.5 5a2.8 2.8 0 0 1-5.5.500 3 3 0 0 1-6 0A2.8 2.8 0 0 1 3.5 9zM5.5 12v8h13v-8',plus:'M12 5v14M5 12h14',minus:'M5 12h14',x:'M6 6l12 12M18 6 6 18',next:'M9 5l7 7-7 7',prev:'M15 5l-7 7 7 7',up:'M12 19V5M6 11l6-6 6 6',down:'M12 5v14M6 13l6 6 6-6',move:'M4 12h16M14 6l6 6-6 6M10 6l-6 6 6 6',trash:'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',ok:'M5 12.500l4.5 4.500L19 7.5',undo:'M9 7 4 12l5 5M4 12h10a6 6 0 0 1 0 12',rot:'M19 12a7 7 0 1 1-2.5-5.400M17 3v4h-4',dup:'M8 8h12v12H8zM4 16V4h12',save:'M12 4v11M7 11l5 5 5-5M5 20h14',edit:'M4 20l1-4L16 5l3 3L8 19z',truck:'M3 7h11v10H3zM14 11h4l3 3v3h-7M7 17a1.8 1.8 0 1 0 0 3.600A1.8 1.8 0 0 0 7 17m10 0a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6',play:'M8 5l11 7-11 7z',pause:'M8 5v14M16 5v14',sun:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',area:'M4 4h16v16H4zM4 9h5V4M15 20v-5h5',layers:'M12 4l9 5-9 5-9-5zM3 14l9 5 9-5',gear:'M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M8 15v4'};
export const ic=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
export function toast(t,btn,fn){const el=$('#toast');el.innerHTML=`<span>${esc(t)}</span>${btn?`<button>${esc(btn)}</button>`:''}`;if(btn)$('button',el).onclick=()=>{el.classList.remove('on');fn()};el.classList.add('on');toast.at=Date.now();clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('on'),btn?5000:2600)}
/* نافذة منبثقة */
export function sheet(html,cls=''){const d=document.createElement('dialog');d.className='sheet '+cls;d.innerHTML=`<button class="cx" data-x aria-label="إغلاق">${ic('x')}</button>${html}`;document.body.append(d);d.showModal();d.addEventListener('click',e=>{const b=d.getBoundingClientRect(),out=e.target===d&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom);if(out||e.target.closest('[data-x]'))d.close()});d.addEventListener('close',()=>d.remove());return d}

/* ---------- الكتالوج ---------- */
const mk=(s,x,i)=>Array.isArray(x)?{id:s.id+'p'+i,n:x[0],d:x[1],p:x[2],u:x[3],im:x[4]}:x;
const SAMPLE=SHOPS.map(s=>({...s,sample:true,items:s.items.map((x,i)=>mk(s,x,i))}));
export const IMS=new Set(SAMPLE.flatMap(s=>s.items.map(x=>x.im)));
export const S={db:null,user:null,assets:null,dl:null,me:'local',owner:false,mode:'wait',shops:{},orders:{},ads:null,styles:store.get('tsh_styles',{}),cust:store.get('tsh_cust',{name:'',phone:'',addr:''}),my:store.get('tsh_myorders',[])};
const JPG=/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const okPh=p=>typeof p==='string'&&(JPG.test(p)&&p.length<90000||!!S.media&&p.startsWith(S.media)&&/^shops\/[\w-]+\/[\w-]+$/.test(p.slice(S.media.length)));
export const cleanShop=s=>({id:String(s.id),name:String(s.name||'محل').slice(0,50),area:String(s.area||'').slice(0,40),phone:String(s.phone||'').slice(0,24),color:okColor(s.color),hours:String(s.hours||'').slice(0,30),fee:Math.max(0,+s.fee||0),min:Math.max(0,+s.min||0),created:+s.created||0,pub:okJwk(s.pub),
 items:(Array.isArray(s.items)?s.items:[]).filter(x=>x&&DEPTS[x.d]).slice(0,200).map((x,i)=>({id:String(x.id||s.id+'p'+i),n:String(x.n||'').slice(0,70),d:x.d,p:Math.max(0,+x.p||0),u:String(x.u||'قطعة').slice(0,14),im:IMS.has(x.im)?x.im:null,ph:okPh(x.ph)?x.ph:null}))});
let cache=null;export const dirty=()=>{cache=null};
export function shops(){return (cache??=build()).shops}
function build(){const sh=[...Object.values(S.shops).sort((a,b)=>b.created-a.created),...(S.hide?[]:SAMPLE)],items=[],by={};for(const s of sh)for(const x of s.items){const o={...x,shop:s};items.push(o);by[o.id]=o}return{shops:sh,items,by}}
export const items=()=>(cache??=build()).items;export const item=id=>(cache??=build()).by[id];export const shop=id=>shops().find(s=>s.id===id);
const DS={living:['decor','wood','paint','textile','light'],kitchen:['kitchen'],bath:['plumb'],garden:['out'],roof:['out'],facade:['marble','alum'],structure:['plaster','insul','tools'],cafe:['cafe'],rest:['cafe'],store:['shopfit'],office:['office'],salon:['salon']};
export const inSpace=(x,k)=>x.im?SPACES[k].im.includes(x.im):(DS[k]||[]).includes(x.d);
export const src=x=>x.ph||`img/g/${x.im||'cement'}.webp`;
/* القطعة مقصوصة من خلفيتها: للسلة المرسومة */
export const cut=x=>x.ph||`img/p/${x.im||'cement'}.webp`;
/* نقاط فوق صورة مقصوصة بـcover: مكانها يتبع الصورة مو الإطار */
export function pins(box,img,on){const f=()=>{const W=box.clientWidth,H=box.clientHeight,w=img.naturalWidth||16,h=img.naturalHeight||9,k=Math.max(W/w,H/h),[ox,oy]=getComputedStyle(img).objectPosition.split(' ').map(v=>parseFloat(v)/100);box.querySelectorAll('[data-xy]').forEach(b=>{const[x,y]=b.dataset.xy.split(',').map(Number),X=(W-w*k)*ox+x*w*k,Y=(H-h*k)*oy+y*h*k;b.style.left=X+'px';b.style.top=Y+'px';b.hidden=X<26||X>W-26||Y<26||Y>H-26||!!on?.(X,Y,W,H)})};img.complete&&f();img.addEventListener('load',f);const o=new ResizeObserver(f);o.observe(box);return()=>o.disconnect()}
/* بطاقة القطعة اللي تطلع من النقطة */
export function pop(box,b,x,k){box.querySelectorAll('.pop').forEach(p=>p.remove());const p=document.createElement('div'),L=parseFloat(b.style.left),T=parseFloat(b.style.top),H=box.clientHeight;p.className='pop';p.style.cssText=`left:clamp(8px,${L-130}px,calc(100% - 268px));${T>H/2?`bottom:${H-T+26}px`:`top:${T+26}px`}`;p.innerHTML=`<a href="#item-${esc(x.id)}"><img src="${esc(src(x))}" alt=""></a><div><a href="#item-${esc(x.id)}">${esc(x.n)}</a>${money(x.p)}</div><button class="add" data-add="${esc(x.id)}" ${k?`data-k="${k}"`:''} aria-label="أضف للسلة">${ic('plus')}</button>`;box.append(p)}
/* نفس المادة عند محلات ثانية: نفس الصورة ونفس الوحدة ونفس القياس بالاسم */
const nums=n=>(n.match(/\d+([./×]\d+)*/g)||[]).join();
export const same=x=>x.im?items().filter(y=>y.im===x.im&&y.u===x.u&&nums(y.n)===nums(x.n)).sort((a,b)=>a.p-b.p):[x];
const TINT={wood:'#e4e0da',paint:'#e6e1dd',out:'#dfe2dc',cafe:'#e6dfda',shopfit:'#dfe1e4',office:'#dfe3e6',salon:'#e6dfe2',light:'#e4e1da',cool:'#dfe4e6',plumb:'#dfe3e4',tiles:'#dde2e0'};
export const tint=x=>TINT[x.d]||'#e2e2df';
export function card(x,o={}){const c=same(x),lo=c.length>1&&c[0].id===x.id;return `<article class="pc" style="--t:${tint(x)}"><a href="#item-${esc(x.id)}" aria-label="${esc(x.n)}"><img src="${esc(src(x))}" alt="" loading="lazy" width="320" height="320">${lo?'<em>الأرخص</em>':''}</a><div><h3><a href="#item-${esc(x.id)}">${esc(x.n)}</a></h3><p>${money(x.p)}<small>/ ${esc(x.u)}</small></p></div><button class="add" data-add="${esc(x.id)}" ${o.k?`data-k="${o.k}"`:''} aria-label="أضف ${esc(x.n)} للسلة">${ic('plus')}</button></article>`}

/* ---------- بيتي: السلة ---------- */
const H0=()=>({name:'سلتي',wall:'brick',spaces:[]});
const pos=n=>Math.max(0,Math.min(99999,+n||0));
function cleanHome(h){h=h&&typeof h==='object'?h:H0();return{name:String(h.name||'سلتي').slice(0,30),wall:['brick','stone','plaster','glaze'].includes(h.wall)?h.wall:'brick',spaces:(Array.isArray(h.spaces)?h.spaces:[]).filter(s=>s&&SPACES[s.k]).slice(0,40).map(s=>({id:String(s.id).replace(/[^\w-]/g,'').slice(0,40)||uid('r'),k:s.k,n:String(s.n||SPACES[s.k].n).slice(0,24),c:okColor(s.c,SPACES[s.k].c),off:!!s.off,b:pos(s.b)*1||0,items:Object.fromEntries(Object.entries(s.items||{}).map(([k,v])=>[k,pos(v)]).filter(e=>e[1]>0))}))}}
export const home=cleanHome(store.get('tsh_home',null));
{const old=store.get('tsh_cart',null);if(old&&!store.get('tsh_home',null)&&Object.keys(old).length)home.spaces.push({id:uid('r'),k:'living',n:'الصالة',c:'#c9762f',off:false,b:0,items:old})}
export function saveHome(){store.set('tsh_home',home);badge()}
export const count=()=>home.spaces.reduce((a,s)=>a+Object.keys(s.items).length,0);
export function badge(){const n=count();$$('[data-count]').forEach(e=>{e.textContent=n;e.hidden=!n});const u=S.my.length&&fresh().length;$$('[data-nav=orders]').forEach(e=>e.toggleAttribute('data-new',!!u))}
export const rows=s=>Object.entries(s.items).map(([id,q])=>({x:item(id),q})).filter(r=>r.x);
export const total=s=>rows(s).reduce((a,r)=>a+r.x.p*r.q,0);
export function addSpace(k,n){const same=home.spaces.filter(s=>s.k===k).length,s={id:uid('r'),k,n:n||SPACES[k].n+(same?' '+(same+1):''),c:SPACES[k].c,off:false,b:0,items:{}};home.spaces.push(s);return s}
export const guess=x=>Object.keys(SPACES).find(k=>k!=='living'&&['structure','garden','bath','kitchen','facade'].includes(k)&&inSpace(x,k)&&x.d!=='decor'&&x.d!=='elec'&&x.d!=='wood')||Object.keys(SPACES).find(k=>inSpace(x,k))||'living';
export function add(id,q=1,k,sid,from){const x=item(id);if(!x)return;k=k&&SPACES[k]?k:guess(x);const s=home.spaces.find(s=>s.id===sid)||home.spaces.find(s=>s.k===k)||addSpace(k);s.items[id]=pos((s.items[id]||0)+q);saveHome();if(from)fly(from,src(x));toast('صار بـ'+s.n,'غيّر المكان',()=>chooser(id,q,s));return s}
export function chooser(id,q,from){const x=item(id),d=sheet(`<h2>وين تحطه؟</h2><div class="pick">${home.spaces.map(s=>`<button data-s="${s.id}" style="--c:${s.c}" ${from&&from.id===s.id?'aria-current="true"':''}>${esc(s.n)}</button>`).join('')}</div><h3>مساحة جديدة</h3><div class="pick new">${Object.entries(SPACES).map(([k,s])=>`<button data-n="${k}">${ic('plus')}${s.n}</button>`).join('')}</div>`);
 d.addEventListener('click',e=>{const b=e.target.closest('[data-s],[data-n]');if(!b)return;const to=b.dataset.s?home.spaces.find(s=>s.id===b.dataset.s):addSpace(b.dataset.n);move(id,from,to,q);d.close();toast(x.n+' صار بـ'+to.n);dispatchEvent(new Event('home'))})}
export function move(id,from,to,q){if(!to||from===to)return;const n=from?Math.min(q??from.items[id],from.items[id]||0):q||1;if(from){from.items[id]=pos(from.items[id]-n);if(!from.items[id])delete from.items[id];if(!Object.keys(from.items).length&&q!=null&&from.auto)home.spaces.splice(home.spaces.indexOf(from),1)}to.items[id]=pos((to.items[id]||0)+n);saveHome()}
function fly(el,img){const to=$$('[data-cart]').find(e=>e.offsetParent);if(reduce||!to||!el.animate)return;const a=el.getBoundingClientRect(),b=to.getBoundingClientRect(),i=new Image;i.src=img;i.className='fly';document.body.append(i);const x=a.x+a.width/2-40,y=a.y+a.height/2-40,X=b.x+b.width/2-40,Y=b.y+b.height/2-40;i.animate([{transform:`translate(${x}px,${y}px) scale(.6)`},{transform:`translate(${(x+X)/2}px,${Math.min(y,Y)-90}px) scale(1.2)`,offset:.45},{transform:`translate(${X}px,${Y}px) scale(.2)`,opacity:.6}],{duration:720,easing:'cubic-bezier(.4,0,.3,1)'}).onfinish=()=>{i.remove();to.animate([{transform:'scale(1)'},{transform:'scale(1.25)'},{transform:'scale(1)'}],260)}}

/* ---------- الطلبات ---------- */
export const STAGES=[['new','جديد'],['ok','مقبول'],['prep','يتجهّز'],['ship','بالطريق'],['done','وصل']],SL={...Object.fromEntries(STAGES),cancel:'ملغي'};
const okJwk=k=>k&&k.kty==='EC'&&k.crv==='P-256'&&typeof k.x==='string'&&typeof k.y==='string'?{kty:'EC',crv:'P-256',x:k.x.slice(0,64),y:k.y.slice(0,64)}:null;
const okSec=x=>x&&okJwk(x.epk)&&typeof x.iv==='string'&&typeof x.ct==='string'?{epk:okJwk(x.epk),iv:x.iv.slice(0,40),ct:x.ct.slice(0,6000)}:null;
/* بيانات الزبون والموعد والملاحظة: تنشفّر كلها للمحل */
export const cleanCust=v=>({name:String(v.name||'').slice(0,60),phone:String(v.phone||'').slice(0,24),addr:String(v.addr||'').slice(0,190),floor:String(v.floor||'').slice(0,20),day:Math.max(0,+v.day||0),slot:['am','pm','ev'].includes(v.slot)?v.slot:'',note:String(v.note||'').slice(0,200)});
export const cleanOrder=o=>({id:String(o.id).slice(0,16),shopId:String(o.shopId||''),shopName:String(o.shopName||'').slice(0,50),items:(Array.isArray(o.items)?o.items:[]).slice(0,100).map(i=>({n:String(i.n||'').slice(0,70),u:String(i.u||'').slice(0,14),p:+i.p||0,q:+i.q||0,d:DEPTS[i.d]?i.d:'decor',i:String(i.i||'').slice(0,40),r:String(i.r||'').slice(0,24)})),fee:+o.fee||0,total:+o.total||0,status:SL[o.status]?o.status:'new',created:+o.created||0,hist:(Array.isArray(o.hist)?o.hist:[]).slice(-20).map(h=>({s:SL[h.s]?h.s:'new',t:+h.t||0})),sec:okSec(o.sec),cust:o.cust&&typeof o.cust==='object'?cleanCust(o.cust):null,pay:'cash',demo:!!o.demo});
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
  try{if(S.live&&!g.s.sample){o.cust=cust;const k=JSON.stringify([o.shopId,o.items,cust]);o.id=tries.get(k)||o.id;tries.set(k,o.id);Object.assign(o,cleanOrder(await S.live.place(o)));tries.delete(k);S.watch()}else if(S.db&&!g.s.sample){if(!g.s.pub)throw 0;o.sec=await seal(g.s.pub,cust);const p={...o};delete p.cust;await S.db.doc('orders/'+o.id).set(p);S.db.doc(`data/users/${S.me}/${o.id}`).set({id:o.id,created:now}).catch(()=>{})}else{o.cust=cust;o.local=true}
   S.orders[o.id]=o;made.push(o.id);inf[o.id]={cust};for(const r of g.r){const s=home.spaces.find(s=>s.id===r.sid);if(s)delete s.items[r.x.id]}}catch(e){console.warn(e);why=e.message;if(why==='price')S.reload?.();bad.push(g.s.name)}}
 for(const s of[...home.spaces])if(!Object.keys(s.items).length&&!s.b)home.spaces.splice(home.spaces.indexOf(s),1);
 S.my=[...made,...S.my];store.set('tsh_info',Object.fromEntries(S.my.filter(i=>inf[i]).slice(0,60).map(i=>[i,inf[i]])));store.set('tsh_myorders',S.my);store.set('tsh_cust',S.cust);saveLocal();saveHome();saveSeen();return{made,bad,why}}
/* نقطة على «طلباتي» من تتغيّر حالة طلب وانت مو شايفها */
export const fresh=()=>{const v=store.get('tsh_seen',{});return S.my.map(i=>S.orders[i]).filter(o=>o&&v[o.id]&&v[o.id]!==o.status)};
export const saveSeen=()=>{store.set('tsh_seen',Object.fromEntries(S.my.map(i=>S.orders[i]).filter(Boolean).map(o=>[o.id,o.status])));badge()};
export async function setStatus(o,s){const n={...o,status:s,hist:[...o.hist,{s,t:Date.now()}]};if(S.live&&!o.local){S.orders[o.id]=cleanOrder(await(S.owner||S.shopId===o.shopId?S.live.status(o.id,s):S.live.cancel(o.id)));return}if(o.local||!S.db){S.orders[o.id]=n;saveLocal();return}const p={...n};delete p.cust;delete p.local;await S.db.doc('orders/'+o.id).update({status:n.status,hist:n.hist})}

/* ---------- الإعلانات ---------- */
const VID={adtile:'tile',adpaint:'paint',adsofa:'w-sofa'};
const cleanAd=a=>({id:String(a.id),i:VID[a.v]?`img/h/${VID[a.v]}.webp`:typeof a.i==='string'&&(/^img\/[a-z]\/[a-z0-9_-]+\.webp$/.test(a.i)||JPG.test(a.i))?a.i:null,up:typeof a.up==='string'&&/^[\w-]{6,80}$/.test(a.up)?a.up:null,kind:a.kind==='video'?'video':'image',t:String(a.t||'').slice(0,40),s:String(a.s||''),go:/^(item|shop|space|dept)-[\w-]+$|^studio$/.test(a.go||'')?a.go:'shops',c:okColor(a.c),on:a.on!==false,o:+a.o||0});
export const ads=()=>(S.ads??store.get('tsh_ads',null)??ADS).map(cleanAd).map(a=>({...a,url:a.blob||(a.up?(S.media?S.media+'ads/':'/_blob/')+encodeURIComponent(a.up):null)})).sort((a,b)=>a.o-b.o);
export const tmpMedia={}; // ملفات مرفوعة بوضع المعاينة، تبقى لحد إغلاق الصفحة
export async function saveAds(l){l=l.map((a,i)=>{const c={...cleanAd(a),o:i};for(const k in c)if(c[k]===null)delete c[k];return c});if(S.live){await S.live.setSite('ads',{list:l});S.ads=l}else if(S.db){await S.db.doc('site/ads').set({list:l});S.ads=l}else store.set('tsh_ads',l)}

/* ---------- الاتصال ---------- */
/* لوحة السوق تظهر بس من ينفتح الرابط بـ ?owner، والبيانات على جهاز الزائر */
const LORD=new URLSearchParams(location.search).has('owner');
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
async function live(change){/* آخر نسخة من المحلات تنعرض فوراً، وبعدها تتحدث من القاعدة. السعر النهائي يتأكد منه الخادم */
 for(const v of store.get('tsh_sc',[]))if(v?.id&&v.name)S.shops[v.id]=cleanShop(v);if(Object.keys(S.shops).length){dirty();change('shops')}
 const f=await(await import('./live.js')).connect(globalThis.__live||CFG);S.live=f;S.media=f.media;S.assets={upload:f.upload};S.hide=store.get('tsh_hide',false)===true;dirty();S.user=f.user;S.owner=f.user.owner();S.shopId=f.user.shop();S.mail=f.user.mail();S.me=S.shopId||'guest';S.acct=f.me.get();if(S.acct)useAcct();change('acct');
 const put=l=>{for(const v of l)if(v?.id)S.orders[v.id]=cleanOrder(v)};
 const load=f.shops(l=>{S.mode='on';S.shops={};for(const v of l)if(v?.name)S.shops[v.id]=cleanShop(v);store.set('tsh_sc',l.slice(0,60));dirty();change('shops')},e=>{console.warn(e);if(S.mode==='wait'){S.mode='on';change();toast('ما اتصل بالسوق. تأكد من الإنترنت وحدّث الصفحة')}});S.reload=load;
 f.site(m=>{const h=!!m.settings?.hide;if(h!==!!S.hide){S.hide=h;store.set('tsh_hide',h);dirty();change('hide')}
  if(Array.isArray(m.ads?.list)&&JSON.stringify(m.ads.list)!==JSON.stringify(S.ads)){S.ads=m.ads.list;change('ads')}
  if(m.styles?.map&&JSON.stringify(m.styles.map)!==JSON.stringify(S.styles)){S.styles=m.styles.map;change('shops')}});
 let on=false,first=true;S.watch=()=>{if(on||!f.hasKey())return;on=true;f.mine(l=>{first=false;if(!l.length)return;const was=JSON.stringify(l.map(o=>S.orders[o.id]?.status));put(l);const ids=l.map(o=>o.id).filter(i=>!S.my.includes(i));if(ids.length){S.my=[...S.my,...ids];store.set('tsh_myorders',S.my)}if(ids.length||was!==JSON.stringify(l.map(o=>o.status)))change('orders')},()=>first||S.my.some(i=>S.orders[i]&&!S.orders[i].local&&!['done','cancel'].includes(S.orders[i].status)))};S.watch();
 if(S.owner||S.shopId){let known=null;f.orders(l=>{const n=known?l.filter(o=>!known.has(o.id)&&!S.my.includes(o.id)).length:0;known=new Set(l.map(o=>o.id));put(l);change('orders',n)})}change('orders')}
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
export async function saveShop(s){const id=S.owner?s.id||uid('m'):S.shopId||S.me,c=cleanShop({...s,id,created:s.created||Date.now()});if(S.live){delete c.pub;Object.assign(c,cleanShop(await S.live.saveShop(c)));delete c.pub}else if(S.db){c.pub=id===S.me||!s.pub?await keys(true):s.pub;const p={...c};if(!p.pub)delete p.pub;await S.db.doc('shops/'+id).set(p)}S.shops[id]=c;if(!S.db&&!S.live)localShops();dirty();return c}
export async function dropShop(id){if(S.live)await S.live.dropShop(id);else if(S.db)await S.db.doc('shops/'+id).delete();delete S.shops[id];if(!S.db&&!S.live)localShops();dirty()}
export const myShop=()=>S.shops[S.shopId||S.me];
/* تخصيص واجهة المحل: لون، لافتة، سقيفة، ترتيب، غلاف، جملة */
export const styleOf=s=>{const t={sign:'plain',top:'awning',lay:'grid',cov:'store',say:'',...STYLES[s.id],...S.styles?.[s.id]};return{c:okColor(t.c,okColor(s.color)),sign:SIGNS[t.sign]?t.sign:'plain',top:TOPS[t.top]?t.top:'flat',lay:LAYS[t.lay]?t.lay:'grid',cov:SPACES[t.cov]?t.cov:'store',say:String(t.say||'').slice(0,60)}};
export async function saveStyle(id,t){const m={...S.styles,[id]:t};if(!t)delete m[id];if(S.live)await S.live.setSite('styles',{map:m});else if(S.db)await S.db.doc('site/styles').set({map:m});else store.set('tsh_styles',m);S.styles=m}
/* يصغّر صورة قبل الحفظ */
export async function shrink(file,max=360,q=.8,type='image/webp'){const b=await createImageBitmap(file,{imageOrientation:'from-image'}),k=Math.min(1,max/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);c.getContext('2d').drawImage(b,0,0,c.width,c.height);return c.toDataURL(type,q)}
