// المتجر: الإعلانات أول شي، بعدها الأقسام، قطع مختارة، طقم المكان، فرق الأسعار، المحلات
import {S,$,$$,esc,fmt,ic,items,same,shop,shops,ads,card,tmpMedia,reduce,onc,fit} from './core.js';
import {wall,low,setBox,setTabs,afterSet,street} from './pages.js';
const PICK=['sofa3','chand','lounge','coffee2','arm3','vase2','barber2','gset','cconsole','lantern2','espresso','mirror2'],PLC=['living','cafe','rest','store','office','salon','gym','kitchen','bath','bed'];
let at='living';
/* الإعلان: لون صافي، الجملة، والقطع واگفة. إذا المحل رفع صورة أو فيديو تاخذ مكان القطع */
const media=a=>{const u=a.url||tmpMedia[a.id];if(a.kind==='video'&&u)return `<video muted loop playsinline preload="none" data-src="${esc(u)}"></video>`;if(u||a.i)return `<img class="ph" src="${esc(u||a.i)}" alt="">`;return `<span class="adp">${a.p.map(k=>`<img src="img/q/${k}.webp" alt="">`).join('')}</span>`};
const live=()=>ads().filter(a=>a.on&&(!S.hide||shop(a.s)));
export const adBox=a=>`<div><small>إعلان ${esc(shop(a.s)?.name||'السوق')}</small><h2>${esc(a.t)}</h2><span class="btn">شوفها</span></div>${media(a)}`;
const vAds=()=>{const A=live();return A.length?`<div class="track" id="adt" tabindex="0" aria-label="الإعلانات">${A.map(a=>`<a class="ad" href="#${esc(a.go)}" style="--c:${a.c};--on:${onc(a.c)}">${adBox(a)}</a>`).join('')}</div>${A.length>1?`<div class="actl"><button data-adp aria-label="السابق">${ic('next')}</button><div class="dots">${A.map((a,i)=>`<button data-adi="${i}" aria-label="إعلان ${i+1}"></button>`).join('')}</div><button data-adn aria-label="التالي">${ic('prev')}</button><button data-adpl aria-label="${reduce?'تشغيل الحركة':'إيقاف الحركة'}">${ic(reduce?'play':'pause')}</button></div>`:''}`:''};
const vPick=()=>PICK.map(low).filter(Boolean).slice(0,12).map(x=>card(x)).join('');
/* نفس المادة بأكثر من محل: وين الفرق أكبر */
const gaps=()=>{const seen=new Set,dep=new Set,l=[];for(const x of items()){const c=same(x);if(c.length<3||seen.has(c[0].id))continue;seen.add(c[0].id);l.push({c,d:c.at(-1).p-c[0].p})}return l.sort((a,b)=>b.d-a.d).filter(({c})=>!dep.has(c[0].d)&&dep.add(c[0].d)).slice(0,3)};
const vGap=()=>gaps().map(({c,d})=>{const hi=c.at(-1).p;return `<article class="gp"><a href="#item-${esc(c[0].id)}"><img src="${esc(fit(c[0]))}" alt="" loading="lazy"><h3>${esc(c[0].n)}</h3></a><p>الفرق <b>${fmt(d)} د.ع</b></p><ul>${c.slice(0,4).map((y,i)=>`<li><a href="#item-${esc(y.id)}"><span>${esc(y.shop.name)}</span><i style="--w:${y.p/hi*100}%" ${i?'':'data-lo'}></i><b>${fmt(y.p)}</b></a></li>`).join('')}</ul></article>`}).join('');
export function refreshShops(){const a=$('#pk');if(a){a.innerHTML=vPick();$('#hsp').innerHTML=street(shops().slice(0,8));$('#gpx').innerHTML=vGap()}}
export function vHome(){
 return `<h1 class="vh">سوق التشطيب</h1><section class="ads" id="ads" aria-roledescription="carousel" aria-label="إعلانات المحلات">${vAds()}</section>
 <section class="wrap"><header class="hd"><h2>الأقسام</h2><a href="#depts">كل الأقسام</a></header>${wall()}</section>
 <section class="wrap"><header class="hd"><h2>قطع مختارة</h2><a href="#dept-decor">كل الأثاث</a></header><div class="rail" id="pk">${vPick()}</div></section>
 <section class="wrap" id="hset"><header class="hd"><h2>جهّز مكانك</h2>${setTabs(at,PLC)}</header><div id="sbx">${setBox(at)}</div></section>
 <section class="wrap"><header class="hd"><h2>نفس المادة، سعر مختلف</h2></header><div class="gps" id="gpx">${vGap()}</div></section>
 <section class="wrap"><header class="hd"><h2>المحلات</h2><a href="#shops">كل المحلات</a></header><div id="hsp">${street(shops().slice(0,8))}</div></section>
 <section class="wrap"><div class="cmpw"><div class="cmp" id="cmp" style="--x:50%"><img src="img/v/after.webp" alt="الغرفة بعد التشطيب" loading="lazy" width="1600" height="900"><img class="b4" src="img/v/before.webp" alt="نفس الغرفة هيكل" loading="lazy" width="1600" height="900"><i aria-hidden="true">${ic('move')}</i><input type="range" min="0" max="100" value="50" aria-label="قبل وبعد"></div><div class="cmpt"><h2>صوّر غرفتك وشوفها مفروشة</h2><p>الأرضية والجدران والأثاث تنحط على صورتك بمقاسها وسعرها.</p><a class="btn big" href="#studio">${ic('cam')}صوّر فراغك</a></div></div></section>`}

