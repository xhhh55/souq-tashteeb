// المتجر: الإعلان أول شي، بعده الأقسام، طقم المكان، قطع بحجمها الحقيقي، المحلات، قبل وبعد
import {S,$,$$,esc,ic,shop,shops,ads,cards,trueScale,tmpMedia,reduce,onc,store} from './core.js';
import {size,shelf} from './size.js';
import {wall,low,setBox,setTabs,afterSet,street} from './pages.js';
const PICK=['sofa2','lounge','plant2','coffee2','arm3','commode','barber2','cafeset','vanity','treadmill'],PLC=['living','cafe','rest','store','office','salon','gym','kitchen','bath','bed'];
let at='living',cur=0;
/* قطع الإعلان واگفة بنسبة أحجامها. إذا المحل رفع صورة أو فيديو تاخذ مكانها */
export const stand=l=>{const v=l.map(k=>[k,size({im:k}).h]),max=Math.max(...v.map(x=>x[1]));return `<span class="stand">${v.map(([k,h],i)=>`<img src="img/q/${k}.webp" alt="" style="--s:${shelf(h,max).toFixed(3)};--i:${i}">`).join('')}</span>`};
const media=a=>{const u=a.url||tmpMedia[a.id];if(a.kind==='video'&&u)return `<video ${reduce?'controls':'autoplay'} muted loop playsinline preload="metadata" src="${esc(u)}"></video>`;if(u||a.i)return `<img class="ph" src="${esc(u||a.i)}" alt="">`;return a.p.length?stand(a.p):''};
const live=()=>ads().filter(a=>a.on&&(!S.hide||shop(a.s)));
export const adBox=a=>`<div><h2>${esc(a.t)}</h2><span class="btn big">شوفها</span></div>${media(a)}`;
const one=a=>`<a class="ad" href="#${esc(a.go)}" style="--c:${a.c};--on:${onc(a.c)}" ${a.c==='#17191c'?'data-k':''}>${adBox(a)}</a>`;
/* بلا دوران تلقائي: كل زيارة تبدي بإعلان ثاني، والزبون يبدّل بنفسه */
const vAds=()=>{const A=live();if(!A.length)return '';cur%=A.length;return `<div id="adb">${one(A[cur])}</div><div class="adt" role="tablist" aria-label="الإعلانات"><span>إعلانات</span>${A.map((a,i)=>`<button role="tab" data-adi="${i}" aria-selected="${i===cur}">${esc(shop(a.s)?.name||'السوق')}</button>`).join('')}</div>`};
const vPick=()=>cards(PICK.map(low).filter(Boolean));
const row=()=>{const g=$('#pk');if(g)trueScale(g,true)};
export function refreshShops(){const a=$('#pk');if(a){a.innerHTML=vPick();row();$('#hsp').innerHTML=street(shops().slice(0,6))}}
export function vHome(){const n=store.get('tsh_adn',0);cur=n;store.set('tsh_adn',(n+1)%60);
 return `<h1 class="vh">سوق التشطيب</h1><section class="ads" id="ads" aria-label="إعلانات المحلات">${vAds()}</section>
 <section class="wrap"><header class="hd"><h2>الأقسام</h2><a href="#depts">كل الأقسام بأسعارها</a></header>${wall()}</section>
 <section class="wrap" id="hset"><header class="hd"><h2>جهّز مكانك بضغطة</h2>${setTabs(at,PLC)}</header><div id="sbx">${setBox(at)}</div></section>
 <section class="wrap"><header class="hd"><h2>بحجمها الحقيقي</h2><a href="#dept-decor">كل الأثاث</a></header><div class="grid" id="pk">${vPick()}</div></section>
 <section class="wrap"><header class="hd"><h2>المحلات</h2><a href="#shops">كل المحلات</a></header><div id="hsp">${street(shops().slice(0,6))}</div></section>
 ${before()}`}
export const before=(l='#studio')=>`<section class="ba"><div><h2>صوّر غرفتك وشوفها مفروشة</h2><p>الأرضية والجدران والأثاث على صورتك، بمقاسها وسعرها.</p><a class="btn big" href="${l}">${ic('cam')}صوّر غرفتك</a></div><div class="cmp" id="cmp" style="--x:46%"><img src="img/v/after.webp" alt="الغرفة بعد التشطيب" loading="lazy" width="1600" height="900"><img class="b4" src="img/v/before.webp" alt="نفس الغرفة هيكل" loading="lazy" width="1600" height="900"><i aria-hidden="true">${ic('move')}</i><input type="range" min="0" max="100" value="46" aria-label="قبل وبعد"></div></section>`;
export const afterBefore=()=>{const c=$('#cmp');if(c)$('input',c).oninput=e=>c.style.setProperty('--x',e.target.value+'%')};

let offs=[];
export function leaveHome(){offs.forEach(f=>f());offs=[]}
export function refreshAds(){const s=$('#ads');if(s){s.innerHTML=vAds();tabs()}}
function tabs(){const t=$('.adt');if(!t)return;const go=(i,f)=>{const A=live();cur=(i+A.length)%A.length;$('#adb').innerHTML=one(A[cur]);$$('button',t).forEach((b,j)=>{b.setAttribute('aria-selected',j===cur);b.tabIndex=j===cur?0:-1;if(f&&j===cur)b.focus()})};
 t.onclick=e=>{const b=e.target.closest('[data-adi]');if(b)go(+b.dataset.adi)};t.onkeydown=e=>{const d={ArrowLeft:1,ArrowRight:-1}[e.key];if(d){e.preventDefault();go(cur+d,true)}}}
export function afterHome(){leaveHome();tabs();const r=$('#hset');afterSet($('#sbx'));$('.stb',r).onclick=e=>{const b=e.target.closest('[data-st]');if(!b||b.dataset.st===at)return;at=b.dataset.st;$$('.stb button',r).forEach(x=>x.setAttribute('aria-selected',x===b));$('#sbx').innerHTML=setBox(at)};
 row();addEventListener('resize',row);offs.push(()=>removeEventListener('resize',row));afterBefore()}
