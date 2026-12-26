// موقع الزبون: التوجيه بين الصفحات. لوحة الإدارة تطبيق ثاني لوحده (js/panel.js)
import {store,S,$,$$,boot,badge,add,fav,unread,ic,fresh,toast,SL,acct,item,shop} from './core.js';
import {theme} from './paint.js';import {DEPTS,SPACES,P3} from './data.js';import {FILE,fileOf} from './route.js';
import * as P from './pages.js';import * as HM from './home.js';import * as H from './house.js';import * as O from './order.js';import * as C from './account.js';import * as L from './list.js';import {turn} from './move.js';import './glass.js';
globalThis.__pieces=Object.fromEntries([...P3].map(k=>[k,k]));
const ME=document.body.dataset.file,ROOT=document.body.dataset.root;
/* كل قسم ملف لوحده. الرابط: ملف + # + المسار، والانتقال بينهم حقيقي */
const url=h=>FILE[h.split('-')[0]]!==ME?fileOf(h):null;
/* صفحة الحساب ما تنعرض داخل موقع ثاني */
if(top!==self&&!window.claude&&ME==='login'){document.body.textContent='افتح الصفحة من موقعها الأصلي.';throw Error('framed')}
const app=$('#app');let ST=null,cur='',ch='';
const R={home:[HM.vHome,HM.afterHome],space:[P.vSpace,P.afterSpace],dept:[P.vDept,P.afterDept],depts:[P.vDepts,P.afterDepts],find:[P.vFind],item:[P.vItem,P.afterItem],shops:[P.vShops,P.afterShops],shop:[P.vShop,k=>P.afterShop(k,paint)],orders:[O.vOrders,()=>O.afterOrders(paint)],order:[O.vOrder,()=>O.afterOrder(paint)],done:[O.vDone,O.afterDone],cart:[H.vCart,()=>H.afterCart(paint)],list:[L.vList,L.afterList],account:[C.vAccount,k=>C.afterAccount(paint,k)],saved:[P.vSaved],studio:[k=>ST?ST.vStudio(k):'<p class="load">يفتح الاستوديو…</p>',k=>ST&&ST.afterStudio(paint,k)]};
const parse=()=>{const h=location.hash.slice(1)||ROOT,i=h.indexOf('-'),a=i<0?h:h.slice(0,i);return Object.hasOwn(R,a)?[a,i<0?'':h.slice(i+1)]:[ROOT,'']};
const T={shops:()=>'المحلات',depts:()=>'الأقسام',find:()=>'البحث',orders:()=>'طلباتي',cart:()=>'السلة',account:()=>acct()?.name?'حسابي':'الدخول',saved:()=>'المحفوظات',order:()=>'إتمام الطلب',list:()=>'قائمة وصلتك',done:()=>'وصل الطلب',studio:()=>'صوّر غرفتك',space:k=>'جهّز '+(SPACES[k]?.n||''),dept:k=>DEPTS[k],item:k=>item(k)?.n,shop:k=>shop(k)?.name};
const own=()=>{const me=acct();$$('[data-me] span').forEach(n=>n.textContent=me?.name?me.name.split(' ')[0]:'دخول');$$('[data-smp]').forEach(n=>n.hidden=!!S.hide);const u=unread();$$('[data-me]').forEach(n=>{n.toggleAttribute('data-new',!!u);u?n.setAttribute('aria-label',`حسابي، إشعارات جديدة ${u}`):n.removeAttribute('aria-label')})};
/* رف البضاعة حايط واحد: كل قطعة تعرف مكانها منه، والصف الثاني ياخذ نصه الثاني حتى ما تتكرر الشمس */
const cw=()=>$$('.grid,.rail',app).forEach(g=>{const l=$$(':scope>.pc',g),t=l[0]?.querySelector('.pi');if(!t)return;const bw=Math.max(g.clientWidth,Math.ceil(t.offsetHeight*2.95)),v=l.map(c=>[c.offsetLeft,c.offsetTop]);let r=-1,y=-1;const x=v.map(([a,b])=>{if(b!==y){y=b;r++}return -a-(r%2)*bw});g.style.setProperty('--bw',bw+'px');l.forEach((c,i)=>c.style.setProperty('--bx',x[i]+'px'));const z=l.at(-1);z.style.setProperty('--lx',Math.max(0,z.offsetLeft)+'px');z.style.setProperty('--lb',-(r%2)*bw+'px')});new MutationObserver(cw).observe(app,{childList:true,subtree:true});addEventListener('resize',cw);document.addEventListener('tall',()=>{const[a,b]=parse();if(a==='space')P.setIn(b)});
function paint(){const[a,b]=parse();HM.leaveHome();app.onclick=app.oninput=app.onchange=app.onpointerdown=null;document.body.dataset.p=a;theme(P.tone(a,b));app.innerHTML=R[a][0](b);R[a][1]?.(b);const on={shop:'shops',dept:'depts',item:'depts',order:'cart',list:'cart',done:'orders',saved:'account'}[a]||a;$$('[data-nav]').forEach(n=>{const o=n.dataset.nav===on;n.toggleAttribute('data-on',o);o?n.setAttribute('aria-current','page'):n.removeAttribute('aria-current')});cw();own();badge();const t=T[a]?.(b);document.title=(t?t+'، ':'')+'سوق التشطيب'}
/* مكان السكرول ينحفظ لكل صفحة: الجديدة تفتح من فوق، والرجوع يرجّعك لمكانك */
history.scrollRestoration='manual';const pos=new Map(store.ses('pos',[]));let back=performance.getEntriesByType('navigation')[0]?.type==='back_forward',deep=document.referrer.startsWith(location.origin)?1:0;addEventListener('pagehide',()=>store.ses('pos',null,[...pos].slice(-40)));
addEventListener('popstate',()=>{back=!!history.state?.v});
async function go(){const to=url(location.hash.slice(1));if(to){location.replace(to);return}const[a,b]=parse(),h=a+'-'+b;if(ch==='studio'&&a!=='studio')ST?.leave();const same=h===cur;P.closeCustom();if(Date.now()-(toast.at||0)>500)$('#toast').classList.remove('on');const y=back?pos.get(ME+location.hash)||0:0,bk=back,was=cur;back=false;if(!history.state?.v){deep++;history.replaceState({v:1},'')}cur=h;ch=a;$$('dialog[open]').forEach(d=>d.close());mega(false);
 if(a==='studio'&&!ST){paint();scrollTo(0,0);try{ST=await import('./studio.js')}catch(e){console.warn(e);app.innerHTML='<section class="wrap empty"><h1>ما انفتح الاستوديو</h1><p>تأكد من الاتصال وجرّب مرة ثانية.</p><a class="btn" href="#home">روح للسوق</a></section>';return}if(parse()[0]!=='studio')return}
 const run=()=>{paint();if(!same)scrollTo({top:y,behavior:'instant'})};
 /* أول فتحة والاستوديو بلا انتقال: ماكو شي نتحول منه، والمشهد ثقيل */
 if(same||!was||a==='studio'||was.startsWith('studio'))run();else await turn(was.replace(/-$/,''),h.replace(/-$/,''),bk,run)}
