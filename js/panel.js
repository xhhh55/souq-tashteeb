// لوحة السوق: تطبيق منفصل لصاحب السوق وأصحاب المحلات. الصلاحيات تتأكد منها القاعدة مو هاي الصفحة
import {S,$,$$,boot,ic,toast,esc,myShop} from './core.js';
import * as P from './pages.js';import * as A from './admin.js';
if(top!==self&&!window.claude){document.body.textContent='افتح الصفحة من موقعها الأصلي.';throw Error('framed')}
const app=$('#app'),side=$('#side');let cur='';
const R={over:[A.vOver,A.afterOver],orders:[A.vList,A.afterList],shops:[A.vShopsA,A.afterShopsA],ads:[A.vAdsA,A.afterAdsA],mine:[A.vMine,A.afterMine],shop:[A.vFront,(re,k)=>P.afterShop(k,re)],me:[A.vMe,A.afterLogin],login:[A.vLogin,A.afterLogin],setup:[A.vSetup,A.afterLogin]};
const OWN=['over','orders','shops','ads','mine','shop','me'],VEN=['mine','me'];
const NAV=()=>S.owner?[['over','نظرة عامة','chart'],['orders','الطلبات','truck'],['shops','المحلات','shop'],['ads','الإعلانات','img']]:S.shopId?[['mine','محلي','shop']]:[];
const parse=()=>{const h=location.hash.slice(1),i=h.indexOf('-'),a=i<0?h:h.slice(0,i),b=i<0?'':h.slice(i+1);if(a==='setup'&&S.live)return['setup',b];const ok=S.owner?OWN:S.shopId?VEN:[];if(ok.includes(a))return[a,b];return[S.owner?'over':S.shopId?'mine':'login','']};
const T={over:'نظرة عامة',orders:'الطلبات',shops:'المحلات',ads:'الإعلانات',mine:'إدارة المحل',shop:'واجهة المحل',me:'حسابي',login:'الدخول',setup:'فتح الحساب'};
function nav(a){const l=NAV(),fresh=Object.values(S.orders).filter(o=>o.status==='new'&&(S.owner||o.shopId===S.shopId)).length,on={mine:S.owner?'shops':'mine',shop:'shops'}[a]||a;side.hidden=!l.length;
 side.innerHTML=`<a class="logo" href="#${l[0]?.[0]||''}"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M5 4h13v27h26v13H5zM11 9.500h7V12h-7zM13.500 15.500H18V18h-4.500zM11 21.500h7V24h-7zM24 31v6h2.500v-6zM30 31v4h2.500v-4zM36 31v6h2.500v-6z"/></svg>${S.owner?'لوحة السوق':esc(myShop()?.name||'محلي')}</a><nav aria-label="اللوحة">${l.map(([k,n,i])=>`<a href="#${k}" ${on===k?'aria-current="page"':''}>${ic(i)}<span>${n}</span>${(k==='orders'||k==='mine')&&fresh?`<i>${fresh}</i>`:''}</a>`).join('')}</nav><div class="sb2"><a href="#me" ${on==='me'?'aria-current="page"':''}>${ic('me')}<span>حسابي</span></a><a href="store.html" target="_blank" rel="noopener">${ic('eye')}<span>شوف الموقع</span></a></div>`}
function paint(){const[a,b]=parse();app.onclick=app.oninput=app.onchange=null;document.body.dataset.p=a;app.innerHTML=S.mode==='wait'?'<p class="load">لحظة…</p>':R[a][0](b);if(S.mode!=='wait')R[a][1]?.(paint,b);nav(a);document.title=T[a]+'، لوحة السوق'}
function go(){P.closeCustom();const h=parse().join('-'),same=h===cur;cur=h;$$('dialog[open]').forEach(d=>d.close());paint();if(!same)scrollTo(0,0)}
addEventListener('hashchange',go);
document.addEventListener('error',e=>{if(e.target.tagName==='IMG'&&!e.target.dataset.f){e.target.dataset.f=1;e.target.style.visibility='hidden'}},true);
paint();
boot((w,n)=>{if(w==='orders'&&n){toast('وصل طلب جديد');try{navigator.vibrate?.(80)}catch{}}/* تحديث البيانات ما يمسح استمارة مفتوحة */if($('#lf,#uf')&&['login','setup'].includes(parse()[0]))return;const f=document.activeElement?.matches('#app input,#app select,#app textarea,dialog input')||$('dialog[open]')||$('.czp')||$('#sf,#pf');if(f){nav(parse()[0]);return}const y=scrollY;paint();scrollTo(0,y)}).catch(e=>console.warn(e));