let offs=[],T=0;
export function leaveHome(){offs.forEach(f=>{try{f()}catch{}});offs=[];clearInterval(T)}
export function refreshAds(){const s=$('#ads');if(s){s.innerHTML=vAds();slider()}}
export function afterHome(){leaveHome();slider();const r=$('#hset');afterSet($('#sbx'));$('.stb',r).onclick=e=>{const b=e.target.closest('[data-st]');if(!b||b.dataset.st===at)return;at=b.dataset.st;$$('.stb button',r).forEach(x=>x.setAttribute('aria-selected',x===b));$('#sbx').innerHTML=setBox(at)};
 const w=$('.dw');if(!reduce&&w.getBoundingClientRect().top>innerHeight*.55){[...w.children].forEach((a,i)=>a.style.setProperty('--i',i));w.classList.add('pre');const o=new IntersectionObserver(([e])=>{if(!e.isIntersecting)return;o.disconnect();w.classList.replace('pre','lay')},{threshold:.12});o.observe(w);offs.push(()=>o.disconnect())}
 const c=$('#cmp');$('input',c).oninput=e=>c.style.setProperty('--x',e.target.value+'%')}
function slider(){const t=$('#adt');clearInterval(T);if(!t||!$('.actl'))return;const L=()=>[...t.children],go=i=>{const n=L().length,c=L()[(i+n)%n];t.scrollTo({left:c.offsetLeft-(t.clientWidth-c.clientWidth)/2,behavior:reduce?'auto':'smooth'})};let cur=0,play=!reduce;
 const set=i=>{cur=i;$$('.dots button').forEach((b,j)=>b.toggleAttribute('data-on',j===i));L().forEach((s,j)=>{s.toggleAttribute('data-on',j===i);const m=$('video',s);if(!m)return;if(j===i){if(!m.src)m.src=m.dataset.src;if(play)m.play().catch(()=>{})}else m.pause()})};
 const o=new IntersectionObserver(e=>e.forEach(x=>{if(x.isIntersecting)set(L().indexOf(x.target))}),{root:t,threshold:.6});L().forEach(s=>o.observe(s));offs.push(()=>o.disconnect());
 const tick=()=>{clearInterval(T);if(play)T=setInterval(()=>{if(!t.isConnected)return clearInterval(T);const b=t.getBoundingClientRect();if(!document.hidden&&b.bottom>0&&b.top<innerHeight&&!t.matches(':hover,:focus-within'))go(cur+1)},6500)};tick();
 $('.actl').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('adn'in b.dataset)go(cur+1);else if('adp'in b.dataset)go(cur-1);else if(b.dataset.adi)go(+b.dataset.adi);else{play=!play;b.innerHTML=ic(play?'pause':'play');b.setAttribute('aria-label',play?'إيقاف الحركة':'تشغيل الحركة');set(cur);if(!play)$$('video',t).forEach(m=>m.pause())}tick()};
 t.onkeydown=e=>{if(e.key==='ArrowLeft'){e.preventDefault();go(cur+1)}if(e.key==='ArrowRight'){e.preventDefault();go(cur-1)}}}