let last=location.hash;addEventListener('scroll',()=>{if(last===location.hash)pos.set(ME+last,scrollY)},{passive:true});
addEventListener('hashchange',()=>go().then(()=>{last=location.hash}));
/* قائمة كل الأقسام */
const mb=$('.mgb'),mg=$('#mega');function mega(on){if(!mb)return;mg.hidden=!on;mb.setAttribute('aria-expanded',on)}
mb?.addEventListener('click',()=>mega(mg.hidden));mg?.addEventListener('click',e=>{if(e.target.closest('a'))mega(false)});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#mega,.mgb'))mega(false)});document.addEventListener('focusin',e=>{if(!e.target.closest('#mega,.mgb'))mega(false)});
document.addEventListener('click',e=>{const a=e.target.closest('[data-add]');if(a){e.preventDefault();add(a.dataset.add,1,a.dataset.k,null,a);return}const v=e.target.closest('[data-fav]');if(v){e.preventDefault();fav(v.dataset.fav)?toast('صارت بمحفوظاتك','شوفها',()=>location.hash='saved'):parse()[0]==='saved'&&paint();return}if(e.target.closest('[data-back]')){if(deep>1){deep--;history.back()}else location.hash='home'}const t=e.target.closest('[data-try]');if(t)sessionStorage.setItem('tsh_try',t.dataset.try);const d=e.target.closest('[data-dress]');if(d)sessionStorage.setItem('tsh_dress',d.dataset.dress)});
/* رابط لقسم بملف ثاني: يروحله مباشرة بلا خطوة زايدة بالرجوع */
document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.button)return;const r=a.getAttribute('href');if(location.search&&/^[a-z]+\.html/.test(r)){e.preventDefault();location.assign(r.replace('.html','.html'+location.search));return}if(r[0]!=='#')return;const to=url(r.slice(1));if(to){e.preventDefault();location.assign(to)}});
document.addEventListener('error',e=>{if(e.target.tagName==='IMG'&&!e.target.dataset.f){e.target.dataset.f=1;e.target.style.visibility='hidden'}},true);
addEventListener('acct',own);
addEventListener('home',()=>{if(parse()[0]==='cart')paint()});
const hs=$('#hsf');P.headFind(hs);
addEventListener('keydown',e=>{if(e.key==='Escape'&&!mg.hidden){mega(false);mb.focus()}if(e.key==='/'&&!e.target.closest('input,textarea,select,dialog')){e.preventDefault();$('input',hs).focus()}});
$$('[data-ic]').forEach(e=>e.insertAdjacentHTML('afterbegin',ic(e.dataset.ic)));
go();
const told=new Map;
boot((w,x)=>{const[a]=parse(),f=document.activeElement?.matches('#app input,#app select,#app textarea,dialog input')||$('dialog[open]')||document.body.classList.contains('dragging');own();if(w==='acct'){if(a==='account'&&!f)paint();return}if(w==='orders'){badge();const o=a!=='orders'&&fresh().find(o=>told.get(o.id)!==o.status);if(o){told.set(o.id,o.status);toast(`${o.shopName}: ${SL[o.status]}`,'شوفه',()=>location.hash='orders')}}if(w==='ads'){if(a==='home')HM.refreshAds();return}if(w==='notes'){const n=(x||[]).find(n=>n.kind!=='status');if(n)toast(n.title,'شوفه',()=>location.hash='account');if(a==='account'&&!f&&S.acct?.data?.name)paint();return}if(w==='fav'){if(a==='saved')paint();return}if(w==='cart'){if(['cart','order'].includes(a)&&!f)paint();return}if(w==='shops'&&a==='home'){HM.refreshShops();return}if(f)return;const y=scrollY;if(w==='hide'){paint();scrollTo({top:y,behavior:'instant'});return}if(w==='orders'?['orders','done'].includes(a):['shops','shop','item','dept','saved'].includes(a)||Object.keys(S.shops).length&&['space','find','cart','order','list'].includes(a)){paint();scrollTo({top:y,behavior:'instant'})}}).catch(e=>console.warn(e));
addEventListener('load',()=>{try{sessionStorage.setItem('tsh_hot',1)}catch{/* الخزن مقفول */}});
