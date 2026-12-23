// التوجيه بين الصفحات: كل قسم ومحل ومنتج صفحة كاملة لوحدها
import {S,$,$$,boot,badge,add,ic,myShop,fresh,toast,SL} from './core.js';
import {DEPTS,SPACES} from './data.js';import {item,shop} from './core.js';
import * as P from './pages.js';import * as HM from './home.js';import * as H from './house.js';import * as A from './admin.js';import * as O from './order.js';
globalThis.__pieces=Object.fromEntries('sofa arm coffee rug plant lamp pendant tv shelf curtain bed wardrobe dining kitchen ac mirror vanity wc shower door window stairs wallight pergola outset swing grill planter palm gardenlight tank stool cafeset espresso coffeebar booth showcase rack gondola cashier desk ochair meeting barber station awning track partition sign'.split(' ').map(k=>[k,k]));
const app=$('#app');let ST=null,cur='',ch='';
const R={home:[HM.vHome,HM.afterHome],space:[P.vSpace,P.afterSpace],dept:[P.vDept,P.afterDept],depts:[P.vDepts],house:[P.vHouse,P.afterHouse],find:[P.vFind],item:[P.vItem,P.afterItem],shops:[P.vShops,P.afterShops],shop:[P.vShop,k=>P.afterShop(k,paint)],orders:[O.vOrders,()=>O.afterOrders(paint)],order:[O.vOrder,()=>O.afterOrder(paint)],done:[O.vDone,O.afterDone],cart:[H.vCart,()=>H.afterCart(paint)],mine:[A.vMine,k=>A.afterMine(paint,k)],admin:[A.vAdmin,()=>A.afterAdmin(paint)],studio:[k=>ST?ST.vStudio(k):'<p class="load">يفتح الاستوديو…</p>',k=>ST&&ST.afterStudio(paint,k)]};
const parse=()=>{const h=location.hash.slice(1)||'home',i=h.indexOf('-'),a=i<0?h:h.slice(0,i);return Object.hasOwn(R,a)?[a,i<0?'':h.slice(i+1)]:['home','']};
const T={shops:()=>'شارع المحلات',depts:()=>'الأقسام',house:()=>'غرف البيت',find:()=>'البحث',orders:()=>'طلباتي',cart:()=>'السلة',order:()=>'إتمام الطلب',done:()=>'وصل الطلب',studio:()=>'صوّر فراغك',admin:()=>'لوحة السوق',mine:()=>'المحل',space:k=>SPACES[k]?.n,dept:k=>DEPTS[k],item:k=>item(k)?.n,shop:k=>shop(k)?.name};
const own=()=>{$$('[data-own]').forEach(n=>n.hidden=!S.owner);$$('[data-ven]').forEach(n=>n.hidden=S.owner||!myShop())};
function paint(){const[a,b]=parse();HM.leaveHome();app.onclick=app.oninput=app.onchange=app.onpointerdown=null;document.body.dataset.p=a;app.innerHTML=R[a][0](b);R[a][1]?.(b);const w=$('.spaces [aria-current]');if(w){const n=w.parentNode.getBoundingClientRect(),q=w.getBoundingClientRect();w.parentNode.scrollLeft+=q.left+q.width/2-n.left-n.width/2}const on={shop:'shops',space:'depts',dept:'depts',house:'depts',item:'depts',order:'cart',done:'orders'}[a]||a;$$('[data-nav]').forEach(n=>n.toggleAttribute('data-on',n.dataset.nav===on));own();badge();const t=T[a]?.(b);document.title=(t?t+'، ':'')+'سوق التشطيب'}
/* مكان السكرول ينحفظ لكل صفحة: الجديدة تفتح من فوق، والرجوع يرجّعك لمكانك */
history.scrollRestoration='manual';const pos=new Map;let back=false,deep=0;
addEventListener('popstate',()=>{back=!!history.state?.v});
async function go(){const[a,b]=parse(),h=a+'-'+b;if(ch==='studio'&&a!=='studio')ST?.leave();const same=h===cur;P.closeCustom();if(Date.now()-(toast.at||0)>500)$('#toast').classList.remove('on');const y=back?pos.get(location.hash)||0:0;back=false;if(!history.state?.v){deep++;history.replaceState({v:1},'')}cur=h;ch=a;$$('dialog[open]').forEach(d=>d.close());
 if(a==='studio'&&!ST){paint();scrollTo(0,0);try{ST=await import('./studio.js')}catch(e){console.warn(e);app.innerHTML='<section class="wrap empty"><h1>ما انفتح الاستوديو</h1><p>تأكد من الاتصال وجرّب مرة ثانية.</p><a class="btn" href="#home">روح للسوق</a></section>';return}if(parse()[0]!=='studio')return}
 paint();if(!same)scrollTo({top:y,behavior:'instant'})}
let last=location.hash;addEventListener('scroll',()=>{if(last===location.hash)pos.set(last,scrollY)},{passive:true});
addEventListener('hashchange',()=>go().then(()=>{last=location.hash}));
document.addEventListener('click',e=>{const a=e.target.closest('[data-add]');if(a){e.preventDefault();add(a.dataset.add,1,a.dataset.k,null,a);return}if(e.target.closest('[data-search]'))P.search();if(e.target.closest('[data-back]')){if(deep>1){deep--;history.back()}else location.hash='home'}const t=e.target.closest('[data-try]');if(t)globalThis.__try=t.dataset.try});
document.addEventListener('error',e=>{if(e.target.tagName==='IMG'&&!e.target.dataset.f){e.target.dataset.f=1;e.target.style.visibility='hidden'}},true);
addEventListener('home',()=>{if(parse()[0]==='cart')paint()});
addEventListener('keydown',e=>{if(e.key==='/'&&!e.target.closest('input,textarea,select,dialog')){e.preventDefault();P.search()}});
$$('[data-ic]').forEach(e=>e.insertAdjacentHTML('afterbegin',ic(e.dataset.ic)));
go();
const told=new Map;
boot(w=>{const[a]=parse(),f=document.activeElement?.matches('input,select,textarea')||$('dialog[open]')||$('.czp')||document.body.classList.contains('dragging');own();if(w==='orders'){badge();const o=a!=='orders'&&fresh().find(o=>told.get(o.id)!==o.status);if(o){told.set(o.id,o.status);toast(`${o.shopName}: ${SL[o.status]}`,'شوفه',()=>location.hash='orders')}}if(w==='ads'&&a==='home'){HM.refreshAds();return}if(f)return;const y=scrollY;if(w==='ads'?a==='admin':w==='orders'?['orders','mine','admin','done'].includes(a):['shops','shop','mine','admin','item','dept'].includes(a)&&!$('#sf')){paint();scrollTo({top:y,behavior:'instant'})}}).catch(e=>console.warn(e));
