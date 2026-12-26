// المتجر: غرفة الإعلان أول شي، بعدها الأقسام، غرفة تنشرى كلها، قطع بحجمها الحقيقي، شارع المحلات، قبل وبعد
import {S,$,$$,esc,ic,shop,shops,ads,cards,trueScale,tmpMedia,reduce,store} from './core.js';
import {ADS} from './data.js';
import {wall,low,on,setBox,setTabs,setIn,afterSet,street} from './pages.js';
import {room,dress,pots,drag,before,afterBefore,SCN,TAGS} from './room.js';
const PICK=['sofa2','lounge','plant2','coffee2','arm3','commode','barber2','cafeset','vanity','treadmill','gclock','bust'],PLC=['living','cafe','rest','store','office','salon','gym','kitchen','bath','bed'];
let at='living',cur=0;
/* إعلانات السوق الأصلية إلها غرف مصوّرة. إعلان المحل الجديد: قطعه توگف بغرفة فارغة، أو صورته وفيديوه */
const SC={a5:'cafe',a2:'sabugh',a4:'hosh',a1:'hammam'},OWN=Object.fromEntries(ADS.map(a=>[a.id,a.p.join()]));
const media=(a,u)=>a.kind==='video'&&a.i!==u?`<video class="upl" ${reduce?'controls':'autoplay'} muted loop playsinline preload="metadata" src="${esc(u)}"></video>`:`<img class="upl" src="${esc(u)}" alt="">`;
export const adBox=(a,cls='',now)=>{const u=a.url||tmpMedia[a.id]||a.i,n=!u&&SC[a.id]&&OWN[a.id]===a.p.join()?SC[a.id]:'';return room(n||'fadi',{v:cls==='hero'&&n?'':'w',p:a.c,fix:1,now,cls,t:esc(a.t),tag:'h2',sizes:cls==='hero'?'100vw':'600px',x:u?media(a,u):n?'':on(a.p.map(im=>({im})))})};
const live=()=>ads().filter(a=>a.on&&(!S.hide||shop(a.s)));
const cta=a=>`<a class="btn big" id="adgo" href="#${esc(a.go)}">شوفها</a>`;
/* بلا دوران تلقائي: كل زيارة تبدي بإعلان ثاني، والزبون يبدّل بنفسه */
const vAds=()=>{const A=live();if(!A.length)return '';cur%=A.length;return `<div id="adb" class="ad">${adBox(A[cur],'hero',1)}</div><div class="adt"><small>إعلانات</small><div role="tablist" aria-label="الإعلانات">${A.map((a,i)=>`<button role="tab" data-adi="${i}" aria-selected="${i===cur}" ${i===cur?'':'tabindex="-1"'}>${esc(shop(a.s)?.name||'السوق')}</button>`).join('')}</div>${cta(A[cur])}</div>`};
const vPick=()=>cards(PICK.map(low).filter(Boolean));
const row=()=>{const g=$('#pk');if(g)trueScale(g,true)};
export function refreshShops(){const a=$('#pk');if(a){a.innerHTML=vPick();row();$('#hsp').innerHTML=street(shops().slice(0,6))}}
export function vHome(){const n=store.get('tsh_adn',0);cur=n;store.set('tsh_adn',(n+1)%60);
 return `<h1 class="vh">سوق التشطيب</h1><section class="ads" id="ads" aria-label="إعلانات المحلات">${vAds()}</section>
 <section class="fbl"><header class="hd"><h2>الأقسام</h2><a href="#depts">كل الأقسام بأسعارها</a></header>${wall()}</section>
 <section class="wrap" id="hset"><header class="hd"><h2>جهّز مكانك بضغطة</h2>${setTabs(at,PLC)}</header><div id="sbx">${setBox(at)}</div><div id="spt">${pots(SCN[at][1],1)}</div></section>
 <section class="wrap" style="padding-bottom:0"><header class="hd"><h2>بحجمها الحقيقي</h2><a href="#dept-decor">كل الأثاث</a></header><div class="grid" id="pk" data-k="ak">${vPick()}</div></section>
 <section class="wrap" style="padding-top:var(--s7);padding-bottom:0"><header class="hd"><h2>المحلات</h2><a href="#shops">كل المحلات</a></header><div id="hsp">${street(shops().slice(0,6))}</div></section>
 ${before()}`}
let offs=[];
export function leaveHome(){offs.forEach(f=>f());offs=[]}
export function refreshAds(){const s=$('#ads');if(s){s.innerHTML=vAds();tabs()}}
const tagAd=()=>{const j=$('#adb>.jd');if(j)dress(j,{tags:TAGS[j.dataset.n]||[]})};
function tabs(){tagAd();const t=$('.adt>div');if(!t)return;const go=(i,f)=>{const A=live();cur=(i+A.length)%A.length;$('#adb').innerHTML=adBox(A[cur],'hero',1);tagAd();$('#adgo').outerHTML=cta(A[cur]);$$('button',t).forEach((b,j)=>{b.setAttribute('aria-selected',j===cur);b.tabIndex=j===cur?0:-1;if(f&&j===cur)b.focus()})};
 t.onclick=e=>{const b=e.target.closest('[data-adi]');if(b)go(+b.dataset.adi)};t.onkeydown=e=>{const d={ArrowLeft:1,ArrowRight:-1}[e.key];if(d){e.preventDefault();go(cur+d,true)}}}
export function afterHome(){leaveHome();tabs();const r=$('#hset'),re=()=>{tagAd();setIn(at,$('#sbx'))};afterSet($('#sbx'));setIn(at,$('#sbx'));$('.stb',r).onclick=e=>{const b=e.target.closest('[data-st]');if(!b||b.dataset.st===at)return;at=b.dataset.st;$$('.stb button',r).forEach(x=>x.setAttribute('aria-selected',x===b));$('#sbx').innerHTML=setBox(at);$('#spt').innerHTML=pots(SCN[at][1],1);setIn(at,$('#sbx'))};
 document.addEventListener('tall',re);offs.push(()=>document.removeEventListener('tall',re));drag($('.walk'));
 row();addEventListener('resize',row);offs.push(()=>removeEventListener('resize',row));afterBefore()}
